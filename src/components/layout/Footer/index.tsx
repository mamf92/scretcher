import Link from 'next/link';
import Logo from '@/components/ui/logo';
import { getFeaturedCategoryList } from '@/components/features/categories/category-metadata';

export default function Footer() {
  return (
    <footer className="bg-[#132f3c] text-[#fdfbf5]">
      <div className="shell grid gap-x-6 gap-y-8 py-12 sm:grid-cols-2 md:grid-cols-[2fr_1fr_1fr] lg:py-16">
        <div className="sm:col-span-2 md:col-span-1">
          <Link
            className="font-heading inline-flex items-center gap-3 text-3xl font-medium tracking-tight"
            href="/"
          >
            <Logo />
            Skretcher
          </Link>
          <p className="mt-4 max-w-xs text-sm/6 text-[#d4dadd]">
            A demo shop built at Noroff.
            <br />
            No payments or deliveries.
          </p>
        </div>
        <nav aria-label="Shop">
          <h2 className="eyebrow text-accent mb-3">Shop</h2>
          {getFeaturedCategoryList().map(({ slug, name }) => (
            <Link
              key={slug}
              className="block w-fit py-1.5 hover:underline"
              href={'/categories/' + slug}
            >
              {name}
            </Link>
          ))}
        </nav>
        <nav aria-label="Skretcher">
          <h2 className="eyebrow text-accent mb-3">Skretcher</h2>
          {[
            ['/#shop', 'Shop all'],
            ['/categories', 'All categories'],
            ['/about', 'About us'],
            ['/contact', 'Contact'],
          ].map(([href, label]) => (
            <Link key={href} className="block w-fit py-1.5 hover:underline" href={href}>
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
