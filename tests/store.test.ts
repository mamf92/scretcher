import test from 'node:test';
import assert from 'node:assert/strict';
import { cartTotal, useCartStore } from '@/store/cartStore';

const sample = {
  id: '109566af-c5c2-4f87-86cb-76f36fb8d378',
  title: 'Soap',
  price: 0.5,
  discountedPrice: 0.1,
  tags: ['care'],
  image: { url: '', alt: '' },
  description: '',
  rating: 5,
  reviews: [],
};

test('store enforces whole quantities, precise totals and snapshot-once checkout', () => {
  const read = useCartStore.getState;
  read().addItem(sample, 3);
  assert.equal(cartTotal(read().items), 0.3);
  for (const quantity of [NaN, -1, 100, 2.1]) read().updateQuantity(sample.id, quantity);
  read().addItem(sample, 97);
  assert.equal(read().items[0].quantity, 3);
  assert.ok(read().checkout());
  assert.deepEqual(read().items, []);
  assert.equal(read().checkout(), false);
  assert.equal(read().orderSummary[0].quantity, 3);
});

test('storage restore discards invalid and duplicate lines and keeps actions intact', () => {
  const { merge } = useCartStore.persist.getOptions();
  const restored = merge!(
    {
      items: [{ ...sample, quantity: 1 }, { ...sample, quantity: 3 }, { quantity: -1 }],
      orderSummary: [null],
      checkout: false,
    },
    useCartStore.getState(),
  );
  assert.deepEqual(restored.items, [{ ...sample, quantity: 3 }]);
  assert.deepEqual(restored.orderSummary, []);
  assert.equal(typeof restored.checkout, 'function');
});
