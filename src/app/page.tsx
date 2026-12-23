import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import HeroImage from '@/components/ui/hero-image';
import CategoryTiles from '@/components/features/categories/category-tiles';
import SearchSection, {
  type SearchParams,
} from '@/components/features/products/search/search-section';

export { homeMetadata as generateMetadata } from '@/lib/seo';

export default async function Home({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  return (
    <main id="main" tabIndex={-1} className="flex-1">
      <HeroImage />
      <div className="shell pb-20">
        <section className="my-10 lg:my-14">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-x-5">
            <h2 className="section-title">Shop by category</h2>
            <Link
              href="/categories"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline"
            >
              View all <ArrowRight size={17} aria-hidden />
            </Link>
          </div>
          <CategoryTiles />
        </section>
        <div id="shop" className="border-line border-t pt-9">
          <Suspense
            fallback={
              <p role="status" className="min-h-96">
                Loading products…
              </p>
            }
          >
            <SearchSection params={params} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
