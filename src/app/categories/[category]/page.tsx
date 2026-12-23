import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getCategoryDetails } from '@/components/features/categories/category-metadata';
import SearchSection, {
  type SearchParams,
} from '@/components/features/products/search/search-section';
import { getAllProducts } from '@/components/features/products/services/product-service';

type Props = { params: Promise<{ category: string }>; searchParams: Promise<SearchParams> };

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  const slug = decodeURIComponent(category);
  const { data } = await getAllProducts();
  if (!data.some((p) => p.tags.includes(slug))) notFound();
  return (
    <main id="main" tabIndex={-1} className="shell page">
      <h1 className="page-title mb-8">{getCategoryDetails(slug).name}</h1>
      <SearchSection params={await searchParams} products={data} category={slug} />
      <Link href="/categories" className="text-link mt-12 inline-flex items-center gap-2">
        <ArrowLeft size={17} aria-hidden />
        All categories
      </Link>
    </main>
  );
}
