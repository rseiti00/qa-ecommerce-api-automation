import type { ErrorRequestHandler } from 'express';
import { ApiError } from '../errors';

export const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  next
) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details === undefined ? {} : { details: error.details }),
      },
    });
    return;
  }

  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({
      error: {
        code: 'invalid_json',
        message: 'Corpo da requisição não é um JSON válido',
      },
    });
    return;
  }

  console.error('[checkout-api] erro inesperado', error);
  res.status(500).json({
    error: {
      code: 'internal_error',
      message: 'Erro interno do servidor',
    },
  });
};
