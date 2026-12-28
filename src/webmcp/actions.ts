import { z } from 'zod';
import { getProductById } from '@/components/features/products/services/product-service';
import { price } from '@/lib/pricing';
import { MAX_QUANTITY, useCartStore } from '@/store/cartStore';
import type { CartItem } from '@/types/cart';
import { cartSummary } from './discovery';
import { tool } from './register';
import { asTool } from './edits';

export type CartChange = {
  before: CartItem[];
  after: CartItem[];
  message: string;
};

// Only undo the latest edit. Never overwrite subsequent human changes or checkout.
export function undoChange(change: CartChange) {
  if (useCartStore.getState().items !== change.after) return false;
  useCartStore.setState({ items: change.before });
  return true;
}

const target = z.strictObject({ productId: z.uuid() });
const setQuantity = target.extend({ quantity: z.int().min(0).max(MAX_QUANTITY) });

export function cartActions(announce: (change: CartChange) => void) {
  const pending = new Map<string, symbol>();

  async function set(
    { productId, quantity }: z.output<typeof setQuantity>,
    { signal }: { signal?: AbortSignal },
  ) {
    // A later request, even a no-op removal, supersedes an in-flight add.
    const token = Symbol();
    pending.set(productId, token);
    try {
      const initial = useCartStore.getState();
      const existing = initial.items.find((item) => item.id === productId);
      if ((existing?.quantity ?? 0) === quantity)
        return { ...cartSummary(), message: 'Cart unchanged.' };

      // Catch even a human add followed by removal while the product is loading.
      let edited = false;
      const unsubscribe = useCartStore.subscribe((state) => {
        if (state.items.find((item) => item.id === productId) !== existing) edited = true;
      });
      let product;
      try {
        product = quantity ? (await getProductById(productId)).data : existing;
      } finally {
        unsubscribe();
      }
      signal?.throwIfAborted();
      const current = useCartStore.getState();
      if (
        pending.get(productId) !== token ||
        initial.orderSummary !== current.orderSummary ||
        edited
      ) {
        return {
          ...cartSummary(),
          error: 'Cart changed during this request. Review it before retrying.',
        };
      }
      if (!product || (quantity && existing && price(product) !== price(existing))) {
        return {
          ...cartSummary(),
          error: 'Review the current product price before re-adding this item.',
        };
      }

      asTool(() =>
        existing ? current.updateQuantity(productId, quantity) : current.addItem(product, quantity),
      );
      const message = quantity
        ? 'Quantity set to ' + quantity + ' for ' + product.title + '.'
        : product.title + ' removed.';
      announce({ message, before: current.items, after: useCartStore.getState().items });
      return { ...cartSummary(), message };
    } finally {
      if (pending.get(productId) === token) pending.delete(productId);
    }
  }

  return [
    tool(
      'set_cart_quantity',
      'Set the absolute quantity of one demo product. Zero removes it. Leaves checkout for the shopper.',
      setQuantity,
      false,
      set,
    ),
    tool(
      'remove_from_cart',
      'Remove one product from the demo cart. Repeated removal is safe.',
      target,
      false,
      ({ productId }, execution) => set({ productId, quantity: 0 }, execution),
    ),
  ];
}
