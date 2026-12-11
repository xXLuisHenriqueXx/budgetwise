import {
  mapCategoryRow,
  mapExpenseRow,
  mapFixedExpenseRow,
  mapPlanRow,
  mapServiceRow,
  type CategoryRow,
  type ExpenseRow,
  type FixedExpenseRow,
  type PlanRow,
  type ServiceRow,
} from "@/database/repositories/mappers";
import { settingsRepository } from "@/database/repositories/settingsRepository";
import type { DatabaseExecutor } from "@/database/types";
import type {
  Category,
  Expense,
  FixedExpense,
  FixedExpenseSkip,
  Plan,
  Service,
} from "@/domain/entities";
import type { AppSetting, YearMonth } from "@/domain/types";

interface FixedExpenseSkipRow {
  id: string;
  fixed_expense_id: string;
  billing_month: YearMonth;
  created_at: string;
}

export interface BackupDataSnapshot {
  categories: Category[];
  services: Service[];
  plans: Plan[];
  fixedExpenses: FixedExpense[];
  expenses: Expense[];
  fixedExpenseSkips: FixedExpenseSkip[];
  appSettings?: AppSetting[];
}

function mapFixedExpenseSkipRow(row: FixedExpenseSkipRow): FixedExpenseSkip {
  return {
    id: row.id,
    fixedExpenseId: row.fixed_expense_id,
    billingMonth: row.billing_month,
    createdAt: row.created_at,
  };
}

export const backupRepository = {
  async exportAllTables(db: DatabaseExecutor): Promise<BackupDataSnapshot> {
    const [
      categoryRows,
      serviceRows,
      planRows,
      fixedExpenseRows,
      expenseRows,
      skipRows,
      appSettings,
    ] = await Promise.all([
      db.getAllAsync<CategoryRow>(
        `SELECT id, name, type, created_at FROM categories ORDER BY id ASC;`,
      ),
      db.getAllAsync<ServiceRow>(
        `SELECT id, name, category_id, is_custom, created_at FROM services ORDER BY id ASC;`,
      ),
      db.getAllAsync<PlanRow>(
        `SELECT id, service_id, name, default_amount_cents, created_at FROM plans ORDER BY id ASC;`,
      ),
      db.getAllAsync<FixedExpenseRow>(
        `SELECT id, service_id, plan_id, custom_title, amount_cents, category_id,
                start_date, end_date, active, created_at, updated_at
         FROM fixed_expenses ORDER BY id ASC;`,
      ),
      db.getAllAsync<ExpenseRow>(
        `SELECT id, type, title, amount_cents, category_id, expense_date,
                billing_month, fixed_expense_id, notes, created_at, updated_at
         FROM expenses ORDER BY id ASC;`,
      ),
      db.getAllAsync<FixedExpenseSkipRow>(
        `SELECT id, fixed_expense_id, billing_month, created_at
         FROM fixed_expense_skips ORDER BY id ASC;`,
      ),
      settingsRepository.findAll(db),
    ]);

    return {
      categories: categoryRows.map(mapCategoryRow),
      services: serviceRows.map(mapServiceRow),
      plans: planRows.map(mapPlanRow),
      fixedExpenses: fixedExpenseRows.map(mapFixedExpenseRow),
      expenses: expenseRows.map(mapExpenseRow),
      fixedExpenseSkips: skipRows.map(mapFixedExpenseSkipRow),
      appSettings,
    };
  },

  /**
   * Substitui todos os registros respeitando a ordem segura de chaves estrangeiras.
   * Quando data.appSettings é undefined (backup v1), preserva app_settings locais.
   */
  async restoreAllTables(
    tx: DatabaseExecutor,
    data: BackupDataSnapshot,
  ): Promise<void> {
    await tx.execAsync(`
      DELETE FROM fixed_expense_skips;
      DELETE FROM expenses;
      DELETE FROM fixed_expenses;
      DELETE FROM plans;
      DELETE FROM services;
      DELETE FROM categories;
    `);

    for (const category of data.categories) {
      await tx.runAsync(
        `INSERT INTO categories (id, name, type, created_at)
         VALUES (?, ?, ?, ?);`,
        [category.id, category.name, category.type, category.createdAt],
      );
    }

    for (const service of data.services) {
      await tx.runAsync(
        `INSERT INTO services (id, name, category_id, is_custom, created_at)
         VALUES (?, ?, ?, ?, ?);`,
        [
          service.id,
          service.name,
          service.categoryId,
          service.isCustom ? 1 : 0,
          service.createdAt,
        ],
      );
    }

    for (const plan of data.plans) {
      await tx.runAsync(
        `INSERT INTO plans (id, service_id, name, default_amount_cents, created_at)
         VALUES (?, ?, ?, ?, ?);`,
        [
          plan.id,
          plan.serviceId,
          plan.name,
          plan.defaultAmountCents,
          plan.createdAt,
        ],
      );
    }

    for (const fixed of data.fixedExpenses) {
      await tx.runAsync(
        `INSERT INTO fixed_expenses (
           id, service_id, plan_id, custom_title, amount_cents, category_id,
           start_date, end_date, active, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          fixed.id,
          fixed.serviceId,
          fixed.planId,
          fixed.customTitle,
          fixed.amountCents,
          fixed.categoryId,
          fixed.startDate,
          fixed.endDate,
          fixed.active ? 1 : 0,
          fixed.createdAt,
          fixed.updatedAt,
        ],
      );
    }

    for (const expense of data.expenses) {
      await tx.runAsync(
        `INSERT INTO expenses (
           id, type, title, amount_cents, category_id, expense_date,
           billing_month, fixed_expense_id, notes, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          expense.id,
          expense.type,
          expense.title,
          expense.amountCents,
          expense.categoryId,
          expense.expenseDate,
          expense.billingMonth,
          expense.fixedExpenseId,
          expense.notes ?? null,
          expense.createdAt,
          expense.updatedAt,
        ],
      );
    }

    for (const skip of data.fixedExpenseSkips) {
      await tx.runAsync(
        `INSERT INTO fixed_expense_skips (id, fixed_expense_id, billing_month, created_at)
         VALUES (?, ?, ?, ?);`,
        [skip.id, skip.fixedExpenseId, skip.billingMonth, skip.createdAt],
      );
    }

    if (data.appSettings !== undefined) {
      await tx.execAsync(`DELETE FROM app_settings;`);
      for (const setting of data.appSettings) {
        await tx.runAsync(
          `INSERT INTO app_settings (key, value, updated_at)
           VALUES (?, ?, ?);`,
          [setting.key, setting.value, setting.updatedAt],
        );
      }
    }
  },
};
