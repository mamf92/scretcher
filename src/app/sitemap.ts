import type { MetadataRoute } from 'next';
import { origin, preview } from '@/lib/seo';
import { getAllProducts } from '@/components/features/products/services/product-service';
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (preview) return [];
  const { data } = await getAllProducts({});
  return [
    '/',
    '/about',
    '/contact',
    '/categories',
    ...[...new Set(data.flatMap((p) => p.tags))].map((t) => '/categories/' + encodeURIComponent(t)),
    ...data.map((p) => '/products/' + p.id),
  ].map((path) => ({ url: origin + path }));
}
