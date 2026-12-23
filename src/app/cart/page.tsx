import { ShoppingCart } from '@/components/features/cart/cart';

export default function CartPage() {
  return (
    <main id="main" tabIndex={-1} className="shell page">
      <h1 className="page-title">Your cart</h1>
      <ShoppingCart mode="cart" />
    </main>
  );
}
