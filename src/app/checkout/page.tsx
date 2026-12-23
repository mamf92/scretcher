import { ShoppingCart } from '@/components/features/cart/cart';

export default function CheckoutPage() {
  return (
    <main id="main" tabIndex={-1} className="shell page">
      <h1 className="page-title">Checkout</h1>
      <ShoppingCart mode="checkout" />
    </main>
  );
}
