import type { Product } from '@/types/product';
import type { PaginatedResponse, SingleResponse } from '@/types/api/api-response-types';
import { ApiClientError, get } from '@/lib/noroff/api-client';
import { pageSchema, productSchema } from '@/lib/noroff/product';
import type { PaginationOptions, SortingOptions } from '@/types/api/serviceOptions';
import { z } from 'zod';

export async function getProductById(productId: string): Promise<SingleResponse<Product>> {
  if (!z.uuid().safeParse(productId).success)
    throw new ApiClientError({ errors: [{ message: 'Product not found' }] }, 404);
  const { data } = z.object({ data: productSchema }).parse(await get('/online-shop/' + productId));
  if (data.id !== productId) throw new Error('Unexpected product response');
  return { data, meta: {} };
}

export async function getAllProducts(
  options: Partial<SortingOptions> = {},
): Promise<PaginatedResponse<Product>> {
  const data: Product[] = [];
  for (let page = 1; page <= 100; page++) {
    const result = await getPaginatedProducts({ ...options, page, limit: 100 });
    if (result.meta.currentPage !== page) throw new Error('Unexpected catalogue page');
    data.push(...result.data);
    if (result.meta.isLastPage) return { data, meta: result.meta };
    if (result.meta.nextPage !== page + 1 || !result.data.length)
      throw new Error('Invalid catalogue pagination');
  }
  throw new Error('Catalogue exceeds page limit');
}

export async function getPaginatedProducts({
  page = 1,
  limit = 10,
  sortField = 'title',
  sortOrder = 'asc',
}: PaginationOptions & Partial<SortingOptions>): Promise<PaginatedResponse<Product>> {
  const sort = ['title', 'price', 'discountedPrice', 'rating'].includes(sortField)
    ? sortField
    : 'title';
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sort,
    sortOrder: sortOrder === 'desc' ? 'desc' : 'asc',
  });
  return pageSchema.parse(await get('/online-shop?' + query));
}
