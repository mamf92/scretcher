'use client';

import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Quantity } from '@/components/ui/quantity';
import { MAX_QUANTITY, useCartHydrated, useCartStore } from '@/store/cartStore';
import type { CartItem } from '@/types/cart';
import { OrderLayout, OrderLine, OrderSummary } from './order';

export function ShoppingCart({ mode }: { mode: 'cart' | 'checkout' }) {
  const editing = mode === 'cart';
  const router = useRouter();
  const hydrated = useCartHydrated();
  const items = useCartStore((s) => s.items);
  const [removed, setRemoved] = useState<CartItem>();
  const [pending, setPending] = useState(false);
  const undoButton = useRef<HTMLButtonElement>(null);
  const restoredButton = useRef<HTMLButtonElement>(null);

  if (!hydrated || pending) {
    return (
      <p className="text-muted mt-8" role="status">
        {pending ? 'Opening your demo order…' : 'Loading your cart…'}
      </p>
    );
  }

  function remove(item: CartItem) {
    setRemoved(item);
    useCartStore.getState().removeItem(item.id);
    requestAnimationFrame(() => undoButton.current?.focus());
  }

  function restore(item: CartItem) {
    const state = useCartStore.getState();
    if (!state.items.some((line) => line.id === item.id)) state.addItem(item, item.quantity);
    requestAnimationFrame(() => {
      restoredButton.current?.focus();
      setRemoved(undefined);
    });
  }

  function placeOrder() {
    // Only place the order the customer actually reviewed.
    const current = useCartStore.getState();
    if (items !== current.items || !current.checkout()) return;
    setPending(true);
    router.push('/checkout/success');
  }

  return (
    <>
      {!editing && items.length > 0 && (
        <p className="text-muted mt-3">Review your items before placing your demo order.</p>
      )}
      <div role="status">
        {removed && !items.some((item) => item.id === removed.id) && (
          <div className="bg-surface mt-5 flex items-center justify-between gap-4 rounded-sm px-4 py-2 text-sm">
            <p className="wrap-anywhere">{removed.title} removed.</p>
            <button
              type="button"
              className="text-link min-h-11"
              ref={undoButton}
              onClick={() => restore(removed)}
            >
              Undo
            </button>
          </div>
        )}
      </div>
      {items.length === 0 ? (
        <div className="border-line mt-7 flex flex-col items-center gap-4 border-t py-14 text-center">
          <ShoppingBag size={38} strokeWidth={1.3} aria-hidden="true" />
          <h2 className="section-title">Your cart is empty</h2>
          <p className="text-muted">Add an item to start your demo order.</p>
          <Link href="/#shop" className="button mt-3">
            Continue shopping <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <OrderLayout>
          <section className="min-w-0">
            <h2 className="eyebrow border-line border-b pb-3">
              {editing ? 'Cart items' : 'Review items'}
            </h2>
            <ul>
              {items.map((item) => (
                <OrderLine item={item} key={item.id}>
                  {editing && (
                    <div className="flex items-center gap-1">
                      <Quantity
                        label={item.title}
                        min={1}
                        max={MAX_QUANTITY}
                        value={item.quantity}
                        onChange={(quantity) =>
                          useCartStore.getState().updateQuantity(item.id, quantity)
                        }
                      />
                      <button
                        type="button"
                        aria-label={`Remove ${item.title}`}
                        ref={item.id === removed?.id ? restoredButton : null}
                        className="icon-button text-muted hover:text-danger"
                        onClick={() => remove(item)}
                      >
                        <Trash2 aria-hidden="true" size={18} />
                      </button>
                    </div>
                  )}
                </OrderLine>
              ))}
            </ul>
          </section>
          <OrderSummary items={items}>
            <p className="text-muted text-left text-sm leading-relaxed">
              This is a demo shop. No payment will be taken and nothing will ship.
            </p>
            {editing ? (
              <>
                <Link href="/checkout" className="button">
                  Checkout <ArrowRight aria-hidden="true" size={18} />
                </Link>
                <Link href="/#shop" className="text-link self-center">
                  Continue shopping
                </Link>
              </>
            ) : (
              <>
                <button type="button" className="button" onClick={placeOrder}>
                  Place demo order <ArrowRight aria-hidden="true" size={18} />
                </button>
                <Link href="/cart" className="text-link self-center">
                  Edit cart
                </Link>
              </>
            )}
          </OrderSummary>
        </OrderLayout>
      )}
    </>
  );
}
