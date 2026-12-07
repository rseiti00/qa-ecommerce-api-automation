import { expect, test } from '../support/fixtures';
import {
  expectSchema,
  healthResponseSchema,
} from '../support/checkout-api.schemas';

test.describe('Disponibilidade - /health', () => {
  test('deve responder com o serviço disponível', async ({ checkoutApi }) => {
    const response = await checkoutApi.health();

    expect(response.status, 'GET /health').toBe(200);

    const health = expectSchema(
      response.body,
      healthResponseSchema,
      'health'
    );
    expect(health.status).toBe('ok');
    expect(health.service).toBe('checkout-api');
  });
});
