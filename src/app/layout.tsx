import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Breadcrumb from '@/components/layout/breadcrumb';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fraunces';
import './globals.css';

export { siteMetadata as metadata } from '@/lib/seo';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <Header />
        <Breadcrumb />
        {children}
        <Footer />
      </body>
    </html>
  );
}
