# Checkout API local

Serviço HTTP local criado para permitir testes de API com **dados controlados**, **autenticação**, **carrinho**, **estoque**, **checkout**, **pedidos** e **efeitos colaterais**.

Ele roda em memória e é reiniciado a cada execução. Isso mantém o ambiente simples e determinístico para estudo e para a suíte de testes.

## Stack

- Node.js 22+
- TypeScript
- Express 5
- `tsx` para execução local

## Como executar

Na raiz do repositório:

```bash
npm run api:start
```

Ou em modo watch:

```bash
npm run api:dev
```

Por padrão, a API sobe em `http://localhost:3000`. A porta pode ser alterada com `CHECKOUT_API_PORT`:

```bash
CHECKOUT_API_PORT=3001 npm run api:start
```

No PowerShell:

```powershell
$env:CHECKOUT_API_PORT=3001
npm run api:start
```

Health check:

```bash
curl http://localhost:3000/health
```

## Dados de seed

### Usuários

| Username | Senha      | Nome       |
| -------- | ---------- | ---------- |
| `qa`     | `qa123456` | QA User    |
| `qa2`    | `qa123456` | QA User 2  |

### Produtos

| ID | Título                | Categoria     | Preço (centavos) | Estoque |
| -- | --------------------- | ------------- | ---------------- | ------- |
| 1  | Teclado Mecânico      | `perifericos` | 19900            | 10      |
| 2  | Mouse Sem Fio         | `perifericos` | 8900             | 5       |
| 3  | Hub USB-C             | `acessorios`  | 14900            | 0       |
| 4  | Monitor 27 polegadas  | `monitores`   | 129900           | 3       |

### Cupons

| Código      | Desconto | Valor mínimo (centavos) |
| ----------- | -------- | ----------------------- |
| `WELCOME10` | 10%      | 0                       |
| `SAVE20`    | 20%      | 50000                   |

## Convenções

- Valores monetários são inteiros em **centavos** (`priceInCents`, `totalInCents`, etc.) para evitar erros de ponto flutuante.
- Todas as respostas são JSON.
- Erros seguem o formato:

```json
{
  "error": {
    "code": "insufficient_stock",
    "message": "Estoque insuficiente para concluir o checkout",
    "details": {
      "items": [
        { "productId": 3, "available": 0, "requested": 1 }
      ]
    }
  }
}
```

## Endpoints

### Saúde

| Método | Rota      | Descrição              |
| ------ | --------- | ---------------------- |
| GET    | `/health` | Verifica se a API está no ar |

### Autenticação

| Método | Rota             | Descrição                                  |
| ------ | ---------------- | ------------------------------------------ |
| POST   | `/auth/register` | Cria usuário e retorna token               |
| POST   | `/auth/login`    | Autentica e retorna token                  |
| GET    | `/auth/me`       | Retorna o usuário do token (Bearer)        |
| POST   | `/auth/logout`   | Invalida o token atual                     |

Exemplo de login:

```bash
curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"qa","password":"qa123456"}'
```

Use o token retornado nas rotas protegidas:

```bash
curl -s http://localhost:3000/auth/me \
  -H "Authorization: Bearer SEU_TOKEN"
```

### Produtos

| Método | Rota            | Descrição                                      |
| ------ | --------------- | ---------------------------------------------- |
| GET    | `/products`     | Lista produtos com `search`, `category`, `limit` e `skip` |
| GET    | `/products/:id` | Busca produto por ID                           |

### Carrinho

Rotas protegidas por Bearer token.

| Método | Rota                       | Descrição                                  |
| ------ | -------------------------- | ------------------------------------------ |
| GET    | `/cart`                    | Retorna o carrinho do usuário              |
| POST   | `/cart/items`              | Adiciona item (`productId`, `quantity`)    |
| PATCH  | `/cart/items/:productId`   | Atualiza quantidade (`quantity`)           |
| DELETE | `/cart/items/:productId`   | Remove item                                |
| DELETE | `/cart`                    | Esvazia o carrinho                         |

Regras:

- `quantity` deve ser inteiro positivo ao adicionar.
- A quantidade total do item não pode ultrapassar o estoque.
- `quantity: 0` no `PATCH` remove o item.
- Produto inexistente retorna `404`.
- Estoque insuficiente retorna `409`.

### Checkout

| Método | Rota        | Descrição                                  |
| ------ | ----------- | ------------------------------------------ |
| POST   | `/checkout` | Finaliza o carrinho e cria um pedido       |

Payload opcional:

```json
{
  "couponCode": "WELCOME10",
  "paymentMethod": "pix"
}
```

Formas de pagamento aceitas: `pix`, `credit_card` e `boleto`. O padrão é `pix`.

Regras:

- Carrinho vazio retorna `400 empty_cart`.
- Estoque insuficiente retorna `409 insufficient_stock`.
- Cupom inválido retorna `400 invalid_coupon`.
- Valor mínimo do cupom não atingido retorna `400 coupon_minimum_not_met`.
- O checkout baixa o estoque e limpa o carrinho.
- `Idempotency-Key` pode ser enviado no header para evitar pedidos duplicados. A repetição retorna o mesmo pedido com `Idempotent-Replayed: true`.

### Pedidos

Rotas protegidas por Bearer token.

| Método | Rota                  | Descrição                                  |
| ------ | --------------------- | ------------------------------------------ |
| GET    | `/orders`             | Lista pedidos do usuário                   |
| GET    | `/orders/:id`         | Busca pedido do usuário                    |
| POST   | `/orders/:id/cancel`  | Cancela pedido confirmado e devolve estoque |

Regras:

- Pedido de outro usuário retorna `404` para não vazar informação.
- Somente pedidos com status `confirmed` podem ser cancelados.
- Cancelar duas vezes retorna `409 order_not_cancellable`.
- O cancelamento devolve as quantidades ao estoque.

## Reset de dados para testes

O endpoint `POST /__test__/reset` restaura usuários, produtos, cupons e limpa tokens, carrinhos, pedidos e idempotência.

Ele fica habilitado quando `NODE_ENV` não é `production`. Para exigir um token:

```bash
TEST_RESET_TOKEN=local-reset-token npm run api:start
```

```bash
curl -s -X POST http://localhost:3000/__test__/reset \
  -H "x-test-reset-token: local-reset-token"
```

Em produção, o endpoint fica desabilitado por padrão. Use `ALLOW_TEST_RESET=true` apenas se realmente precisar.

## Limitações

- Dados em memória: reiniciar o processo restaura o seed e invalida tokens.
- Serviço pensado para estudo e testes locais, não para produção.
- Sem persistência, filas, pagamento real ou concorrência distribuída.
- O reset é intencionalmente simples e deve ser protegido em qualquer ambiente compartilhado.
