// Espelha os tipos da API (api/src/modules/transfers/transfers.types.ts).
// Opcional: extrair para um pacote compartilhado.
export interface Account {
  id: number;
  ownerName: string;
  balanceCents: number;
}

export interface CreateTransferInput {
  fromAccountId: number;
  toAccountId: number;
  amountCents: number;
}

export interface Transfer extends CreateTransferInput {
  id: string;
  status: 'COMPLETED';
  createdAt: string;
}

export interface StatementEntry {
  transferId: string;
  direction: 'DEBIT' | 'CREDIT';
  amountCents: number;
  counterpartyAccountId: number;
  createdAt: string;
}

export interface Statement {
  account: Account;
  entries: StatementEntry[];
}
