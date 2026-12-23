import { notFound } from 'next/navigation';
import { pageMeta } from '@/lib/seo';
import { getAllProducts } from '@/components/features/products/services/product-service';
import { getCategoryDetails } from '@/components/features/categories/category-metadata';
type Props = { params: Promise<{ category: string }> };
export async function generateMetadata({ params }: Props) {
  const { category } = await params;
  const slug = decodeURIComponent(category);
  const { data } = await getAllProducts({});
  if (!data.some((p) => p.tags.includes(slug))) notFound();
  const details = getCategoryDetails(slug);
  return pageMeta(
    '/categories/' + encodeURIComponent(slug),
    details.name,
    'Explore ' + details.name + ' in the Skretcher demo collection.',
    details.src,
  );
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
