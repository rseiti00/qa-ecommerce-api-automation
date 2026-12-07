import { test, expect } from '../support/fixtures';
import type {
  CurrentUserResponse,
  LoginResponse,
} from '../support/public-api.types';

test.describe('Autenticação de Usuário - /auth/login', () => {
  test('deve autenticar usuário válido e acessar /auth/me', async ({ publicApi }) => {
    const username = process.env.TEST_USERNAME || 'emilys';
    const password = process.env.TEST_PASSWORD || 'emilyspass';

    const loginResponse = await publicApi.login(username, password);

    expect(loginResponse.status()).toBe(200);
    const loginBody = (await loginResponse.json()) as LoginResponse;
    const token = loginBody.accessToken ?? loginBody.token;

    expect(typeof token).toBe('string');
    if (typeof token !== 'string') {
      throw new Error('Login não retornou token de acesso');
    }

    const meResponse = await publicApi.getCurrentUser(token);

    expect(meResponse.status()).toBe(200);
    const meBody = (await meResponse.json()) as CurrentUserResponse;
    expect(meBody.username).toBe(username);
  });

  test('deve rejeitar credenciais inválidas com erro', async ({ publicApi }) => {
    const response = await publicApi.login('emilys', 'senha_invalida_123');

    expect([400, 401]).toContain(response.status());
  });
});
