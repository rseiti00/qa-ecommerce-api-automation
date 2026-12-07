import { expect, test } from '../support/fixtures';
import {
  errorResponseSchema,
  expectSchema,
  orderListSchema,
} from '../support/checkout-api.schemas';
import {
  addItem,
  getProduct,
  placeOrder,
} from '../support/checkout-helpers';

test.describe('Checkout - /checkout', () => {
  test('deve finalizar a compra com cupom, baixar estoque e limpar o carrinho', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 2);
    await addItem(customer.api, 2, 1);

    const order = await placeOrder(customer.api, {
      couponCode: 'WELCOME10',
      paymentMethod: 'pix',
    });

    expect(order).toMatchObject({
      userId: customer.user.id,
      status: 'confirmed',
      subtotalInCents: 48700,
      discountInCents: 4870,
      totalInCents: 43830,
      currency: 'BRL',
      couponCode: 'WELCOME10',
      paymentMethod: 'pix',
    });
    expect(order.items).toHaveLength(2);
    expect(order.items[0]).toMatchObject({
      productId: 1,
      quantity: 2,
      unitPriceInCents: 19900,
      totalInCents: 39800,
    });
    expect(order.cancelledAt).toBeUndefined();

    const cart = await customer.api.getCart();
    expect(cart.body).toMatchObject({ items: [], subtotalInCents: 0 });

    expect((await getProduct(customer.api, 1)).stock).toBe(8);
    expect((await getProduct(customer.api, 2)).stock).toBe(4);
  });

  test('deve finalizar a compra sem cupom quando nenhum código é enviado', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 1);

    const order = await placeOrder(customer.api);

    expect(order.subtotalInCents).toBe(19900);
    expect(order.discountInCents).toBe(0);
    expect(order.totalInCents).toBe(19900);
    expect(order.couponCode).toBeUndefined();
    expect(order.paymentMethod).toBe('pix');
  });

  for (const paymentMethod of ['pix', 'credit_card', 'boleto'] as const) {
    test(`deve aceitar a forma de pagamento ${paymentMethod}`, async ({
      customer,
    }) => {
      await addItem(customer.api, 1, 1);

      const order = await placeOrder(customer.api, { paymentMethod });

      expect(order.paymentMethod).toBe(paymentMethod);
    });
  }

  test('deve aplicar cupom de 20% quando o valor mínimo é atingido', async ({
    customer,
  }) => {
    await addItem(customer.api, 4, 2);

    const order = await placeOrder(customer.api, { couponCode: 'SAVE20' });

    expect(order.subtotalInCents).toBe(259800);
    expect(order.discountInCents).toBe(51960);
    expect(order.totalInCents).toBe(207840);
    expect(order.couponCode).toBe('SAVE20');
  });

  test('não deve aplicar cupom abaixo do valor mínimo', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 1);

    const response = await customer.api.checkout({ couponCode: 'SAVE20' });

    expect(response.status).toBe(400);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'cupom abaixo do mínimo'
    );
    expect(error.error.code).toBe('coupon_minimum_not_met');
    expect(error.error.details).toMatchObject({
      couponCode: 'SAVE20',
      minimumSubtotalInCents: 50000,
    });
  });

  test('deve normalizar o código do cupom', async ({ customer }) => {
    await addItem(customer.api, 1, 1);

    const order = await placeOrder(customer.api, {
      couponCode: '  welcome10  ',
    });

    expect(order.couponCode).toBe('WELCOME10');
    expect(order.discountInCents).toBe(1990);
    expect(order.totalInCents).toBe(17910);
  });

  test('não deve finalizar compra com carrinho vazio', async ({
    customer,
  }) => {
    const response = await customer.api.checkout({});

    expect(response.status).toBe(400);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'checkout carrinho vazio'
    );
    expect(error.error.code).toBe('empty_cart');
  });

  test('não deve aceitar cupom inexistente', async ({ customer }) => {
    await addItem(customer.api, 1, 1);

    const response = await customer.api.checkout({ couponCode: 'NAOEXISTE' });

    expect(response.status).toBe(400);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'cupom inexistente'
    );
    expect(error.error.code).toBe('invalid_coupon');

    expect((await getProduct(customer.api, 1)).stock).toBe(10);
    const cart = await customer.api.getCart();
    expect(cart.body).toMatchObject({
      items: [{ productId: 1, quantity: 1 }],
    });

    const orders = await customer.api.listOrders();
    const body = expectSchema(
      orders.body,
      orderListSchema,
      'pedidos após cupom inválido'
    );
    expect(body.orders).toEqual([]);
  });

  test('deve tratar cupom em branco como ausência e rejeitar tipo inválido', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 1);

    const blankCoupon = await customer.api.checkout({ couponCode: '   ' });

    expect(blankCoupon.status).toBe(201);
    expect(blankCoupon.body).toMatchObject({
      discountInCents: 0,
      totalInCents: 19900,
    });

    await addItem(customer.api, 1, 1);

    const invalidType = await customer.api.checkout({
      couponCode: 123 as never,
    });

    expect(invalidType.status).toBe(400);

    const error = expectSchema(
      invalidType.body,
      errorResponseSchema,
      'cupom com tipo inválido'
    );
    expect(error.error.code).toBe('validation_error');
  });

  test('não deve aceitar forma de pagamento inválida', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 1);

    const response = await customer.api.checkout({
      paymentMethod: 'dinheiro',
    });

    expect(response.status).toBe(400);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'pagamento inválido'
    );
    expect(error.error.code).toBe('invalid_payment_method');
    expect(error.error.details).toMatchObject({
      allowed: ['pix', 'credit_card', 'boleto'],
    });

    expect((await getProduct(customer.api, 1)).stock).toBe(10);
    const cart = await customer.api.getCart();
    expect(cart.body).toMatchObject({
      items: [{ productId: 1, quantity: 1 }],
    });
  });

  test('deve revalidar o estoque no momento do checkout', async ({
    customer,
    createCustomer,
  }) => {
    const otherCustomer = await createCustomer();

    await addItem(customer.api, 4, 3);
    await addItem(otherCustomer.api, 4, 1);

    const otherOrder = await placeOrder(otherCustomer.api);
    expect(otherOrder.items[0]).toMatchObject({ productId: 4, quantity: 1 });

    const response = await customer.api.checkout({});

    expect(response.status, 'checkout concorrente').toBe(409);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'estoque esgotado no checkout'
    );
    expect(error.error.code).toBe('insufficient_stock');
    expect(error.error.details).toMatchObject({
      items: [{ productId: 4, available: 2, requested: 3 }],
    });

    const stockAfterCancellation = await otherCustomer.api.cancelOrder(
      otherOrder.id
    );
    expect(stockAfterCancellation.status).toBe(200);
    expect((await getProduct(customer.api, 4)).stock).toBe(3);
  });

  test('deve ser idempotente com a mesma Idempotency-Key e o mesmo payload', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 2);

    const first = await customer.api.checkout(
      { couponCode: 'WELCOME10' },
      { idempotencyKey: 'pedido-unico' }
    );
    expect(first.status).toBe(201);
    expect(first.headers['idempotent-replayed']).toBeUndefined();

    const replay = await customer.api.checkout(
      { couponCode: 'WELCOME10' },
      { idempotencyKey: 'pedido-unico' }
    );

    expect(replay.status).toBe(200);
    expect(replay.headers['idempotent-replayed']).toBe('true');
    expect(replay.body).toMatchObject({
      id: (first.body as { id: number }).id,
      totalInCents: 35820,
    });

    const orders = await customer.api.listOrders();
    const body = expectSchema(
      orders.body,
      orderListSchema,
      'pedidos após replay'
    );
    expect(body.orders).toHaveLength(1);

    expect((await getProduct(customer.api, 1)).stock).toBe(8);
  });

  test('não deve reutilizar a Idempotency-Key com payload diferente', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 1);

    const first = await customer.api.checkout(
      { couponCode: 'WELCOME10' },
      { idempotencyKey: 'chave-reutilizada' }
    );
    expect(first.status).toBe(201);

    await addItem(customer.api, 2, 1);

    const reuse = await customer.api.checkout(
      { couponCode: 'WELCOME10' },
      { idempotencyKey: 'chave-reutilizada' }
    );

    expect(reuse.status).toBe(409);

    const error = expectSchema(
      reuse.body,
      errorResponseSchema,
      'reuso de idempotency key'
    );
    expect(error.error.code).toBe('idempotency_key_reuse');
  });

  test('deve rejeitar Idempotency-Key com mais de 100 caracteres', async ({
    customer,
  }) => {
    await addItem(customer.api, 1, 1);

    const response = await customer.api.checkout(
      {},
      { idempotencyKey: 'x'.repeat(101) }
    );

    expect(response.status).toBe(400);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'idempotency key longa'
    );
    expect(error.error.code).toBe('invalid_idempotency_key');
  });

  test('deve exigir autenticação', async ({ checkoutApi }) => {
    const response = await checkoutApi.checkout({});

    expect(response.status).toBe(401);
  });
});
