
import type { Db } from '../../db/connection';
import { AppError } from '../../shared/errors';
import type { Account, CreateTransferInput, Statement, StatementEntry, Transfer } from './transfers.types';
import { randomUUID } from 'node:crypto';

export function listAccounts(_db: Db): Account[] {
  // TODO(SPEC §6.3): ler as contas do banco (mapear balance_cents -> balanceCents)
  const accounts = _db.prepare(`SELECT id, owner_name, balance_cents FROM accounts`).all() as { id: number; owner_name: string; balance_cents: number }[];

  console.log("All accounts:", accounts);

  return accounts.map(({id, owner_name, balance_cents}) => (
    {
      id,
      ownerName: owner_name,
      balanceCents: balance_cents
    }
  ));
}

export function createTransfer(
  _db: Db,
  _input: CreateTransferInput,
  _idempotencyKey: string,
): { transfer: Transfer; replayed: boolean } {
  // TODO(SPEC §5, RN-01..RN-07): validar regras, executar tudo em UMA transação
  // (débito + crédito + registro) e tratar a idempotência.
  if(!Number.isSafeInteger(_input.amountCents) || _input.amountCents <= 0){
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'amountCents must be a positive safe integer'
    );
  }

  if(_input.fromAccountId === _input.toAccountId){
    throw new AppError(
      422,
      'SAME_ACCOUNT',
      'accounts cannot be the same'
    )
  }

  if(_idempotencyKey.trim().length === 0){
    throw new AppError(400, 'VALIDATION_ERROR', 'Idempotency-Key is required');
  }

  const runTransfer = _db.transaction((): { transfer: Transfer; replayed: boolean } => {
    // 1. Look up _idempotencyKey inside the transaction.
      const transfer = _db.prepare(`
      SELECT 
        id,
        from_account_id as fromAccountId, 
        to_account_id as toAccountId, 
        amount_cents as amountCents,
        status,
        created_at as createdAt
        FROM transfers 
        WHERE idempotency_key = ?
      `).get(_idempotencyKey) as Transfer | undefined;
    
    // first step, validate idempotency key
    if(transfer){
      // Same key + same payload: return the existing transfer with replayed: true.
      if(transfer.fromAccountId === _input.fromAccountId 
        && transfer.toAccountId === _input.toAccountId
        && transfer.amountCents === _input.amountCents
        ){
          return { transfer, replayed: true}
        }
      /// Same key + different payload: throw AppError(409, 'IDEMPOTENCY_KEY_REUSED', ...).
      else if(transfer.fromAccountId != _input.fromAccountId 
        || transfer.toAccountId != _input.toAccountId
        || transfer.amountCents != _input.amountCents
        ){
          throw new AppError(
            409,
            'IDEMPOTENCY_KEY_REUSED',
            'Key reused'
          )
        }  
    }
    // 2. Load/check both accounts.
    const rows = _db.prepare(
      `SELECT
        id
        FROM accounts
        WHERE id IN(?, ?)
      `).all(_input.fromAccountId, _input.toAccountId) as { id: number }[];
    
      const foundIds = new Set(rows.map((row) => row.id));
      const missingAccounts = [];
      
      if(!foundIds.has(_input.fromAccountId)){
        missingAccounts.push(`fromAccountId(${_input.fromAccountId})`)
      }
      
      if(!foundIds.has(_input.toAccountId)){
        missingAccounts.push(`toAccountId(${_input.toAccountId})`)
      }
      // Missing account: throw AppError(404, 'ACCOUNT_NOT_FOUND', ...).
      if(missingAccounts.length > 0){      
        throw new AppError(
          404,
          'ACCOUNT_NOT_FOUND',
          `${missingAccounts.join(', ')} account does not exists`
        );
      }
    // 3. Check the sender's balance.
    const account_balance = _db.prepare(
      `SELECT
        balance_cents
      FROM accounts
      WHERE id = ?`
    ).get(_input.fromAccountId) as { balance_cents: number };
    //    Insufficient funds: throw AppError(422, 'INSUFFICIENT_FUNDS', ...).
    if(account_balance.balance_cents < _input.amountCents){
      throw new AppError(
        422,
        'INSUFFICIENT_FUNDS',
        'Sender account is missing suficient value for this transaction'
      );
    }
    // 4. Debit sender and credit recipient.
    const debitsender = _db.prepare(
      `UPDATE accounts
      SET balance_cents = balance_cents - ?
      WHERE id = ?`
    ).run(_input.amountCents, _input.fromAccountId);
    const creditrecipient = _db.prepare(
      `UPDATE accounts
      SET balance_cents = balance_cents + ?
      WHERE id = ?`
    ).run(_input.amountCents, _input.toAccountId);
    // 5. Insert the transfer record, then get/build the Transfer result.
    const id = randomUUID();
    const newTransfer = _db.prepare(
      `INSERT INTO
      transfers (id, idempotency_key, from_account_id, to_account_id, amount_cents)
      VALUES(?, ?, ?, ?, ?)
      RETURNING
        id,
        idempotency_key,
        from_account_id AS fromAccountId,
        to_account_id AS toAccountId,
        amount_cents AS amountCents,
        status,
        created_at AS createdAt` 
    ).get(id,
         _idempotencyKey,
         _input.fromAccountId,
         _input.toAccountId,
         _input.amountCents,
        ) as Transfer;
       
    return { transfer: newTransfer, replayed: false };
  }).immediate();

  return runTransfer;
}

export function getStatement(_db: Db, _accountId: number): Statement {
  if (!Number.isSafeInteger(_accountId) || _accountId <= 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'account id must be a positive integer');
  }

  const account = _db.prepare(`
    SELECT
      id,
      owner_name AS ownerName,
      balance_cents AS balanceCents
    FROM accounts
    WHERE id = ?
  `).get(_accountId) as Account | undefined;

  if (!account) {
    throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'Account not found');
  }

  const entries = _db.prepare(`
    SELECT
      id AS transferId,
      CASE WHEN from_account_id = ? THEN 'DEBIT' ELSE 'CREDIT' END AS direction,
      amount_cents AS amountCents,
      CASE WHEN from_account_id = ? THEN to_account_id ELSE from_account_id END AS counterpartyAccountId,
      created_at AS createdAt
    FROM transfers
    WHERE from_account_id = ? OR to_account_id = ?
    ORDER BY created_at DESC, rowid DESC
  `).all(_accountId, _accountId, _accountId, _accountId) as StatementEntry[];

  return { account, entries };
}
