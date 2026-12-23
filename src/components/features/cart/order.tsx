import type { ReactNode } from 'react';
import Link from 'next/link';
import SafeImage from '@/components/SafeImage';
import { money, price } from '@/lib/pricing';
import { cartTotal } from '@/store/cartStore';
import type { CartItem } from '@/types/cart';

export function OrderLine({ item, children }: { item: CartItem; children?: ReactNode }) {
  const unit = price(item);
  return (
    <li className="border-line grid grid-cols-[4.25rem_minmax(0,1fr)] items-start gap-x-4 gap-y-3 border-b py-5 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:gap-x-6 sm:py-6">
      <Link
        href={`/products/${item.id}`}
        className="group col-span-2 grid grid-cols-subgrid items-center"
      >
        <SafeImage
          src={item.image.url}
          alt=""
          width={96}
          height={112}
          className="bg-surface aspect-[6/7] w-full rounded-sm object-cover"
        />
        <div>
          <h3 className="text-lg leading-snug font-medium wrap-anywhere underline-offset-4 group-hover:underline">
            {item.title}
          </h3>
          <p className="text-muted mt-1 text-sm">
            {unit < item.price && (
              <s className="mr-2">
                <span className="sr-only">Original price </span>
                {money(item.price)}
              </s>
            )}
            {money(unit)} each
          </p>
        </div>
      </Link>
      <div className="col-span-2 flex flex-wrap items-center justify-between gap-3 sm:col-span-1 sm:justify-end sm:self-center">
        {children || <span className="text-muted text-sm">Qty {item.quantity}</span>}
        <span className="min-w-22 text-right font-medium tabular-nums">
          <span className="sr-only">Line total </span>
          {money(cartTotal([item]))}
        </span>
      </div>
    </li>
  );
}

export function OrderSummary({ items, children }: { items: CartItem[]; children: ReactNode }) {
  const count = items.reduce((n, item) => n + item.quantity, 0);
  const total = cartTotal(items);
  const fullPrice = items.reduce(
    (sum, item) => sum + Math.round(item.price * 100) * item.quantity,
    0,
  );
  const savings = fullPrice - Math.round(total * 100);
  return (
    <section aria-label="Order summary" className="bg-surface min-w-0 rounded-sm p-5 sm:p-7">
      <h2 className="font-heading text-3xl">Order summary</h2>
      <dl className="mt-6 space-y-3 text-sm tabular-nums">
        <div className="flex flex-wrap justify-between gap-2">
          <dt>
            Original price ({count} {count === 1 ? 'item' : 'items'})
          </dt>
          <dd>{money(fullPrice / 100)}</dd>
        </div>
        {savings > 0 && (
          <div className="flex justify-between gap-2">
            <dt>Product savings</dt>
            <dd>−{money(savings / 100)}</dd>
          </div>
        )}
        <div className="border-line mt-5 flex flex-wrap justify-between gap-2 border-t pt-5 text-lg font-medium">
          <dt>
            Total <span className="text-muted text-xs">USD</span>
          </dt>
          <dd aria-live="polite" aria-atomic="true">
            <span className="sr-only">Total </span>
            {money(total)}
          </dd>
        </div>
      </dl>
      <div className="mt-6 flex flex-col items-stretch gap-4 text-center">{children}</div>
    </section>
  );
}

export function OrderLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_23rem] xl:gap-16">
      {children}
    </div>
  );
}
