'use client';

import { CircleCheck } from 'lucide-react';
import Link from 'next/link';
import { useCartHydrated, useCartStore } from '@/store/cartStore';
import { OrderLayout, OrderLine, OrderSummary } from '../cart/order';

export function SuccessOverview() {
  const hydrated = useCartHydrated();
  const items = useCartStore((state) => state.orderSummary);
  if (!hydrated) return <p role="status">Loading order summary…</p>;
  if (!items.length) {
    return (
      <>
        <h1 className="page-title">No demo order yet</h1>
        <p className="text-muted mt-3">Your latest order will appear here after checkout.</p>
        <Link href="/#shop" className="button mt-6">
          Continue shopping
        </Link>
      </>
    );
  }

  return (
    <>
      <p className="eyebrow mb-4 flex items-center gap-2">
        <CircleCheck size={20} aria-hidden="true" /> Checkout complete
      </p>
      <h1 className="page-title">Demo order confirmed</h1>
      <p className="text-muted mt-3">No payment was taken and nothing will be shipped.</p>
      <OrderLayout>
        <section>
          <h2 className="eyebrow border-line border-b pb-3">Your latest demo order</h2>
          <ul>
            {items.map((item) => (
              <OrderLine key={item.id} item={item} />
            ))}
          </ul>
        </section>
        <OrderSummary items={items}>
          <Link href="/#shop" className="button">
            Continue shopping
          </Link>
        </OrderSummary>
      </OrderLayout>
    </>
  );
}
