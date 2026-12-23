import { pageMeta } from '@/lib/seo';
export const metadata = pageMeta(
  '/cart',
  'Your cart',
  'Review your selected products.',
  undefined,
  true,
);
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
