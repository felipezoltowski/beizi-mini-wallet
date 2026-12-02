// Schema SQL executado a cada inicialização (CREATE TABLE IF NOT EXISTS).
// Valores monetários sempre em centavos (INTEGER).
// TODO(SPEC §4): completar constraints e índices descritos na especificação.
export const schemaSql = `
CREATE TABLE IF NOT EXISTS accounts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_name    TEXT    NOT NULL,
  balance_cents INTEGER NOT NULL DEFAULT 0
  -- TODO(SPEC §4, RN-04): impedir saldo negativo (CHECK)
);

CREATE TABLE IF NOT EXISTS transfers (
  id              TEXT    PRIMARY KEY,
  idempotency_key TEXT    NOT NULL,
  from_account_id INTEGER NOT NULL REFERENCES accounts(id),
  to_account_id   INTEGER NOT NULL REFERENCES accounts(id),
  amount_cents    INTEGER NOT NULL,
  status          TEXT    NOT NULL DEFAULT 'COMPLETED',
  created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
  -- TODO(SPEC §4, RN-06): UNIQUE em idempotency_key
  -- TODO(SPEC §4, RN-01/RN-02): CHECK amount_cents > 0 e CHECK contas diferentes
  -- TODO(SPEC §4, RN-07): guardar algo do pedido original para detectar payload diferente
);

-- TODO(SPEC §4): índices para o extrato: (from_account_id, created_at) e (to_account_id, created_at)
`;
