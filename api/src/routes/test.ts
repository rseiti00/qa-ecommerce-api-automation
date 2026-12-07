import { Router } from 'express';
import { ApiError } from '../errors';
import { resetStore } from '../store';

const router = Router();

router.post('/reset', (req, res) => {
  const resetEnabled =
    process.env.NODE_ENV !== 'production' ||
    process.env.ALLOW_TEST_RESET === 'true';

  if (!resetEnabled) {
    throw new ApiError(
      403,
      'test_reset_disabled',
      'Reset de dados desabilitado neste ambiente'
    );
  }

  const expectedToken = process.env.TEST_RESET_TOKEN;

  if (expectedToken && req.header('x-test-reset-token') !== expectedToken) {
    throw new ApiError(
      403,
      'invalid_reset_token',
      'Token de reset inválido'
    );
  }

  resetStore();
  res.status(204).send();
});

export default router;
