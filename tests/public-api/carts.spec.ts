import { test, expect } from '../support/fixtures';
import type { Cart, CartsResponse } from '../support/public-api.types';

test.describe('Carrinho de Compras - /carts', () => {
  test('deve adicionar itens ao carrinho e retornar cálculo de totais', async ({ publicApi }) => {
    const response = await publicApi.createCart({
      userId: 1,
      products: [
        { id: 1, quantity: 2 },
        { id: 2, quantity: 1 },
      ],
    });

    expect([200, 201]).toContain(response.status());
    const body = (await response.json()) as Cart;

    expect(body.userId).toBe(1);
    expect(Array.isArray(body.products)).toBeTruthy();
    expect(body.products.length).toBe(2);
    expect(body.total).toBeGreaterThan(0);
    expect(body.totalQuantity).toBe(3);
  });

  test('deve consultar carrinhos de um usuário existente', async ({ publicApi }) => {
    const response = await publicApi.getCartsByUser(1);

    expect(response.status()).toBe(200);
    const body = (await response.json()) as CartsResponse;

    expect(Array.isArray(body.carts)).toBeTruthy();
  });

  test('deve rejeitar criação de carrinho sem userId válido', async ({ publicApi }) => {
    const response = await publicApi.createCart({
      products: [{ id: 1, quantity: 1 }],
    });

    expect(response.status()).toBe(400);
  });
});
