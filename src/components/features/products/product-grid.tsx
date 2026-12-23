import React from 'react';
import { Product } from '@/types/product';
import { Thumbnail } from '@/components/features/products/thumbnail';

interface ProductGridProps {
  products: Product[];
  className?: string;
}

export default function ProductGrid({ products, className }: ProductGridProps) {
  return (
    <div
      className={`grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 ${className ?? ''}`}
    >
      {products.map((product) => (
        <Thumbnail key={product.id} product={product} />
      ))}
    </div>
  );
}
