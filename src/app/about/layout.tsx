import { pageMeta } from '@/lib/seo';
export const metadata = pageMeta(
  '/about',
  'About us',
  'Meet the students behind Skretcher and learn about this demo shop.',
  undefined,
  false,
);
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
