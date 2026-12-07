import { expect, test } from '../support/fixtures';
import {
  authResponseSchema,
  errorResponseSchema,
  expectSchema,
  publicUserSchema,
} from '../support/checkout-api.schemas';

test.describe('Autenticação - /auth', () => {
  test('deve autenticar usuário de seed e liberar rota protegida', async ({
    checkoutApi,
  }) => {
    const login = await checkoutApi.login({
      username: 'qa',
      password: 'qa123456',
    });

    expect(login.status, 'POST /auth/login').toBe(200);

    const auth = expectSchema(login.body, authResponseSchema, 'login');
    expect(auth.user.username).toBe('qa');

    const me = await checkoutApi.me({ token: auth.token });

    expect(me.status, 'GET /auth/me').toBe(200);

    const user = expectSchema(me.body, publicUserSchema, 'auth/me');
    expect(user.id).toBe(auth.user.id);
    expect(user.username).toBe('qa');
  });

  test('não deve expor senha nem hash na resposta de autenticação', async ({
    checkoutApi,
  }) => {
    const login = await checkoutApi.login({
      username: 'qa',
      password: 'qa123456',
    });
    const auth = expectSchema(login.body, authResponseSchema, 'login');

    expect(auth.user).not.toHaveProperty('password');
    expect(auth.user).not.toHaveProperty('passwordHash');
  });

  test('deve normalizar espaços e caixa do username no login', async ({
    checkoutApi,
  }) => {
    const response = await checkoutApi.login({
      username: '  QA  ',
      password: 'qa123456',
    });

    expect(response.status, 'login normalizado').toBe(200);

    const auth = expectSchema(
      response.body,
      authResponseSchema,
      'login normalizado'
    );
    expect(auth.user).toMatchObject({ id: 1, username: 'qa' });
  });

  test('deve responder igual para senha errada e usuário desconhecido', async ({
    checkoutApi,
  }) => {
    const wrongPassword = await checkoutApi.login({
      username: 'qa',
      password: 'senha-errada',
    });
    const unknownUser = await checkoutApi.login({
      username: 'usuario-inexistente',
      password: 'senha-errada',
    });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);

    const first = expectSchema(
      wrongPassword.body,
      errorResponseSchema,
      'senha errada'
    );
    const second = expectSchema(
      unknownUser.body,
      errorResponseSchema,
      'usuário desconhecido'
    );

    expect(second.error.code).toBe(first.error.code);
    expect(second.error.message).toBe(first.error.message);
  });

  test('deve validar campos e tipos do login', async ({ checkoutApi }) => {
    const payloads = [
      { password: 'qa123456' },
      { username: 'qa' },
      { username: 1, password: 'qa123456' },
    ];

    for (const payload of payloads) {
      const response = await checkoutApi.login(payload as never);

      expect(response.status, `login ${JSON.stringify(payload)}`).toBe(400);

      const error = expectSchema(
        response.body,
        errorResponseSchema,
        'login payload inválido'
      );
      expect(error.error.code).toBe('validation_error');
    }
  });

  test('deve rejeitar credenciais inválidas com 401', async ({
    checkoutApi,
  }) => {
    const response = await checkoutApi.login({
      username: 'qa',
      password: 'senha-errada',
    });

    expect(response.status).toBe(401);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'login inválido'
    );
    expect(error.error.code).toBe('invalid_credentials');
  });

  test('deve exigir token em rota protegida', async ({ checkoutApi }) => {
    const response = await checkoutApi.me({ token: null });

    expect(response.status).toBe(401);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'auth/me sem token'
    );
    expect(error.error.code).toBe('unauthorized');
  });

  test('deve rejeitar token inválido', async ({ checkoutApi }) => {
    const response = await checkoutApi.me({ token: 'token-inexistente' });

    expect(response.status).toBe(401);
  });

  test('deve registrar usuário e autenticar imediatamente', async ({
    checkoutApi,
  }) => {
    const response = await checkoutApi.register({
      username: 'novo.cliente',
      password: 'senha123',
      name: 'Novo Cliente',
    });

    expect(response.status, 'POST /auth/register').toBe(201);

    const auth = expectSchema(response.body, authResponseSchema, 'register');
    expect(auth.user.username).toBe('novo.cliente');
    expect(auth.user.name).toBe('Novo Cliente');

    const me = await checkoutApi.me({ token: auth.token });
    expect(me.status).toBe(200);
  });

  test('deve normalizar o username para minúsculas no registro', async ({
    checkoutApi,
  }) => {
    const response = await checkoutApi.register({
      username: 'Cliente.Novo',
      password: 'senha123',
      name: 'Cliente Novo',
    });

    expect(response.status, 'POST /auth/register').toBe(201);

    const auth = expectSchema(
      response.body,
      authResponseSchema,
      'register normalizado'
    );
    expect(auth.user.username).toBe('cliente.novo');
  });

  test('não deve permitir username duplicado', async ({
    checkoutApi,
    createCustomer,
  }) => {
    await createCustomer({ username: 'cliente.duplicado' });

    const response = await checkoutApi.register({
      username: 'cliente.duplicado',
      password: 'senha123',
    });

    expect(response.status).toBe(409);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'register duplicado'
    );
    expect(error.error.code).toBe('username_taken');
  });

  test('deve validar formato de username no registro', async ({
    checkoutApi,
  }) => {
    const response = await checkoutApi.register({
      username: 'ab',
      password: 'senha123',
    });

    expect(response.status).toBe(400);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'register username inválido'
    );
    expect(error.error.code).toBe('invalid_username');
  });

  test('deve validar tamanho mínimo da senha no registro', async ({
    checkoutApi,
  }) => {
    const response = await checkoutApi.register({
      username: 'cliente.senha.curta',
      password: '123',
    });

    expect(response.status).toBe(400);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'register senha inválida'
    );
    expect(error.error.code).toBe('invalid_password');
  });

  test('deve rejeitar registro sem campos obrigatórios', async ({
    checkoutApi,
  }) => {
    const response = await checkoutApi.register({
      username: 'cliente.sem.senha',
    } as never);

    expect(response.status).toBe(400);

    const error = expectSchema(
      response.body,
      errorResponseSchema,
      'register sem senha'
    );
    expect(error.error.code).toBe('validation_error');
  });

  test('deve invalidar o token após logout', async ({ customer }) => {
    const before = await customer.api.me();
    expect(before.status).toBe(200);

    const logout = await customer.api.logout();
    expect(logout.status, 'POST /auth/logout').toBe(204);

    const after = await customer.api.me();
    expect(after.status).toBe(401);
  });
});
