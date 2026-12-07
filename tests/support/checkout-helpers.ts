import { expect } from '@playwright/test';
import type { CheckoutApiClient } from './checkout-api-client';
import type {
  Cart,
  CheckoutPayload,
  Order,
  Product,
} from './checkout-api.types';
import {
  cartSchema,
  expectSchema,
  orderSchema,
  productSchema,
} from './checkout-api.schemas';

/** Adiciona um item ao carrinho e falha o teste se a API não responder 201. */
export async function addItem(
  api: CheckoutApiClient,
  productId: number,
  quantity: number
): Promise<Cart> {
  const response = await api.addItem({ productId, quantity });

  expect(
    response.status,
    `POST /cart/items (${productId} x ${quantity})`
  ).toBe(201);

  return expectSchema(response.body, cartSchema, 'cart/items');
}

/** Finaliza o checkout e devolve o pedido já validado pelo contrato. */
export async function placeOrder(
  api: CheckoutApiClient,
  payload: CheckoutPayload = {},
  idempotencyKey?: string
): Promise<Order> {
  const response = await api.checkout(payload, { idempotencyKey });

  expect(response.status, 'POST /checkout').toBe(201);

  return expectSchema(response.body, orderSchema, 'checkout');
}

/** Consulta um produto e devolve os dados validados. */
export async function getProduct(
  api: CheckoutApiClient,
  id: number
): Promise<Product> {
  const response = await api.getProduct(id);

  expect(response.status, `GET /products/${id}`).toBe(200);

  return expectSchema(response.body, productSchema, `products/${id}`);
}
