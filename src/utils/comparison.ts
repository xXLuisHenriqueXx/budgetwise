import type { MonthlySummary, YearMonth } from "@/domain/types";
import { getPreviousYearMonth } from "@/utils/dates";

const MONTH_NAMES_LOWER = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

const MONTH_ABBR_LOWER = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

export type ComparisonTrend = "up" | "down" | "equal" | "no-baseline";

export interface MonthlyComparisonBadge {
  trend: ComparisonTrend;
  text: string;
  previousMonthLabel: string;
}

/**
 * Formata o nome do mês anterior para uso no badge comparativo:
 * - Mesmo ano: "julho"
 * - Virada de ano: "dez/2025"
 */
export function formatPreviousMonthReference(yearMonth: YearMonth): string {
  const previousYearMonth = getPreviousYearMonth(yearMonth);
  const currentYear = yearMonth.slice(0, 4);
  const [prevYear, prevMonthStr] = previousYearMonth.split("-");
  const prevMonthIndex = Number(prevMonthStr) - 1;

  if (prevYear !== currentYear) {
    return `${MONTH_ABBR_LOWER[prevMonthIndex]}/${prevYear}`;
  }

  return MONTH_NAMES_LOWER[prevMonthIndex];
}

/**
 * Constrói os metadados de exibição do badge comparativo mensal,
 * tratando casos de borda (ambos zero, mês anterior zero, empate e virada de ano).
 */
export function formatMonthlyComparison(
  summary: Pick<
    MonthlySummary,
    "yearMonth" | "totalCents" | "previousMonthTotalCents" | "variationPercentage"
  >,
): MonthlyComparisonBadge | null {
  if (summary.totalCents === 0 && summary.previousMonthTotalCents === 0) {
    return null;
  }

  const previousMonthLabel = formatPreviousMonthReference(summary.yearMonth);

  if (summary.previousMonthTotalCents <= 0) {
    return {
      trend: "no-baseline",
      text: `Sem gastos em ${previousMonthLabel}`,
      previousMonthLabel,
    };
  }

  const variation = summary.variationPercentage ?? 0;

  if (variation === 0) {
    return {
      trend: "equal",
      text: `Mesmo valor que ${previousMonthLabel}`,
      previousMonthLabel,
    };
  }

  if (variation > 0) {
    return {
      trend: "up",
      text: `+${variation}% em relação a ${previousMonthLabel}`,
      previousMonthLabel,
    };
  }

  return {
    trend: "down",
    text: `${variation}% em relação a ${previousMonthLabel}`,
    previousMonthLabel,
  };
}
