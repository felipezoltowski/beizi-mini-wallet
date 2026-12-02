# Mini Wallet: especificação do mini-projeto

Mini-projeto de 3 a 4 horas para praticar, com tema fintech, o que a vaga pede: TypeScript, React, Node.js, SQL, testes automatizados e Git. O repositório é um skeleton: tudo marcado com `TODO(SPEC §x)` no código é implementação sua, e o número aponta para a seção deste documento.

## 1. Objetivo e escopo

**Objetivo:** transferir dinheiro entre duas contas de forma segura (atomicidade, idempotência, valores em centavos) e consultar o extrato.

**Dentro do escopo:**

- API REST em Node + TypeScript com `POST /transfers`, `GET /accounts` e `GET /accounts/:id/statement`.
- Transação SQL (débito + crédito + registro da transferência).
- Idempotência via header `Idempotency-Key`.
- Front React com formulário de transferência e extrato.
- Testes automatizados na API e no front.

**Fora do escopo:** autenticação, multi-moeda, taxas, agendamento, deploy.

## 2. Stack e decisões

| Camada | Escolha | Motivo |
| --- | --- | --- |
| Runtime | Node 20+ | LTS atual |
| API | Express 5 + TypeScript (strict) | Express 5 já propaga erros de handlers async |
| Validação | zod | Schema único gera validação e tipo |
| Banco | SQLite via better-sqlite3 | Zero setup; API síncrona deixa a transação simples |
| Testes API | Jest + ts-jest + Supertest | Cobre o requisito "testes automatizados" |
| Front | Vite + React + TypeScript | Padrão atual de projetos React |
| Testes front | Vitest + Testing Library + user-event | Mesma API do Jest, integrado ao Vite |

Para explicar na entrevista: em produção, uma fintech usaria PostgreSQL (travas de linha, `SELECT ... FOR UPDATE`). O SQLite está aqui só para rodar sem instalar nada.

## 3. Estrutura do projeto

- `api/src/app.ts`: monta o Express (`createApp(db)` recebe o banco, o que facilita os testes).
- `api/src/server.ts`: sobe o servidor na porta 3001.
- `api/src/db/`: conexão, schema e seed.
- `api/src/modules/transfers/`: rotas, service, schema zod e tipos.
- `api/src/shared/errors.ts`: `AppError` e handler de erros.
- `api/tests/`: testes Jest.
- `web/src/`: componentes, `lib/api.ts`, `lib/money.ts` e testes Vitest.
- O Vite faz proxy de `/api/*` para `http://localhost:3001/*`, então não há CORS para configurar.

## 4. Modelo de dados

**accounts**

| Coluna | Tipo | Regra |
| --- | --- | --- |
| id | INTEGER PK | autoincremento |
| owner\_name | TEXT | obrigatório |
| balance\_cents | INTEGER | obrigatório, nunca negativo (CHECK) |

**transfers**

| Coluna | Tipo | Regra |
| --- | --- | --- |
| id | TEXT PK | UUID gerado no servidor |
| idempotency\_key | TEXT | obrigatório, UNIQUE |
| from\_account\_id | INTEGER | FK para accounts |
| to\_account\_id | INTEGER | FK para accounts, diferente da origem (CHECK) |
| amount\_cents | INTEGER | maior que zero (CHECK) |
| status | TEXT | `COMPLETED` |
| created\_at | TEXT | padrão: agora |

Sugestões: índices em `(from_account_id, created_at)` e `(to_account_id, created_at)` para o extrato. Para detectar "mesma chave, payload diferente" (RN-07), você precisa guardar algo do pedido original (por exemplo, um hash do payload). A decisão é sua.

O extrato é derivado de `transfers`: débito quando a conta é a origem, crédito quando é o destino. Uma tabela `ledger_entries` de dupla entrada é um extra opcional (§10).

## 5. Regras de negócio

- **RN-01:** `amountCents` é inteiro positivo e seguro (`Number.isSafeInteger`). Nunca use float para dinheiro.
- **RN-02:** origem e destino devem ser contas diferentes.
- **RN-03:** as duas contas precisam existir.
- **RN-04:** a origem precisa ter saldo suficiente. O saldo nunca fica negativo.
- **RN-05 (atomicidade):** débito, crédito e registro da transferência acontecem na mesma transação. Se qualquer passo falhar, nada é gravado.
- **RN-06:** o header `Idempotency-Key` é obrigatório (UUID recomendado).
- **RN-07:** mesma chave + mesmo payload devolve a resposta original sem reprocessar, com o header `Idempotent-Replayed: true`. Mesma chave + payload diferente é conflito. Decisão sugerida: só transferências concluídas ficam associadas à chave, então uma falha por saldo insuficiente pode ser repetida depois de depositar.
- **RN-08:** o extrato lista débitos e créditos da conta, do mais recente para o mais antigo.
- **RN-09 (segurança/LGPD):** não logar corpo de requisição nem dados pessoais. Mensagens de erro não expõem detalhes internos (SQL, stack trace).

Concorrência: com better-sqlite3, use `db.transaction(fn).immediate()` para travar a escrita desde o início. Em PostgreSQL seria `SELECT ... FOR UPDATE` nas duas contas, sempre na mesma ordem (ex.: menor id primeiro) para evitar deadlock.

## 6. Contrato da API

### 6.1 GET /health

Resposta `200` com `{ "status": "ok" }`. Já implementado no skeleton.

### 6.2 POST /transfers

**Headers:** `Idempotency-Key: <uuid>`, `Content-Type: application/json`

**Body:** `{ "fromAccountId": 1, "toAccountId": 2, "amountCents": 1050 }`

| Status | Quando | `error.code` |
| --- | --- | --- |
| 201 | Transferência criada | (sem erro) |
| 201 + `Idempotent-Replayed: true` | Repetição da mesma chave e payload | (sem erro) |
| 400 | Corpo inválido ou header ausente | `VALIDATION_ERROR` |
| 404 | Conta inexistente | `ACCOUNT_NOT_FOUND` |
| 409 | Chave reutilizada com payload diferente | `IDEMPOTENCY_KEY_REUSED` |
| 422 | Saldo insuficiente ou contas iguais | `INSUFFICIENT_FUNDS` / `SAME_ACCOUNT` |

Resposta de sucesso: `{ id, fromAccountId, toAccountId, amountCents, status, createdAt }`.

Os códigos HTTP são sugestões. Se escolher outros, esteja pronto para justificar.

### 6.3 GET /accounts

Resposta `200` com a lista `[{ id, ownerName, balanceCents }]`. É usada para preencher os selects do front.

### 6.4 GET /accounts/:id/statement

Resposta `200`:

```json
{
  "account": { "id": 1, "ownerName": "Alice", "balanceCents": 98950 },
  "entries": [
    { "transferId": "...", "direction": "DEBIT", "amountCents": 1050, "counterpartyAccountId": 2, "createdAt": "..." }
  ]
}
```

`404` com `ACCOUNT_NOT_FOUND` se a conta não existir.

### 6.5 Formato de erro

Todo erro usa o mesmo formato: `{ "error": { "code": "...", "message": "...", "details": ... } }`. O skeleton já traz `AppError` e o handler. Faltam o tratamento de `ZodError` (400) e de JSON malformado (400).

## 7. Frontend

### 7.1 TransferForm

- Campos: conta de origem, conta de destino e valor (texto no formato "10,50").
- Converta o valor para centavos sem usar float (`lib/money.ts`). Rejeite vazio, negativo e mais de duas casas decimais.
- Validação no cliente melhora a UX, mas não substitui a do servidor.
- Gere uma `Idempotency-Key` com `crypto.randomUUID()` por intenção do usuário. Reenvios após erro de rede devem **reusar a mesma chave**; uma nova chave só nasce quando o formulário muda.
- Desabilite o botão durante o envio e mostre o erro conforme o `error.code`.
- Acessibilidade: labels associados aos campos, `role="alert"` nas mensagens de erro.
- Após sucesso: limpar o valor e atualizar o extrato.

### 7.2 StatementList

- Seleção da conta e estados de carregando, vazio, erro e lista.
- Valores formatados com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`.
- Débito e crédito diferenciados por texto ou sinal, não só por cor.

### 7.3 lib/money.ts e lib/api.ts

- `parseBRLToCents(input)` retorna centavos ou `null` se inválido. `formatBRL(cents)` formata para exibição.
- `lib/api.ts` expõe `getAccounts`, `createTransfer` e `getStatement`, tipadas, e converte respostas de erro em um erro com `code` e `message`.

## 8. Testes

**API (Jest + Supertest, banco `:memory:`):**

1. Transferência com sucesso atualiza os dois saldos.
2. Saldo insuficiente retorna 422 e não altera nada.
3. Contas iguais retornam 422.
4. Conta inexistente retorna 404.
5. Valor inválido (zero, negativo, decimal, string) retorna 400.
6. Header `Idempotency-Key` ausente retorna 400.
7. Mesma chave e mesmo payload: um único débito e header `Idempotent-Replayed`.
8. Mesma chave e payload diferente retorna 409.
9. Rollback: forçar uma falha no meio da transação e provar que os saldos não mudaram.
10. Extrato em ordem decrescente, com direção correta.

**Front (Vitest + Testing Library + user-event):**

1. Renderiza título e seções.
2. Valor inválido mostra erro e não chama a API.
3. Envio válido chama `createTransfer` com centavos e uma chave.
4. Botão desabilitado durante o envio.
5. Erro 422 mostra mensagem de saldo insuficiente.
6. Extrato com estados vazio, erro e lista (use `findBy*` para o que aparece após o fetch e `queryBy*` para afirmar ausência).
7. Testes unitários de `parseBRLToCents` e `formatBRL`.

## 9. Plano sugerido (3 a 4 horas)

| Tempo | Atividade |
| --- | --- |
| 0:00 a 0:20 | Rodar o skeleton, ler este documento e escolher os status codes |
| 0:20 a 1:20 | Schema (constraints), `listAccounts` e `createTransfer` com transação |
| 1:20 a 2:00 | Idempotência e tratamento de erros (§6.5) |
| 2:00 a 2:40 | Testes da API (§8) |
| 2:40 a 3:30 | Front: `money.ts`, `api.ts`, formulário e extrato |
| 3:30 a 4:00 | Testes do front e revisão do `git log` |

Faça commits pequenos e com mensagens claras. Isso também é conteúdo para a conversa.

## 10. Extras opcionais

- Paginação por cursor no extrato.
- Ledger de dupla entrada (`ledger_entries`).
- Logs estruturados (pino) sem dados sensíveis, `helmet` e rate limit.
- Migração para PostgreSQL com `docker compose` e `SELECT ... FOR UPDATE`.
- Teste de concorrência: duas transferências simultâneas da mesma conta.

## 11. Roteiro para a entrevista

Pontos para você conseguir explicar em voz alta:

- Por que centavos inteiros e não float.
- O que a transação garante (atomicidade) e o que acontece se a API cair no meio.
- Como a idempotência evita transferência duplicada em retry de rede, e por que a garantia fica no servidor e no banco (UNIQUE).
- Quais condições de corrida existem e como o banco as resolve (lock/serialização).
- O que você mudaria para produção: PostgreSQL, autenticação, observabilidade, limites de taxa, LGPD.

## 12. Como rodar

```
npm install
npm run dev      # API em :3001 e front em :5173
npm test         # Jest (api) + Vitest (web)
npm run typecheck
```

Para achar o que falta implementar: busque por `TODO(SPEC` no editor.
