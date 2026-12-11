import type { CategoryType, ExpenseType } from "@/domain/constants/expense";
import type { IsoDateString, YearMonth } from "@/domain/types";

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  createdAt: string;
}

export interface Service {
  id: string;
  name: string;
  categoryId: string;
  isCustom: boolean;
  createdAt: string;
}

export interface Plan {
  id: string;
  serviceId: string;
  name: string;
  defaultAmountCents: number;
  createdAt: string;
}

export interface FixedExpense {
  id: string;
  serviceId: string;
  planId: string | null;
  customTitle: string | null;
  amountCents: number;
  categoryId: string;
  startDate: IsoDateString;
  endDate: IsoDateString | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  type: ExpenseType;
  title: string;
  amountCents: number;
  categoryId: string;
  expenseDate: IsoDateString;
  billingMonth: YearMonth | null;
  fixedExpenseId: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FixedExpenseSkip {
  id: string;
  fixedExpenseId: string;
  billingMonth: YearMonth;
  createdAt: string;
}

export interface ExpenseWithCategory extends Expense {
  categoryName: string;
  categoryType: CategoryType;
}

export interface FixedExpenseWithDetails extends FixedExpense {
  serviceName: string;
  serviceIsCustom: boolean;
  planName: string | null;
  categoryName: string;
  categoryType: CategoryType;
}
