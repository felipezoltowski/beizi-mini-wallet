// TODO(SPEC §8): implemente os cenários abaixo com Jest + Supertest e banco ':memory:'.
// Cada openDb(':memory:') já traz Alice (R$ 1.000,00) e Bob (R$ 500,00).

describe('POST /transfers', () => {
  it.todo('transfere com sucesso e atualiza os dois saldos');
  it.todo('retorna 422 e não altera nada quando o saldo é insuficiente');
  it.todo('retorna 422 quando origem e destino são a mesma conta');
  it.todo('retorna 404 quando uma das contas não existe');
  it.todo('retorna 400 para valor inválido (zero, negativo, decimal, string)');
  it.todo('retorna 400 quando falta o header Idempotency-Key');
  it.todo('repetir a mesma chave e payload não debita duas vezes (Idempotent-Replayed)');
  it.todo('retorna 409 quando a mesma chave é usada com payload diferente');
  it.todo('faz rollback quando uma falha ocorre no meio da transação');
});

describe('GET /accounts/:id/statement', () => {
  it.todo('lista débitos e créditos do mais recente para o mais antigo');
  it.todo('retorna 404 para conta inexistente');
});
