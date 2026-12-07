import { expect, test, type APIRequestContext } from '@playwright/test';

type User = {
  id: number;
  username: string;
  name: string;
  createdAt: string;
};

type LoginBody = {
  token: string;
  user: User;
};

type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
};

type CartBody = {
  userId: number;
  items: Array<{
    productId: number;
    quantity: number;
    unitPriceInCents: number;
    totalInCents: number;
    stock: number;
  }>;
  totalItems: number;
  subtotalInCents: number;
  currency: string;
};

type ProductBody = {
  id: number;
  priceInCents: number;
  stock: number;
};

type OrderBody = {
  id: number;
  userId: number;
  status: string;
  items: Array<{ productId: number; quantity: number }>;
  subtotalInCents: number;
  discountInCents: number;
  totalInCents: number;
  currency: string;
  paymentMethod: string;
  couponCode?: string;
};

async function resetStore(request: APIRequestContext): Promise<void> {
  const resetToken = process.env.TEST_RESET_TOKEN;
  const response = await request.post('/__test__/reset', {
    headers: resetToken ? { 'x-test-reset-token': resetToken } : {},
  });

  expect(
    response.status(),
    'test reset must be enabled and authorized for the local API'
  ).toBe(204);
}

async function login(
  request: APIRequestContext,
  username = 'qa',
  password = 'qa123456'
): Promise<string> {
  const response = await request.post('/auth/login', {
    data: { username, password },
  });

  expect(response.status()).toBe(200);
  const body = (await response.json()) as LoginBody;
  expect(body.token).toBeTruthy();
  return body.token;
}

function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

async function addItem(
  request: APIRequestContext,
  token: string,
  productId: number,
  quantity: number
) {
  return request.post('/cart/items', {
    headers: authHeaders(token),
    data: { productId, quantity },
  });
}

async function getCart(
  request: APIRequestContext,
  token: string
): Promise<CartBody> {
  const response = await request.get('/cart', {
    headers: authHeaders(token),
  });
  expect(response.status()).toBe(200);
  return (await response.json()) as CartBody;
}

async function getProduct(
  request: APIRequestContext,
  productId: number
): Promise<ProductBody> {
  const response = await request.get(`/products/${productId}`);
  expect(response.status()).toBe(200);
  return (await response.json()) as ProductBody;
}

async function expectErrorCode(
  response: Awaited<ReturnType<APIRequestContext['post']>>,
  status: number,
  code: string
): Promise<ApiErrorBody> {
  expect(response.status()).toBe(status);
  const body = (await response.json()) as ApiErrorBody;
  expect(body.error.code).toBe(code);
  expect(body.error.message).toBeTruthy();
  return body;
}

test.describe('Checkout API local - fluxo da loja', () => {
  test.beforeEach(async ({ request }) => {
    await resetStore(request);
  });

  test('RUN-01 health check responde com serviço disponível', async ({ request }) => {
    const response = await request.get('/health');

    expect(response.status()).toBe(200);
    await expect(response).toBeOK();
    expect(await response.json()).toMatchObject({
      status: 'ok',
      service: 'checkout-api',
    });
  });

  test('AUTH-01 login válido retorna token e perfil público', async ({ request }) => {
    const response = await request.post('/auth/login', {
      data: { username: 'qa', password: 'qa123456' },
    });

    expect(response.status()).toBe(200);
    const body = (await response.json()) as LoginBody;
    expect(body.token).toBeTruthy();
    expect(body.user).toMatchObject({ id: 1, username: 'qa', name: 'QA User' });
    expect(body).not.toHaveProperty('passwordHash');
  });

  test('AUTH-02 login normaliza espaços e caixa do username', async ({ request }) => {
    const response = await request.post('/auth/login', {
      data: { username: '  QA  ', password: 'qa123456' },
    });

    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({
      user: { id: 1, username: 'qa' },
    });
  });

  test('AUTH-03 credenciais erradas e usuário desconhecido são rejeitados igualmente', async ({
    request,
  }) => {
    const wrongPassword = await request.post('/auth/login', {
      data: { username: 'qa', password: 'wrong-password' },
    });
    const unknownUser = await request.post('/auth/login', {
      data: { username: 'missing-user', password: 'wrong-password' },
    });

    const firstError = await expectErrorCode(
      wrongPassword,
      401,
      'invalid_credentials'
    );
    const secondError = await expectErrorCode(
      unknownUser,
      401,
      'invalid_credentials'
    );
    expect(secondError.error.message).toBe(firstError.error.message);
  });

  test('AUTH-04 login exige username e password em texto', async ({ request }) => {
    const missingUsername = await request.post('/auth/login', {
      data: { password: 'qa123456' },
    });
    const missingPassword = await request.post('/auth/login', {
      data: { username: 'qa' },
    });
    const invalidType = await request.post('/auth/login', {
      data: { username: 1, password: 'qa123456' },
    });

    await expectErrorCode(missingUsername, 400, 'validation_error');
    await expectErrorCode(missingPassword, 400, 'validation_error');
    await expectErrorCode(invalidType, 400, 'validation_error');
  });

  test('AUTH-05 /auth/me exige token válido e retorna o usuário autenticado', async ({
    request,
  }) => {
    const noToken = await request.get('/auth/me');
    const badToken = await request.get('/auth/me', {
      headers: { Authorization: 'Bearer invalid-token' },
    });
    await expectErrorCode(noToken, 401, 'unauthorized');
    await expectErrorCode(badToken, 401, 'unauthorized');

    const token = await login(request);
    const me = await request.get('/auth/me', {
      headers: authHeaders(token),
    });
    expect(me.status()).toBe(200);
    expect(await me.json()).toMatchObject({ id: 1, username: 'qa' });
  });

  test('AUTH-06 logout revoga o token', async ({ request }) => {
    const token = await login(request);
    const logout = await request.post('/auth/logout', {
      headers: authHeaders(token),
    });
    expect(logout.status()).toBe(204);

    const me = await request.get('/auth/me', {
      headers: authHeaders(token),
    });
    await expectErrorCode(me, 401, 'unauthorized');
  });

  test('AUTH-07 cadastro cria usuário e rejeita username duplicado ou inválido', async ({
    request,
  }) => {
    const created = await request.post('/auth/register', {
      data: { username: 'New.User', password: '123456', name: 'New User' },
    });
    expect(created.status()).toBe(201);
    expect(await created.json()).toMatchObject({
      user: { username: 'new.user', name: 'New User' },
    });

    const duplicate = await request.post('/auth/register', {
      data: { username: 'new.user', password: '123456' },
    });
    await expectErrorCode(duplicate, 409, 'username_taken');

    const invalidUsername = await request.post('/auth/register', {
      data: { username: 'x', password: '123456' },
    });
    await expectErrorCode(invalidUsername, 400, 'invalid_username');
  });

  test('CAT-01 catálogo lista os quatro produtos com dados seed', async ({
    request,
  }) => {
    const response = await request.get('/products');
    expect(response.status()).toBe(200);
    const body = (await response.json()) as {
      products: ProductBody[];
      total: number;
      skip: number;
      limit: number;
    };

    expect(body.total).toBe(4);
    expect(body.skip).toBe(0);
    expect(body.limit).toBe(20);
    expect(body.products.map((product) => product.id)).toEqual([1, 2, 3, 4]);
    expect(body.products[0]).toMatchObject({ priceInCents: 19900, stock: 10 });
  });

  test('CAT-02 busca e categoria filtram produtos sem diferenciar caixa', async ({
    request,
  }) => {
    const response = await request.get('/products', {
      params: { search: '  MOUSE ', category: 'PERIFERICOS' },
    });

    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({
      total: 1,
      products: [{ id: 2, title: 'Mouse Sem Fio' }],
    });
  });

  test('CAT-03 paginação valida limites e parâmetros', async ({ request }) => {
    const page = await request.get('/products', {
      params: { limit: '1', skip: '1' },
    });
    expect(page.status()).toBe(200);
    expect(await page.json()).toMatchObject({
      total: 4,
      skip: 1,
      limit: 1,
      products: [{ id: 2 }],
    });

    const invalid = await request.get('/products', {
      params: { limit: '101' },
    });
    await expectErrorCode(invalid, 400, 'validation_error');
  });

  test('CAT-04 detalhe de produto retorna 404 para ID inexistente', async ({
    request,
  }) => {
    expect((await request.get('/products/1')).status()).toBe(200);
    const missing = await request.get('/products/999');
    await expectErrorCode(missing, 404, 'product_not_found');
  });

  test('CART-01 carrinho inicial é vazio e usa BRL', async ({ request }) => {
    const token = await login(request);
    const cart = await getCart(request, token);

    expect(cart).toMatchObject({
      userId: 1,
      items: [],
      totalItems: 0,
      subtotalInCents: 0,
      currency: 'BRL',
    });
  });

  test('CART-02 adiciona e acumula quantidade do mesmo produto', async ({
    request,
  }) => {
    const token = await login(request);
    expect((await addItem(request, token, 1, 2)).status()).toBe(201);
    expect((await addItem(request, token, 1, 1)).status()).toBe(201);

    const cart = await getCart(request, token);
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0]).toMatchObject({
      productId: 1,
      quantity: 3,
      unitPriceInCents: 19900,
      totalInCents: 59700,
    });
    expect(cart.subtotalInCents).toBe(59700);
  });

  test('CART-03 calcula subtotal e total de unidades com vários itens', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);
    await addItem(request, token, 2, 2);

    const cart = await getCart(request, token);
    expect(cart.totalItems).toBe(3);
    expect(cart.subtotalInCents).toBe(37700);
    expect(cart.items.map((item) => item.productId)).toEqual([1, 2]);
  });

  test('CART-04 rejeita quantidade ausente, zero, fracionária e inválida', async ({
    request,
  }) => {
    const token = await login(request);
    const invalidPayloads = [
      { productId: 1 },
      { productId: 1, quantity: 0 },
      { productId: 1, quantity: 1.5 },
      { productId: '1', quantity: 1 },
    ];

    for (const data of invalidPayloads) {
      const response = await request.post('/cart/items', {
        headers: authHeaders(token),
        data,
      });
      await expectErrorCode(response, 400, 'validation_error');
    }

    expect((await getCart(request, token)).items).toHaveLength(0);
  });

  test('CART-05 produto inexistente não é adicionado', async ({ request }) => {
    const token = await login(request);
    const response = await addItem(request, token, 999, 1);

    await expectErrorCode(response, 404, 'product_not_found');
    expect((await getCart(request, token)).items).toHaveLength(0);
  });

  test('CART-06 aplica limite de estoque no add e rejeita produto sem estoque', async ({
    request,
  }) => {
    const token = await login(request);
    expect((await addItem(request, token, 2, 5)).status()).toBe(201);

    const overStock = await addItem(request, token, 2, 1);
    const stockError = await expectErrorCode(
      overStock,
      409,
      'insufficient_stock'
    );
    expect(stockError.error.details).toMatchObject({
      productId: 2,
      available: 5,
      requested: 6,
    });

    await expectErrorCode(
      await addItem(request, token, 3, 1),
      409,
      'insufficient_stock'
    );
    expect((await getCart(request, token)).items).toMatchObject([
      { productId: 2, quantity: 5 },
    ]);
  });

  test('CART-07 PATCH atualiza quantidade e recalcula valores', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);
    const updated = await request.patch('/cart/items/1', {
      headers: authHeaders(token),
      data: { quantity: 3 },
    });

    expect(updated.status()).toBe(200);
    expect(await updated.json()).toMatchObject({
      totalItems: 3,
      subtotalInCents: 59700,
      items: [{ productId: 1, quantity: 3, totalInCents: 59700 }],
    });
  });

  test('CART-08 PATCH com quantidade zero remove o item', async ({ request }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);
    const removed = await request.patch('/cart/items/1', {
      headers: authHeaders(token),
      data: { quantity: 0 },
    });

    expect(removed.status()).toBe(200);
    expect(await removed.json()).toMatchObject({
      items: [],
      totalItems: 0,
      subtotalInCents: 0,
    });
  });

  test('CART-09 PATCH rejeita quantidade acima do estoque e item ausente', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 2, 1);

    await expectErrorCode(
      await request.patch('/cart/items/2', {
        headers: authHeaders(token),
        data: { quantity: 6 },
      }),
      409,
      'insufficient_stock'
    );
    await expectErrorCode(
      await request.patch('/cart/items/1', {
        headers: authHeaders(token),
        data: { quantity: -1 },
      }),
      400,
      'validation_error'
    );
    await expectErrorCode(
      await request.patch('/cart/items/1', {
        headers: authHeaders(token),
        data: { quantity: 1 },
      }),
      404,
      'cart_item_not_found'
    );
    expect((await getCart(request, token)).items).toMatchObject([
      { productId: 2, quantity: 1 },
    ]);
  });

  test('CART-10 remove item e limpar carrinho são refletidos no GET', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);
    expect(
      (
        await request.delete('/cart/items/1', {
          headers: authHeaders(token),
        })
      ).status()
    ).toBe(204);
    await expectErrorCode(
      await request.delete('/cart/items/1', {
        headers: authHeaders(token),
      }),
      404,
      'cart_item_not_found'
    );

    await addItem(request, token, 2, 1);
    expect(
      (
        await request.delete('/cart', {
          headers: authHeaders(token),
        })
      ).status()
    ).toBe(204);
    expect((await getCart(request, token)).items).toHaveLength(0);
  });

  test('CART-11 carrinho exige autenticação', async ({ request }) => {
    const responses = [
      await request.get('/cart'),
      await request.post('/cart/items', { data: { productId: 1, quantity: 1 } }),
      await request.patch('/cart/items/1', { data: { quantity: 1 } }),
      await request.delete('/cart/items/1'),
      await request.delete('/cart'),
    ];

    for (const response of responses) {
      await expectErrorCode(response, 401, 'unauthorized');
    }
  });

  test('CART-12 carrinhos de usuários diferentes são isolados', async ({
    request,
  }) => {
    const qaToken = await login(request, 'qa');
    const qa2Token = await login(request, 'qa2');
    await addItem(request, qaToken, 1, 1);

    expect((await getCart(request, qa2Token)).items).toHaveLength(0);
  });

  test('CHK-01 checkout de carrinho vazio é rejeitado', async ({ request }) => {
    const token = await login(request);
    await expectErrorCode(
      await request.post('/checkout', { headers: authHeaders(token) }),
      400,
      'empty_cart'
    );
  });

  test('CHK-02 checkout sem cupom usa pix e atualiza pedido, estoque e carrinho', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);
    const response = await request.post('/checkout', {
      headers: authHeaders(token),
    });

    expect(response.status()).toBe(201);
    const order = (await response.json()) as OrderBody;
    expect(order).toMatchObject({
      userId: 1,
      status: 'confirmed',
      subtotalInCents: 19900,
      discountInCents: 0,
      totalInCents: 19900,
      currency: 'BRL',
      paymentMethod: 'pix',
    });
    expect((await getProduct(request, 1)).stock).toBe(9);
    expect((await getCart(request, token)).items).toHaveLength(0);
  });

  for (const paymentMethod of ['pix', 'credit_card', 'boleto'] as const) {
    test(`CHK-03 aceita pagamento ${paymentMethod}`, async ({ request }) => {
      const token = await login(request);
      await addItem(request, token, 1, 1);
      const response = await request.post('/checkout', {
        headers: authHeaders(token),
        data: { paymentMethod },
      });

      expect(response.status()).toBe(201);
      expect(await response.json()).toMatchObject({ paymentMethod });
    });
  }

  test('CHK-04 pagamento inválido não altera carrinho nem estoque', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);
    await expectErrorCode(
      await request.post('/checkout', {
        headers: authHeaders(token),
        data: { paymentMethod: 'cash' },
      }),
      400,
      'invalid_payment_method'
    );

    expect((await getProduct(request, 1)).stock).toBe(10);
    expect((await getCart(request, token)).items).toHaveLength(1);
  });

  test('CHK-05 cupom inválido não cria pedido nem altera estado', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);
    await expectErrorCode(
      await request.post('/checkout', {
        headers: authHeaders(token),
        data: { couponCode: 'NOT-A-COUPON' },
      }),
      400,
      'invalid_coupon'
    );

    expect((await getProduct(request, 1)).stock).toBe(10);
    expect((await getCart(request, token)).items).toHaveLength(1);
    const orders = await request.get('/orders', {
      headers: authHeaders(token),
    });
    expect(await orders.json()).toMatchObject({ orders: [] });
  });

  test('CHK-06 WELCOME10 aplica 10% e normaliza o código', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);
    const response = await request.post('/checkout', {
      headers: authHeaders(token),
      data: { couponCode: '  welcome10  ' },
    });

    expect(response.status()).toBe(201);
    expect(await response.json()).toMatchObject({
      couponCode: 'WELCOME10',
      subtotalInCents: 19900,
      discountInCents: 1990,
      totalInCents: 17910,
    });
  });

  test('CHK-07 SAVE20 abaixo do mínimo preserva carrinho e estoque', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 2);
    await addItem(request, token, 2, 1);
    const response = await request.post('/checkout', {
      headers: authHeaders(token),
      data: { couponCode: 'SAVE20' },
    });
    const error = await expectErrorCode(
      response,
      400,
      'coupon_minimum_not_met'
    );

    expect(error.error.details).toMatchObject({
      minimumSubtotalInCents: 50000,
    });
    expect((await getCart(request, token)).subtotalInCents).toBe(48700);
    expect((await getProduct(request, 1)).stock).toBe(10);
  });

  test('CHK-08 SAVE20 acima do mínimo calcula desconto corretamente', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 3);
    const response = await request.post('/checkout', {
      headers: authHeaders(token),
      data: { couponCode: 'SAVE20' },
    });

    expect(response.status()).toBe(201);
    expect(await response.json()).toMatchObject({
      couponCode: 'SAVE20',
      subtotalInCents: 59700,
      discountInCents: 11940,
      totalInCents: 47760,
    });
  });

  test('CHK-09 cupom vazio equivale a ausência e tipo inválido é rejeitado', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);
    const noCoupon = await request.post('/checkout', {
      headers: authHeaders(token),
      data: { couponCode: '   ' },
    });
    expect(noCoupon.status()).toBe(201);
    expect(await noCoupon.json()).toMatchObject({
      discountInCents: 0,
      totalInCents: 19900,
    });

    const invalidType = await request.post('/checkout', {
      headers: authHeaders(token),
      data: { couponCode: 123 },
    });
    await expectErrorCode(invalidType, 400, 'validation_error');
  });

  test('CHK-10 checkout revalida estoque entre usuários', async ({ request }) => {
    const qaToken = await login(request, 'qa');
    const qa2Token = await login(request, 'qa2');
    await addItem(request, qaToken, 2, 5);
    await addItem(request, qa2Token, 2, 5);

    expect(
      (
        await request.post('/checkout', {
          headers: authHeaders(qaToken),
        })
      ).status()
    ).toBe(201);
    await expectErrorCode(
      await request.post('/checkout', {
        headers: authHeaders(qa2Token),
      }),
      409,
      'insufficient_stock'
    );

    expect((await getProduct(request, 2)).stock).toBe(0);
    expect((await getCart(request, qa2Token)).items).toMatchObject([
      { productId: 2, quantity: 5 },
    ]);
  });

  test('CHK-11 replay com mesma chave retorna o mesmo pedido sem nova baixa', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);
    const headers = { ...authHeaders(token), 'Idempotency-Key': 'checkout-1' };
    const first = await request.post('/checkout', { headers });
    const firstOrder = (await first.json()) as OrderBody;
    const replay = await request.post('/checkout', { headers });

    expect(first.status()).toBe(201);
    expect(replay.status()).toBe(200);
    expect(replay.headers()['idempotent-replayed']).toBe('true');
    expect(await replay.json()).toMatchObject({ id: firstOrder.id });
    expect((await getProduct(request, 1)).stock).toBe(9);
    expect(await (await request.get('/orders', {
      headers: authHeaders(token),
    })).json()).toMatchObject({ orders: [{ id: firstOrder.id }] });
  });

  test('CHK-12 reutilizar chave com outro carrinho retorna conflito', async ({
    request,
  }) => {
    const token = await login(request);
    const headers = { ...authHeaders(token), 'Idempotency-Key': 'checkout-2' };
    await addItem(request, token, 1, 1);
    expect((await request.post('/checkout', { headers })).status()).toBe(201);

    await addItem(request, token, 2, 1);
    await expectErrorCode(
      await request.post('/checkout', { headers }),
      409,
      'idempotency_key_reuse'
    );
    expect((await getCart(request, token)).items).toMatchObject([
      { productId: 2, quantity: 1 },
    ]);
  });

  test('CHK-13 chave de idempotência acima de 100 caracteres é inválida', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);

    await expectErrorCode(
      await request.post('/checkout', {
        headers: {
          ...authHeaders(token),
          'Idempotency-Key': 'x'.repeat(101),
        },
      }),
      400,
      'invalid_idempotency_key'
    );
  });

  test('CHK-14 falhas de checkout não criam pedidos nem alteram estoque', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);
    await expectErrorCode(
      await request.post('/checkout', {
        headers: authHeaders(token),
        data: { couponCode: 'INVALID' },
      }),
      400,
      'invalid_coupon'
    );

    const orders = await request.get('/orders', {
      headers: authHeaders(token),
    });
    expect(await orders.json()).toMatchObject({ orders: [] });
    expect((await getProduct(request, 1)).stock).toBe(10);
    expect((await getCart(request, token)).items).toHaveLength(1);
  });

  test('ORD-01 lista somente pedidos do usuário autenticado', async ({
    request,
  }) => {
    const qaToken = await login(request, 'qa');
    const qa2Token = await login(request, 'qa2');
    await addItem(request, qaToken, 1, 1);
    const created = await request.post('/checkout', {
      headers: authHeaders(qaToken),
    });
    const order = (await created.json()) as OrderBody;

    const qaOrders = await request.get('/orders', {
      headers: authHeaders(qaToken),
    });
    const qa2Orders = await request.get('/orders', {
      headers: authHeaders(qa2Token),
    });
    expect(await qaOrders.json()).toMatchObject({ orders: [{ id: order.id }] });
    expect(await qa2Orders.json()).toMatchObject({ orders: [] });
  });

  test('ORD-02 consulta pedido próprio por ID', async ({ request }) => {
    const token = await login(request);
    await addItem(request, token, 1, 1);
    const created = await request.post('/checkout', {
      headers: authHeaders(token),
    });
    const order = (await created.json()) as OrderBody;
    const detail = await request.get(`/orders/${order.id}`, {
      headers: authHeaders(token),
    });

    expect(detail.status()).toBe(200);
    expect(await detail.json()).toMatchObject({
      id: order.id,
      userId: 1,
      status: 'confirmed',
      items: [{ productId: 1, quantity: 1 }],
    });
  });

  test('ORD-03 pedido de outro usuário não é revelado', async ({ request }) => {
    const qaToken = await login(request, 'qa');
    const qa2Token = await login(request, 'qa2');
    await addItem(request, qaToken, 1, 1);
    const created = await request.post('/checkout', {
      headers: authHeaders(qaToken),
    });
    const order = (await created.json()) as OrderBody;

    await expectErrorCode(
      await request.get(`/orders/${order.id}`, {
        headers: authHeaders(qa2Token),
      }),
      404,
      'order_not_found'
    );
  });

  test('ORD-04 cancelar pedido devolve estoque e não permite cancelamento duplicado', async ({
    request,
  }) => {
    const token = await login(request);
    await addItem(request, token, 1, 2);
    const created = await request.post('/checkout', {
      headers: authHeaders(token),
    });
    const order = (await created.json()) as OrderBody;

    const cancelled = await request.post(`/orders/${order.id}/cancel`, {
      headers: authHeaders(token),
    });
    expect(cancelled.status()).toBe(200);
    expect(await cancelled.json()).toMatchObject({
      id: order.id,
      status: 'cancelled',
    });
    expect((await getProduct(request, 1)).stock).toBe(10);

    await expectErrorCode(
      await request.post(`/orders/${order.id}/cancel`, {
        headers: authHeaders(token),
      }),
      409,
      'order_not_cancellable'
    );
    expect((await getProduct(request, 1)).stock).toBe(10);
  });

  test('ORD-05 endpoints de pedidos exigem autenticação', async ({ request }) => {
    await expectErrorCode(
      await request.get('/orders'),
      401,
      'unauthorized'
    );
    await expectErrorCode(
      await request.get('/orders/1'),
      401,
      'unauthorized'
    );
    await expectErrorCode(
      await request.post('/orders/1/cancel'),
      401,
      'unauthorized'
    );
  });
});
