import {
  MIGRATIONS,
  runMigrations,
  type Migration,
} from "@/database/migrations";
import { migration001InitialSchema } from "@/database/migrations/001_initial_schema";
import { migration002NotesAndSettings } from "@/database/migrations/002_notes_and_settings";
import type { DatabaseConnection, DatabaseExecutor } from "@/database/types";

function createMockConnection(currentVersion: number) {
  const executedSql: string[] = [];
  let transactionCount = 0;

  const tx: DatabaseExecutor = {
    execAsync: jest.fn(async (sql: string) => {
      executedSql.push(sql);
    }),
    runAsync: jest.fn(),
    getFirstAsync: jest.fn(),
    getAllAsync: jest.fn(),
  } as unknown as DatabaseExecutor;

  const db = {
    execAsync: jest.fn(async (sql: string) => {
      executedSql.push(sql);
    }),
    runAsync: jest.fn(),
    getFirstAsync: jest.fn(async () => ({ user_version: currentVersion })),
    getAllAsync: jest.fn(),
    withExclusiveTransactionAsync: jest.fn(async (task) => {
      transactionCount += 1;
      await task(tx);
    }),
    withTransactionAsync: jest.fn(async (task) => {
      transactionCount += 1;
      await task();
    }),
  } as unknown as DatabaseConnection;

  return {
    db,
    tx,
    executedSql,
    getTransactionCount: () => transactionCount,
  };
}

describe("database migrations", () => {
  it("runs pending migrations in ascending version order inside transactions and updates user_version", async () => {
    const order: string[] = [];
    const { db, executedSql, getTransactionCount } = createMockConnection(1);

    const customMigrations: Migration[] = [
      {
        version: 3,
        name: "003_third",
        up: async () => {
          order.push("v3");
        },
      },
      {
        version: 1,
        name: "001_already_applied",
        up: async () => {
          order.push("v1");
        },
      },
      {
        version: 2,
        name: "002_second",
        up: async () => {
          order.push("v2");
        },
      },
    ];

    const finalVersion = await runMigrations(db, customMigrations);

    expect(order).toEqual(["v2", "v3"]);
    expect(finalVersion).toBe(3);
    expect(getTransactionCount()).toBe(2);
    expect(executedSql).toContain("PRAGMA user_version = 2;");
    expect(executedSql).toContain("PRAGMA user_version = 3;");
  });

  it("skips all migrations when database is already at latest version", async () => {
    const { db, getTransactionCount } = createMockConnection(2);

    const finalVersion = await runMigrations(db, MIGRATIONS);

    expect(finalVersion).toBe(2);
    expect(getTransactionCount()).toBe(0);
  });

  it("002_notes_and_settings adds notes column and app_settings table", async () => {
    const { db, executedSql } = createMockConnection(1);

    const finalVersion = await runMigrations(db, [
      migration001InitialSchema,
      migration002NotesAndSettings,
    ]);
    const fullSql = executedSql.join("\n");

    expect(finalVersion).toBe(2);
    expect(fullSql).toContain("ALTER TABLE expenses ADD COLUMN notes TEXT;");
    expect(fullSql).toContain("CREATE TABLE IF NOT EXISTS app_settings");
    expect(fullSql).toContain("PRAGMA user_version = 2;");
  });

  it("001_initial_schema creates all 6 spec tables, constraints, and required indexes", async () => {
    const { db, executedSql } = createMockConnection(0);

    const finalVersion = await runMigrations(db, [migration001InitialSchema]);
    const fullSql = executedSql.join("\n");

    expect(finalVersion).toBe(1);
    expect(fullSql).toContain("CREATE TABLE IF NOT EXISTS categories");
    expect(fullSql).toContain("CREATE TABLE IF NOT EXISTS services");
    expect(fullSql).toContain("CREATE TABLE IF NOT EXISTS plans");
    expect(fullSql).toContain("CREATE TABLE IF NOT EXISTS fixed_expenses");
    expect(fullSql).toContain("CREATE TABLE IF NOT EXISTS expenses");
    expect(fullSql).toContain("CREATE TABLE IF NOT EXISTS fixed_expense_skips");

    expect(fullSql).toContain("CHECK (type IN ('VARIABLE', 'SYSTEM'))");
    expect(fullSql).toContain("CHECK (type IN ('FIXED', 'VARIABLE'))");
    expect(fullSql).toContain("CHECK (amount_cents > 0)");
    expect(fullSql).toContain("ON DELETE SET NULL");
    expect(fullSql).toContain("ON DELETE CASCADE");
    expect(fullSql).toContain("UNIQUE (fixed_expense_id, billing_month)");

    expect(fullSql).toContain("idx_expenses_expense_date");
    expect(fullSql).toContain("idx_expenses_category_id");
    expect(fullSql).toContain("idx_expenses_type");
    expect(fullSql).toContain("idx_expenses_fixed_expense_id");
    expect(fullSql).toContain("uq_expenses_fixed_month");
    expect(fullSql).toContain("WHERE fixed_expense_id IS NOT NULL");
    expect(fullSql).toContain("PRAGMA user_version = 1;");
  });
});
