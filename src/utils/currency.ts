// src/utils/currency.ts

/**
 * Converte um valor em centavos (integer) para string formatada em Moeda (BRL).
 * Exemplo: 5990 -> "R$ 59,90"
 */
export function formatCurrency(amountCents: number): string {
  const value = amountCents / 100;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

/**
 * Converte um valor numérico em reais (float/decimal) para centavos (integer).
 * Evita problemas de arredondamento de ponto flutuante.
 * Exemplo: 19.99 -> 1999
 */
export function parseToCents(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Converte uma string formatada ou digitada pelo usuário para centavos.
 * Exemplo: "183,50" -> 18350 | "150" -> 15000
 */
export function parseStringToCents(value: string): number {
  // Remove tudo que não for número ou vírgula/ponto
  const cleanValue = value.replace(/[^\d.,]/g, "").replace(",", ".");
  const numericValue = parseFloat(cleanValue);

  if (isNaN(numericValue)) {
    return 0;
  }

  return parseToCents(numericValue);
}

/**
 * Converte centavos para string numérica simples (usada para preencher inputs de edição).
 * Exemplo: 5990 -> "59,90"
 */
export function centsToInputString(amountCents: number): string {
  const value = (amountCents / 100).toFixed(2);
  return value.replace(".", ",");
}
