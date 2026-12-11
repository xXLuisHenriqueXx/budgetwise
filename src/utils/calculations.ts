import type {
  BudgetProgress,
  IsoDateString,
  YearMonth,
} from "@/domain/types";
import { getDaysInYearMonth, isValidIsoDate } from "@/utils/dates";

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

/**
 * Calcula a média diária em centavos inteiros:
 * - Mês passado: totalCents / total de dias reais do mês
 * - Mês atual: totalCents / dia atual do mês (>= 1)
 * - Mês futuro: null
 */
export function calculateDailyAverageCents(
  totalCents: number,
  yearMonth: YearMonth,
  todayIsoDate: IsoDateString,
): number | null {
  if (
    !Number.isInteger(totalCents) ||
    totalCents < 0 ||
    !isValidIsoDate(todayIsoDate)
  ) {
    return null;
  }

  const currentYearMonth: YearMonth = todayIsoDate.slice(0, 7);

  if (yearMonth > currentYearMonth) {
    return null;
  }

  const divisor =
    yearMonth === currentYearMonth
      ? Math.max(1, Number(todayIsoDate.slice(8, 10)))
      : getDaysInYearMonth(yearMonth);

  return Math.round(totalCents / divisor);
}

/**
 * Calcula o progresso do teto mensal exclusivamente em centavos inteiros.
 */
export function calculateBudgetProgress(
  totalCents: number,
  limitCents: number,
): BudgetProgress {
  const safeTotal =
    Number.isInteger(totalCents) && totalCents > 0 ? totalCents : 0;
  const safeLimit =
    Number.isInteger(limitCents) && limitCents > 0 ? limitCents : 0;

  if (safeLimit === 0) {
    return {
      percentage: 0,
      remainingCents: 0,
      exceededCents: 0,
      isExceeded: false,
    };
  }

  const isExceeded = safeTotal > safeLimit;
  const remainingCents = isExceeded ? 0 : safeLimit - safeTotal;
  const exceededCents = isExceeded ? safeTotal - safeLimit : 0;
  const percentage = calculatePercentage(safeTotal, safeLimit);

  return {
    percentage,
    remainingCents,
    exceededCents,
    isExceeded,
  };
}
