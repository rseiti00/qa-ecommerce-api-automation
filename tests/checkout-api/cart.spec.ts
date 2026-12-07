import { expect, test } from '../support/fixtures';
import {
  cartSchema,
  errorResponseSchema,
  expectSchema,
} from '../support/checkout-api.schemas';
import { addItem } from '../support/checkout-helpers';

test.describe('Carrinho - /cart', () => {
  test('deve iniciar vazio para um cliente recém-registrado', async ({
    customer,
  }) => {
    const response = await customer.api.getCart();

    expect(response.status, 'GET /cart').toBe(200);

    const cart = expectSchema(response.body, cartSchema, 'carrinho vazio');
    expect(cart.userId).toBe(customer.user.id);
    expect(cart.items).toEqual([]);
    expect(cart.totalItems).toBe(0);
    expect(cart.subtotalInCents).toBe(0);
    expect(cart.currency).toBe('BRL');
  });

  test('deve adicionar item e calcular os totais', async ({ customer }) => {
    const cart = await addItem(customer.api, 1, 2);

    expect(cart.items).toHaveLength(1);
    expect(cart.items[0]).toMatchObject({
      productId: 1,
      title: 'Teclado Mecânico',
      quantity: 2,
      unitPriceInCents: 19900,
      totalInCents: 39800,
      stock: 10,
    });
    expect(cart.totalItems).toBe(2);
    expect(cart.subtotalInCents).toBe(39800);

    const fetched = await customer.api.getCart();
    const persisted = expectSchema(
      fetched.body,
      cartSchema,
      'carrinho após adicionar'
    );
    expect(persisted.items).toHaveLength(1);
  });

  test('deve acumular quantidade ao adicionar o mesmo produto', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 1);
    const cart = await addItem(customer.api, 1, 2);

    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].quantity).toBe(3);
    expect(cart.items[0].totalInCents).toBe(59700);
    expect(cart.subtotalInCents).toBe(59700);
  });

  test('deve calcular subtotal e total de unidades com vários itens', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 1);
    await addItem(customer.api, 2, 2);

    const response = await customer.api.getCart();
    const cart = expectSchema(response.body, cartSchema, 'carrinho com dois itens');

    expect(cart.totalItems).toBe(3);
    expect(cart.subtotalInCents).toBe(37700);
    expect(cart.items.map((item) => item.productId)).toEqual([1, 2]);
  });

  test('deve atualizar a quantidade de um item', async ({ customer }) => {
    await addItem(customer.api, 1, 1);

    const response = await customer.api.updateItem(1, { quantity: 3 });

    expect(response.status, 'PATCH /cart/items/1').toBe(200);

    const cart = expectSchema(response.body, cartSchema, 'carrinho atualizado');
    expect(cart.items[0].quantity).toBe(3);
    expect(cart.totalItems).toBe(3);
    expect(cart.subtotalInCents).toBe(59700);
  });

  test('deve remover o item ao atualizar a quantidade para zero', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 2);

    const response = await customer.api.updateItem(1, { quantity: 0 });

    expect(response.status).toBe(200);

    const cart = expectSchema(
      response.body,
      cartSchema,
      'carrinho após quantity 0'
    );
    expect(cart.items).toEqual([]);
    expect(cart.subtotalInCents).toBe(0);
  });

  test('deve remover um item do carrinho', async ({ customer }) => {
    await addItem(customer.api, 1, 1);

    const response = await customer.api.removeItem(1);
    expect(response.status, 'DELETE /cart/items/1').toBe(204);

    const cart = await customer.api.getCart();
    const body = expectSchema(cart.body, cartSchema, 'carrinho após remover');
    expect(body.items).toEqual([]);
  });

  test('deve esvaziar o carrinho', async ({ customer }) => {
    await addItem(customer.api, 1, 1);
    await addItem(customer.api, 2, 1);

    const response = await customer.api.clearCart();
    expect(response.status, 'DELETE /cart').toBe(204);

    const cart = await customer.api.getCart();
    const body = expectSchema(cart.body, cartSchema, 'carrinho esvaziado');
    expect(body.items).toEqual([]);
    expect(body.totalItems).toBe(0);
    expect(body.subtotalInCents).toBe(0);
  });

  test('não deve permitir adicionar acima do estoque disponível', async ({
    customer,
  }) => {
    const response = await customer.api.addItem({
      productId: 2,
      quantity: 6,
    });

    expect(response.status).toBe(409);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'add acima do estoque'
    );
    expect(error.error.code).toBe('insufficient_stock');
    expect(error.error.details).toMatchObject({
      productId: 2,
      available: 5,
      requested: 6,
    });
  });

  test('não deve permitir adicionar produto sem estoque', async ({
    customer,
  }) => {
    const response = await customer.api.addItem({
      productId: 3,
      quantity: 1,
    });

    expect(response.status).toBe(409);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'produto sem estoque'
    );
    expect(error.error.code).toBe('insufficient_stock');
  });

  test('não deve permitir adicionar produto inexistente', async ({
    customer,
  }) => {
    const response = await customer.api.addItem({
      productId: 999,
      quantity: 1,
    });

    expect(response.status).toBe(404);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'produto inexistente no carrinho'
    );
    expect(error.error.code).toBe('product_not_found');
  });

  for (const quantity of [0, -1, 1.5]) {
    test(`deve rejeitar quantidade inválida: ${quantity}`, async ({
      customer,
    }) => {
      const response = await customer.api.addItem({
        productId: 1,
        quantity: quantity as number,
      });

      expect(response.status).toBe(400);

      const error = expectSchema(
        response.body,
        errorResponseSchema,
        `quantidade ${quantity}`
      );
      expect(error.error.code).toBe('validation_error');
    });
  }

  test('deve rejeitar payload sem quantidade ou com tipo inválido', async ({
    customer,
  }) => {
    const payloads = [
      { productId: 1 },
      { productId: '1', quantity: 1 },
    ];

    for (const payload of payloads) {
      const response = await customer.api.addItem(payload as never);

      expect(
        response.status,
        `add ${JSON.stringify(payload)}`
      ).toBe(400);

      const error = expectSchema(
        response.body,
        errorResponseSchema,
        'payload inválido no carrinho'
      );
      expect(error.error.code).toBe('validation_error');
    }

    const cart = await customer.api.getCart();
    const body = expectSchema(cart.body, cartSchema, 'carrinho após payloads inválidos');
    expect(body.items).toEqual([]);
  });

  test('não deve atualizar item que não está no carrinho', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 1);

    const response = await customer.api.updateItem(2, { quantity: 1 });

    expect(response.status).toBe(404);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'item fora do carrinho'
    );
    expect(error.error.code).toBe('cart_item_not_found');
  });

  test('não deve atualizar acima do estoque disponível', async ({
    customer,
  }) => {
    await addItem(customer.api, 2, 1);

    const response = await customer.api.updateItem(2, { quantity: 6 });

    expect(response.status).toBe(409);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'update acima do estoque'
    );
    expect(error.error.code).toBe('insufficient_stock');
  });

  test('deve isolar o carrinho por usuário', async ({
    customer,
    createCustomer,
  }) => {
    await addItem(customer.api, 1, 2);

    const otherCustomer = await createCustomer();
    const otherCart = await otherCustomer.api.getCart();
    const body = expectSchema(
      otherCart.body,
      cartSchema,
      'carrinho de outro usuário'
    );

    expect(body.userId).toBe(otherCustomer.user.id);
    expect(body.items).toEqual([]);
  });

  test('deve exigir autenticação em todos os endpoints do carrinho', async ({
    checkoutApi,
  }) => {
    const responses = [
      await checkoutApi.getCart(),
      await checkoutApi.addItem({ productId: 1, quantity: 1 }),
      await checkoutApi.updateItem(1, { quantity: 1 }),
      await checkoutApi.removeItem(1),
      await checkoutApi.clearCart(),
    ];

    for (const response of responses) {
      expect(response.status).toBe(401);

      const error = expectSchema(
        response.body,
        errorResponseSchema,
        'carrinho sem autenticação'
      );
      expect(error.error.code).toBe('unauthorized');
    }
  });
});
