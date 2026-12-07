import { Router } from 'express';
import { ApiError } from '../errors';
import { getAuth, requireAuth } from '../middleware/auth';
import { getStore } from '../store';
import { parsePositiveIntegerString } from '../validation';

const router = Router();

router.use(requireAuth);

router.get('/', (req, res) => {
  const { userId } = getAuth(req);
  const orders = [...getStore().orders.values()]
    .filter((order) => order.userId === userId)
    .sort((left, right) => right.id - left.id);

  res.json({ orders });
});

router.get('/:id', (req, res) => {
  const { userId } = getAuth(req);
  const id = parsePositiveIntegerString(req.params.id, 'id');
  const order = getStore().orders.get(id);

  if (!order || order.userId !== userId) {
    throw new ApiError(404, 'order_not_found', 'Pedido não encontrado');
  }

  res.json(order);
});

router.post('/:id/cancel', (req, res) => {
  const { userId } = getAuth(req);
  const id = parsePositiveIntegerString(req.params.id, 'id');
  const store = getStore();
  const order = store.orders.get(id);

  if (!order || order.userId !== userId) {
    throw new ApiError(404, 'order_not_found', 'Pedido não encontrado');
  }

  if (order.status !== 'confirmed') {
    throw new ApiError(
      409,
      'order_not_cancellable',
      'Somente pedidos confirmados podem ser cancelados',
      { status: order.status }
    );
  }

  for (const item of order.items) {
    const product = store.products.get(item.productId);

    if (product) {
      product.stock += item.quantity;
    }
  }

  order.status = 'cancelled';
  order.cancelledAt = new Date().toISOString();

  res.json(order);
});

export default router;
