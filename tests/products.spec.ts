import { test, expect } from '@playwright/test';

test.describe('Catálogo de Produtos - /products', () => {
  test('deve listar produtos com status 200 e estrutura válida', async ({ request }) => {
    const response = await request.get('/products?limit=10');

    expect(response.status()).toBe(200);
    const body = await response.json();

    expect(Array.isArray(body.products)).toBeTruthy();
    expect(body.products.length).toBeGreaterThan(0);

    const firstProduct = body.products[0];
    expect(firstProduct).toMatchObject({
      id: expect.any(Number),
      title: expect.any(String),
      price: expect.any(Number),
      stock: expect.any(Number),
    });
    expect(firstProduct.price).toBeGreaterThan(0);
  });

  test('deve buscar produtos por termo e retornar resultados correspondentes', async ({ request }) => {
    const query = 'phone';
    const response = await request.get(`/products/search?q=${query}`);

    expect(response.status()).toBe(200);
    const body = await response.json();

    expect(Array.isArray(body.products)).toBeTruthy();
    expect(body.products.length).toBeGreaterThan(0);

    const hasMatchingProduct = body.products.some(
      (product: { title?: string; description?: string; category?: string }) =>
        `${product.title ?? ''} ${product.description ?? ''} ${product.category ?? ''}`
          .toLowerCase()
          .includes(query.toLowerCase())
    );
    expect(hasMatchingProduct).toBeTruthy();
  });

  test('deve retornar 404 ao buscar produto com ID inexistente', async ({ request }) => {
    const response = await request.get('/products/999999');

    expect(response.status()).toBe(404);
  });
});