import { z } from 'zod';

/**
 * Contrato observado via HTTP.
 *
 * Os schemas são intencionalmente tolerantes a campos extras (z.object ignora
 * chaves desconhecidas), permitindo que a API evolua sem quebrar a suíte.
 * Campos obrigatórios, tipos e enums, por outro lado, são verificados.
 */

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    details: z.unknown().optional(),
  }),
});

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.string().min(1),
  timestamp: z.string().min(1),
});

export const publicUserSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().min(1),
  name: z.string().min(1),
  createdAt: z.string().min(1),
});

export const authResponseSchema = z.object({
  token: z.string().min(1),
  user: publicUserSchema,
});

export const productSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1),
  description: z.string(),
  category: z.string().min(1),
  priceInCents: z.number().int().nonnegative(),
  stock: z.number().int().nonnegative(),
});

export const productListSchema = z.object({
  products: z.array(productSchema),
  total: z.number().int().nonnegative(),
  skip: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
});

export const cartItemSchema = z.object({
  productId: z.number().int().positive(),
  title: z.string().min(1),
  quantity: z.number().int().positive(),
  unitPriceInCents: z.number().int().nonnegative(),
  totalInCents: z.number().int().nonnegative(),
  stock: z.number().int().nonnegative(),
});

export const cartSchema = z.object({
  userId: z.number().int().positive(),
  items: z.array(cartItemSchema),
  totalItems: z.number().int().nonnegative(),
  subtotalInCents: z.number().int().nonnegative(),
  currency: z.literal('BRL'),
});

export const orderItemSchema = z.object({
  productId: z.number().int().positive(),
  title: z.string().min(1),
  quantity: z.number().int().positive(),
  unitPriceInCents: z.number().int().nonnegative(),
  totalInCents: z.number().int().nonnegative(),
});

export const orderSchema = z.object({
  id: z.number().int().positive(),
  userId: z.number().int().positive(),
  status: z.enum(['confirmed', 'cancelled']),
  items: z.array(orderItemSchema).min(1),
  subtotalInCents: z.number().int().nonnegative(),
  discountInCents: z.number().int().nonnegative(),
  totalInCents: z.number().int().nonnegative(),
  currency: z.literal('BRL'),
  couponCode: z.string().optional(),
  paymentMethod: z.enum(['pix', 'credit_card', 'boleto']),
  createdAt: z.string().min(1),
  cancelledAt: z.string().optional(),
});

export const orderListSchema = z.object({
  orders: z.array(orderSchema),
});

/**
 * Valida um payload contra um schema e devolve o valor já tipado.
 * Em caso de falha, lança um erro com a lista de problemas encontrados,
 * o que torna o diagnóstico do teste muito mais direto.
 */
export function expectSchema<T>(
  payload: unknown,
  schema: z.ZodType<T>,
  label: string
): T {
  const result = schema.safeParse(payload);

  if (!result.success) {
    const issues = result.error.issues
      .map(
        (issue) =>
          `  - ${issue.path.length > 0 ? issue.path.join('.') : '(raiz)'}: ${issue.message}`
      )
      .join('\n');

    throw new Error(`Contrato inválido em ${label}:\n${issues}`);
  }

  return result.data;
}
