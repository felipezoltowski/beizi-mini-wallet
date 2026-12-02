import type { Db } from '../../db/connection';
import { NotImplementedError } from '../../shared/errors';
import type { Account, CreateTransferInput, Statement, Transfer } from './transfers.types';

export function listAccounts(_db: Db): Account[] {
  // TODO(SPEC §6.3): ler as contas do banco (mapear balance_cents -> balanceCents)
  throw new NotImplementedError('listAccounts');
}

export function createTransfer(
  _db: Db,
  _input: CreateTransferInput,
  _idempotencyKey: string,
): { transfer: Transfer; replayed: boolean } {
  // TODO(SPEC §5, RN-01..RN-07): validar regras, executar tudo em UMA transação
  // (débito + crédito + registro) e tratar a idempotência.
  throw new NotImplementedError('createTransfer');
}

export function getStatement(_db: Db, _accountId: number): Statement {
  // TODO(SPEC §6.4, RN-08): montar o extrato (débitos e créditos, mais recentes primeiro)
  throw new NotImplementedError('getStatement');
}
