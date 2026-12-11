import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import type { ExpenseWithCategory } from "@/domain/entities";
import type {
  ExpenseFilters,
  MonthlySummary,
  YearMonth,
} from "@/domain/types";
import { getMonthlyExpenses, getMonthlySummary } from "@/services/expenses";

export interface UseExpensesResult {
  expenses: ExpenseWithCategory[];
  summary: MonthlySummary | null;
  isLoading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useExpenses(
  yearMonth: YearMonth,
  filters: ExpenseFilters,
): UseExpensesResult {
  const [expenses, setExpenses] = useState<ExpenseWithCategory[]>([]);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const requestIdRef = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      setIsLoading(true);
      setError(null);

      // Executa sequencialmente para evitar duas transações simultâneas no SQLite nativo
      const monthlyExpenses = await getMonthlyExpenses(yearMonth, filters);
      const monthlySummary = await getMonthlySummary(yearMonth);

      if (requestId !== requestIdRef.current) {
        return;
      }

      setExpenses(monthlyExpenses);
      setSummary(monthlySummary);
    } catch (err) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      const normalized =
        err instanceof Error
          ? err
          : new Error("Não foi possível carregar os gastos do mês.");
      setError(normalized);
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [yearMonth, filters]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return {
    expenses,
    summary,
    isLoading,
    error,
    refresh,
  };
}
