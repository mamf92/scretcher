import { notFound } from 'next/navigation';
import { pageMeta, origin } from '@/lib/seo';
import { ApiClientError } from '@/lib/noroff/api-client';
import { getProductById } from '@/components/features/products/services/product-service';
import { cache } from 'react';
const read = cache(async (id: string) => {
  try {
    return (await getProductById(id)).data;
  } catch (e) {
    if (e instanceof ApiClientError && e.statusCode === 404) notFound();
    throw e;
  }
});
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props) {
  const p = await read((await params).id);
  return pageMeta('/products/' + p.id, p.title, p.description.slice(0, 160), p.image.url);
}
export default async function Layout({ children, params }: Props & { children: React.ReactNode }) {
  const p = await read((await params).id);
  const list = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      ['Home', '/'],
      ['Categories', '/categories'],
      ...(p.tags.length ? [[p.tags[0], '/categories/' + encodeURIComponent(p.tags[0])]] : []),
      [p.title, '/products/' + p.id],
    ].map(([name, path], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: origin + path,
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(list).replace(/</g, '\\u003c') }}
      />
      {children}
    </>
  );
}
