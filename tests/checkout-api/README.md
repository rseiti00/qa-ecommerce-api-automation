# Suíte do Checkout API (Fase 3)

Testes automatizados do serviço local em [`api/`](../../api/README.md), usando **Playwright** com `request` e **TypeScript**.

## Como rodar

```bash
npm run test:checkout
```

O Playwright sobe a API automaticamente quando `CHECKOUT_API_URL` aponta para `localhost` (ou `127.0.0.1`). Se você já tiver o serviço rodando, ele é reaproveitado.

Para rodar apenas um arquivo:

```bash
npx playwright test tests/checkout-api/checkout.spec.ts --project=checkout-api
```

Para abrir o modo interativo:

```bash
npx playwright test --project=checkout-api --ui
```

## Estrutura

| Arquivo                     | Cobertura                                                        |
| --------------------------- | ---------------------------------------------------------------- |
| `auth.spec.ts`              | Registro, login, `/auth/me`, logout, token inválido e validações  |
| `products.spec.ts`          | Listagem, paginação, busca, categoria, contrato e erros           |
| `cart.spec.ts`              | Inclusão, atualização, remoção, estoque e isolamento              |
| `checkout.spec.ts`          | Cupons, desconto, estoque, idempotência e validações              |
| `orders.spec.ts`            | Listagem, consulta, isolamento, cancelamento e estoque            |
| `store.spec.ts`             | Fluxo da loja ponta a ponta em um único arquivo, sem fixtures     |

Os arquivos de apoio ficam em [`tests/support`](../support):

- `checkout-api-client.ts` — encapsula as chamadas HTTP;
- `checkout-api.types.ts` — tipos das respostas;
- `checkout-api.schemas.ts` — contratos validados em runtime com zod;
- `checkout-helpers.ts` — atalhos para carrinho, checkout e produtos;
- `fixtures.ts` — fixtures `checkoutApi`, `customer` e `createCustomer`.

## Isolamento entre testes

O serviço guarda tudo em memória e é compartilhado pelos testes. Para manter a suíte determinística:

1. Os testes chamam `POST /__test__/reset` antes de cada caso (pela fixture automática `resetCheckoutData` ou pelo `beforeEach`).
2. A fixture `createCustomer` registra um usuário único (`qa-<uuid>`) e devolve um client autenticado.
3. O projeto `checkout-api` roda com `workers: 1`, evitando que testes concorrentes alterem o mesmo estoque, carrinho ou lista de pedidos.

Com isso, cada teste começa do mesmo estado: seed restaurado, nenhum pedido, nenhum carrinho e nenhum token válido.

> O reset existe apenas para testes. Use somente uma instância local/isolada, nunca um ambiente compartilhado ou produção. Se a API exigir `TEST_RESET_TOKEN`, configure o mesmo valor no ambiente do processo que executa os testes.

## Validação de contrato

Cada resposta consumida pelos testes estruturados passa por um schema zod antes das asserções de negócio. Exemplo:

```ts
const order = expectSchema(response.body, orderSchema, 'checkout');
expect(order.totalInCents).toBe(43830);
```

Isso separa dois tipos de falha:

- **contrato quebrado** — campo ausente, tipo errado ou enum inválido;
- **regra de negócio quebrada** — status, cálculo ou efeito colateral incorreto.

## Observações

- Os dados são um seed fixo; os valores esperados (preços, estoque e cupons) estão documentados em [`api/README.md`](../../api/README.md).
- O reset só fica habilitado fora de `production`.
- A suíte não depende de navegador; só do runner do Playwright.
