import { selectProducts, sorts, type CatalogFilters } from '@/lib/catalog';
import { getAllProducts } from '../services/product-service';
import type { Product } from '@/types/product';
import ProductGrid from '../product-grid';
import SearchForm from './search-form';
import Link from 'next/link';

export type SearchParams = Record<string, string | string[] | undefined>;
const text = (value?: string | string[]) => (typeof value === 'string' ? value.trim() : '');
function number(value?: string | string[]) {
  const input = text(value);
  const n = Number(input);
  return input && Number.isFinite(n) && n >= 0 ? n : undefined;
}

export default async function SearchSection({
  params,
  products,
  category,
}: {
  params: SearchParams;
  products?: Product[];
  category?: string;
}) {
  const all = products ?? (await getAllProducts()).data;
  const tags = [...new Set(all.flatMap((p) => p.tags))].sort();
  const filter = text(params.filter).toLowerCase();
  const criteria: CatalogFilters = {
    query: text(params.q).slice(0, 120),
    category: category ?? (tags.includes(filter) ? filter : ''),
    sort:
      sorts.find((sort) => sort === text(params.sort)) ??
      (params.sortField === 'rating'
        ? 'rating'
        : ['price', 'discountedPrice'].includes(text(params.sortField))
          ? 'price-asc'
          : 'title'),
    minPrice: number(params.minPrice),
    maxPrice: number(params.maxPrice),
    minRating: number(params.minRating),
  };
  const results = selectProducts(all, criteria);
  const reset = category ? '/categories/' + encodeURIComponent(category) : '/#shop';
  const active = !!(
    criteria.query ||
    (!category && criteria.category) ||
    criteria.sort !== 'title' ||
    criteria.minPrice !== undefined ||
    criteria.maxPrice !== undefined ||
    criteria.minRating !== undefined
  );
  return (
    <section aria-label="Products">
      <div className="mb-5 flex flex-wrap items-center gap-x-4">
        {!category && (
          <h2 className="section-title">{criteria.query ? 'Search results' : 'All products'}</h2>
        )}
        <p role="status" className="text-muted">
          {results.length} {results.length === 1 ? 'item' : 'items'}
        </p>
        {active && (
          <Link
            href={reset}
            className="text-link ml-auto inline-flex min-h-11 items-center text-sm"
          >
            Clear filters
          </Link>
        )}
      </div>
      <SearchForm
        key={JSON.stringify(criteria)}
        filters={criteria}
        category={category}
        tags={tags}
      />
      {results.length ? (
        <ProductGrid products={results} />
      ) : (
        <div className="bg-surface px-4 py-16 text-center">
          <p className="section-title">No products found</p>
          <p className="text-muted mt-3 mb-6">Try another search or remove a filter.</p>
          <Link className="button" href="/#shop">
            View all products
          </Link>
        </div>
      )}
    </section>
  );
}
