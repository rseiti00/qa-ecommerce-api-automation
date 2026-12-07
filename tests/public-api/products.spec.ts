import { test, expect } from '../support/fixtures';
import type { Product, ProductsResponse } from '../support/public-api.types';

test.describe('Catálogo de Produtos - /products', () => {
  test('deve listar produtos com status 200 e estrutura válida', async ({ publicApi }) => {
    const response = await publicApi.listProducts(10);

    expect(response.status()).toBe(200);
    const body = (await response.json()) as ProductsResponse;

    expect(Array.isArray(body.products)).toBeTruthy();
    expect(body.products.length).toBeGreaterThan(0);
    expect(body.products.length).toBeLessThanOrEqual(10);

    const firstProduct = body.products[0];
    expect(firstProduct).toMatchObject({
      id: expect.any(Number),
      title: expect.any(String),
      price: expect.any(Number),
      stock: expect.any(Number),
    });
    expect(firstProduct.price).toBeGreaterThan(0);
  });

  test('deve buscar produtos por termo e retornar resultados correspondentes', async ({ publicApi }) => {
    const query = 'phone';
    const response = await publicApi.searchProducts(query);

    expect(response.status()).toBe(200);
    const body = (await response.json()) as ProductsResponse;

    expect(Array.isArray(body.products)).toBeTruthy();
    expect(body.products.length).toBeGreaterThan(0);

    const hasMatchingProduct = body.products.some((product: Product) =>
      `${product.title ?? ''} ${product.description ?? ''} ${product.category ?? ''}`
        .toLowerCase()
        .includes(query.toLowerCase())
    );
    expect(hasMatchingProduct).toBeTruthy();
  });

  test('deve retornar 404 ao buscar produto com ID inexistente', async ({ publicApi }) => {
    const response = await publicApi.getProduct(999999);

    expect(response.status()).toBe(404);
  });
});
