import CartActions from '@/webmcp/CartActions';
import WebMCP from '@/webmcp/WebMCP';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Breadcrumb from '@/components/layout/breadcrumb';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/fraunces/wght-italic.css';
import './globals.css';

export { siteMetadata as metadata } from '@/lib/seo';

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <a
          className="button sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:p-4"
          href="#main"
        >
          Skip to content
        </a>
        {process.env.NEXT_PUBLIC_WEBMCP === 'true' && <WebMCP />}
        <Header />
        <Breadcrumb />
        {children}
        <Footer />
        {process.env.NEXT_PUBLIC_WEBMCP === 'true' && <CartActions />}
      </body>
    </html>
  );
}
