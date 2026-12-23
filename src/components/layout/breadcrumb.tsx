'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Product } from '@/types/product';

const labels: Record<string, string> = {
  about: 'About',
  cart: 'Cart',
  categories: 'Categories',
  checkout: 'Checkout',
  contact: 'Contact',
  success: 'Order summary',
};

export default function Breadcrumb({ product }: { product?: Product }) {
  const path = usePathname();
  const [section, slug] = path.split('/').slice(1);
  if (!product && !Object.hasOwn(labels, section)) return null;
  const parts = [{ href: '/', label: 'Home' }];
  if (product) {
    parts.push({ href: '/categories', label: 'Categories' });
    const tag = product.tags[0];
    if (tag)
      parts.push({ href: '/categories/' + encodeURIComponent(tag.toLowerCase()), label: tag });
    parts.push({ href: path, label: product.title });
  } else {
    parts.push({ href: '/' + section, label: labels[section] });
    if (slug) {
      let label = slug;
      try {
        label = decodeURIComponent(slug);
      } catch {
        /* Keep malformed routes readable. */
      }
      parts.push({ href: path, label: slug === 'success' ? labels.success : label });
    }
  }
  return (
    <nav aria-label="Breadcrumb" className="shell pt-5">
      <ol className="text-muted flex flex-wrap items-center gap-x-2 text-sm">
        {parts.map(({ href, label }, index) => (
          <li key={href} className="flex min-h-7 min-w-0 items-center gap-2">
            {index > 0 && <ChevronRight size={14} aria-hidden className="shrink-0" />}
            {index === parts.length - 1 ? (
              <span className="text-foreground first-letter:uppercase" aria-current="page">
                {label}
              </span>
            ) : (
              <Link className="first-letter:uppercase hover:underline" href={href}>
                {label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
