# QA E-Commerce API Automation

[![API Automation Tests](https://github.com/rseiti00/qa-ecommerce-api-automation/actions/workflows/api-tests.yml/badge.svg)](https://github.com/rseiti00/qa-ecommerce-api-automation/actions/workflows/api-tests.yml)

Projeto de automação de testes de API REST focado em fluxos críticos de e-commerce (**autenticação**, **catálogo de produtos** e **carrinho de compras**), desenvolvido com **Playwright** e **TypeScript**, com execução automatizada via **GitHub Actions**.

## API testada

- [DummyJSON](https://dummyjson.com) — API REST pública com autenticação via token, catálogo de produtos e gestão de carrinhos.

## Cenários automatizados

- **Autenticação (`tests/auth.spec.ts`):** login válido, acesso a endpoint autenticado (`/auth/me`) com Bearer Token e rejeição de credenciais inválidas.
- **Catálogo de Produtos (`tests/products.spec.ts`):** listagem com validação de contrato/campos obrigatórios, busca por palavra-chave e tratamento de ID inexistente (`404`).
- **Carrinho de Compras (`tests/carts.spec.ts`):** adição de itens com validação de totais e quantidades, consulta por usuário e validação de payload inválido (`400`).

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

3. Configure as variáveis de ambiente (opcional; os valores padrão do arquivo `.env.example` já apontam para a API pública e o usuário de teste):

   ```bash
   cp .env.example .env
   ```

   No PowerShell (Windows), use:

   ```powershell
   Copy-Item .env.example .env
   ```

   Variáveis disponíveis:

   | Variável        | Descrição                                  | Valor padrão          |
   | --------------- | ------------------------------------------ | --------------------- |
   | `BASE_URL`      | URL base da API testada                    | `https://dummyjson.com` |
   | `TEST_USERNAME` | Usuário usado no cenário de login válido   | `emilys`              |
   | `TEST_PASSWORD` | Senha usada no cenário de login válido     | `emilyspass`          |

   > Observação: o projeto lê `process.env` diretamente. Se quiser usar um arquivo `.env`, carregue as variáveis no seu shell (por exemplo, com `dotenv-cli`) ou exporte-as antes de rodar os testes. O `.env` já está no `.gitignore` e nunca deve ser versionado.

4. Rode a suíte de API:

   ```bash
   npm run test:api
   ```

5. Abra o relatório HTML gerado:

   ```bash
   npx playwright show-report
   ```

## Comandos úteis

| Comando                                   | Finalidade                                      |
| ----------------------------------------- | ----------------------------------------------- |
| `npm run test:api`                        | Executa todos os testes de API                  |
| `npm run test:api -- tests/auth.spec.ts`  | Executa apenas o arquivo de autenticação        |
| `npx playwright show-report`              | Abre o relatório HTML da última execução        |
| `npm run typecheck`                       | Verifica os tipos TypeScript sem gerar arquivos |

## Estrutura do projeto

```text
qa-ecommerce-api-automation/
├── .github/workflows/api-tests.yml  # Pipeline de CI (push e pull request em main)
├── tests/
│   ├── auth.spec.ts                 # Login, Bearer token e /auth/me
│   ├── products.spec.ts             # Listagem, busca e 404
│   └── carts.spec.ts                # Criação/consulta de carrinho e validação 400
├── .env.example                     # Exemplo de configuração (sem segredos reais)
├── .gitignore                       # Ignora dependências, resultados e .env
├── package.json                     # Scripts e dependências
├── playwright.config.ts             # baseURL, timeout, reporter e headers padrão
└── tsconfig.json                    # Configuração TypeScript
```

## Estratégia de teste

Os testes cobrem os fluxos de maior risco de um e-commerce:

1. **Autenticação:** garante que credenciais válidas geram token, que o token autoriza o acesso ao perfil e que credenciais inválidas são rejeitadas.
2. **Catálogo:** valida o contrato básico da listagem, a busca por termo e o comportamento para ID inexistente.
3. **Carrinho:** valida a criação com cálculo de totais/quantidades, a consulta por usuário e a rejeição de payload incompleto.

Cada teste é independente e usa diretamente o `request` fixture do Playwright, sem depender de UI ou de estado compartilhado entre execuções.

## CI/CD

O workflow [`.github/workflows/api-tests.yml`](.github/workflows/api-tests.yml) é executado em:

- `push` na branch `main`;
- `pull_request` com destino `main`;
- execução manual (GitHub Actions, botão **Run workflow**).

Ele instala as dependências com `npm ci`, roda `npm run test:api` e publica o `playwright-report/` como artifact ao final da execução.

## Limitações conhecidas

- A [DummyJSON](https://dummyjson.com) é uma API pública de estudo: não controlamos a massa de dados nem garantias de SLA, portanto pequenas variações de comportamento podem ocorrer.
- Os testes de mutação usam a API real (sem mocks), o que é adequado para estudo de automação de API, mas não substitui um ambiente de homologação com dados controlados em um projeto profissional.
- As credenciais usadas são públicas e estão documentadas na própria API; nunca use credenciais reais neste repositório.

## Licença

Distribuído sob a licença [ISC](LICENSE).
