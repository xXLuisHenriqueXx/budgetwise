/**
 * Calcula a porcentagem inteira arredondada de uma parte em relação ao total em centavos.
 */
export function calculatePercentage(
  partCents: number,
  totalCents: number,
): number {
  if (
    !Number.isFinite(partCents) ||
    !Number.isFinite(totalCents) ||
    totalCents <= 0 ||
    partCents <= 0
  ) {
    return 0;
  }

  return Math.round((partCents / totalCents) * 100);
}

/**
 * Calcula a variação percentual inteira entre o total atual e o do mês anterior.
 * Retorna null quando não há base positiva no mês anterior.
 */
export function calculateVariationPercentage(
  currentCents: number,
  previousCents: number,
): number | null {
  if (
    !Number.isFinite(currentCents) ||
    !Number.isFinite(previousCents) ||
    previousCents <= 0
  ) {
    return null;
  }

  return Math.round(((currentCents - previousCents) / previousCents) * 100);
}
