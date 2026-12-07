# Testes da Checkout API local

A API local está documentada em [`api/README.md`](../../api/README.md). Inicie o serviço:

```powershell
npm run api:start
```

Execute os testes do fluxo da loja em outro terminal:

```powershell
npm run test:checkout
```

O comando usa um worker para evitar que os casos concorram pelo mesmo estado em memória. Cada teste chama `POST /__test__/reset` antes de executar; portanto, use somente uma instância local/isolada de QA, nunca um ambiente compartilhado ou produção. Se a API exigir `TEST_RESET_TOKEN`, configure o mesmo valor no ambiente do processo que executa os testes.

Os cenários cobrem health check, autenticação, catálogo, carrinho, estoque, checkout, cupons, idempotência e pedidos/cancelamento. O reporter HTML do Playwright grava o resultado em `playwright-report/index.html`.
