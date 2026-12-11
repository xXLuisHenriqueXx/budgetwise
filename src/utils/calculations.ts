// src/utils/calculations.ts

export interface ExpenseSummaryItem {
  amountCents: number;
}

/**
 * Soma o valor total em centavos a partir de um array de itens.
 */
export function calculateTotalCents(items: ExpenseSummaryItem[]): number {
  return items.reduce((acc, item) => acc + item.amountCents, 0);
}

/**
 * Calcula a porcentagem de um valor em relação ao total.
 * Útil para a montagem e exibição de gráficos de pizza ou barras.
 */
export function calculatePercentage(
  partCents: number,
  totalCents: number,
): number {
  if (totalCents <= 0) return 0;
  return Math.round((partCents / totalCents) * 100);
}
