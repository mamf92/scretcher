import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const expected = Number(process.env.EXPECT_TOOLS ?? 5);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-experimental-web-platform-features'],
});
try {
  const page = await browser.newPage({
    baseURL: process.env.SHOP_URL ?? 'http://localhost:3000',
    ignoreHTTPSErrors: process.env.TEST_PROXY_CA === '1',
  });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('requestfailed', (req) => {
    if (req.url().includes('noroff')) console.log(req.failure());
  });
  await page.goto('/cart');
  await page.locator('main h1').waitFor();
  assert.ok(
    await page.evaluate(() => !!document.modelContext?.getTools),
    'Requires a browser with WebMCP enabled',
  );
  const list = () =>
    page.evaluate(async () => (await document.modelContext.getTools()).map((t) => t.name).sort());
  const call = (name, input = {}) =>
    page.evaluate(
      async ([name, input]) => {
        const ctx = document.modelContext;
        const tool = (await ctx.getTools()).find((t) => t.name === name);
        return JSON.parse(await ctx.executeTool(tool, input));
      },
      [name, input],
    );
  const names = [
    'get_cart',
    'get_product',
    'search_products',
    'remove_from_cart',
    'set_cart_quantity',
  ]
    .slice(0, expected)
    .sort();
  async function check() {
    await page.waitForFunction(
      async (count) => (await document.modelContext.getTools()).length >= count,
      expected,
      { timeout: 8000 },
    );
    assert.deepEqual(await list(), names);
  }
  await page
    .getByRole('link', {
      name: /continue shopping|explore the shop|start shopping|browse products/i,
    })
    .first()
    .waitFor({ timeout: 1500 })
    .catch(() => {});
  await check();
  console.log(browser.version(), await list());
  if (expected) {
    const match = await call('search_products', { query: 'Vanilla Perfume' });
    assert.ok(match.count > 0, JSON.stringify(match));
    const { productId, price } = match.products[0];
    const item = await call('get_product', { productId, includeReviews: true });
    assert.equal(item.price, price);
    assert.equal((await call('get_cart')).items.length, 0);
    console.log('Read-only search, detail, untouched cart passed');
    if (expected === 5) {
      const set = (quantity) => call('set_cart_quantity', { productId, quantity });
      assert.equal((await set(2)).total, Math.round(price * 200) / 100);
      assert.equal((await set(2)).items[0].quantity, 2);
      await page.getByRole('button', { name: 'Undo', exact: true }).click();
      assert.equal((await call('get_cart')).items.length, 0);
      await set(1);
      await page.reload();
      await check();
      assert.equal((await call('get_cart')).items[0].quantity, 1);
      await page.getByRole('button', { name: /increase quantity/i }).click();
      assert.equal((await call('get_cart')).items[0].quantity, 2);
      assert.equal((await call('remove_from_cart', { productId })).total, 0);
      assert.equal((await call('remove_from_cart', { productId })).items.length, 0);
      for (const query of ['Gaming Mouse', 'USB charger cable']) {
        const { products } = await call('search_products', { query });
        const { productId } = products.find((p) => p.title === query);
        await call('set_cart_quantity', { productId, quantity: 1 });
      }
      const summary = page.getByRole('region', { name: 'Order summary' });
      await summary.getByText('Original price (2 items)').waitFor();
      for (const text of ['$125.98', 'Product savings', '−$20.00']) {
        await summary.getByText(text, { exact: true }).waitFor();
      }
      assert.ok((await summary.locator('dd').last().innerText()).includes('$105.98'));
      await page.locator('footer a[href="/about"]').click();
      await page.waitForURL('**/about');
      await check();
      console.log(
        'Absolute quantity, repeat, undo, reload, manual edit, repeated removal and navigation passed',
      );
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
