import { defineConfig } from '@playwright/test';

const publicApiBaseUrl =
  process.env.PUBLIC_API_URL ?? process.env.BASE_URL ?? 'https://dummyjson.com';
const checkoutApiBaseUrl =
  process.env.CHECKOUT_API_URL ?? 'http://localhost:3000';

export default defineConfig({
  testDir: './tests',
  timeout: 15000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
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
      use: {
        baseURL: checkoutApiBaseUrl,
        extraHTTPHeaders: {
          'Content-Type': 'application/json',
        },
      },
    },
  ],
});
