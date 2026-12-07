# QA E-Commerce API Automation

[![API Automation Tests](https://github.com/rseiti00/qa-ecommerce-api-automation/actions/workflows/api-tests.yml/badge.svg)](https://github.com/rseiti00/qa-ecommerce-api-automation/actions/workflows/api-tests.yml)

Projeto de automação de testes de API REST focado em fluxos críticos de e-commerce (**autenticação**, **catálogo de produtos**, **carrinho** e **checkout**), desenvolvido com **Playwright** e **TypeScript**, com execução automatizada via **GitHub Actions**.

O repositório está organizado em duas frentes:

- **`public-api`** — suíte implementada contra a API pública [DummyJSON](https://dummyjson.com);
- **`checkout-api`** — suíte implementada contra o serviço local de checkout, com autenticação isolada, reset de dados e validação de contrato.

## APIs testadas

- [DummyJSON](https://dummyjson.com) — API REST pública com autenticação via token, catálogo de produtos e gestão de carrinhos.
- **Checkout API local** — serviço em Node.js/Express com autenticação, produtos, carrinho, checkout, pedidos, estoque, cupons e idempotência.

A documentação detalhada do serviço local está em [`api/README.md`](api/README.md).

## Cenários automatizados

- **Autenticação (`tests/public-api/auth.spec.ts`):** login válido, acesso a endpoint autenticado (`/auth/me`) com Bearer Token e rejeição de credenciais inválidas.
- **Catálogo de Produtos (`tests/public-api/products.spec.ts`):** listagem com validação de contrato/campos obrigatórios, busca por palavra-chave e tratamento de ID inexistente (`404`).
- **Carrinho de Compras (`tests/public-api/carts.spec.ts`):** adição de itens com validação de totais e quantidades, consulta por usuário e validação de payload inválido (`400`).

### Serviço local de checkout

- **Autenticação (`tests/checkout-api/auth.spec.ts`):** registro, login, `/auth/me`, logout com invalidação de token, credenciais inválidas, username duplicado e validações de payload.
- **Catálogo (`tests/checkout-api/products.spec.ts`):** listagem, paginação, busca, filtro por categoria, contrato e erros de validação.
- **Carrinho (`tests/checkout-api/cart.spec.ts`):** inclusão, acúmulo, atualização, remoção, limpeza, validação de estoque e isolamento entre usuários.
- **Checkout (`tests/checkout-api/checkout.spec.ts`):** cupons, cálculo de desconto, baixa de estoque, revalidação de estoque, idempotência e validações de erro.
- **Pedidos (`tests/checkout-api/orders.spec.ts`):** listagem, consulta por ID, isolamento entre usuários, cancelamento e devolução de estoque.

## Pré-requisitos

- [Node.js](https://nodejs.org/) 22 (mesma versão usada no GitHub Actions) ou 20+.
- npm (vem com o Node.js).
- A API [DummyJSON](https://dummyjson.com) precisa estar acessível na rede (não é necessário instalar nada para usá-la).

> Para automação de API, o navegador do Playwright não é obrigatório. Por isso o comando abaixo instala apenas o shell/CLI necessário ao Playwright, sem browsers.

## Como executar localmente

1. Clone o repositório:

   ```bash
   git clone https://github.com/rseiti00/qa-ecommerce-api-automation.git
   cd qa-ecommerce-api-automation
   ```

2. Instale as dependências:

   ```bash
   npm ci
   npx playwright install --only-shell
   ```

3. Configure as variáveis de ambiente (opcional; os valores padrão já apontam para a API pública, o usuário de teste e a API local):

   ```bash
   cp .env.example .env
   ```

   No PowerShell (Windows), use:

   ```powershell
   Copy-Item .env.example .env
   ```

   Variáveis disponíveis:

   | Variável           | Descrição                                                   | Valor padrão             |
   | ------------------ | ----------------------------------------------------------- | ------------------------ |
   | `PUBLIC_API_URL`   | URL base da API pública                                     | `https://dummyjson.com`  |
   | `BASE_URL`         | Alias legado para `PUBLIC_API_URL`                          | `https://dummyjson.com`  |
   | `TEST_USERNAME`    | Usuário usado no cenário de login válido                    | `emilys`                 |
   | `TEST_PASSWORD`    | Senha usada no cenário de login válido                      | `emilyspass`             |
   | `CHECKOUT_API_URL` | URL base do serviço local de checkout                       | `http://localhost:3000`  |
   | `CHECKOUT_API_PORT`| Porta em que o serviço local escuta                         | `3000`                   |
   | `TEST_RESET_TOKEN` | Token opcional exigido no endpoint de reset                 | não definido            |
   | `ALLOW_TEST_RESET` | Habilita reset mesmo com `NODE_ENV=production`              | não definido            |

   Precedência da API pública: `PUBLIC_API_URL` > `BASE_URL` > valor padrão.

   > Observação: o projeto lê `process.env` diretamente. Se quiser usar um arquivo `.env`, carregue as variáveis no seu shell (por exemplo, com `dotenv-cli`) ou exporte-as antes de rodar os testes. O `.env` já está no `.gitignore` e nunca deve ser versionado.

4. (Opcional) Suba a API local de checkout:

   O Playwright inicia o serviço automaticamente quando `CHECKOUT_API_URL` aponta para `localhost` (ou `127.0.0.1`). Se preferir controlar o processo manualmente — por exemplo, para acompanhar os logs — rode em outro terminal:

   ```bash
   npm run api:start
   ```

   Health check:

   ```bash
   curl http://localhost:3000/health
   ```

5. Rode a suíte desejada:

   ```bash
   npm run test:public
   npm run test:checkout
   ```

   ou, para executar todos os projetos configurados:

   ```bash
   npm run test:all
   ```

6. Abra o relatório HTML gerado:

   ```bash
   npx playwright show-report
   ```

## Comandos úteis

| Comando                                                   | Finalidade                                              |
| --------------------------------------------------------- | ------------------------------------------------------- |
| `npm run test`                                            | Alias para `test:all`                                   |
| `npm run test:api`                                        | Alias para `test:all` (compatibilidade)                 |
| `npm run test:all`                                        | Executa todos os projetos configurados                 |
| `npm run test:public`                                     | Executa somente a suíte da API pública                  |
| `npm run test:checkout`                                   | Executa a suíte do serviço local (sobe a API automaticamente) |
| `npm run test:public -- tests/public-api/auth.spec.ts`    | Executa apenas o arquivo de autenticação                |
| `npm run api:start`                                       | Sobe a API local de checkout                            |
| `npm run api:dev`                                         | Sobe a API local em modo watch                          |
| `npx playwright show-report`                              | Abre o relatório HTML da última execução                |
| `npm run typecheck`                                       | Verifica os tipos TypeScript (testes e API)             |

## Estrutura do projeto

```text
qa-ecommerce-api-automation/
├── .github/workflows/api-tests.yml  # Pipeline de CI
├── api/
│   ├── README.md                    # Documentação dos endpoints e do seed
│   └── src/
│       ├── app.ts                   # Composição do Express
│       ├── server.ts                # Bootstrap do servidor
│       ├── cart.ts                  # Montagem da resposta do carrinho
│       ├── errors.ts                # Erro de API padronizado
│       ├── security.ts              # Hash de senha, token e fingerprint
│       ├── store.ts                 # Store em memória + seed
│       ├── types.ts                 # Tipos do domínio
│       ├── validation.ts            # Validação de entrada
│       ├── middleware/
│       │   ├── auth.ts              # Bearer token
│       │   └── error-handler.ts     # Respostas de erro
│       └── routes/
│           ├── auth.ts
│           ├── products.ts
│           ├── cart.ts
│           ├── checkout.ts
│           ├── orders.ts
│           └── test.ts              # Reset controlado para testes
├── tests/
│   ├── public-api/
│   │   ├── auth.spec.ts
│   │   ├── products.spec.ts
│   │   └── carts.spec.ts
│   ├── checkout-api/
│   │   ├── health.spec.ts
│   │   ├── auth.spec.ts
│   │   ├── products.spec.ts
│   │   ├── cart.spec.ts
│   │   ├── checkout.spec.ts
│   │   ├── orders.spec.ts
│   │   └── README.md                # Como a suíte do checkout funciona
│   └── support/
│       ├── fixtures.ts              # publicApi, checkoutApi, customer e reset
│       ├── public-api-client.ts     # Encapsula chamadas da DummyJSON
│       ├── public-api.types.ts      # Tipos das respostas da DummyJSON
│       ├── checkout-api-client.ts   # Encapsula chamadas do serviço local
│       ├── checkout-api.types.ts    # Tipos das respostas do checkout
│       ├── checkout-api.schemas.ts  # Contratos em runtime com zod
│       └── checkout-helpers.ts      # Helpers de carrinho, checkout e produto
├── .env.example
├── .gitignore
├── package.json
├── playwright.config.ts             # Projetos public-api e checkout-api
└── tsconfig.json
```

## Estratégia de teste

### API pública

Os testes cobrem os fluxos de maior risco de um e-commerce:

1. **Autenticação:** garante que credenciais válidas geram token, que o token autoriza o acesso ao perfil e que credenciais inválidas são rejeitadas.
2. **Catálogo:** valida o contrato básico da listagem, a busca por termo e o comportamento para ID inexistente.
3. **Carrinho:** valida a criação com cálculo de totais/quantidades, a consulta por usuário e a rejeição de payload incompleto.

### API local de checkout

A suíte do serviço local cobre os cenários que a API pública não oferece de forma determinística:

- autenticação com registro, login, logout e isolamento entre usuários;
- carrinho com validação de estoque, atualização e remoção;
- checkout com cupom, cálculo de desconto e revalidação de estoque;
- baixa de estoque após a compra e devolução no cancelamento;
- idempotência de checkout com `Idempotency-Key`;
- consulta e cancelamento de pedidos, sem expor dados de outros usuários;
- validação de contrato das respostas com [zod](https://zod.dev/).

### Isolamento e determinismo

Cada teste executa contra um estado previsível:

- a fixture automática `resetCheckoutData` restaura o seed antes de cada teste;
- `createCustomer` registra um usuário único e devolve um client já autenticado;
- o projeto `checkout-api` roda com `workers: 1`, porque o serviço compartilha o mesmo estado em memória entre os testes;
- o `webServer` do Playwright sobe o serviço local automaticamente quando necessário.

Essa combinação evita dependência entre testes, dados residuais e falhas intermitentes — o que seria o principal risco em um serviço com estado global.

### Validação de contrato

Os schemas em `tests/support/checkout-api.schemas.ts` verificam, em runtime, tipos, campos obrigatórios e valores de enum. A validação é tolerante a campos extras, permitindo que a API evolua sem quebrar a suíte, mas falha quando um campo consumido pelo teste muda de formato ou desaparece.

### Organização em camadas

- **Specs:** descrevem o comportamento esperado e concentram as asserções.
- **Fixtures:** injetam clients, criam usuários isolados e resetam o estado.
- **Clients:** centralizam URLs, métodos HTTP e payloads.
- **Types e schemas:** documentam o contrato esperado e o validam em runtime.
- **Helpers:** reduzem repetição em fluxos compostos, como montar carrinho e finalizar pedido.

## CI/CD

O workflow [`.github/workflows/api-tests.yml`](.github/workflows/api-tests.yml) é executado em:

- `push` na branch `main`;
- `pull_request` com destino `main`;
- execução manual (GitHub Actions, botão **Run workflow**).

Ele instala as dependências com `npm ci`, roda `npm run typecheck`, executa `npm run test:all` e publica o `playwright-report/` como artifact ao final da execução.

Como o Playwright sobe o serviço local automaticamente (via `webServer`), o pipeline executa as duas suítes — pública e checkout — sem passos extras.

## Roadmap

- [x] **Fase 1:** separar as suítes em projetos Playwright, criar scripts por suíte e centralizar chamadas HTTP em um client.
- [x] **Fase 2:** adicionar o serviço local de checkout com dados controlados.
- [x] **Fase 3:** criar fixtures de autenticação, massa de teste isolada e validação de contrato com schema.
- [ ] **Fase 4:** ampliar o relatório, revisar o pipeline (cache e sharding) e documentar as decisões de teste.

## Limitações conhecidas

- A [DummyJSON](https://dummyjson.com) é uma API pública de estudo: não controlamos a massa de dados nem garantias de SLA, portanto pequenas variações de comportamento podem ocorrer.
- O serviço local usa dados em memória: reiniciar o processo restaura o seed e invalida tokens.
- O endpoint `POST /__test__/reset` existe apenas para testes e deve ser protegido em qualquer ambiente compartilhado.
- A validação de contrato cobre os campos consumidos pelos testes e é tolerante a campos extras; mudanças de tipo ou remoção de campos obrigatórios quebram a suíte.
- O projeto `checkout-api` roda com um único worker por compartilhar estado em memória. Isolamento por worker exigiria uma instância (ou banco) por processo.
- As credenciais usadas são públicas e documentadas; nunca use credenciais reais neste repositório.

## Licença

Distribuído sob a licença [ISC](LICENSE).
