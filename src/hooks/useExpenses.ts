import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";

import {
  ExpenseDTO,
  ExpenseRepository,
  SummaryByCategory,
} from "../database/repositories/expense.repository";

export function useExpenses(yearMonth: string) {
  const db = useSQLiteContext();
  const repository = new ExpenseRepository(db);

  const [expenses, setExpenses] = useState<ExpenseDTO[]>([]);
  const [summary, setSummary] = useState<SummaryByCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      const data = await repository.findByMonth(yearMonth);
      const categorySummary =
        await repository.getMonthlySummaryByCategory(yearMonth);
      setExpenses(data);
      setSummary(categorySummary);
    } catch (error) {
      console.error("Erro ao buscar gastos:", error);
    } finally {
      setLoading(false);
    }
  }, [db, yearMonth]);

  const addExpense = async (expense: ExpenseDTO) => {
    await repository.create(expense);
    await fetchExpenses(); // Atualiza a lista após inserção
  };

  return {
    expenses,
    summary,
    loading,
    fetchExpenses,
    addExpense,
  };
}
