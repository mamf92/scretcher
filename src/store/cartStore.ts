import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { z } from 'zod';
import { productSchema } from '@/lib/noroff/product';
import { price } from '@/lib/pricing';
import type { CartItem, CartStore } from '../types/cart';

export const MAX_QUANTITY = 99;

function validQuantity(quantity: number) {
  return Number.isSafeInteger(quantity) && quantity > 0 && quantity <= MAX_QUANTITY;
}

export function cartTotal(items: CartItem[]) {
  return items.reduce((sum, item) => sum + Math.round(price(item) * 100) * item.quantity, 0) / 100;
}

// Treat old or manually edited local storage as data, never as store actions.
const lineSchema = productSchema.extend({ quantity: z.int().min(1).max(MAX_QUANTITY) });
function restoreLines(input: unknown): CartItem[] {
  const lines = new Map<string, CartItem>();
  if (Array.isArray(input))
    for (const value of input) {
      const line = lineSchema.safeParse(value);
      if (line.success) lines.set(line.data.id, line.data);
    }
  return Array.from(lines.values());
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      orderSummary: [],
      addItem: (product, quantity = 1) => {
        if (!validQuantity(quantity)) return;
        const { items, updateQuantity } = get();
        const existing = items.find((item) => item.id === product.id);
        if (existing) updateQuantity(product.id, existing.quantity + quantity);
        else set({ items: [...items, { ...product, quantity }] });
      },
      removeItem: (id) => set(({ items }) => ({ items: items.filter((item) => item.id !== id) })),
      updateQuantity: (id, quantity) => {
        if (quantity === 0) return get().removeItem(id);
        if (!validQuantity(quantity)) return;
        set(({ items }) => ({
          items: items.map((item) => (item.id === id ? { ...item, quantity } : item)),
        }));
      },
      clearCart: () => set({ items: [] }),
      checkout: () => {
        const { items } = get();
        if (!items.length) return false;
        set({ orderSummary: items, items: [] });
        return true;
      },
    }),
    {
      name: 'cart-storage',
      partialize: ({ items, orderSummary }) => ({ items, orderSummary }),
      storage: createJSONStorage(() => ({
        getItem(key) {
          try {
            return window.localStorage.getItem(key);
          } catch {
            return null;
          }
        },
        setItem(key, value) {
          try {
            window.localStorage.setItem(key, value);
          } catch {
            /* Keep the in-memory cart usable if storage is full or disabled. */
          }
        },
        removeItem(key) {
          try {
            window.localStorage.removeItem(key);
          } catch {
            /* Storage can be disabled in privacy mode. */
          }
        },
      })),
      merge: (data, current) => {
        const state = data as Partial<CartStore> | undefined;
        return {
          ...current,
          items: restoreLines(state?.items),
          orderSummary: restoreLines(state?.orderSummary),
        };
      },
    },
  ),
);

// localStorage hydration is synchronous. Hide stored data on the initial SSR render.
const subscribe = () => () => {};
export function useCartHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
