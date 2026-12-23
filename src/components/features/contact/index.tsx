import Link from 'next/link';
import ContactForm from './contact-form';

export default function ContactSection() {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[2fr_3fr] lg:gap-16">
      <div>
        <p className="eyebrow mb-4">Demo shop</p>
        <h1 className="page-title">Contact us</h1>
        <p className="text-muted mt-5 max-w-md leading-relaxed">
          Try writing a message about a product or an order. Use sample details only. This form
          checks your entries in the browser and never sends them.
        </p>
        <Link href="/about" className="text-link mt-5 inline-block">
          About Skretcher
        </Link>
      </div>
      <ContactForm />
    </div>
  );
}
