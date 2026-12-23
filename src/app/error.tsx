'use client';
import Link from 'next/link';

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main id="main" tabIndex={-1} className="shell page">
      <h1 className="page-title">We couldn’t load this page.</h1>
      <p className="my-6" role="alert">
        Please try again. Your cart is still saved in this browser.
      </p>
      <div className="flex flex-wrap items-center gap-5">
        <button className="button" onClick={retry}>
          Try again
        </button>
        <Link href="/cart" className="text-link">
          View cart
        </Link>
      </div>
    </main>
  );
}
