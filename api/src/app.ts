import express from 'express';
import { ApiError } from './errors';
import { errorHandler } from './middleware/error-handler';
import authRoutes from './routes/auth';
import cartRoutes from './routes/cart';
import checkoutRoutes from './routes/checkout';
import ordersRoutes from './routes/orders';
import productsRoutes from './routes/products';
import testRoutes from './routes/test';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'checkout-api',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/auth', authRoutes);
  app.use('/products', productsRoutes);
  app.use('/cart', cartRoutes);
  app.use('/checkout', checkoutRoutes);
  app.use('/orders', ordersRoutes);
  app.use('/__test__', testRoutes);

  app.use((_req, _res, next) => {
    next(new ApiError(404, 'not_found', 'Recurso não encontrado'));
  });

  app.use(errorHandler);

  return app;
}
