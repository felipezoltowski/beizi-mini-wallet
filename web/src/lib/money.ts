// Dinheiro: trabalhe sempre com centavos inteiros. Evite float.

// TODO(SPEC §7.3): "10,50" -> 1050. Retorna null se inválido (vazio, negativo, mais de 2 casas...).
export function parseBRLToCents(_input: string): number | null {
  throw new Error('TODO(SPEC §7.3): parseBRLToCents ainda não foi implementado');
}

// TODO(SPEC §7.2): 1050 -> "R$ 10,50" (dica: Intl.NumberFormat('pt-BR', ...))
export function formatBRL(_cents: number): string {
  throw new Error('TODO(SPEC §7.2): formatBRL ainda não foi implementado');
}
