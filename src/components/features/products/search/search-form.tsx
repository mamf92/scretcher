'use client';
import { SlidersHorizontal, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition, type FormEvent } from 'react';
import type { CatalogFilters } from '@/lib/catalog';

type Props = { filters: CatalogFilters; category?: string; tags: string[] };

export default function SearchForm({ filters, category, tags }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const url = category ? '/categories/' + encodeURIComponent(category) : '/';
  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === 'string' && value.trim()) query.set(name, value.trim());
    }
    start(() =>
      router.push(url + '?' + query.toString() + (category ? '' : '#shop'), { scroll: false }),
    );
  }
  return (
    <form
      aria-label="Collection"
      role="search"
      method="get"
      action={url}
      onSubmit={apply}
      className="mb-7"
    >
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative w-full md:min-w-48 md:flex-1">
          <Search
            size={18}
            aria-hidden
            className="text-muted absolute top-1/2 left-3 -translate-y-1/2"
          />
          <input
            className="field pl-10"
            type="search"
            name="q"
            placeholder="Search this collection"
            aria-label="Search this collection"
            defaultValue={filters.query}
            maxLength={120}
          />
        </label>
        {!category && (
          <select
            className="field w-0 flex-1 md:w-44 md:flex-none"
            name="filter"
            defaultValue={filters.category}
            aria-label="Category"
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
          >
            <option value="">All categories</option>
            {tags.map((tag) => (
              <option value={tag} key={tag}>
                {tag[0]?.toUpperCase() + tag.slice(1)}
              </option>
            ))}
          </select>
        )}
        <select
          name="sort"
          aria-label="Sort by"
          className="field w-0 flex-1 md:w-48 md:flex-none"
          defaultValue={filters.sort}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
        >
          <option value="title">Name A–Z</option>
          <option value="price-asc">Price low to high</option>
          <option value="price-desc">Price high to low</option>
          <option value="rating">Highest rating</option>
          <option value="discount">Biggest discount</option>
        </select>
        <button type="submit" className="button w-full sm:w-auto" disabled={pending}>
          {pending ? 'Searching…' : 'Search'}
        </button>
      </div>
      <details
        open={
          filters.minPrice !== undefined ||
          filters.maxPrice !== undefined ||
          filters.minRating !== undefined
        }
      >
        <summary className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-medium">
          <SlidersHorizontal size={16} aria-hidden />
          Price &amp; rating
        </summary>
        <div className="bg-surface grid items-end gap-4 rounded-sm p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <label>
            Minimum price ($)
            <input
              className="field mt-1"
              name="minPrice"
              type="number"
              min="0"
              step=".01"
              defaultValue={filters.minPrice}
            />
          </label>
          <label>
            Maximum price ($)
            <input
              className="field mt-1"
              name="maxPrice"
              type="number"
              min="0"
              step=".01"
              defaultValue={filters.maxPrice}
            />
          </label>
          <label>
            Minimum rating (0–5)
            <input
              className="field mt-1"
              name="minRating"
              type="number"
              min="0"
              max="5"
              step=".1"
              defaultValue={filters.minRating}
            />
          </label>
          <button type="submit" disabled={pending} className="button button-outline">
            Apply filters
          </button>
        </div>
      </details>
    </form>
  );
}
