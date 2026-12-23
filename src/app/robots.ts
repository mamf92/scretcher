import type { MetadataRoute } from 'next';
import { origin, preview } from '@/lib/seo';
export default function robots(): MetadataRoute.Robots {
  return preview
    ? { rules: { userAgent: '*', disallow: '/' } }
    : { rules: { userAgent: '*', allow: '/' }, sitemap: origin + '/sitemap.xml' };
}
