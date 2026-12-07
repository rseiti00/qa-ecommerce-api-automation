import type { DataStore } from './store';
import type { CartItemResponse, CartResponse } from './types';

export function buildCart(store: DataStore, userId: number): CartResponse {
  const cart = store.carts.get(userId) ?? new Map<number, number>();

  const items = [...cart.entries()]
    .sort(([leftProductId], [rightProductId]) => leftProductId - rightProductId)
    .map(([productId, quantity]): CartItemResponse | undefined => {
      const product = store.products.get(productId);

      if (!product) {
        return undefined;
      }

      return {
        productId,
        title: product.title,
        quantity,
        unitPriceInCents: product.priceInCents,
        totalInCents: product.priceInCents * quantity,
        stock: product.stock,
      };
    })
    .filter((item): item is CartItemResponse => item !== undefined);

  return {
    userId,
    items,
    totalItems: items.reduce((total, item) => total + item.quantity, 0),
    subtotalInCents: items.reduce(
      (total, item) => total + item.totalInCents,
      0
    ),
    currency: 'BRL',
  };
}
