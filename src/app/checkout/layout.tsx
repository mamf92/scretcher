import { pageMeta } from '@/lib/seo';
export const metadata = pageMeta(
  '/checkout',
  'Demo checkout',
  'Review your demo order.',
  undefined,
  true,
);
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
