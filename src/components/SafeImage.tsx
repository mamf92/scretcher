'use client';
import Image, { type ImageLoaderProps, type ImageProps } from 'next/image';
import { useState } from 'react';
import { trustedImage } from '@/lib/images';

// Unsplash already provides responsive resizing. Avoid a second remote image request
// from the Next server, including on hosts that require outbound proxies.
function unsplashLoader({ src, width, quality }: ImageLoaderProps) {
  const url = new URL(src);
  const size = String(Math.min(width, 1200));
  url.searchParams.set('w', size);
  url.searchParams.set('h', size);
  url.searchParams.set('q', String(quality ?? 80));
  url.searchParams.set('auto', 'format');
  return url.href;
}
export default function SafeImage({ src, alt, ...rest }: ImageProps) {
  const [broken, setBroken] = useState<ImageProps['src']>();
  const fallback =
    broken === src || (typeof src === 'string' && !/^\/(?!\/)/.test(src) && !trustedImage(src));
  return (
    <Image
      {...rest}
      loader={
        !fallback &&
        typeof src === 'string' &&
        trustedImage(src) &&
        new URL(src).hostname.endsWith('.unsplash.com')
          ? unsplashLoader
          : rest.loader
      }
      src={fallback ? '/unavailable.svg' : src}
      alt={fallback ? 'Image unavailable' : alt}
      onError={() => setBroken(src)}
    />
  );
}
