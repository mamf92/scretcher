import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const origin = process.env.SHOP_URL || 'http://localhost:3000';
const mouse = 'f6712e3b-8050-4841-bd64-f332a48f7566';
const cable = 'f99cafd2-bd40-4694-8b33-a6052f36b435';
const keyboard = 'fbf07ebe-9f9a-4895-8a16-567acbbeef4e';
for (const native of [true, false]) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: native ? ['--enable-experimental-web-platform-features'] : [],
  });
  try {
    const context = await browser.newContext({
      ignoreHTTPSErrors: process.env.TEST_PROXY_CA === '1',
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => d.accept());
    if (!native)
      await page.addInitScript(() =>
        Object.defineProperty(document, 'modelContext', { value: undefined }),
      );
    await page.goto(origin + '/?demo=1', { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Do AI assistants shop faster' }).waitFor();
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
    const bar = (text) => page.locator('#demo-toggle').filter({ hasText: text }).waitFor();
    const copied = async (name) => {
      await button(name).click();
      await page.getByText('Prompt copied. Paste it into a new chat.').first().waitFor();
      return page.evaluate(() => navigator.clipboard.readText());
    };
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);

    // First visit: one task, no mode menu, and no timer to press by mistake.
    assert.equal(await page.getByRole('combobox', { name: 'Run mode' }).count(), 0);
    assert.equal(await button('Start timer').count(), 0);
    await page.getByText('1.5× faster with tools').waitFor();
    for (const width of [1280, 375, 320]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
      if (process.env.CAPTURE)
        await page.screenshot({ path: `/tmp/demo-${native ? 'on' : 'off'}-${width}.png` });
    }
    await page.setViewportSize({ width: 1280, height: 900 });

    if (native) {
      await check(2);
      // Run 1: only timer tools are registered, and page edits count as clicks.
      const one = await copied('Copy prompt 1');
      assert.ok(one.includes('cheaper Wireless Keyboard'));
      assert.ok(one.includes('Run 1 of 2: without tools'));
      assert.ok(one.includes(origin + '/?demo=1&task=challenge&mode=ui'));
      await bar('Run 1 of 2: without tools');
      const first = await call('start_timer');
      assert.equal(first.started, (await call('start_timer')).started);
      assert.equal(first.shoppingTools, false);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await check(2);
      const add = async (id, times = 1) => {
        await page.goto(origin + '/products/' + id, { waitUntil: 'domcontentloaded' });
        for (let i = 0; i < times; i++)
          await page
            .getByRole('button', { name: /add to cart/i })
            .first()
            .click();
      };
      await add(cable, 2);
      await page.getByText('2 cart changes by clicking').waitFor();
      await add(keyboard);
      await page.getByText('3 cart changes by clicking').waitFor();
      await button('Stop timer').click();
      await page.getByText('One run to go.').waitFor();
      await page.getByText('Correct items', { exact: true }).waitFor();

      // Run 2: one button empties the cart and copies. Tools show up live and are kept.
      const two = await copied('Empty cart and copy prompt 2');
      assert.ok(two.includes('Run 2 of 2: with tools'));
      await bar('Run 2 of 2: with tools');
      await check(7);
      await call('start_timer');
      await page.getByText('0 tool calls').waitFor();
      const { products } = await call('search_products', { query: 'USB charger' });
      assert.equal(products[0].productId, cable);
      await call('set_cart_quantity', { productId: cable, quantity: 2 });
      await call('set_cart_quantity', { productId: keyboard, quantity: 1 });
      const live = page.getByRole('list', { name: 'Tools used' });
      await live.getByText('set_cart_quantity ×2').waitFor();
      await call('get_cart');
      const tools = await call('stop_timer');
      assert.equal(tools.shoppingCalls, 4);
      assert.equal(tools.toolsUsed, 'search_products, set_cart_quantity ×2, get_cart');
      assert.equal(tools.uiCartChanges, 0);
      assert.equal(tools.route, 'Tools');
      assert.equal(tools.result, 'pass');
      assert.equal(tools.total, 167.97);
      await page.getByText(/× faster with tools|× slower with tools|About as fast/).waitFor();
      await page.getByLabel('Which assistant was this?').fill('Browser trial');
      await button('Save and see all runs').click();
      await page.getByRole('heading', { name: 'All your runs' }).waitFor();
      await page.getByRole('list', { name: 'Runs by Browser trial' }).waitFor();
      if (process.env.CAPTURE)
        await page.screenshot({ path: '/tmp/demo-runs-1280.png', fullPage: true });

      // A second assistant: the extra run mixes tools and clicks, and the wrong cart is named.
      await button('Test another assistant').click();
      await page.getByText('Options', { exact: true }).click();
      const extra = await copied('Empty cart and copy the extra prompt');
      assert.ok(extra.includes('Extra run: own choice'));
      await check(7);
      await call('start_timer');
      await call('set_cart_quantity', { productId: mouse, quantity: 1 });
      await add(cable);
      const mixed = await call('stop_timer');
      assert.equal(mixed.route, 'Mixed');
      assert.equal(mixed.uiCartChanges, 1);
      assert.equal(mixed.result, 'fail');
      await button('See all runs (3)').click();
      await page.getByText('Wrong items', { exact: true }).waitFor();
      await page.getByText('1 × Gaming Mouse').waitFor();

      const download = page.waitForEvent('download');
      await button('Export runs').click();
      const rows = JSON.parse(await readFile(await (await download).path(), 'utf8'));
      assert.deepEqual(
        rows.map((r) => [r.mode, r.task, r.route, r.verdict, r.model, r.tools.length]),
        [
          ['choice', 'challenge', 'Mixed', 'fail', '', 1],
          ['first', 'challenge', 'Tools', 'pass', 'Browser trial', 4],
          ['ui', 'challenge', 'UI', 'pass', 'Browser trial', 0],
        ],
      );

      // An assistant in another app opens the link in its own tab. This tab then shows the result.
      await button('Back to the test').click();
      const link = (await copied('Empty cart and copy prompt 1')).match(/http\S+/)[0];
      const other = await context.newPage();
      await other.goto(link, { waitUntil: 'domcontentloaded' });
      await other.locator('#demo-toggle').filter({ hasText: 'Run 1 of 2' }).waitFor();
      await other.getByRole('button', { name: 'Start timer' }).click();
      await other.getByRole('button', { name: 'Stop timer' }).click();
      await other.getByText('One run to go.').waitFor();
      await page.getByText('One run to go.').waitFor();
      await other.close();

      await button('See all runs (4)').click();
      await button('Clear runs').click();
      await page.getByText('1.5× faster with tools').waitFor();
      await button('Close demo').click();
      await check(7);
      await button('Try the WebMCP demo').click();
      await check(2);
    } else {
      // Run 2 can't start here, but its prompt still works for an assistant with its own Chrome.
      await page.getByText('This browser doesn’t offer WebMCP').waitFor();
      await button('Copy prompt 2').click();
      await page.getByText('Paste it into an assistant that opens its own Chrome.').waitFor();
      assert.equal(await button('Start timer').count(), 0);
    }
    await copied('Copy prompt 1');
    await button('Start timer').click();
    await page.locator('header a[href="/cart"]').click();
    await page.waitForURL('**/cart');
    await button('Stop timer').click();
    await page.getByText('Changed nothing. The cart was empty.').waitFor();
    await page.getByText(/Timer stopped at/).waitFor({ state: 'attached' });
    if (!native) {
      const { runs } = await page.evaluate(() =>
        JSON.parse(localStorage.getItem('skretcher-runs-v1')),
      );
      assert.equal(runs.length, 1);
      assert.equal(runs[0].skippedWebMCP, 'unsupported');
      assert.equal(runs[0].mode, 'ui');
    }
    assert.deepEqual(errors, []);
    console.log(
      native
        ? 'Two-run flow, live tools, cart check, shared runs, export and timer passed'
        : 'Manual fallback and navigation passed',
    );
  } finally {
    await browser.close();
  }
}
