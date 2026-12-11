import { useCallback, useMemo, useState } from "react";

import type { YearMonth } from "@/domain/types";
import {
  formatMonthLabel,
  getCurrentYearMonth,
  getNextYearMonth,
  getPreviousYearMonth,
} from "@/utils/dates";

export interface UseMonthResult {
  yearMonth: YearMonth;
  monthLabel: string;
  isCurrentMonth: boolean;
  goToPreviousMonth: () => void;
  goToNextMonth: () => void;
  goToCurrentMonth: () => void;
  setYearMonth: (next: YearMonth) => void;
}

export function useMonth(initialYearMonth?: YearMonth): UseMonthResult {
  const [yearMonth, setYearMonth] = useState<YearMonth>(
    () => initialYearMonth ?? getCurrentYearMonth(),
  );

  const goToPreviousMonth = useCallback(() => {
    setYearMonth((current) => getPreviousYearMonth(current));
  }, []);

  const goToNextMonth = useCallback(() => {
    setYearMonth((current) => getNextYearMonth(current));
  }, []);

  const goToCurrentMonth = useCallback(() => {
    setYearMonth(getCurrentYearMonth());
  }, []);

  const monthLabel = useMemo(() => formatMonthLabel(yearMonth), [yearMonth]);
  const isCurrentMonth = yearMonth === getCurrentYearMonth();

  return {
    yearMonth,
    monthLabel,
    isCurrentMonth,
    goToPreviousMonth,
    goToNextMonth,
    goToCurrentMonth,
    setYearMonth,
  };
}
