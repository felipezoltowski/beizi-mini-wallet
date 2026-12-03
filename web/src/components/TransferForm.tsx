import { useRef, useState, type ComponentProps } from 'react';
import type { Account } from '../types';
import { ApiError, createTransfer } from '../lib/api';
import { formatBRL, parseBRLToCents } from '../lib/money';

// TODO(SPEC §7.1): formulário de transferência (origem, destino, valor),
// validação, Idempotency-Key, estados de envio/erro e atualização do extrato.
interface TransferFormProps{
  accounts: Account[];
  onTransferSuccess: () => Promise<void>;
}

type FormSubmitHandler = NonNullable<ComponentProps<'form'>['onSubmit']>;

export function TransferForm({ accounts, onTransferSuccess }: TransferFormProps) {

  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idempotencyKey = useRef<string | null>(null);

  const handleSubmit: FormSubmitHandler = async (event) => {
    event.preventDefault();
    setError(null);

    const fromId = Number(fromAccountId);
    const toId = Number(toAccountId);
    const amountCents = parseBRLToCents(amount);

    if(!fromAccountId || !toAccountId) {
      setError('Choose both accounts,');
      return;
    }

    if(amountCents === null || amountCents <= 0) {
      setError('Enter a valid amount greater than zero, such as 10,50.');
      return;
    }

    if(fromId === toId) {
      setError('Choose different source and destination accounts.');
      return;
    }

    setIsSubmitting(true);

    try {
        // Reuse the key if this exact submission is retried.
        idempotencyKey.current ??= crypto.randomUUID();

        await createTransfer(
          {
            fromAccountId: fromId,
            toAccountId: toId,
            amountCents,
          },
          idempotencyKey.current,
        );

        idempotencyKey.current = null;
        setAmount('');
        await onTransferSuccess();
      } catch (caught: unknown) {
        if(caught instanceof ApiError){
            const messages: Record<string, string> = {
              INSUFFICIENT_FUNDS: 'The source account does not have enough funds.',
              SAME_ACCOUNT: 'Choose different source and destination accounts.',
              ACCOUNT_NOT_FOUND: 'An account could not be found.',
              IDEMPOTENCY_KEY_REUSED: 'This request key was already used for a different transfer.',
            };
        setError(messages[caught.code] ?? caught.message);
      } else {
        setError('Could not complete the request. You can retry');
      }
    } finally {
      setIsSubmitting(false);
    }

  };
  
  return (
    <form onSubmit={handleSubmit}>
      <fieldset disabled={isSubmitting}>
        <legend>Dados da transferência</legend>

        <label htmlFor="from-account">Conta de origem</label>
        <select 
          id="from-account" 
          value={fromAccountId}
          onChange={(event) => { setFromAccountId(event.currentTarget.value); idempotencyKey.current = null }}
          required
        >
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.ownerName} - {formatBRL(account.balanceCents)}
            </option>
          ))} 
        </select>

        <label htmlFor="to-account">Conta de destino</label>
        <select 
          id="to-account" 
          value={toAccountId}
          onChange={(event) => { setToAccountId(event.currentTarget.value); idempotencyKey.current = null }}
          required
        >
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.ownerName} - {formatBRL(account.balanceCents)}
            </option>
          ))} 
        </select>

        <label htmlFor="amount">Valor</label>
        <input
          id="amount"
          type="text"
          inputMode="decimal"
          value={amount}
          onChange={(event) => { setAmount(event.currentTarget.value); idempotencyKey.current = null }}
          aria-describedby="amount-hint"
          required
        />
        <p id="amount-hint">Use o formato 10,50.</p>

        {error && <p role="alert">{error}</p>}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Enviando…' : 'Transferir'}
        </button>
      </fieldset>
    </form>
  )
}