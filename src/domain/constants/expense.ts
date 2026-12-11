export const EXPENSE_TYPE = {
  FIXED: "FIXED",
  VARIABLE: "VARIABLE",
} as const;

export type ExpenseType = (typeof EXPENSE_TYPE)[keyof typeof EXPENSE_TYPE];

export const EXPENSE_TYPES: readonly ExpenseType[] = [
  EXPENSE_TYPE.FIXED,
  EXPENSE_TYPE.VARIABLE,
] as const;

export const CATEGORY_TYPE = {
  VARIABLE: "VARIABLE",
  SYSTEM: "SYSTEM",
} as const;

export type CategoryType = (typeof CATEGORY_TYPE)[keyof typeof CATEGORY_TYPE];

export const CATEGORY_TYPES: readonly CategoryType[] = [
  CATEGORY_TYPE.VARIABLE,
  CATEGORY_TYPE.SYSTEM,
] as const;
