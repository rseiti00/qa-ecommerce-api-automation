import { randomUUID } from 'node:crypto';
import { test as base, expect } from '@playwright/test';
import { CheckoutApiClient } from './checkout-api-client';
import type { PublicUser } from './checkout-api.types';
import { PublicApiClient } from './public-api-client';

const checkoutApiBaseUrl =
  process.env.CHECKOUT_API_URL ?? 'http://localhost:3000';

export interface CheckoutCustomer {
  token: string;
  user: PublicUser;
  credentials: {
    username: string;
    password: string;
  };
  /** Client já autenticado com o token deste cliente. */
  api: CheckoutApiClient;
}

export interface CreateCustomerOptions {
  username?: string;
  password?: string;
  name?: string;
}

type Fixtures = {
  publicApi: PublicApiClient;
  checkoutApi: CheckoutApiClient;
  resetCheckoutData: void;
  createCustomer: (
    options?: CreateCustomerOptions
  ) => Promise<CheckoutCustomer>;
  customer: CheckoutCustomer;
};

/**
 * Fixtures compartilhadas pelas duas suítes.
 *
 * - `publicApi`: client da DummyJSON (Fase 1).
 * - `checkoutApi`: client do serviço local, sem autenticação.
 * - `createCustomer`: registra um usuário único e devolve um client autenticado.
 * - `customer`: atalho para um único usuário autenticado por teste.
 * - `resetCheckoutData`: fixture automática que restaura o seed antes de cada teste.
 */
export const test = base.extend<Fixtures>({
  publicApi: async ({ request }, use) => {
    await use(new PublicApiClient(request));
  },

  checkoutApi: async ({ request }, use) => {
    await use(new CheckoutApiClient(request, checkoutApiBaseUrl));
  },

  /**
   * A API local guarda tudo em memória e é compartilhada por todos os testes.
   * Restaurar o seed antes de cada teste garante previsibilidade de estoque,
   * pedidos, cupons e tokens. Por isso o projeto `checkout-api` roda com
   * `workers: 1` no playwright.config.ts.
   */
  resetCheckoutData: [
    async ({ checkoutApi }, use) => {
      const response = await checkoutApi.reset();
      expect(response.status, 'POST /__test__/reset').toBe(204);
      await use();
    },
    { auto: true },
  ],

  createCustomer: async ({ checkoutApi }, use) => {
    await use(async (options = {}) => {
      const username = options.username ?? `qa-${randomUUID().slice(0, 8)}`;
      const password = options.password ?? 'qa123456';
      const name = options.name ?? 'Cliente de Teste';

      const response = await checkoutApi.register({
        username,
        password,
        name,
      });

      expect(
        response.status,
        `POST /auth/register (${username})`
      ).toBe(201);

      const { token, user } = response.body as {
        token: string;
        user: PublicUser;
      };

      return {
        token,
        user,
        credentials: { username, password },
        api: checkoutApi.withToken(token),
      };
    });
  },

  customer: async ({ createCustomer }, use) => {
    await use(await createCustomer());
  },
});

export { expect } from '@playwright/test';
