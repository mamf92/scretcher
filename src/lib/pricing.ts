import type { Product } from '@/types/product';

export function price(product: Pick<Product, 'price' | 'discountedPrice'>) {
  return Math.min(product.price, product.discountedPrice);
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export function money(amount: number) {
  return usd.format(amount);
}
