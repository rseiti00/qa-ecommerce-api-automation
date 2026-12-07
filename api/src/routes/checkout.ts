import { Router } from 'express';
import { ApiError } from '../errors';
import { getAuth, requireAuth } from '../middleware/auth';
import { hashPayload } from '../security';
import { getStore } from '../store';
import type { Order, OrderItem, PaymentMethod } from '../types';
import { readOptionalString } from '../validation';

const router = Router();

const PAYMENT_METHODS: PaymentMethod[] = ['pix', 'credit_card', 'boleto'];

router.post('/', requireAuth, (req, res) => {
  const { userId } = getAuth(req);
  const store = getStore();
  const paymentMethod = (
    readOptionalString(req.body?.paymentMethod, 'paymentMethod') ?? 'pix'
  )
    .trim()
    .toLowerCase() as PaymentMethod;

  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    throw new ApiError(
      400,
      'invalid_payment_method',
      'Forma de pagamento inválida',
      { allowed: PAYMENT_METHODS }
    );
  }

  const couponCode =
    readOptionalString(req.body?.couponCode, 'couponCode')
      ?.trim()
      .toUpperCase() || undefined;
  const idempotencyKey =
    req.header('idempotency-key')?.trim() || undefined;

  if (idempotencyKey && idempotencyKey.length > 100) {
    throw new ApiError(
      400,
      'invalid_idempotency_key',
      'Idempotency-Key deve ter no máximo 100 caracteres'
    );
  }

  const cart = store.carts.get(userId) ?? new Map<number, number>();
  const cartEntries = [...cart.entries()].sort(
    ([leftProductId], [rightProductId]) => leftProductId - rightProductId
  );
  const requestHash = hashPayload({
    paymentMethod,
    couponCode: couponCode ?? null,
    items: cartEntries,
  });

  if (idempotencyKey) {
    const existing = store.idempotency.get(`${userId}:${idempotencyKey}`);

    if (existing) {
      if (cartEntries.length > 0 && existing.requestHash !== requestHash) {
        throw new ApiError(
          409,
          'idempotency_key_reuse',
          'Idempotency-Key já foi utilizada com um payload diferente'
        );
      }

      const existingOrder = store.orders.get(existing.orderId);

      if (!existingOrder) {
        throw new ApiError(
          500,
          'order_state_inconsistent',
          'Pedido associado à chave de idempotência não encontrado'
        );
      }

      res.set('Idempotent-Replayed', 'true').status(200).json(existingOrder);
      return;
    }
  }

  if (cartEntries.length === 0) {
    throw new ApiError(400, 'empty_cart', 'Carrinho vazio');
  }

  const insufficientStock = cartEntries
    .map(([productId, quantity]) => {
      const product = store.products.get(productId);
      return {
        productId,
        available: product?.stock ?? 0,
        requested: quantity,
      };
    })
    .filter((item) => item.requested > item.available);

  if (insufficientStock.length > 0) {
    throw new ApiError(
      409,
      'insufficient_stock',
      'Estoque insuficiente para concluir o checkout',
      { items: insufficientStock }
    );
  }

  const items: OrderItem[] = cartEntries.map(([productId, quantity]) => {
    const product = store.products.get(productId);

    if (!product) {
      throw new ApiError(
        409,
        'product_unavailable',
        'Produto não está mais disponível',
        { productId }
      );
    }

    return {
      productId,
      title: product.title,
      quantity,
      unitPriceInCents: product.priceInCents,
      totalInCents: product.priceInCents * quantity,
    };
  });

  const subtotalInCents = items.reduce(
    (total, item) => total + item.totalInCents,
    0
  );
  let discountInCents = 0;

  if (couponCode) {
    const coupon = store.coupons.get(couponCode);

    if (!coupon) {
      throw new ApiError(400, 'invalid_coupon', 'Cupom inválido', {
        couponCode,
      });
    }

    if (subtotalInCents < coupon.minimumSubtotalInCents) {
      throw new ApiError(
        400,
        'coupon_minimum_not_met',
        'Cupom não aplicável para este valor',
        {
          couponCode,
          minimumSubtotalInCents: coupon.minimumSubtotalInCents,
        }
      );
    }

    discountInCents = Math.round(
      (subtotalInCents * coupon.percentOff) / 100
    );
  }

  for (const item of items) {
    const product = store.products.get(item.productId);

    if (!product) {
      throw new ApiError(
        409,
        'product_unavailable',
        'Produto não está mais disponível',
        { productId: item.productId }
      );
    }

    product.stock -= item.quantity;
  }

  const order: Order = {
    id: store.nextOrderId++,
    userId,
    status: 'confirmed',
    items,
    subtotalInCents,
    discountInCents,
    totalInCents: subtotalInCents - discountInCents,
    currency: 'BRL',
    couponCode,
    paymentMethod,
    createdAt: new Date().toISOString(),
  };

  store.orders.set(order.id, order);
  store.carts.delete(userId);

  if (idempotencyKey) {
    store.idempotency.set(`${userId}:${idempotencyKey}`, {
      requestHash,
      orderId: order.id,
    });
  }

  res.status(201).json(order);
});

export default router;
