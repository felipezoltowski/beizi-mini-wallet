import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { TransferForm } from './components/TransferForm';

describe('App', () => {
  it('formats the amount as DD,DD while typing', async () => {
    const user = userEvent.setup();
    render(
      <TransferForm
        accounts={[
          { id: 1, ownerName: 'Alice', balanceCents: 100000 },
          { id: 2, ownerName: 'Bob', balanceCents: 50000 },
        ]}
        onTransferSuccess={async () => {}}
      />,
    );

    await user.type(screen.getByLabelText('Valor'), '1050');

    expect(screen.getByLabelText('Valor')).toHaveValue('10,50');
  });

  it('converts a period decimal separator to a comma', () => {
    render(
      <TransferForm
        accounts={[
          { id: 1, ownerName: 'Alice', balanceCents: 100000 },
          { id: 2, ownerName: 'Bob', balanceCents: 50000 },
        ]}
        onTransferSuccess={async () => {}}
      />,
    );

    fireEvent.change(screen.getByLabelText('Valor'), { target: { value: '100.00' } });

    expect(screen.getByLabelText('Valor')).toHaveValue('100,00');
  });

  it('shows a default option in both account selects', () => {
    render(
      <TransferForm
        accounts={[
          { id: 1, ownerName: 'Alice', balanceCents: 100000 },
          { id: 2, ownerName: 'Bob', balanceCents: 50000 },
        ]}
        onTransferSuccess={async () => {}}
      />,
    );

    for (const label of ['Conta de origem', 'Conta de destino']) {
      const select = screen.getByRole('combobox', { name: label });
      expect(select).toHaveValue('');
      expect(screen.getAllByRole('option', { name: 'Selecione uma conta' })).toHaveLength(2);
    }
  });

  it('renderiza o título e as seções', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: /mini wallet/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /nova transferência/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /extrato/i })).toBeInTheDocument();
  });

  // TODO(SPEC §8): implemente os cenários abaixo com Testing Library + user-event.
  it.todo('valor inválido mostra erro e não chama a API');
  it.todo('envio válido chama createTransfer com centavos e uma Idempotency-Key');
  it.todo('desabilita o botão durante o envio');
  it.todo('erro 422 mostra a mensagem de saldo insuficiente');
  it.todo('extrato mostra estados de carregando, vazio, erro e lista');
  it.todo('parseBRLToCents e formatBRL (testes unitários)');
});
