import { useState } from "react";
import { Account } from "../types";

// TODO(SPEC §7.1): formulário de transferência (origem, destino, valor),
// validação, Idempotency-Key, estados de envio/erro e atualização do extrato.
export function TransferForm() {

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  const [accounts, setAccounts] = useState<Account[]>([]);
 const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [amount, setAmount] = useState('');
  
  return (
    <form onSubmit={handleSubmit}>
      <fieldset disabled={}>
        <legend>Dados da transferência</legend>

        <label htmlFor="from-account">Conta de origem</label>
        <select id="from-account" value={} onChange={} required>
          {/* options from accounts */}
        </select>

        <label htmlFor="to-account">Conta de destino</label>
        <select id="to-account" value={} onChange={} required>
          {/* options from accounts */}
        </select>

        <label htmlFor="amount">Valor</label>
        <input
          id="amount"
          type="text"
          inputMode="decimal"
          value={}
          onChange={}
          aria-describedby="amount-hint"
          required
        />
        <p id="amount-hint">Use o formato 10,50.</p>

        {error && <p role="alert">{/* friendly error message */}</p>}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Enviando…' : 'Transferir'}
        </button>
      </fieldset>
    </form>
  )
}