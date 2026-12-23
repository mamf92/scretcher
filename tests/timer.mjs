import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const origin = process.env.SHOP_URL || 'http://localhost:3000';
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
    if (!native)
      await page.addInitScript(() =>
        Object.defineProperty(document, 'modelContext', { value: undefined }),
      );
    await page.goto(origin + '/?demo=1', { waitUntil: 'domcontentloaded' });
    const toggle = page.getByRole('combobox', { name: 'Run mode' });
    await toggle.waitFor();
    if (process.env.CAPTURE && native) await page.screenshot({ path: '/tmp/initial.png' });
    const guide = page.getByText('What you need');
    await guide.click();
    await page.getByRole('link', { name: 'Claude in Chrome' }).waitFor();
    await guide.click();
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
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const copied = async (name) => {
      await button(name).click();
      await page.getByText('Copied. Paste into your assistant.').waitFor();
      return page.evaluate(() => navigator.clipboard.readText());
    };
    const short = await copied('Copy short prompt');
    const full = await copied('Copy full prompt');
    assert.ok(full.includes(origin + '/?demo=1'));
    assert.ok(full.length > short.length);
    for (const prompt of [short, full])
      for (const text of [
        'Gaming Mouse',
        'Run 1: WebMCP off',
        'Set Run mode to UI only',
        'Run 2: WebMCP on',
        'Set Run mode to Tools required',
        'Click Start timer',
        'Click Stop timer',
        'get_cart',
      ])
        assert.ok(prompt.includes(text), text);
    await page.getByText('Benchmark results · 10 verified runs').click();
    await page.getByText('14.44 s').waitFor();
    if (native) {
      await check(2);
      await page.getByText('Run settings').click();
      await page.getByLabel('Model or tester').fill('Browser trial');
      await page.getByLabel('Shopping task').fill('Find the cheapest headphones.');
      for (const width of [1280, 375, 320]) {
        await page.setViewportSize({ width, height: 900 });
        assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
        if (process.env.CAPTURE) await page.screenshot({ path: '/tmp/demo-' + width + '.png' });
      }
      assert.equal(await toggle.inputValue(), 'ui');
      await check(2);
      const first = await call('start_timer');
      assert.equal(first.started, (await call('start_timer')).started);
      assert.equal(first.shoppingTools, false);
      await page.waitForFunction(
        () => document.querySelector('select[aria-label="Run mode"]').disabled,
      );
      await page.reload({ waitUntil: 'domcontentloaded' });
      await check(2);
      assert.equal((await call('stop_timer')).shoppingCalls, 0);
      await button('Assistant cannot access tools').click();
      await page.getByText('WebMCP skipped · Assistant cannot access tools').waitFor();
      await toggle.selectOption('choice');
      await check(7);
      assert.equal((await call('start_timer')).shoppingTools, true);
      assert.ok((await call('search_products', { query: 'headphones' })).count > 0);
      await call('get_cart');
      const done = await call('stop_timer');
      assert.equal(done.shoppingCalls, 2);
      assert.ok(done.elapsedMs >= 0);
      await call('stop_timer');
      await page.locator('aside summary').filter({ hasText: 'shopping calls' }).first().waitFor();
      assert.equal(
        await page.locator('aside summary').filter({ hasText: 'shopping calls' }).count(),
        2,
      );
      for (let i = 0; i < 9; i++) {
        await call('start_timer');
        await call('stop_timer');
      }
      await page.reload({ waitUntil: 'domcontentloaded' });
      await check(7);
      const download = page.waitForEvent('download');
      await button('Export JSON').click();
      const file = await download;
      const rows = JSON.parse(
        await (await import('node:fs/promises')).readFile(await file.path(), 'utf8'),
      );
      assert.equal(rows.length, 10);
      assert.equal(rows[9].calls, 2);
      assert.ok(rows.every((r) => r.enabled && r.model === 'Browser trial'));
      await button('Clear history').click();
      await page.getByText('Recent runs').waitFor({ state: 'hidden' });
      await toggle.selectOption('required');
      await call('start_timer');
      assert.equal((await call('stop_timer')).requirementMet, false);
      await call('start_timer');
      const { products } = await call('search_products', { query: 'Gaming Mouse' });
      await call('set_cart_quantity', { productId: products[0].productId, quantity: 1 });
      await call('get_cart');
      assert.equal((await call('stop_timer')).requirementMet, true);
      await page.getByText('Tool check passed', { exact: true }).waitFor();
      await call('start_timer');
      await call('get_cart', { bad: true });
      assert.equal((await call('stop_timer')).requirementMet, false);
      await button('Close demo').click();
      await check(5);
      await button('Try the WebMCP timer').click();
      await check(2);
    } else {
      await page.getByText('WebMCP unavailable in this browser').waitFor();
      assert.equal(await toggle.inputValue(), 'ui');
    }
    await button('Start timer').click();
    await page.locator('header a[href="/cart"]').click();
    await page.waitForURL('**/cart');
    await button('Stop timer').click();
    await page.locator('aside summary').filter({ hasText: 'shopping calls' }).first().waitFor();
    if (!native) {
      await page.getByText('WebMCP skipped · Browser unsupported').waitFor();
      const history = await page.evaluate(
        () => JSON.parse(sessionStorage.getItem('skretcher-timer-v1')).history,
      );
      assert.equal(history.length, 1);
      assert.equal(history[0].skippedWebMCP, 'unsupported');
      assert.equal(history[0].enabled, false);
    }
    assert.deepEqual(errors, []);
    console.log(
      native
        ? 'Native tools, mode switch, reload, call count and timer passed'
        : 'Manual fallback and navigation passed',
    );
  } finally {
    await browser.close();
  }
}
