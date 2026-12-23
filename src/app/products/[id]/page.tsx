import { notFound } from 'next/navigation';
import { getProductById } from '@/components/features/products/services/product-service';
import { ApiClientError } from '@/lib/noroff/api-client';
import { ProductCard } from '@/components/features/products/product-card';
import { CustomerReviewsList } from '@/components/features/products/customer-reviews-list';
import Breadcrumb from '@/components/layout/breadcrumb';

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data } = await getProductById(id).catch((error) => {
    if (error instanceof ApiClientError && error.statusCode === 404) notFound();
    throw error;
  });
  return (
    <>
      <Breadcrumb product={data} />
      <main id="main" tabIndex={-1} className="shell page">
        <ProductCard key={id} product={data} />
        <CustomerReviewsList reviews={data.reviews} />
      </main>
    </>
  );
}
