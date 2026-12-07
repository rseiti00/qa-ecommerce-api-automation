# QA E-Commerce API Automation

[![API Automation Tests](https://github.com/rseiti00/qa-ecommerce-api-automation/actions/workflows/api-tests.yml/badge.svg)](https://github.com/rseiti00/qa-ecommerce-api-automation/actions/workflows/api-tests.yml)

Projeto de automação de testes de API REST focado em fluxos críticos de e-commerce (**autenticação**, **catálogo de produtos** e **carrinho de compras**), desenvolvido com **Playwright** e **TypeScript**, com execução automatizada via **GitHub Actions**.

O repositório está organizado em duas frentes:

- **`public-api`** — suíte implementada contra a API pública [DummyJSON](https://dummyjson.com);
- **`checkout-api`** — estrutura reservada para a próxima fase: testes contra um serviço local de checkout com dados controlados.

## APIs testadas

- [DummyJSON](https://dummyjson.com) — API REST pública com autenticação via token, catálogo de produtos e gestão de carrinhos.
- **Checkout API local** — serviço que será adicionado na Fase 2 para permitir testes determinísticos de carrinho, estoque, checkout e pedidos.

## Cenários automatizados

- **Autenticação (`tests/public-api/auth.spec.ts`):** login válido, acesso a endpoint autenticado (`/auth/me`) com Bearer Token e rejeição de credenciais inválidas.
- **Catálogo de Produtos (`tests/public-api/products.spec.ts`):** listagem com validação de contrato/campos obrigatórios, busca por palavra-chave e tratamento de ID inexistente (`404`).
- **Carrinho de Compras (`tests/public-api/carts.spec.ts`):** adição de itens com validação de totais e quantidades, consulta por usuário e validação de payload inválido (`400`).

A pasta `tests/checkout-api/` está preparada no `playwright.config.ts`, mas ainda não possui testes nesta fase.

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

3. Configure as variáveis de ambiente (opcional; os valores padrão já apontam para a API pública e o usuário de teste):

   ```bash
   cp .env.example .env
   ```

   No PowerShell (Windows), use:

   ```powershell
   Copy-Item .env.example .env
   ```

   Variáveis disponíveis:

   | Variável           | Descrição                                              | Valor padrão             |
   | ------------------ | ------------------------------------------------------ | ------------------------ |
   | `PUBLIC_API_URL`   | URL base da API pública                                | `https://dummyjson.com`  |
   | `BASE_URL`         | Alias legado para `PUBLIC_API_URL`                     | `https://dummyjson.com`  |
   | `TEST_USERNAME`    | Usuário usado no cenário de login válido               | `emilys`                 |
   | `TEST_PASSWORD`    | Senha usada no cenário de login válido                 | `emilyspass`             |
   | `CHECKOUT_API_URL` | URL base do serviço local de checkout (Fase 2)         | `http://localhost:3000`  |

   Precedência: `PUBLIC_API_URL` > `BASE_URL` > valor padrão.

   > Observação: o projeto lê `process.env` diretamente. Se quiser usar um arquivo `.env`, carregue as variáveis no seu shell (por exemplo, com `dotenv-cli`) ou exporte-as antes de rodar os testes. O `.env` já está no `.gitignore` e nunca deve ser versionado.

4. Rode a suíte desejada:

   ```bash
   npm run test:public
   ```

   ou, para executar todos os projetos configurados:

   ```bash
   npm run test:all
   ```

5. Abra o relatório HTML gerado:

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
| `npx playwright show-report`                              | Abre o relatório HTML da última execução                |
| `npm run typecheck`                                       | Verifica os tipos TypeScript sem gerar arquivos         |

## Estrutura do projeto

```text
qa-ecommerce-api-automation/
├── .github/workflows/api-tests.yml  # Pipeline de CI (push, pull request e execução manual)
├── tests/
│   ├── public-api/
│   │   ├── auth.spec.ts             # Login, Bearer token e /auth/me
│   │   ├── products.spec.ts         # Listagem, busca e 404
│   │   └── carts.spec.ts            # Criação/consulta de carrinho e validação 400
│   ├── checkout-api/
│   │   └── README.md                # Estrutura reservada para a Fase 2
│   └── support/
│       ├── fixtures.ts              # Fixture `publicApi` compartilhada
│       ├── public-api-client.ts     # Encapsula as chamadas HTTP
│       └── public-api.types.ts      # Tipos das respostas esperadas
├── .env.example                     # Exemplo de configuração (sem segredos reais)
├── .gitignore                       # Ignora dependências, resultados, .env e .sf
├── package.json                     # Scripts e dependências
├── playwright.config.ts             # Projetos public-api e checkout-api
└── tsconfig.json                    # Configuração TypeScript
```

## Estratégia de teste

Os testes cobrem os fluxos de maior risco de um e-commerce:

1. **Autenticação:** garante que credenciais válidas geram token, que o token autoriza o acesso ao perfil e que credenciais inválidas são rejeitadas.
2. **Catálogo:** valida o contrato básico da listagem, a busca por termo e o comportamento para ID inexistente.
3. **Carrinho:** valida a criação com cálculo de totais/quantidades, a consulta por usuário e a rejeição de payload incompleto.

### Organização em camadas

- **Specs:** descrevem o comportamento esperado e concentram as asserções.
- **Fixtures (`tests/support/fixtures.ts`):** injetam o client nos testes, evitando repetição de setup.
- **Client (`tests/support/public-api-client.ts`):** centraliza URLs, métodos HTTP e payloads.
- **Types (`tests/support/public-api.types.ts`):** dão suporte ao TypeScript e documentam o formato esperado das respostas.

Essa separação facilita adicionar novos endpoints e criar a suíte de checkout na próxima fase sem duplicar código.

## CI/CD

O workflow [`.github/workflows/api-tests.yml`](.github/workflows/api-tests.yml) é executado em:

- `push` na branch `main`;
- `pull_request` com destino `main`;
- execução manual (GitHub Actions, botão **Run workflow**).

Ele instala as dependências com `npm ci`, roda `npm run typecheck`, executa `npm run test:all` e publica o `playwright-report/` como artifact ao final da execução.

## Roadmap

- [x] **Fase 1:** separar as suítes em projetos Playwright, criar scripts por suíte e centralizar chamadas HTTP em um client.
- [ ] **Fase 2:** adicionar o serviço local de checkout com dados controlados.
- [ ] **Fase 3:** criar fixtures de autenticação, massa de teste isolada e validação de contrato com schema.
- [ ] **Fase 4:** subir o serviço no CI, ampliar o relatório e documentar as decisões de teste.

## Limitações conhecidas

- A [DummyJSON](https://dummyjson.com) é uma API pública de estudo: não controlamos a massa de dados nem garantias de SLA, portanto pequenas variações de comportamento podem ocorrer.
- Os testes usam a API real (sem mocks), o que é adequado para estudo de automação de API, mas não substitui um ambiente de homologação com dados controlados em um projeto profissional.
- As credenciais usadas são públicas e estão documentadas na própria API; nunca use credenciais reais neste repositório.
- A validação de contrato em runtime (schema) será adicionada na Fase 3; nesta fase, os tipos TypeScript servem apenas para apoio em tempo de compilação.

## Licença

Distribuído sob a licença [ISC](LICENSE).
