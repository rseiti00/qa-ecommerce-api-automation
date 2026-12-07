import { ApiError } from './errors';

export function readString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new ApiError(400, 'validation_error', `${field} é obrigatório`, {
      field,
    });
  }

  return value;
}

export function readOptionalString(
  value: unknown,
  field: string
): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== 'string') {
    throw new ApiError(400, 'validation_error', `${field} deve ser um texto`, {
      field,
    });
  }

  return value;
}

export function readPositiveInteger(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new ApiError(
      400,
      'validation_error',
      `${field} deve ser um inteiro positivo`,
      { field }
    );
  }

  return value;
}

export function readNonNegativeInteger(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new ApiError(
      400,
      'validation_error',
      `${field} deve ser um inteiro maior ou igual a zero`,
      { field }
    );
  }

  return value;
}

export function parsePositiveIntegerString(
  value: unknown,
  field: string
): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new ApiError(
      400,
      'validation_error',
      `${field} deve ser um inteiro positivo`,
      { field }
    );
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new ApiError(
      400,
      'validation_error',
      `${field} deve ser um inteiro positivo`,
      { field }
    );
  }

  return parsed;
}

export function parseQueryInteger(
  value: unknown,
  field: string,
  defaultValue: number,
  min: number,
  max: number
): number {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new ApiError(
      400,
      'validation_error',
      `${field} deve ser um inteiro entre ${min} e ${max}`,
      { field }
    );
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    throw new ApiError(
      400,
      'validation_error',
      `${field} deve ser um inteiro entre ${min} e ${max}`,
      { field }
    );
  }

  return parsed;
}
