# QA E-Commerce API Automation

Projeto de automação de testes de API REST focado em fluxos críticos de e-commerce (**autenticação**, **catálogo de produtos** e **carrinho de compras**), desenvolvido com **Playwright** e **TypeScript**, com execução automatizada via **GitHub Actions**.

## API testada

- [DummyJSON](https://dummyjson.com) — API REST pública com autenticação via token, catálogo de produtos e gestão de carrinhos.

## Cenários automatizados

- **Autenticação (`tests/auth.spec.ts`):** login válido, acesso a endpoint autenticado (`/auth/me`) com Bearer Token e rejeição de credenciais inválidas.
- **Catálogo de Produtos (`tests/products.spec.ts`):** listagem com validação de contrato/campos obrigatórios, busca por palavra-chave e tratamento de ID inexistente (`404`).
- **Carrinho de Compras (`tests/carts.spec.ts`):** adição de itens com validação de totais e quantidades, consulta por usuário e validação de payload inválido (`400`).

## Como executar localmente

1. Instale as dependências:
   ```bash
   npm install
   npx playwright install --only-shell