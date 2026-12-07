import { Router } from 'express';
import { ApiError } from '../errors';
import { getAuth, requireAuth } from '../middleware/auth';
import {
  createAccessToken,
  hashPassword,
  verifyPassword,
} from '../security';
import { toPublicUser } from '../serializers';
import { getStore } from '../store';
import { readOptionalString, readString } from '../validation';

const router = Router();

router.post('/register', (req, res) => {
  const username = readString(req.body?.username, 'username')
    .trim()
    .toLowerCase();
  const password = readString(req.body?.password, 'password');
  const name =
    readOptionalString(req.body?.name, 'name')?.trim() || username;

  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    throw new ApiError(
      400,
      'invalid_username',
      'Username deve ter entre 3 e 30 caracteres e usar apenas letras, números, ponto, hífen ou underscore'
    );
  }

  if (password.length < 6 || password.length > 128) {
    throw new ApiError(
      400,
      'invalid_password',
      'Senha deve ter entre 6 e 128 caracteres'
    );
  }

  if (name.length > 80) {
    throw new ApiError(
      400,
      'invalid_name',
      'Nome deve ter no máximo 80 caracteres'
    );
  }

  const store = getStore();

  if (store.usersByUsername.has(username)) {
    throw new ApiError(409, 'username_taken', 'Username já está em uso');
  }

  const user = {
    id: store.nextUserId++,
    username,
    name,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  store.users.set(user.id, user);
  store.usersByUsername.set(username, user.id);

  const token = createAccessToken();
  store.tokens.set(token, user.id);

  res.status(201).json({
    token,
    user: toPublicUser(user),
  });
});

router.post('/login', (req, res) => {
  const username = readString(req.body?.username, 'username')
    .trim()
    .toLowerCase();
  const password = readString(req.body?.password, 'password');
  const store = getStore();
  const userId = store.usersByUsername.get(username);
  const user = userId === undefined ? undefined : store.users.get(userId);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new ApiError(
      401,
      'invalid_credentials',
      'Usuário ou senha inválidos'
    );
  }

  const token = createAccessToken();
  store.tokens.set(token, user.id);

  res.json({
    token,
    user: toPublicUser(user),
  });
});

router.get('/me', requireAuth, (req, res) => {
  const { userId } = getAuth(req);
  const user = getStore().users.get(userId);

  if (!user) {
    throw new ApiError(401, 'unauthorized', 'Usuário do token não encontrado');
  }

  res.json(toPublicUser(user));
});

router.post('/logout', requireAuth, (req, res) => {
  const { token } = getAuth(req);
  getStore().tokens.delete(token);
  res.status(204).send();
});

export default router;
