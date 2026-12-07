# QA E-Commerce API Automation

[![API Automation Tests](https://github.com/rseiti00/qa-ecommerce-api-automation/actions/workflows/api-tests.yml/badge.svg)](https://github.com/rseiti00/qa-ecommerce-api-automation/actions/workflows/api-tests.yml)

Projeto de automação de testes de API REST focado em fluxos críticos de e-commerce (**autenticação**, **catálogo de produtos**, **carrinho** e **checkout**), desenvolvido com **Playwright** e **TypeScript**, com execução automatizada via **GitHub Actions**.

O repositório está organizado em duas frentes:

- **`public-api`** — suíte implementada contra a API pública [DummyJSON](https://dummyjson.com);
- **`checkout-api`** — serviço local de checkout com dados controlados, implementado na Fase 2 e que será alvo da suíte de testes na Fase 3.

## APIs testadas

- [DummyJSON](https://dummyjson.com) — API REST pública com autenticação via token, catálogo de produtos e gestão de carrinhos.
- **Checkout API local** — serviço em Node.js/Express com autenticação, produtos, carrinho, checkout, pedidos, estoque, cupons e idempotência.

A documentação detalhada do serviço local está em [`api/README.md`](api/README.md).

## Cenários automatizados

- **Autenticação (`tests/public-api/auth.spec.ts`):** login válido, acesso a endpoint autenticado (`/auth/me`) com Bearer Token e rejeição de credenciais inválidas.
- **Catálogo de Produtos (`tests/public-api/products.spec.ts`):** listagem com validação de contrato/campos obrigatórios, busca por palavra-chave e tratamento de ID inexistente (`404`).
- **Carrinho de Compras (`tests/public-api/carts.spec.ts`):** adição de itens com validação de totais e quantidades, consulta por usuário e validação de payload inválido (`400`).

A pasta `tests/checkout-api/` já está preparada no `playwright.config.ts`, mas a suíte de testes do serviço local será implementada na Fase 3.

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

4. (Opcional) Suba a API local de checkout em outro terminal:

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
| `npm run test:checkout`                                   | Executa somente a suíte do checkout (vazia nesta fase)  |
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
│   │   └── README.md                # Estrutura reservada para a Fase 3
│   └── support/
│       ├── fixtures.ts              # Fixture `publicApi`
│       ├── public-api-client.ts     # Encapsula chamadas HTTP
│       └── public-api.types.ts      # Tipos das respostas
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

O serviço local permite testar cenários que a API pública não cobre de forma determinística:

- autenticação com registro e isolamento entre usuários;
- carrinho com validação de estoque;
- checkout com cupom e cálculo de desconto;
- baixa de estoque após a compra;
- idempotência de checkout;
- consulta e cancelamento de pedidos com devolução de estoque;
- reset controlado de dados entre execuções.

### Organização em camadas

- **Specs:** descrevem o comportamento esperado e concentram as asserções.
- **Fixtures:** injetam clients nos testes, evitando repetição de setup.
- **Clients:** centralizam URLs, métodos HTTP e payloads.
- **Types:** dão suporte ao TypeScript e documentam o formato esperado das respostas.

## CI/CD

O workflow [`.github/workflows/api-tests.yml`](.github/workflows/api-tests.yml) é executado em:

- `push` na branch `main`;
- `pull_request` com destino `main`;
- execução manual (GitHub Actions, botão **Run workflow**).

Ele instala as dependências com `npm ci`, roda `npm run typecheck`, executa `npm run test:all` e publica o `playwright-report/` como artifact ao final da execução.

Nesta fase, o CI ainda executa apenas a suíte da API pública. A subida do serviço local no pipeline será feita na Fase 4.

## Roadmap

- [x] **Fase 1:** separar as suítes em projetos Playwright, criar scripts por suíte e centralizar chamadas HTTP em um client.
- [x] **Fase 2:** adicionar o serviço local de checkout com dados controlados.
- [ ] **Fase 3:** criar fixtures de autenticação, massa de teste isolada e validação de contrato com schema.
- [ ] **Fase 4:** subir o serviço no CI, ampliar o relatório e documentar as decisões de teste.

## Limitações conhecidas

- A [DummyJSON](https://dummyjson.com) é uma API pública de estudo: não controlamos a massa de dados nem garantias de SLA, portanto pequenas variações de comportamento podem ocorrer.
- O serviço local usa dados em memória: reiniciar o processo restaura o seed e invalida tokens.
- O endpoint `POST /__test__/reset` existe apenas para testes e deve ser protegido em qualquer ambiente compartilhado.
- A validação de contrato em runtime (schema) será adicionada na Fase 3; nesta fase, os tipos TypeScript servem apenas para apoio em tempo de compilação.
- As credenciais usadas são públicas e documentadas; nunca use credenciais reais neste repositório.

## Licença

Distribuído sob a licença [ISC](LICENSE).
