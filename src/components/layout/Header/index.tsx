import Logo from '@/components/ui/logo';
import Link from 'next/link';
import { getFeaturedCategoryList } from '@/components/features/categories/category-metadata';
import HeaderActions from './actions';

export default function Header() {
  const links = [
    { href: '/#shop', label: 'Shop all' },
    ...getFeaturedCategoryList().map(({ slug, name }) => ({
      href: '/categories/' + slug,
      label: name,
    })),
  ];
  return (
    <header className="border-line bg-background border-b">
      <div className="shell flex min-h-17 items-center justify-between gap-1 lg:min-h-20">
        <Link
          href="/"
          aria-label="Skretcher home"
          className="font-heading inline-flex items-center gap-2 text-[1.65rem] font-semibold tracking-[-0.065em] sm:text-[2rem]"
        >
          <Logo className="size-8 sm:size-10" />
          Skretcher
        </Link>
        <HeaderActions links={links} />
      </div>
    </header>
  );
}
