import CategoryTiles from '@/components/features/categories/category-tiles';
import { getCategoryList } from '@/components/features/categories/category-metadata';
import Link from 'next/link';

export default async function CategoriesPage() {
  const categories = await getCategoryList();
  return (
    <main id="main" tabIndex={-1} className="shell page">
      <h1 className="page-title mb-8">Shop by category</h1>
      <CategoryTiles />
      <h2 className="section-title mt-14 mb-6">All categories</h2>
      <div className="flex flex-wrap gap-3">
        {categories.map(({ slug, name }) => (
          <Link
            prefetch={false}
            key={slug}
            href={'/categories/' + encodeURIComponent(slug)}
            className="button button-outline border-line"
          >
            {name}
          </Link>
        ))}
      </div>
    </main>
  );
}
