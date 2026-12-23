import { pageMeta } from '@/lib/seo';
export const metadata = pageMeta(
  '/checkout/success',
  'Demo complete',
  'Your demo order summary.',
  undefined,
  true,
);
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
