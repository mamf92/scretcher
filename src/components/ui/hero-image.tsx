import { ArrowRight } from 'lucide-react';
import Image from 'next/image';

export default function HeroImage() {
  return (
    <section className="relative isolate overflow-hidden bg-[#031619] text-white">
      <div className="absolute inset-y-0 right-0 -z-10 w-full sm:w-[84%]">
        <Image
          src="/images/collection.webp"
          fill
          preload
          sizes="(min-width:640px) 84vw,100vw"
          alt=""
          className="object-cover object-[64%_center] sm:object-center"
        />
        <div className="absolute inset-0 bg-linear-to-r from-[#031619] via-[#031619]/75 to-transparent sm:via-[#031619]/10 sm:via-40%" />
      </div>
      <div className="shell flex min-h-[clamp(23rem,35vw,35rem)] flex-col items-start justify-center py-12">
        <p className="eyebrow text-accent flex items-center gap-3">
          <span className="h-px w-8 bg-current" />
          The Skretcher edit
        </p>
        <h1 className="font-heading mt-5 mb-8 text-[clamp(2.8rem,6.4vw,6.5rem)] leading-[.98] font-[380] tracking-[-.05em]">
          Everyday
          <br />
          <em>essentials.</em>
        </h1>
        <a href="#shop" className="button bg-accent gap-5 text-[#122934]">
          Shop the collection <ArrowRight size={18} aria-hidden />
        </a>
      </div>
    </section>
  );
}
