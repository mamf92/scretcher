import Image from 'next/image';

export default function Logo({ className = 'size-11' }: { className?: string }) {
  return <Image src="/skretcher.svg" width={44} height={44} className={className} alt="" />;
}
