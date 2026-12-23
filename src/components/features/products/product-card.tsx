'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, Check } from 'lucide-react';
import { MAX_QUANTITY, useCartHydrated, useCartStore } from '@/store/cartStore';
import type { Product } from '@/types/product';
import { Price, Discount, Rating } from '@/components/ui/product-info';
import SafeImage from '@/components/SafeImage';
import { Quantity } from '@/components/ui/quantity';

export function ProductCard({ product }: { product: Product }) {
  const ready = useCartHydrated();
  const count = useCartStore((s) => s.items.find((i) => i.id === product.id)?.quantity ?? 0);
  const inCart = ready ? count : 0;
  const remaining = MAX_QUANTITY - inCart;
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const desired = Math.min(quantity, Math.max(remaining, 1));
  function add() {
    useCartStore.getState().addItem(product, desired);
    setAdded(true);
    setQuantity(1);
  }
  return (
    <article className="grid items-center gap-7 md:grid-cols-2 md:gap-10 lg:gap-20">
      <div className="bg-surface relative aspect-square overflow-hidden rounded-sm">
        <SafeImage
          src={product.image.url}
          alt={product.image.alt || product.title}
          fill
          preload
          className="object-cover"
          sizes="(min-width: 1440px) 600px, (min-width:768px) 45vw, 90vw"
        />
        <Discount product={product} />
      </div>
      <div className="max-w-lg">
        <div className="eyebrow text-muted mb-4 flex flex-wrap gap-4">
          {product.tags.map((tag) => (
            <Link
              key={tag}
              href={'/categories/' + encodeURIComponent(tag)}
              className="underline-offset-4 hover:underline"
            >
              {tag}
            </Link>
          ))}
        </div>
        <h1 className="page-title">{product.title}</h1>
        {product.reviews.length > 0 && (
          <a href="#reviews" className="mt-2 inline-flex min-h-11 items-center gap-2">
            <Rating rating={product.rating} />
            <span className="text-link text-sm">
              {product.reviews.length} {product.reviews.length === 1 ? 'review' : 'reviews'}
            </span>
          </a>
        )}
        <p className="my-5 text-2xl">
          <Price product={product} />
        </p>
        <p className="text-muted text-base/7">{product.description}</p>
        <div className="border-line mt-8 flex flex-wrap items-center gap-3 border-t pt-7">
          {remaining > 0 && (
            <Quantity
              label={product.title}
              value={desired}
              onChange={setQuantity}
              max={remaining}
            />
          )}
          <button
            type="button"
            onClick={add}
            disabled={!ready || remaining <= 0}
            className="button min-w-40 flex-1 px-3"
          >
            <ShoppingBag size={18} aria-hidden />
            {remaining <= 0 ? 'Cart limit reached' : 'Add to cart'}
          </button>
        </div>
        <div role="status" className="mt-3 flex min-h-11 flex-wrap items-center gap-x-5 text-sm">
          {inCart > 0 && (
            <>
              <span className="inline-flex items-center gap-2">
                {added && <Check size={17} aria-hidden />}
                {inCart} in your cart
              </span>
              <Link className="text-link inline-flex min-h-11 items-center" href="/cart">
                View cart
              </Link>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
