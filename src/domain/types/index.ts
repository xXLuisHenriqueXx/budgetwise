import type { CategoryType, ExpenseType } from "@/domain/constants/expense";

/** Mês de referência no formato YYYY-MM (ex.: "2026-08"). */
export type YearMonth = string;

/** Data de negócio no formato YYYY-MM-DD (ex.: "2026-08-31"). */
export type IsoDateString = string;

export interface MonthDateRange {
  startDate: IsoDateString;
  endDateExclusive: IsoDateString;
}

export interface ExpenseFilters {
  search?: string;
  type?: ExpenseType | null;
  categoryId?: string | null;
}

export interface CategorySummaryItem {
  categoryId: string;
  categoryName: string;
  totalCents: number;
  percentage: number;
}

export interface TypeSummaryItem {
  type: ExpenseType;
  totalCents: number;
  percentage: number;
}

export interface MonthlySummary {
  yearMonth: YearMonth;
  totalCents: number;
  previousMonthTotalCents: number;
  variationPercentage: number | null;
  byCategory: CategorySummaryItem[];
  byType: TypeSummaryItem[];
}

export interface CreateVariableExpenseInput {
  title: string;
  amountCents: number;
  categoryId: string;
  expenseDate: IsoDateString;
}

export interface UpdateExpenseInput {
  title?: string;
  amountCents?: number;
  categoryId?: string;
  expenseDate?: IsoDateString;
}

export interface CreateFixedExpenseInput {
  serviceId: string;
  planId?: string | null;
  customTitle?: string | null;
  amountCents: number;
  categoryId?: string;
  startDate: IsoDateString;
}

export interface UpdateFixedExpenseInput {
  planId?: string | null;
  customTitle?: string | null;
  amountCents?: number;
  categoryId?: string;
  active?: boolean;
  endDate?: IsoDateString | null;
  applyToCurrentMonth?: boolean;
}

export type { CategoryType, ExpenseType };
