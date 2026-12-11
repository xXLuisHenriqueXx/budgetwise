import { EXPENSE_TYPE } from "@/domain/constants/expense";
import {
  buildServiceExpenseFilters,
  hasActiveExpenseFilters,
} from "@/hooks/useExpenseFilters";

describe("useExpenseFilters helpers", () => {
  it("reports inactive filters for default state", () => {
    expect(
      hasActiveExpenseFilters({
        search: "   ",
        categoryId: null,
        type: "ALL",
      }),
    ).toBe(false);
  });

  it("reports active filters when search, categoryId, or type is set", () => {
    expect(
      hasActiveExpenseFilters({
        search: "netflix",
        categoryId: null,
        type: "ALL",
      }),
    ).toBe(true);

    expect(
      hasActiveExpenseFilters({
        search: "",
        categoryId: "cat_supermercado",
        type: "ALL",
      }),
    ).toBe(true);

    expect(
      hasActiveExpenseFilters({
        search: "",
        categoryId: null,
        type: EXPENSE_TYPE.FIXED,
      }),
    ).toBe(true);
  });

  it("maps UI filter state to clean ExpenseFilters for service layer", () => {
      expect(
        buildServiceExpenseFilters({
          search: "  mercado ",
          categoryId: "cat_supermercado",
          type: EXPENSE_TYPE.VARIABLE,
          period: "LAST_7_DAYS",
          sortBy: "AMOUNT_DESC",
        }),
      ).toEqual({
        search: "mercado",
        categoryId: "cat_supermercado",
        type: EXPENSE_TYPE.VARIABLE,
        period: "LAST_7_DAYS",
        sortBy: "AMOUNT_DESC",
      });

      expect(
        buildServiceExpenseFilters({
          search: "   ",
          categoryId: null,
          type: "ALL",
        }),
      ).toEqual({
        search: undefined,
        categoryId: null,
        type: null,
        period: "FULL_MONTH",
        sortBy: "DATE_DESC",
      });
  });
});
