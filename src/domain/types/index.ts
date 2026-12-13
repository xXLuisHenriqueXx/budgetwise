import type { CategoryType, ExpenseType } from "@/domain/constants/expense";

/** Mês de referência no formato YYYY-MM (ex.: "2026-08"). */
export type YearMonth = string;

/** Data de negócio no formato YYYY-MM-DD (ex.: "2026-08-31"). */
export type IsoDateString = string;

export type ExpensePeriodFilter = "FULL_MONTH" | "TODAY" | "LAST_7_DAYS";

export type ExpenseSortBy = "DATE_DESC" | "AMOUNT_DESC";

export type ThemePreference = "light" | "dark" | "system";

export type NotificationDaysBefore = 0 | 1 | 3;

export type AppSettingKey =
  | "monthly_budget_limit_cents"
  | "privacy_mode"
  | "theme_preference"
  | "notifications_onboarding_seen"
  | "notifications_enabled"
  | "notifications_days_before"
  | "notifications_time"
  | "notifications_include_variable";

export interface AppSetting {
  key: AppSettingKey;
  value: string;
  updatedAt: string;
}

export interface AppPreferences {
  monthlyBudgetLimitCents: number | null;
  privacyMode: boolean;
  themePreference: ThemePreference;
  notificationsOnboardingSeen: boolean;
  notificationsEnabled: boolean;
  notificationsDaysBefore: NotificationDaysBefore;
  notificationsTime: string;
  notificationsIncludeVariable: boolean;
}

export interface MonthDateRange {
  startDate: IsoDateString;
  endDateExclusive: IsoDateString;
}

export interface ExpenseFilters {
  search?: string;
  type?: ExpenseType | null;
  categoryId?: string | null;
  period?: ExpensePeriodFilter;
  sortBy?: ExpenseSortBy;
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
  dailyAverageCents: number | null;
  byCategory: CategorySummaryItem[];
  byType: TypeSummaryItem[];
}

export interface FrequentVariableExpense {
  title: string;
  categoryId: string;
  categoryName: string;
  count: number;
  lastAmountCents: number;
  lastExpenseDate: IsoDateString;
}

export interface BudgetProgress {
  percentage: number;
  remainingCents: number;
  exceededCents: number;
  isExceeded: boolean;
}

export interface CreateVariableExpenseInput {
  title: string;
  amountCents: number;
  categoryId: string;
  expenseDate: IsoDateString;
  notes?: string | null;
}

export interface UpdateExpenseInput {
  title?: string;
  amountCents?: number;
  categoryId?: string;
  expenseDate?: IsoDateString;
  notes?: string | null;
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
