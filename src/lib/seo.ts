import type { Metadata } from 'next';
import { trustedImage } from './images';

export const origin = 'https://skretcher.netlify.app';
export const preview =
  ['deploy-preview', 'branch-deploy', 'dev'].includes(process.env.CONTEXT ?? '') ||
  process.env.PREVIEW === 'true';
export const siteMetadata: Metadata = {
  metadataBase: new URL(origin),
  title: { default: 'Skretcher', template: '%s | Skretcher' },
  robots: preview ? { index: false, follow: false } : undefined,
};

export function pageMeta(
  path: string,
  title: string,
  description: string,
  image = '/images/collection.webp',
  hidden = false,
): Metadata {
  const url = origin + path;
  const cover =
    trustedImage(image) || image.startsWith('/images/') ? image : '/images/collection.webp';
  return {
    title: { absolute: title + ' | Skretcher' },
    description,
    alternates: { canonical: url },
    robots: preview || hidden ? { index: false, follow: !preview } : undefined,
    openGraph: { type: 'website', url, siteName: 'Skretcher', title, description, images: [cover] },
    twitter: { card: 'summary_large_image', title, description, images: [cover] },
  };
}
export async function homeMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return pageMeta(
    '/',
    'Everyday essentials',
    'Discover fashion, footwear, beauty and electronics in Skretcher’s curated demo shop.',
    undefined,
    Object.keys(await searchParams).length > 0,
  );
}
