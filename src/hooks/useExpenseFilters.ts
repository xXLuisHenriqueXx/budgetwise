import { useCallback, useEffect, useMemo, useState } from "react";

import type { ExpenseType } from "@/domain/constants/expense";
import type {
  ExpenseFilters,
  ExpensePeriodFilter,
  ExpenseSortBy,
} from "@/domain/types";

export type ExpenseTypeFilter = "ALL" | ExpenseType;

export interface ExpenseFilterState {
  search: string;
  categoryId: string | null;
  type: ExpenseTypeFilter;
  period?: ExpensePeriodFilter;
  sortBy?: ExpenseSortBy;
}

export interface UseExpenseFiltersResult {
  search: string;
  debouncedSearch: string;
  categoryId: string | null;
  type: ExpenseTypeFilter;
  period: ExpensePeriodFilter;
  sortBy: ExpenseSortBy;
  filters: ExpenseFilters;
  hasActiveFilters: boolean;
  setSearch: (value: string) => void;
  setCategoryId: (categoryId: string | null) => void;
  setType: (type: ExpenseTypeFilter) => void;
  setPeriod: (period: ExpensePeriodFilter) => void;
  setSortBy: (sortBy: ExpenseSortBy) => void;
  resetPeriod: () => void;
  resetFilters: () => void;
}

const SEARCH_DEBOUNCE_MS = 250;

export function hasActiveExpenseFilters(state: ExpenseFilterState): boolean {
  return (
    state.search.trim().length > 0 ||
    state.categoryId !== null ||
    state.type !== "ALL" ||
    (state.period !== undefined && state.period !== "FULL_MONTH")
  );
}

export function buildServiceExpenseFilters(
  state: ExpenseFilterState,
): ExpenseFilters {
  const trimmedSearch = state.search.trim();
  return {
    search: trimmedSearch.length > 0 ? trimmedSearch : undefined,
    categoryId: state.categoryId,
    type: state.type === "ALL" ? null : state.type,
    period: state.period ?? "FULL_MONTH",
    sortBy: state.sortBy ?? "DATE_DESC",
  };
}

export function useExpenseFilters(): UseExpenseFiltersResult {
  const [search, setSearchState] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [type, setType] = useState<ExpenseTypeFilter>("ALL");
  const [period, setPeriod] = useState<ExpensePeriodFilter>("FULL_MONTH");
  const [sortBy, setSortBy] = useState<ExpenseSortBy>("DATE_DESC");

  useEffect(() => {
    if (search.trim().length === 0) {
      return;
    }

    const timeoutId = setTimeout(() => {
      setDebouncedSearch(search);
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [search]);

  const setSearch = useCallback((value: string) => {
    setSearchState(value);
    if (value.trim().length === 0) {
      setDebouncedSearch("");
    }
  }, []);

  const resetPeriod = useCallback(() => {
    setPeriod("FULL_MONTH");
  }, []);

  const resetFilters = useCallback(() => {
    setSearchState("");
    setDebouncedSearch("");
    setCategoryId(null);
    setType("ALL");
    setPeriod("FULL_MONTH");
  }, []);

  const filters = useMemo(
    () =>
      buildServiceExpenseFilters({
        search: debouncedSearch,
        categoryId,
        type,
        period,
        sortBy,
      }),
    [debouncedSearch, categoryId, type, period, sortBy],
  );

  const hasActiveFilters = useMemo(
    () =>
      hasActiveExpenseFilters({
        search,
        categoryId,
        type,
        period,
        sortBy,
      }),
    [search, categoryId, type, period, sortBy],
  );

  return {
    search,
    debouncedSearch,
    categoryId,
    type,
    period,
    sortBy,
    filters,
    hasActiveFilters,
    setSearch,
    setCategoryId,
    setType,
    setPeriod,
    setSortBy,
    resetPeriod,
    resetFilters,
  };
}
