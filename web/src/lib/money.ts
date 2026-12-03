// Dinheiro: trabalhe sempre com centavos inteiros. Evite float.

// TODO(SPEC §7.3): "10,50" -> 1050. Retorna null se inválido (vazio, negativo, mais de 2 casas...).
export function parseBRLToCents(input: string): number | null {
  
  const match = /^(\d+)(?:,(\d{1,2}))?$/.exec(input.trim());
  if(!match) return null;

  const reais = BigInt(match[1]);
  const centavos = BigInt((match[2] ?? '').padEnd(2, '0') || '0');
  const cents = reais * 100n + centavos;

  if(cents > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(cents);
}

// TODO(SPEC §7.2): 1050 -> "R$ 10,50" (dica: Intl.NumberFormat('pt-BR', ...))
export function formatBRL(cents: number): string {
  if( !Number.isSafeInteger(cents)) {
    throw new RangeError('cents must be a safe integer');
  }

  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);

  throw new Error('TODO(SPEC §7.2): formatBRL ainda não foi implementado');
}
