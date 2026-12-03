import { useEffect, useState } from 'react';
import { getStatement } from '../lib/api';
import { formatBRL } from '../lib/money';
import type { Account, Statement } from '../types';

interface StatementListProps {
  accounts: Account[];
  refreshToken: number;
}

export function StatementList({ accounts, refreshToken }: StatementListProps) {
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [statement, setStatement] = useState<Statement | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accountId = selectedAccountId ?? accounts[0]?.id ?? null;

  useEffect(() => {
    if (accountId === null) {
      setStatement(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    getStatement(accountId)
      .then((result) => {
        if (!cancelled) setStatement(result);
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Could not load statement');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [accountId, refreshToken]);

  if (accounts.length === 0) {
    return <p>No accounts available.</p>;
  }

  return (
    <>
      <label htmlFor="statement-account">Conta</label>
      <select
        id="statement-account"
        value={accountId ?? ''}
        onChange={(event) => {
          const value = event.currentTarget.value;
          setSelectedAccountId(value === '' ? null : Number(value));
        }}
      >
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.ownerName}
          </option>
        ))}
      </select>

      {isLoading ? (
        <p>Loading statement…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : !statement || statement.entries.length === 0 ? (
        <p>No transfers yet.</p>
      ) : (
        <>
          <p>Balance: {formatBRL(statement.account.balanceCents)}</p>
          <ul>
            {statement.entries.map((entry) => (
              <li key={entry.transferId}>
                {entry.direction === 'DEBIT' ? 'Debit' : 'Credit'}{' '}
                {formatBRL(entry.amountCents)} — account {entry.counterpartyAccountId}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
