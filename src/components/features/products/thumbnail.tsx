import type { Product } from '@/types/product';
import SafeImage from '@/components/SafeImage';
import { Discount, Price, Rating } from '@/components/ui/product-info';
import Link from 'next/link';

export function Thumbnail({ product }: { product: Product }) {
  return (
    <Link prefetch={false} href={'/products/' + product.id} className="group flex min-w-0 flex-col">
      <div className="bg-surface relative aspect-square overflow-hidden rounded-sm">
        <SafeImage
          src={product.image.url}
          alt={product.image.alt || ''}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(min-width:1440px) 305px, (min-width:1024px) 22vw, (min-width:768px) 30vw, 45vw"
        />
        <Discount product={product} />
      </div>
      <div className="text-muted mt-3 flex min-h-6 flex-wrap items-center justify-between gap-x-2">
        <span className="eyebrow text-[.67rem]">{product.tags[0]}</span>
        <Rating rating={product.rating} />
      </div>
      <p className="mt-1 mb-2 flex-1 text-base leading-tight font-semibold underline-offset-4 group-hover:underline sm:text-lg">
        {product.title}
      </p>
      <Price product={product} />
    </Link>
  );
}
