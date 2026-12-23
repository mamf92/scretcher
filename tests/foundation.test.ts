import test from 'node:test';
import assert from 'node:assert/strict';
import { price, money } from '../src/lib/pricing';
import { trustedImage } from '../src/lib/images';
import {
  getAllProducts,
  getProductById,
} from '../src/components/features/products/services/product-service';

test('price never increases at a discount and uses USD demo formatting', () => {
  assert.equal(money(price({ price: 10, discountedPrice: 8.99 })), '$8.99');
  assert.equal(price({ price: 10, discountedPrice: 20 }), 10);
});
test('image origin is constrained', () => {
  assert.ok(trustedImage('https://plus.unsplash.com/a?w=500'));
  for (const bad of [
    'http://images.unsplash.com/a',
    'https://images.unsplash.com.other.org/a',
    '',
    'https://other.org/a',
  ])
    assert.equal(trustedImage(bad), false);
});
test('invalid product ids fail before fetching', async () => {
  await assert.rejects(getProductById('../bad'), { statusCode: 404 });
});
test('refuse invalid pagination and upstream errors', async (t) => {
  const stub = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      data: [],
      meta: {
        isFirstPage: true,
        isLastPage: false,
        currentPage: 1,
        previousPage: null,
        nextPage: 1,
        pageCount: 2,
        totalCount: 2,
      },
    }),
  );
  await assert.rejects(getAllProducts(), /pagination/);
  stub.mock.mockImplementation(async () => new Response('offline', { status: 503 }));
  await assert.rejects(getAllProducts(), { statusCode: 503 });
});
