import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../errors';
import { getStore } from '../store';

export interface AuthenticatedRequest extends Request {
  userId: number;
  token: string;
}

export function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const header = req.header('authorization');

  if (!header || !header.toLowerCase().startsWith('bearer ')) {
    throw new ApiError(401, 'unauthorized', 'Token de acesso ausente');
  }

  const token = header.slice('bearer '.length).trim();

  if (!token) {
    throw new ApiError(401, 'unauthorized', 'Token de acesso ausente');
  }

  const userId = getStore().tokens.get(token);

  if (!userId) {
    throw new ApiError(401, 'unauthorized', 'Token de acesso inválido');
  }

  const authenticated = req as AuthenticatedRequest;
  authenticated.userId = userId;
  authenticated.token = token;

  next();
}

export function getAuth(req: Request): AuthenticatedRequest {
  return req as AuthenticatedRequest;
}
