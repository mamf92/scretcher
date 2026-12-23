import { pageMeta } from '@/lib/seo';
export const metadata = pageMeta(
  '/categories',
  'Shop by category',
  'Browse the featured collections at Skretcher.',
  undefined,
  false,
);
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
