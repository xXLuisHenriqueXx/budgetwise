import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import type { FixedExpenseWithDetails } from "@/domain/entities";
import type { IsoDateString, UpdateFixedExpenseInput } from "@/domain/types";
import {
  listFixedExpenses,
  toggleFixedExpenseStatus,
  updateFixedExpense,
} from "@/services/fixed-expenses";

export interface UseFixedExpensesResult {
  fixedExpenses: FixedExpenseWithDetails[];
  isLoading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  updateRule: (id: string, input: UpdateFixedExpenseInput) => Promise<void>;
  toggleStatus: (
    id: string,
    active: boolean,
    referenceDate?: IsoDateString,
  ) => Promise<void>;
}

export function useFixedExpenses(): UseFixedExpensesResult {
  const [fixedExpenses, setFixedExpenses] = useState<FixedExpenseWithDetails[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const requestIdRef = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      setIsLoading(true);
      setError(null);
      const data = await listFixedExpenses();
      if (requestId === requestIdRef.current) {
        setFixedExpenses(data);
      }
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setError(
          err instanceof Error
            ? err
            : new Error("Não foi possível carregar os gastos fixos."),
        );
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const updateRule = useCallback(
    async (id: string, input: UpdateFixedExpenseInput) => {
      await updateFixedExpense(id, input);
      await refresh();
    },
    [refresh],
  );

  const toggleStatus = useCallback(
    async (id: string, active: boolean, referenceDate?: IsoDateString) => {
      await toggleFixedExpenseStatus(id, active, referenceDate);
      await refresh();
    },
    [refresh],
  );

  return {
    fixedExpenses,
    isLoading,
    error,
    refresh,
    updateRule,
    toggleStatus,
  };
}
