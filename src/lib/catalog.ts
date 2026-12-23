import type { Product } from '@/types/product';
import { price } from './pricing';

export const sorts = ['title', 'price-asc', 'price-desc', 'rating', 'discount'] as const;
export type CatalogFilters = {
  query?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sort?: (typeof sorts)[number];
};

function discount(product: Product) {
  return product.price > 0 ? 1 - price(product) / product.price : 0;
}

// Shared by the rendered grid and search_products. Never reorder the source array.
export function selectProducts(products: Product[], filters: CatalogFilters = {}) {
  const query = filters.query?.trim().toLowerCase();
  const category = filters.category?.trim().toLowerCase();
  return products
    .filter((product) => {
      const tags = product.tags.map((tag) => tag.toLowerCase());
      if (category && category !== 'all' && !tags.includes(category)) return false;
      if (
        query &&
        ![product.title, product.description, ...tags].some((field) =>
          field.toLowerCase().includes(query),
        )
      )
        return false;
      return (
        price(product) >= (filters.minPrice ?? 0) &&
        price(product) <= (filters.maxPrice ?? Infinity) &&
        product.rating >= (filters.minRating ?? 0)
      );
    })
    .sort((a, b) => {
      const byTitle = a.title.localeCompare(b.title, 'en') || a.id.localeCompare(b.id);
      switch (filters.sort) {
        case 'price-asc':
          return price(a) - price(b) || byTitle;
        case 'price-desc':
          return price(b) - price(a) || byTitle;
        case 'rating':
          return b.rating - a.rating || byTitle;
        case 'discount':
          return discount(b) - discount(a) || byTitle;
        default:
          return byTitle;
      }
    });
}
