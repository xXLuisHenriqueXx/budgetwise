import { useCallback, useEffect, useMemo, useState } from "react";

import type { ExpenseType } from "@/domain/constants/expense";
import type { ExpenseFilters } from "@/domain/types";

export type ExpenseTypeFilter = "ALL" | ExpenseType;

export interface ExpenseFilterState {
  search: string;
  categoryId: string | null;
  type: ExpenseTypeFilter;
}

export interface UseExpenseFiltersResult {
  search: string;
  debouncedSearch: string;
  categoryId: string | null;
  type: ExpenseTypeFilter;
  filters: ExpenseFilters;
  hasActiveFilters: boolean;
  setSearch: (value: string) => void;
  setCategoryId: (categoryId: string | null) => void;
  setType: (type: ExpenseTypeFilter) => void;
  resetFilters: () => void;
}

const SEARCH_DEBOUNCE_MS = 250;

export function hasActiveExpenseFilters(state: ExpenseFilterState): boolean {
  return (
    state.search.trim().length > 0 ||
    state.categoryId !== null ||
    state.type !== "ALL"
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
  };
}

export function useExpenseFilters(): UseExpenseFiltersResult {
  const [search, setSearchState] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [type, setType] = useState<ExpenseTypeFilter>("ALL");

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

  const resetFilters = useCallback(() => {
    setSearchState("");
    setDebouncedSearch("");
    setCategoryId(null);
    setType("ALL");
  }, []);

  const filters = useMemo(
    () =>
      buildServiceExpenseFilters({
        search: debouncedSearch,
        categoryId,
        type,
      }),
    [debouncedSearch, categoryId, type],
  );

  const hasActiveFilters = useMemo(
    () =>
      hasActiveExpenseFilters({
        search,
        categoryId,
        type,
      }),
    [search, categoryId, type],
  );

  return {
    search,
    debouncedSearch,
    categoryId,
    type,
    filters,
    hasActiveFilters,
    setSearch,
    setCategoryId,
    setType,
    resetFilters,
  };
}
