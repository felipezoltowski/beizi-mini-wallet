import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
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
