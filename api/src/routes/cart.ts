import { Router } from 'express';
import { buildCart } from '../cart';
import { ApiError } from '../errors';
import { getAuth, requireAuth } from '../middleware/auth';
import { getStore } from '../store';
import {
  parsePositiveIntegerString,
  readNonNegativeInteger,
  readPositiveInteger,
} from '../validation';

const router = Router();

router.use(requireAuth);

router.get('/', (req, res) => {
  const { userId } = getAuth(req);
  res.json(buildCart(getStore(), userId));
});

router.post('/items', (req, res) => {
  const { userId } = getAuth(req);
  const productId = readPositiveInteger(req.body?.productId, 'productId');
  const quantity = readPositiveInteger(req.body?.quantity, 'quantity');
  const store = getStore();
  const product = store.products.get(productId);

  if (!product) {
    throw new ApiError(404, 'product_not_found', 'Produto não encontrado');
  }

  const cart = store.carts.get(userId) ?? new Map<number, number>();
  const nextQuantity = (cart.get(productId) ?? 0) + quantity;

  if (nextQuantity > product.stock) {
    throw new ApiError(
      409,
      'insufficient_stock',
      'Estoque insuficiente para adicionar o item',
      {
        productId,
        available: product.stock,
        requested: nextQuantity,
      }
    );
  }

  cart.set(productId, nextQuantity);
  store.carts.set(userId, cart);

  res.status(201).json(buildCart(store, userId));
});

router.patch('/items/:productId', (req, res) => {
  const { userId } = getAuth(req);
  const productId = parsePositiveIntegerString(
    req.params.productId,
    'productId'
  );
  const quantity = readNonNegativeInteger(req.body?.quantity, 'quantity');
  const store = getStore();
  const product = store.products.get(productId);

  if (!product) {
    throw new ApiError(404, 'product_not_found', 'Produto não encontrado');
  }

  const cart = store.carts.get(userId) ?? new Map<number, number>();

  if (!cart.has(productId)) {
    throw new ApiError(
      404,
      'cart_item_not_found',
      'Item não encontrado no carrinho'
    );
  }

  if (quantity === 0) {
    cart.delete(productId);
  } else {
    if (quantity > product.stock) {
      throw new ApiError(
        409,
        'insufficient_stock',
        'Estoque insuficiente para atualizar o item',
        {
          productId,
          available: product.stock,
          requested: quantity,
        }
      );
    }

    cart.set(productId, quantity);
  }

  store.carts.set(userId, cart);

  res.json(buildCart(store, userId));
});

router.delete('/items/:productId', (req, res) => {
  const { userId } = getAuth(req);
  const productId = parsePositiveIntegerString(
    req.params.productId,
    'productId'
  );
  const store = getStore();
  const cart = store.carts.get(userId) ?? new Map<number, number>();

  if (!cart.delete(productId)) {
    throw new ApiError(
      404,
      'cart_item_not_found',
      'Item não encontrado no carrinho'
    );
  }

  store.carts.set(userId, cart);

  res.status(204).send();
});

router.delete('/', (req, res) => {
  const { userId } = getAuth(req);
  getStore().carts.delete(userId);
  res.status(204).send();
});

export default router;
