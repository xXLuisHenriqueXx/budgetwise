import type { DatabaseExecutor } from "@/database/types";

export interface Migration {
  version: number;
  name: string;
  up: (tx: DatabaseExecutor) => Promise<void>;
}

export const migration001InitialSchema: Migration = {
  version: 1,
  name: "001_initial_schema",
  up: async (tx: DatabaseExecutor) => {
    await tx.execAsync(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL UNIQUE,
        type TEXT NOT NULL CHECK (type IN ('VARIABLE', 'SYSTEM')),
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS services (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL UNIQUE,
        category_id TEXT NOT NULL REFERENCES categories(id),
        is_custom INTEGER NOT NULL DEFAULT 0 CHECK (is_custom IN (0, 1)),
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS plans (
        id TEXT PRIMARY KEY NOT NULL,
        service_id TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        default_amount_cents INTEGER NOT NULL CHECK (default_amount_cents >= 0),
        created_at TEXT NOT NULL,
        UNIQUE (service_id, name)
      );

      CREATE TABLE IF NOT EXISTS fixed_expenses (
        id TEXT PRIMARY KEY NOT NULL,
        service_id TEXT NOT NULL REFERENCES services(id),
        plan_id TEXT REFERENCES plans(id),
        custom_title TEXT,
        amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
        category_id TEXT NOT NULL REFERENCES categories(id),
        start_date TEXT NOT NULL,
        end_date TEXT,
        active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('FIXED', 'VARIABLE')),
        title TEXT NOT NULL,
        amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
        category_id TEXT NOT NULL REFERENCES categories(id),
        expense_date TEXT NOT NULL,
        billing_month TEXT,
        fixed_expense_id TEXT REFERENCES fixed_expenses(id) ON DELETE SET NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS fixed_expense_skips (
        id TEXT PRIMARY KEY NOT NULL,
        fixed_expense_id TEXT NOT NULL REFERENCES fixed_expenses(id) ON DELETE CASCADE,
        billing_month TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE (fixed_expense_id, billing_month)
      );

      CREATE INDEX IF NOT EXISTS idx_expenses_expense_date
        ON expenses(expense_date);

      CREATE INDEX IF NOT EXISTS idx_expenses_category_id
        ON expenses(category_id);

      CREATE INDEX IF NOT EXISTS idx_expenses_type
        ON expenses(type);

      CREATE INDEX IF NOT EXISTS idx_expenses_fixed_expense_id
        ON expenses(fixed_expense_id);

      CREATE UNIQUE INDEX IF NOT EXISTS uq_expenses_fixed_month
        ON expenses(fixed_expense_id, billing_month)
        WHERE fixed_expense_id IS NOT NULL;

      CREATE INDEX IF NOT EXISTS idx_services_category_id
        ON services(category_id);

      CREATE INDEX IF NOT EXISTS idx_plans_service_id
        ON plans(service_id);

      CREATE INDEX IF NOT EXISTS idx_fixed_expenses_active
        ON fixed_expenses(active);

      CREATE INDEX IF NOT EXISTS idx_fixed_expenses_start_date
        ON fixed_expenses(start_date);
    `);
  },
};
