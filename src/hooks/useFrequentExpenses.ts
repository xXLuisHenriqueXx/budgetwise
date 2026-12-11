import { useEffect, useState } from "react";

import type { FrequentVariableExpense } from "@/domain/types";
import { getFrequentVariableExpenses } from "@/services/expenses";

export interface UseFrequentExpensesResult {
  items: FrequentVariableExpense[];
  isLoading: boolean;
}

export function useFrequentExpenses(limit = 6): UseFrequentExpensesResult {
  const [items, setItems] = useState<FrequentVariableExpense[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const data = await getFrequentVariableExpenses(limit);
        if (isMounted) {
          setItems(data);
        }
      } catch (error) {
        console.error("Erro ao carregar atalhos mais usados:", error);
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
  }, [limit]);

  return {
    items,
    isLoading,
  };
}
