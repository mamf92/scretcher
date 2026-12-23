import { z } from 'zod';

export const productSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1),
  description: z
    .string()
    .nullish()
    .transform((v) => v ?? ''),
  price: z.number().nonnegative(),
  discountedPrice: z.number().nonnegative(),
  rating: z.number().min(0).max(5),
  image: z.object({ url: z.string(), alt: z.string().catch('') }).catch({ url: '', alt: '' }),
  tags: z.array(z.string()).default([]),
  reviews: z
    .array(
      z.object({
        id: z.string(),
        username: z.string(),
        rating: z.number().min(0).max(5),
        description: z.string(),
      }),
    )
    .nullish()
    .transform((v) => v ?? []),
});

export const pageSchema = z.object({
  data: z.array(productSchema),
  meta: z.object({
    isFirstPage: z.boolean(),
    isLastPage: z.boolean(),
    currentPage: z.int().positive(),
    previousPage: z.int().nullable(),
    nextPage: z.int().nullable(),
    pageCount: z.int().nonnegative(),
    totalCount: z.int().nonnegative(),
  }),
});
