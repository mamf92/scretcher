import { Star } from 'lucide-react';
import { money, price } from '@/lib/pricing';
import type { Product } from '@/types/product';

export function Price({ product }: { product: Product }) {
  const current = price(product);
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 font-medium tabular-nums">
      {current < product.price && <span className="sr-only">Sale price </span>}
      {money(current)}
      {current < product.price && (
        <span className="text-muted text-[.85em] font-normal">
          <span className="sr-only">Original price </span>
          <s>{money(product.price)}</s>
        </span>
      )}
    </span>
  );
}

export function Discount({ product }: { product: Product }) {
  const saved = product.price - price(product);
  if (saved <= 0) return null;
  return (
    <span className="badge absolute top-3 left-3">
      {Math.round((saved / product.price) * 100)}% off
    </span>
  );
}

export function Rating({ rating }: { rating: number }) {
  return rating > 0 ? (
    <span className="inline-flex items-center gap-1 text-sm font-medium">
      <Star className="fill-accent" size={15} aria-hidden />
      {rating}
      <span className="sr-only"> out of 5 stars</span>
    </span>
  ) : null;
}
