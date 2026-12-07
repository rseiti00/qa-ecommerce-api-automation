import { expect, test } from '../support/fixtures';
import {
  errorResponseSchema,
  expectSchema,
  orderListSchema,
  orderSchema,
} from '../support/checkout-api.schemas';
import {
  addItem,
  getProduct,
  placeOrder,
} from '../support/checkout-helpers';

test.describe('Pedidos - /orders', () => {
  test('deve listar os pedidos do usuário autenticado', async ({
    customer,
    createCustomer,
  }) => {
    await addItem(customer.api, 1, 1);
    const first = await placeOrder(customer.api);

    await addItem(customer.api, 2, 1);
    const second = await placeOrder(customer.api);

    const response = await customer.api.listOrders();

    expect(response.status, 'GET /orders').toBe(200);

    const body = expectSchema(response.body, orderListSchema, 'orders');
    expect(body.orders.map((order) => order.id)).toEqual([
      second.id,
      first.id,
    ]);
    expect(body.orders.every((order) => order.userId === customer.user.id)).toBe(
      true
    );

    const otherCustomer = await createCustomer();
    const otherOrders = await otherCustomer.api.listOrders();
    const otherBody = expectSchema(
      otherOrders.body,
      orderListSchema,
      'orders de outro usuário'
    );
    expect(otherBody.orders).toEqual([]);
  });

  test('deve consultar um pedido pelo id', async ({ customer }) => {
    await addItem(customer.api, 1, 2);
    const created = await placeOrder(customer.api, { couponCode: 'WELCOME10' });

    const response = await customer.api.getOrder(created.id);

    expect(response.status, `GET /orders/${created.id}`).toBe(200);

    const order = expectSchema(
      response.body,
      orderSchema,
      'pedido por id'
    );
    expect(order).toMatchObject({
      id: created.id,
      status: 'confirmed',
      totalInCents: 35820,
      couponCode: 'WELCOME10',
    });
  });

  test('não deve expor pedido de outro usuário', async ({
    customer,
    createCustomer,
  }) => {
    await addItem(customer.api, 1, 1);
    const order = await placeOrder(customer.api);

    const otherCustomer = await createCustomer();
    const response = await otherCustomer.api.getOrder(order.id);

    expect(response.status).toBe(404);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'pedido de outro usuário'
    );
    expect(error.error.code).toBe('order_not_found');
  });

  test('deve cancelar pedido e devolver o estoque', async ({ customer }) => {
    await addItem(customer.api, 1, 2);
    const order = await placeOrder(customer.api);
    expect((await getProduct(customer.api, 1)).stock).toBe(8);

    const response = await customer.api.cancelOrder(order.id);

    expect(response.status, `POST /orders/${order.id}/cancel`).toBe(200);

    const cancelled = expectSchema(
      response.body,
      orderSchema,
      'pedido cancelado'
    );
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.cancelledAt).toBeTruthy();
    expect(cancelled.totalInCents).toBe(order.totalInCents);

    expect((await getProduct(customer.api, 1)).stock).toBe(10);

    const orders = await customer.api.listOrders();
    const body = expectSchema(orders.body, orderListSchema, 'orders após cancelar');
    expect(body.orders[0].status).toBe('cancelled');
  });

  test('não deve cancelar o mesmo pedido duas vezes', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 1);
    const order = await placeOrder(customer.api);

    const first = await customer.api.cancelOrder(order.id);
    expect(first.status).toBe(200);

    const second = await customer.api.cancelOrder(order.id);

    expect(second.status).toBe(409);

    const error = expectSchema(
      second.body,
      errorResponseSchema,
      'cancelamento duplicado'
    );
    expect(error.error.code).toBe('order_not_cancellable');
  });

  test('não deve cancelar pedido inexistente', async ({ customer }) => {
    const response = await customer.api.cancelOrder(999);

    expect(response.status).toBe(404);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'cancelamento de pedido inexistente'
    );
    expect(error.error.code).toBe('order_not_found');
  });

  test('deve garantir que o cancelamento não afeta o pedido de outro usuário', async ({
    customer,
    createCustomer,
  }) => {
    await addItem(customer.api, 1, 1);
    const order = await placeOrder(customer.api);

    const otherCustomer = await createCustomer();
    const response = await otherCustomer.api.cancelOrder(order.id);

    expect(response.status).toBe(404);

    const check = await customer.api.getOrder(order.id);
    expect(check.status).toBe(200);
    const currentOrder = expectSchema(
      check.body,
      orderSchema,
      'pedido após tentativa de cancelamento por outro usuário'
    );
    expect(currentOrder.status).toBe('confirmed');
  });

  test('deve exigir autenticação em todos os endpoints de pedidos', async ({
    checkoutApi,
  }) => {
    const responses = [
      await checkoutApi.listOrders(),
      await checkoutApi.getOrder(1),
      await checkoutApi.cancelOrder(1),
    ];

    for (const response of responses) {
      expect(response.status).toBe(401);

      const error = expectSchema(
        response.body,
        errorResponseSchema,
        'pedidos sem autenticação'
      );
      expect(error.error.code).toBe('unauthorized');
    }
  });
});
