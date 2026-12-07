import { test as base } from '@playwright/test';
import { PublicApiClient } from './public-api-client';

type PublicApiFixtures = {
  publicApi: PublicApiClient;
};

/**
 * Fixture compartilhada pelos testes da API pública.
 * Centralizar o client evita repetir URLs, headers e payloads em cada spec.
 */
export const test = base.extend<PublicApiFixtures>({
  publicApi: async ({ request }, use) => {
    await use(new PublicApiClient(request));
  },
});

export { expect } from '@playwright/test';
