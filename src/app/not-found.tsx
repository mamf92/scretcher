import Link from 'next/link';
export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="shell page">
      <p className="eyebrow">Error 404</p>
      <h1 className="page-title my-6">Page not found</h1>
      <Link className="button" href="/#shop">
        Browse all products
      </Link>
    </main>
  );
}
