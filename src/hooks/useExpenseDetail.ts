import { useCallback, useEffect, useState } from "react";

import type { ExpenseWithCategory } from "@/domain/entities";
import type { UpdateExpenseInput } from "@/domain/types";
import {
  deleteExpense,
  getExpenseById,
  updateExpense,
} from "@/services/expenses";

export interface UseExpenseDetailResult {
  expense: ExpenseWithCategory | null;
  isLoading: boolean;
  isNotFound: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  save: (input: UpdateExpenseInput) => Promise<ExpenseWithCategory>;
  remove: () => Promise<void>;
}

export function useExpenseDetail(id: string): UseExpenseDetailResult {
  const [expense, setExpense] = useState<ExpenseWithCategory | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    if (!id) {
      setExpense(null);
      setIsNotFound(true);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const data = await getExpenseById(id);
      if (!data) {
        setExpense(null);
        setIsNotFound(true);
      } else {
        setExpense(data);
        setIsNotFound(false);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err
          : new Error("Não foi possível carregar os detalhes do gasto."),
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      if (!id) {
        if (isMounted) {
          setExpense(null);
          setIsNotFound(true);
          setIsLoading(false);
        }
        return;
      }

      try {
        const data = await getExpenseById(id);
        if (!isMounted) return;

        if (!data) {
          setExpense(null);
          setIsNotFound(true);
        } else {
          setExpense(data);
          setIsNotFound(false);
        }
        setError(null);
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err
              : new Error("Não foi possível carregar os detalhes do gasto."),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const save = useCallback(
    async (input: UpdateExpenseInput) => {
      const updated = await updateExpense(id, input);
      setExpense(updated);
      return updated;
    },
    [id],
  );

  const remove = useCallback(async () => {
    await deleteExpense(id);
  }, [id]);

  return {
    expense,
    isLoading,
    isNotFound,
    error,
    refresh,
    save,
    remove,
  };
}
