import type { CategoryType, ExpenseType } from "@/domain/constants/expense";
import type {
  Category,
  Expense,
  ExpenseWithCategory,
  FixedExpense,
  FixedExpenseWithDetails,
  Plan,
  Service,
} from "@/domain/entities";
import type { IsoDateString, YearMonth } from "@/domain/types";

export interface CategoryRow {
  id: string;
  name: string;
  type: CategoryType;
  created_at: string;
}

export interface ServiceRow {
  id: string;
  name: string;
  category_id: string;
  is_custom: number;
  created_at: string;
}

export interface PlanRow {
  id: string;
  service_id: string;
  name: string;
  default_amount_cents: number;
  created_at: string;
}

export interface FixedExpenseRow {
  id: string;
  service_id: string;
  plan_id: string | null;
  custom_title: string | null;
  amount_cents: number;
  category_id: string;
  start_date: IsoDateString;
  end_date: IsoDateString | null;
  active: number;
  created_at: string;
  updated_at: string;
}

export interface FixedExpenseWithDetailsRow extends FixedExpenseRow {
  service_name: string;
  service_is_custom: number;
  plan_name: string | null;
  category_name: string;
  category_type: CategoryType;
}

export interface ExpenseRow {
  id: string;
  type: ExpenseType;
  title: string;
  amount_cents: number;
  category_id: string;
  expense_date: IsoDateString;
  billing_month: YearMonth | null;
  fixed_expense_id: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExpenseWithCategoryRow extends ExpenseRow {
  category_name: string;
  category_type: CategoryType;
}

export interface CategoryTotalRow {
  category_id: string;
  category_name: string;
  total_cents: number;
}

export interface TypeTotalRow {
  type: ExpenseType;
  total_cents: number;
}

export function mapCategoryRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    createdAt: row.created_at,
  };
}

export function mapServiceRow(row: ServiceRow): Service {
  return {
    id: row.id,
    name: row.name,
    categoryId: row.category_id,
    isCustom: row.is_custom === 1,
    createdAt: row.created_at,
  };
}

export function mapPlanRow(row: PlanRow): Plan {
  return {
    id: row.id,
    serviceId: row.service_id,
    name: row.name,
    defaultAmountCents: row.default_amount_cents,
    createdAt: row.created_at,
  };
}

export function mapFixedExpenseRow(row: FixedExpenseRow): FixedExpense {
  return {
    id: row.id,
    serviceId: row.service_id,
    planId: row.plan_id,
    customTitle: row.custom_title,
    amountCents: row.amount_cents,
    categoryId: row.category_id,
    startDate: row.start_date,
    endDate: row.end_date,
    active: row.active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapFixedExpenseWithDetailsRow(
  row: FixedExpenseWithDetailsRow,
): FixedExpenseWithDetails {
  return {
    ...mapFixedExpenseRow(row),
    serviceName: row.service_name,
    serviceIsCustom: row.service_is_custom === 1,
    planName: row.plan_name,
    categoryName: row.category_name,
    categoryType: row.category_type,
  };
}

export function mapExpenseRow(row: ExpenseRow): Expense {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    amountCents: row.amount_cents,
    categoryId: row.category_id,
    expenseDate: row.expense_date,
    billingMonth: row.billing_month,
    fixedExpenseId: row.fixed_expense_id,
    notes: row.notes ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapExpenseWithCategoryRow(
  row: ExpenseWithCategoryRow,
): ExpenseWithCategory {
  return {
    ...mapExpenseRow(row),
    categoryName: row.category_name,
    categoryType: row.category_type,
  };
}
