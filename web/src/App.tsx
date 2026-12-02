import { StatementList } from './components/StatementList';
import { TransferForm } from './components/TransferForm';

export default function App() {
  return (
    <main>
      <h1>Mini Wallet</h1>

      <section aria-labelledby="transfer-title">
        <h2 id="transfer-title">Nova transferência</h2>
        <TransferForm />
      </section>

      <section aria-labelledby="statement-title">
        <h2 id="statement-title">Extrato</h2>
        <StatementList />
      </section>
    </main>
  );
}
