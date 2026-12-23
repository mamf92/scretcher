import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { getFeaturedCategoryList } from './category-metadata';

export default function CategoryTiles() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {getFeaturedCategoryList().map(({ slug, name, src }) => (
        <Link
          prefetch={false}
          key={slug}
          href={'/categories/' + slug}
          className="group relative isolate flex aspect-[1.12] items-end overflow-hidden rounded-sm bg-[#122934] p-3 text-white sm:aspect-[1.4] sm:p-5"
        >
          <Image
            fill
            className="-z-10 object-cover transition-transform duration-500 group-hover:scale-105"
            src={src}
            alt=""
            sizes="(min-width:1024px) 23vw, 45vw"
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/20 to-transparent" />
          <span className="font-heading flex w-full items-center justify-between text-[clamp(1.06rem,2.4vw,1.75rem)] leading-tight tracking-tight">
            {name}
            <ArrowUpRight
              className="hidden shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 min-[370px]:block"
              size={19}
              aria-hidden
            />
          </span>
        </Link>
      ))}
    </div>
  );
}
