import { pageMeta } from '@/lib/seo';
export const metadata = pageMeta(
  '/contact',
  'Contact',
  'Explore the Skretcher demo contact form.',
  undefined,
  false,
);
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
