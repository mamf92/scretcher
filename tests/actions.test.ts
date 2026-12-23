import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import { cartActions, undoChange, type CartChange } from '@/webmcp/actions';
import { useCartStore } from '@/store/cartStore';

const product = {
  id: '109566af-c5c2-4f87-86cb-76f36fb8d378',
  title: 'Everyday Soap',
  price: 20,
  discountedPrice: 5,
  tags: ['care'],
  image: { url: '', alt: '' },
  description: 'Fresh',
  rating: 5,
  reviews: [],
};
const productId = product.id;
const changes: CartChange[] = [];
const [set, remove] = cartActions((change) => changes.push(change));
const read = useCartStore.getState;
const request = (quantity: number, signal?: AbortSignal) =>
  set.execute({ productId, quantity }, { signal }).then(JSON.parse);
const respond = () => Response.json({ data: product });

beforeEach(() => {
  useCartStore.setState({ items: [], orderSummary: [] });
  changes.length = 0;
});

test('absolute cart edits, removal alias and undo are idempotent', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => respond());
  assert.deepEqual(
    cartActions(() => {}).map((t) => t.name),
    ['set_cart_quantity', 'remove_from_cart'],
  );
  assert.equal(set.annotations.readOnlyHint, false);
  assert.equal((await request(2)).total, 10);
  assert.equal((await request(2)).total, 10);
  assert.equal(changes.length, 1);
  assert.equal((await request(99)).total, 495);
  assert.equal(read().items.length, 1);
  await remove.execute({ productId });
  assert.equal(read().items.length, 0);
  await remove.execute({ productId });
  assert.equal(changes.length, 3);
  assert.ok(undoChange(changes[2]));
  assert.equal(read().items[0].quantity, 99);
  assert.equal(undoChange(changes[2]), false);
  assert.equal((await request(0)).total, 0);
});

test('strict validation rejects attempts to set price, bypass bounds or submit an order', async (t) => {
  const network = t.mock.method(globalThis, 'fetch', async () => respond());
  const before = read();
  for (const quantity of [100, -1, 0.5, NaN, Infinity, null, '2', false]) {
    assert.match(await set.execute({ productId, quantity }), /Invalid/);
  }
  for (const extra of [{ price: 1 }, { checkout: true }, { total: 0 }, { productId: 'bad' }]) {
    assert.match(await set.execute({ productId, quantity: 1, ...extra }), /Invalid/);
  }
  assert.match(await remove.execute({ productId, quantity: 2 }), /Invalid/);
  assert.equal(network.mock.callCount(), 0);
  assert.equal(read(), before);
});

test('latest same-product request wins across delayed catalogue responses and removals', async (t) => {
  const network = t.mock.method(globalThis, 'fetch', async () => respond());
  const slow = Promise.withResolvers<Response>();
  network.mock.mockImplementationOnce(() => slow.promise);
  const first = request(2);
  await request(3);
  slow.resolve(respond());
  assert.ok((await first).error);
  assert.equal(read().items.length, 1);
  assert.equal(read().items[0].quantity, 3);
  assert.equal(changes.length, 1);
  await request(0);
  const pending = request(1);
  await remove.execute({ productId });
  assert.ok((await pending).error);
  assert.equal(read().items.length, 0);
});

test('agent edits never override concurrent human changes or restore a completed order', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => respond());
  await request(1);
  const inFlight = request(3);
  read().updateQuantity(productId, 2);
  assert.ok((await inFlight).error);
  assert.equal(read().items[0].quantity, 2);
  assert.equal(undoChange(changes[0]), false);
  const another = request(4);
  read().checkout();
  assert.ok((await another).error);
  assert.deepEqual(read().items, []);
  assert.equal(read().orderSummary[0].quantity, 2);
});

test('stale and missing products, cancellations and failed fetches leave cart untouched', async (t) => {
  const network = t.mock.method(globalThis, 'fetch', async () => respond());
  network.mock.mockImplementationOnce(async () => Response.json({}, { status: 404 }));
  const before = read();
  assert.match((await request(1)).error, /not found/);
  network.mock.mockImplementationOnce(async () => {
    throw Error('network');
  });
  assert.match((await request(1)).error, /unavailable/);
  const controller = new AbortController();
  const pending = request(2, controller.signal);
  controller.abort();
  assert.match((await pending).error, /cancelled/);
  assert.equal(read(), before);
  read().addItem({ ...product, discountedPrice: 3 });
  const stale = read();
  assert.match((await request(2)).error, /price/);
  assert.equal(read(), stale);
  assert.equal(changes.length, 0);
});

test('manual add and removal invalidate an in-flight assistant edit', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => respond());
  const pending = request(2);
  read().addItem(product);
  read().removeItem(productId);
  assert.ok((await pending).error);
  assert.deepEqual(read().items, []);
});
