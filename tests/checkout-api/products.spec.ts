import { expect, test } from '../support/fixtures';
import {
  errorResponseSchema,
  expectSchema,
  productListSchema,
  productSchema,
} from '../support/checkout-api.schemas';

test.describe('Catálogo - /products', () => {
  test('deve listar produtos com contrato válido e paginação padrão', async ({
    checkoutApi,
  }) => {
    const response = await checkoutApi.listProducts();

    expect(response.status, 'GET /products').toBe(200);

    const body = expectSchema(
      response.body,
      productListSchema,
      'products'
    );

    expect(body.total).toBe(4);
    expect(body.products).toHaveLength(4);
    expect(body.skip).toBe(0);
    expect(body.limit).toBe(20);
  });

  test('deve respeitar limit e skip', async ({ checkoutApi }) => {
    const firstPage = await checkoutApi.listProducts({ limit: 2, skip: 0 });
    const first = expectSchema(
      firstPage.body,
      productListSchema,
      'products primeira página'
    );

    expect(first.products.map((product) => product.id)).toEqual([1, 2]);

    const secondPage = await checkoutApi.listProducts({ limit: 2, skip: 2 });
    const second = expectSchema(
      secondPage.body,
      productListSchema,
      'products segunda página'
    );

    expect(second.products.map((product) => product.id)).toEqual([3, 4]);
  });

  test('deve buscar produto por termo', async ({ checkoutApi }) => {
    const response = await checkoutApi.listProducts({ search: 'teclado' });

    expect(response.status).toBe(200);

    const body = expectSchema(
      response.body,
      productListSchema,
      'products busca'
    );

    expect(body.total).toBe(1);
    expect(body.products[0]).toMatchObject({
      id: 1,
      title: 'Teclado Mecânico',
      priceInCents: 19900,
      stock: 10,
    });
  });

  test('deve filtrar produtos por categoria', async ({ checkoutApi }) => {
    const response = await checkoutApi.listProducts({
      category: 'perifericos',
    });

    const body = expectSchema(
      response.body,
      productListSchema,
      'products categoria'
    );

    expect(body.total).toBe(2);
    expect(body.products.every((p) => p.category === 'perifericos')).toBe(true);
  });

  test('deve retornar lista vazia quando a busca não encontra resultados', async ({
    checkoutApi,
  }) => {
    const response = await checkoutApi.listProducts({
      search: 'produto-inexistente',
    });

    const body = expectSchema(
      response.body,
      productListSchema,
      'products busca vazia'
    );

    expect(body.total).toBe(0);
    expect(body.products).toEqual([]);
  });

  test('deve combinar busca e categoria ignorando caixa e espaços', async ({
    checkoutApi,
  }) => {
    const response = await checkoutApi.listProducts({
      search: '  MOUSE ',
      category: 'PERIFERICOS',
    });

    expect(response.status).toBe(200);

    const body = expectSchema(
      response.body,
      productListSchema,
      'products busca e categoria'
    );

    expect(body.total).toBe(1);
    expect(body.products[0]).toMatchObject({
      id: 2,
      title: 'Mouse Sem Fio',
    });
  });

  test('deve consultar um produto pelo id', async ({ checkoutApi }) => {
    const response = await checkoutApi.getProduct(1);

    expect(response.status).toBe(200);

    const product = expectSchema(
      response.body,
      productSchema,
      'products/1'
    );

    expect(product).toMatchObject({
      id: 1,
      title: 'Teclado Mecânico',
      category: 'perifericos',
      priceInCents: 19900,
      stock: 10,
    });
  });

  test('deve retornar 404 para produto inexistente', async ({
    checkoutApi,
  }) => {
    const response = await checkoutApi.getProduct(999);

    expect(response.status).toBe(404);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'products/999'
    );
    expect(error.error.code).toBe('product_not_found');
  });

  test('deve retornar 400 para id inválido', async ({ checkoutApi }) => {
    const response = await checkoutApi.getProduct('abc');

    expect(response.status).toBe(400);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'products/abc'
    );
    expect(error.error.code).toBe('validation_error');
  });

  test('deve rejeitar limit fora do intervalo permitido', async ({
    checkoutApi,
  }) => {
    const response = await checkoutApi.listProducts({ limit: 0 });

    expect(response.status).toBe(400);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'products limit=0'
    );
    expect(error.error.code).toBe('validation_error');
  });
});
