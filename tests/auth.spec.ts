import { test, expect } from '@playwright/test';

test.describe('Autenticação de Usuário - /auth/login', () => {
  test('deve autenticar usuário válido e acessar /auth/me', async ({ request }) => {
    const username = process.env.TEST_USERNAME || 'emilys';
    const password = process.env.TEST_PASSWORD || 'emilyspass';

    const loginResponse = await request.post('/auth/login', {
      data: { username, password },
    });

    expect(loginResponse.status()).toBe(200);
    const loginBody = await loginResponse.json();
    const token = loginBody.accessToken || loginBody.token;
    expect(token).toBeTruthy();

    const meResponse = await request.get('/auth/me', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    expect(meResponse.status()).toBe(200);
    const meBody = await meResponse.json();
    expect(meBody.username).toBe(username);
  });

  test('deve rejeitar credenciais inválidas com erro', async ({ request }) => {
    const response = await request.post('/auth/login', {
      data: {
        username: 'emilys',
        password: 'senha_invalida_123',
      },
    });

    expect([400, 401]).toContain(response.status());
  });
});