import { defineConfig } from '@playwright/test';

const publicApiBaseUrl =
  process.env.PUBLIC_API_URL ?? process.env.BASE_URL ?? 'https://dummyjson.com';

const checkoutApiPort = process.env.CHECKOUT_API_PORT ?? '3000';
const checkoutApiBaseUrl =
  process.env.CHECKOUT_API_URL ?? `http://localhost:${checkoutApiPort}`;

/**
 * Só sobe o serviço local quando a URL aponta para a própria máquina.
 * Se `CHECKOUT_API_URL` apontar para um ambiente remoto, o Playwright não
 * tenta iniciar nada e usa o serviço já disponível.
 */
const isLocalCheckoutApi = ['localhost', '127.0.0.1'].includes(
  new URL(checkoutApiBaseUrl).hostname
);

export default defineConfig({
  testDir: './tests',
  timeout: 15000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  webServer: isLocalCheckoutApi
    ? {
        command: 'npm run api:start',
        url: `${checkoutApiBaseUrl.replace(/\/$/, '')}/health`,
        reuseExistingServer: !process.env.CI,
        timeout: 60000,
      }
    : undefined,
  projects: [
    {
      name: 'public-api',
      testDir: './tests/public-api',
      use: {
        baseURL: publicApiBaseUrl,
        extraHTTPHeaders: {
          'Content-Type': 'application/json',
        },
      },
    },
    {
      name: 'checkout-api',
      testDir: './tests/checkout-api',
      fullyParallel: false,
      /**
       * O serviço local guarda tudo em memória e é compartilhado por todos os
       * testes. Rodar com um worker evita que um teste altere o estado de outro
       * (estoque, pedidos, tokens) enquanto eles executam em paralelo.
       */
      workers: 1,
      use: {
        baseURL: checkoutApiBaseUrl,
        extraHTTPHeaders: {
          'Content-Type': 'application/json',
        },
      },
    },
  ],
});
