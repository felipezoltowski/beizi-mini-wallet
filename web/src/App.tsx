import { useEffect, useState } from 'react';
import { TransferForm } from './components/TransferForm';
import { StatementList } from './components/StatementList';
import { getAccounts } from './lib/api';
import type { Account } from './types';

export default function App() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const [statementRefresh, setStatementRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getAccounts()
      .then((loadedAccounts) => {
        if (cancelled) return;
        setAccounts(loadedAccounts);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setAccountsError(error instanceof Error ? error.message : 'Could not load accounts');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function refreshData(): Promise<void> {
    try {
      const updatedAccounts = await getAccounts();
      setAccounts(updatedAccounts);
      setAccountsError(null);
    } catch (error: unknown) {
      setAccountsError(error instanceof Error ? error.message : 'Could not refresh accounts');
    } finally {
      setStatementRefresh((value) => value + 1);
    }
  }

  return (
    <main>
      <h1>Mini Wallet</h1>

      <section aria-labelledby="transfer-title">
        <h2 id="transfer-title">Nova transferência</h2>
        {accountsError && <p role="alert">{accountsError}</p>}
        <TransferForm accounts={accounts} onTransferSuccess={refreshData} />
      </section>

      <section aria-labelledby="statement-title">
        <h2 id="statement-title">Extrato</h2>
        <StatementList accounts={accounts} refreshToken={statementRefresh} />
      </section>
    </main>
  );
}

