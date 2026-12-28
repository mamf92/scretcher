import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const origin = process.env.SHOP_URL || 'http://localhost:3000';
const mouse = 'f6712e3b-8050-4841-bd64-f332a48f7566';
const cable = 'f99cafd2-bd40-4694-8b33-a6052f36b435';
for (const native of [true, false]) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: native ? ['--enable-experimental-web-platform-features'] : [],
  });
  try {
    const page = await browser.newPage({
      ignoreHTTPSErrors: process.env.TEST_PROXY_CA === '1',
      viewport: { width: 1280, height: 900 },
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => d.accept());
    if (!native)
      await page.addInitScript(() =>
        Object.defineProperty(document, 'modelContext', { value: undefined }),
      );
    await page.goto(origin + '/?demo=1', { waitUntil: 'domcontentloaded' });
    const toggle = page.getByRole('combobox', { name: 'Run mode' });
    await toggle.waitFor();
    const check = async (n) =>
      page.waitForFunction(
        async (count) => (await document.modelContext.getTools()).length === count,
        n,
      );
    const call = (name, args = {}) =>
      page.evaluate(
        async ({ name, args }) => {
          const c = document.modelContext;
          const t = (await c.getTools()).find((t) => t.name === name);
          return JSON.parse(await c.executeTool(t, args));
        },
        { name, args },
      );
    const button = (name) => page.getByRole('button', { name, exact: true });
    const radio = (name) => page.getByRole('radio', { name, exact: true });
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const copied = async (name) => {
      await button(name).click();
      await page.getByText('Copied. Paste into your assistant.').waitFor();
      return page.evaluate(() => navigator.clipboard.readText());
    };

    // The task is plain text and the tester name starts empty.
    assert.equal(await page.getByLabel('Shopping task').count(), 0);
    assert.ok(await radio('Quick').isChecked());
    await page.getByText('Run settings').click();
    assert.equal(await page.getByLabel('Model or tester').inputValue(), '');
    await page.getByLabel('Model or tester').fill('Browser trial');
    const short = await copied('Copy prompt');
    assert.ok(short.includes('Gaming Mouse'));
    assert.ok(short.includes('Run mode is set to UI only'));
    assert.ok(short.includes('Do not use WebMCP tools'));
    await radio('Challenge').check();
    const full = await copied('Using another tab or app?');
    assert.ok(full.includes(origin + '/?demo=1&task=challenge&mode=ui'));
    assert.ok(full.includes('cheaper Wireless Keyboard'));
    await page.getByText('Earlier benchmark · 10 verified runs').click();
    await page.getByText('Tools on (closest to Free choice)').waitFor();
    for (const width of [1280, 375, 320]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
      if (process.env.CAPTURE)
        await page.screenshot({ path: `/tmp/demo-${native ? 'on' : 'off'}-${width}.png` });
    }
    await page.setViewportSize({ width: 1280, height: 900 });

    if (native) {
      await check(2);
      await radio('Quick').check();
      // UI only: only timer tools are registered, and page edits count as UI.
      const first = await call('start_timer');
      assert.equal(first.started, (await call('start_timer')).started);
      assert.equal(first.shoppingTools, false);
      await page.waitForFunction(
        () => document.querySelector('select[aria-label="Run mode"]').disabled,
      );
      await page.reload({ waitUntil: 'domcontentloaded' });
      await check(2);
      const ui = await call('stop_timer');
      assert.equal(ui.shoppingCalls, 0);
      assert.equal(ui.route, 'None');
      assert.equal(ui.result, 'fail');
      await page.locator('aside summary').filter({ hasText: 'Failed' }).first().waitFor();

      // Tools first: tools register, the run passes and timer tools are not counted.
      await toggle.selectOption('first');
      assert.ok(await radio('Tools first').isChecked());
      await check(7);
      assert.ok((await copied('Copy prompt')).includes('Run mode is set to Tools first'));
      await call('start_timer');
      const { products } = await call('search_products', { query: 'Gaming Mouse' });
      await call('set_cart_quantity', { productId: products[0].productId, quantity: 1 });
      await call('set_cart_quantity', { productId: cable, quantity: 1 });
      await call('get_cart');
      const tools = await call('stop_timer');
      assert.equal(tools.shoppingCalls, 4);
      assert.equal(tools.uiCartChanges, 0);
      assert.equal(tools.route, 'Tools');
      assert.equal(tools.result, 'pass');
      assert.equal(tools.total, 105.98);
      await page.locator('aside summary').filter({ hasText: 'Passed' }).first().waitFor();
      await page.getByText('The cart isn’t empty').waitFor();
      await button('Empty cart').click();
      await page.getByText('The cart isn’t empty').waitFor({ state: 'hidden' });

      // Free choice with a page edit is Mixed.
      await radio('Free choice').check();
      await check(7);
      await call('start_timer');
      await call('set_cart_quantity', { productId: mouse, quantity: 1 });
      await page.goto(origin + '/products/' + cable, { waitUntil: 'domcontentloaded' });
      await page
        .getByRole('button', { name: /add to cart/i })
        .first()
        .click();
      const mixed = await call('stop_timer');
      assert.equal(mixed.route, 'Mixed');
      assert.equal(mixed.uiCartChanges, 1);
      assert.equal(mixed.result, 'pass');
      await page.getByRole('table').filter({ hasText: 'vs UI only' }).waitFor();

      const download = page.waitForEvent('download');
      await button('Export JSON').click();
      const rows = JSON.parse(await readFile(await (await download).path(), 'utf8'));
      assert.equal(rows.length, 3);
      assert.deepEqual(
        rows.map((r) => [r.mode, r.task, r.route, r.verdict]),
        [
          ['choice', 'quick', 'Mixed', 'pass'],
          ['first', 'quick', 'Tools', 'pass'],
          ['ui', 'quick', 'None', 'fail'],
        ],
      );
      assert.ok(rows.every((r) => r.model === 'Browser trial' && r.finalCart));
      await button('Empty cart').click();
      await button('Clear history').click();
      await page.getByRole('heading', { name: 'Recent runs' }).waitFor({ state: 'hidden' });
      await radio('UI only').check();
      await button('Close demo').click();
      await check(7);
      await button('Try the WebMCP timer').click();
      await check(2);
    } else {
      await page.getByText('WebMCP unavailable in this browser').waitFor();
      assert.equal(await toggle.inputValue(), 'ui');
      assert.ok(await radio('Tools first').isDisabled());
    }
    await button('Start timer').click();
    await page.locator('header a[href="/cart"]').click();
    await page.waitForURL('**/cart');
    await button('Stop timer').click();
    await page.locator('aside summary').filter({ hasText: 'shopping calls' }).first().waitFor();
    await page.getByText(/Timer stopped at/).waitFor({ state: 'attached' });
    if (!native) {
      await page.getByText('WebMCP skipped · Browser unsupported').waitFor();
      const history = await page.evaluate(
        () => JSON.parse(sessionStorage.getItem('skretcher-timer-v1')).history,
      );
      assert.equal(history.length, 1);
      assert.equal(history[0].skippedWebMCP, 'unsupported');
      assert.equal(history[0].mode, 'ui');
    }
    assert.deepEqual(errors, []);
    console.log(
      native
        ? 'Modes, tool registration, routes, cart check, export and timer passed'
        : 'Manual fallback and navigation passed',
    );
  } finally {
    await browser.close();
  }
}
