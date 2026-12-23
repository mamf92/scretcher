import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function About() {
  return (
    <article className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div className="max-w-xl">
        <p className="eyebrow mb-4">Our story</p>
        <h1 className="page-title">About Skretcher</h1>
        <p className="font-heading my-6 text-2xl leading-snug text-balance sm:text-3xl">
          A second-year project at Noroff became a place to try new ways to shop.
        </p>
        <div className="text-muted space-y-4 leading-relaxed">
          <p>
            Malin Skrettingland and Martin Fischer built the original shop while studying front-end
            development together. They combined their surnames to give Skretcher its name.
          </p>
          <p>
            Here you can explore the Noroff catalogue, compare prices and try the full checkout
            without spending a cent.
          </p>
          <p>
            In this version, your cart stays in this browser. No payment or delivery details are
            needed.
          </p>
        </div>
        <Link className="button mt-8" href="/#shop">
          Explore the shop <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5" aria-hidden="true">
        <Image
          src="/images/MoodImage.jpg"
          alt=""
          loading="eager"
          width={640}
          height={800}
          sizes="(min-width:1024px) 25vw, 50vw"
          className="aspect-[2/3] w-full rounded-sm object-cover"
        />
        <Image
          src="/images/MoodImage02.jpg"
          alt=""
          width={2592}
          height={3872}
          sizes="(min-width:1024px) 25vw, 50vw"
          className="mt-12 aspect-[2/3] w-full rounded-sm object-cover sm:mt-20"
        />
      </div>
    </article>
  );
}
