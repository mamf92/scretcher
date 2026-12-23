import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const baseURL = process.env.SHOP_URL ?? 'http://localhost:3000';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage({
  baseURL,
  ignoreHTTPSErrors: process.env.TEST_PROXY_CA === '1',
});
page.setDefaultTimeout(15000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const product = '/products/109566af-c5c2-4f87-86cb-76f36fb8d378';
const require = createRequire(import.meta.url);
try {
  for (const route of [
    '/',
    '/categories',
    '/categories/fashion',
    product,
    '/cart',
    '/checkout',
    '/checkout/success',
    '/about',
    '/contact',
  ]) {
    const res = await page.goto(route, { waitUntil: 'domcontentloaded' });
    assert.equal(res.status(), 200, route);
    await page.locator('main h1').first().waitFor();
    assert.ok(await page.title());
    assert.ok(await page.locator('link[rel=canonical]').getAttribute('href'));
    if (route.startsWith('/checkout') || route === '/cart')
      assert.match(await page.locator('meta[name=robots]').getAttribute('content'), /noindex/);
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    const issues = await page.evaluate(async () =>
      (
        await window.axe.run({
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
        })
      ).violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary])]),
    );
    console.log(route, await page.title(), JSON.stringify(issues));
    if (issues.length) errors.push([route, issues]);
  }
  for (const path of ['/categories/nonexistent-tag', '/products/invalid-id']) {
    assert.equal((await page.request.get(path)).status(), 404, path);
  }
  await page.goto('/');
  await page.keyboard.press('Tab');
  assert.match(await page.evaluate(() => document.activeElement.textContent), /Skip/i);
  await page.keyboard.press('Enter');
  const query = page.locator('main [name=q]');
  await query.fill('Vanilla Perfume');
  await query.press('Enter');
  await page.waitForURL(/q=Vanilla/);
  const tile = page.locator('main a[href^="/products/"]');
  assert.equal(await tile.count(), 1);
  await tile.first().click();
  await page.waitForURL('**/products/*');
  await page
    .locator('main img')
    .first()
    .evaluate((img) => img.decode());
  assert.ok(
    (
      await page
        .locator('main img')
        .first()
        .evaluate((img) => img.currentSrc)
    ).includes('unsplash.com'),
  );
  await page
    .getByRole('button', { name: /add to (cart|bag)/i })
    .first()
    .click();
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem('cart-storage'))?.state.items.length === 1,
  );
  await page.goto('/cart');
  const increase = page.getByRole('button', { name: /increase quantity/i });
  await increase.click();
  await page.reload();
  await increase.waitFor();
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('cart-storage')).state.items[0].quantity,
    ),
    2,
  );
  await page.locator('main a[href="/checkout"]').click();
  await page.getByRole('button', { name: /place demo order/i }).click();
  await page.waitForURL('**/checkout/success');
  await page.reload();
  await page.getByText('Demo order confirmed').waitFor();
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('cart-storage')).state);
  assert.equal(state.items.length, 0);
  assert.equal(state.orderSummary[0].quantity, 2);
  assert.deepEqual(errors, []);
  console.log(
    'Passed default browser, accessibility scans, keyboard, search, cart, reload and demo order.',
  );
} finally {
  await browser.close();
}
