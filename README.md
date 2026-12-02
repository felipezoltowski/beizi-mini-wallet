# Mini Wallet (skeleton)

Mini-projeto de prática para a vaga Full Stack Júnior/Pleno (tema fintech): transferência entre contas com transação SQL, idempotência e valores em centavos.

A especificação completa está no documento **"Mini Wallet: especificação do mini-projeto (Be.izi)"**. Tudo que precisa ser implementado está marcado no código como `TODO(SPEC §x)`, e o número aponta para a seção da especificação.

## Como rodar

Requisitos: Node 20 ou superior.

```bash
npm install
npm run dev        # API em http://localhost:3001 e front em http://localhost:5173
```

Outros comandos:

```bash
npm test           # Jest (api) + Vitest (web)
npm run typecheck
npm run build
```

Para achar o que falta implementar, busque por `TODO(SPEC` no editor (ou `grep -rn "TODO(SPEC" api/src api/tests web/src`).

## O que já vem pronto

- Monorepo com npm workspaces (`api` e `web`) e um único `npm run dev`.
- API: Express 5 + TypeScript, `GET /health`, conexão SQLite (better-sqlite3), schema inicial e duas contas de exemplo (Alice e Bob), `AppError` e handler de erros.
- Web: Vite + React + TypeScript, proxy de `/api/*` para a API e `App` com as duas seções.
- Testes: um teste passando em cada lado e `it.todo` com os cenários da especificação (§8).

## O que é seu

Rotas e service de transferências (retornam 501 por enquanto), constraints do schema, validação com zod, idempotência, `lib/money.ts`, `lib/api.ts`, `TransferForm`, `StatementList` e os testes.

## Estrutura

```
api/
  src/app.ts, server.ts
  src/db/                  conexão, schema e seed
  src/modules/transfers/   rotas, service, schema zod, tipos
  src/shared/errors.ts
  tests/
web/
  src/App.tsx, components/, lib/, types.ts
  vite.config.ts           proxy e config do Vitest
```

## Dicas

- O schema usa `CREATE TABLE IF NOT EXISTS`. Depois de mudar constraints, apague `api/data/app.db` para recriar o banco.
- Cada `openDb(':memory:')` nos testes já traz Alice (R$ 1.000,00) e Bob (R$ 500,00).
- Se o `better-sqlite3` falhar ao instalar, confirme que está usando uma versão LTS do Node.
