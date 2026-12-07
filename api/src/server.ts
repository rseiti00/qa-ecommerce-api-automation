import { createApp } from './app';

const port = Number(
  process.env.CHECKOUT_API_PORT ?? process.env.PORT ?? 3000
);

if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  console.error('[checkout-api] porta inválida');
  process.exit(1);
}

const app = createApp();
const server = app.listen(port, () => {
  console.log(
    `[checkout-api] rodando em http://localhost:${port} (health: /health)`
  );
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
