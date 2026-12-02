import type { Account, CreateTransferInput, Statement, Transfer } from '../types';

// Base da API. O Vite faz proxy de /api/* para http://localhost:3001/*.
export const API_BASE = '/api';

// TODO(SPEC §7.3): implementar com fetch e converter respostas de erro
// ({ error: { code, message } }) em um erro tipado com `code` e `message`.

export async function getAccounts(): Promise<Account[]> {
  throw new Error('TODO(SPEC §7.3): getAccounts ainda não foi implementado');
}

export async function createTransfer(_input: CreateTransferInput, _idempotencyKey: string): Promise<Transfer> {
  throw new Error('TODO(SPEC §7.3): createTransfer ainda não foi implementado');
}

export async function getStatement(_accountId: number): Promise<Statement> {
  throw new Error('TODO(SPEC §7.3): getStatement ainda não foi implementado');
}
