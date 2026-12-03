
import type { Db } from '../../db/connection';
import { AppError } from '../../shared/errors';
import type { Account, CreateTransferInput, Statement, StatementEntry, Transfer } from './transfers.types';
import { randomUUID } from 'node:crypto';

export function listAccounts(db: Db): Account[] {
  // TODO(SPEC §6.3): ler as contas do banco (mapear balance_cents -> balanceCents)
  const accounts = db.prepare(`SELECT id, owner_name, balance_cents FROM accounts`).all() as { id: number; owner_name: string; balance_cents: number }[];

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
  db: Db,
  input: CreateTransferInput,
  _idempotencyKey: string,
): { transfer: Transfer; replayed: boolean } {
  // TODO(SPEC §5, RN-01..RN-07): validar regras, executar tudo em UMA transação
  // (débito + crédito + registro) e tratar a idempotência.
  if(!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0){
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'amountCents must be a positive safe integer'
    );
  }

  if(input.fromAccountId === input.toAccountId){
    throw new AppError(
      422,
      'SAME_ACCOUNT',
      'accounts cannot be the same'
    )
  }

  if(_idempotencyKey.trim().length === 0){
    throw new AppError(400, 'VALIDATION_ERROR', 'Idempotency-Key is required');
  }

  const runTransfer = db.transaction((): { transfer: Transfer; replayed: boolean } => {
    // 1. Look up _idempotencyKey inside the transaction.
      const transfer = db.prepare(`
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
      if(transfer.fromAccountId === input.fromAccountId 
        && transfer.toAccountId === input.toAccountId
        && transfer.amountCents === input.amountCents
        ){
          return { transfer, replayed: true}
        }
      /// Same key + different payload: throw AppError(409, 'IDEMPOTENCY_KEY_REUSED', ...).
      else if(transfer.fromAccountId != input.fromAccountId 
        || transfer.toAccountId != input.toAccountId
        || transfer.amountCents != input.amountCents
        ){
          throw new AppError(
            409,
            'IDEMPOTENCY_KEY_REUSED',
            'Key reused'
          )
        }  
    }
    // 2. Load/check both accounts.
    const rows = db.prepare(
      `SELECT
        id
        FROM accounts
        WHERE id IN(?, ?)
      `).all(input.fromAccountId, input.toAccountId) as { id: number }[];
    
      const foundIds = new Set(rows.map((row) => row.id));
      const missingAccounts = [];
      
      if(!foundIds.has(input.fromAccountId)){
        missingAccounts.push(`fromAccountId(${input.fromAccountId})`)
      }
      
      if(!foundIds.has(input.toAccountId)){
        missingAccounts.push(`toAccountId(${input.toAccountId})`)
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
    const account_balance = db.prepare(
      `SELECT
        balance_cents
      FROM accounts
      WHERE id = ?`
    ).get(input.fromAccountId) as { balance_cents: number };
    //    Insufficient funds: throw AppError(422, 'INSUFFICIENT_FUNDS', ...).
    if(account_balance.balance_cents < input.amountCents){
      throw new AppError(
        422,
        'INSUFFICIENT_FUNDS',
        'Sender account is missing suficient value for this transaction'
      );
    }
    // 4. Debit sender and credit recipient.
    const debitsender = db.prepare(
      `UPDATE accounts
      SET balance_cents = balance_cents - ?
      WHERE id = ?`
    ).run(input.amountCents, input.fromAccountId);
    const creditrecipient = db.prepare(
      `UPDATE accounts
      SET balance_cents = balance_cents + ?
      WHERE id = ?`
    ).run(input.amountCents, input.toAccountId);
    // 5. Insert the transfer record, then get/build the Transfer result.
    const id = randomUUID();
    const newTransfer = db.prepare(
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
         input.fromAccountId,
         input.toAccountId,
         input.amountCents,
        ) as Transfer;
       
    return { transfer: newTransfer, replayed: false };
  }).immediate();

  return runTransfer;
}

export function getStatement(db: Db, accountId: number): Statement {
  if (!Number.isSafeInteger(accountId) || accountId <= 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'account id must be a positive integer');
  }

  const account = db.prepare(`
    SELECT
      id,
      owner_name AS ownerName,
      balance_cents AS balanceCents
    FROM accounts
    WHERE id = ?
  `).get(accountId) as Account | undefined;

  if (!account) {
    throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'Account not found');
  }

  const entries = db.prepare(`
    SELECT
      id AS transferId,
      CASE WHEN from_account_id = ? THEN 'DEBIT' ELSE 'CREDIT' END AS direction,
      amount_cents AS amountCents,
      CASE WHEN from_account_id = ? THEN to_account_id ELSE from_account_id END AS counterpartyAccountId,
      created_at AS createdAt
    FROM transfers
    WHERE from_account_id = ? OR to_account_id = ?
    ORDER BY created_at DESC, rowid DESC
  `).all(accountId, accountId, accountId, accountId) as StatementEntry[];

  return { account, entries };
}
