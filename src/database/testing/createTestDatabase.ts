import { runMigrations } from "@/database/migrations";
import { seedDatabase } from "@/database/seed";
import type { DatabaseConnection, DatabaseExecutor } from "@/database/types";

interface NodeSqliteStatement {
  run(...params: unknown[]): {
    changes: number | bigint;
    lastInsertRowid: number | bigint;
  };
  get(...params: unknown[]): Record<string, unknown> | undefined;
  all(...params: unknown[]): Record<string, unknown>[];
}

interface NodeSqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): NodeSqliteStatement;
  close(): void;
}

interface NodeSqliteModule {
  DatabaseSync: new (location: string) => NodeSqliteDatabase;
}

function normalizeParams(args: unknown[]): unknown[] {
  if (args.length === 0) return [];
  if (args.length === 1 && Array.isArray(args[0])) {
    return args[0] as unknown[];
  }
  return args;
}

export interface TestDatabaseHandle {
  db: DatabaseConnection;
  close: () => void;
}

export async function createTestDatabase(): Promise<TestDatabaseHandle> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { DatabaseSync } = require("node:sqlite") as NodeSqliteModule;
  const nativeDb = new DatabaseSync(":memory:");
  nativeDb.exec("PRAGMA foreign_keys = ON;");

  const executor: DatabaseExecutor = {
    async execAsync(source: string): Promise<void> {
      nativeDb.exec(source);
    },
    async runAsync(source: string, ...args: unknown[]) {
      const stmt = nativeDb.prepare(source);
      const res = stmt.run(...normalizeParams(args));
      return {
        changes: Number(res.changes),
        lastInsertRowId: Number(res.lastInsertRowid),
      };
    },
    async getFirstAsync<T>(source: string, ...args: unknown[]): Promise<T | null> {
      const stmt = nativeDb.prepare(source);
      const row = stmt.get(...normalizeParams(args));
      return (row as T | undefined) ?? null;
    },
    async getAllAsync<T>(source: string, ...args: unknown[]): Promise<T[]> {
      const stmt = nativeDb.prepare(source);
      return stmt.all(...normalizeParams(args)) as T[];
    },
  } as unknown as DatabaseExecutor;

  let inTransaction = false;

  const executeTransaction = async (
    task: (tx: DatabaseExecutor) => Promise<void>,
  ): Promise<void> => {
    if (inTransaction) {
      await task(executor);
      return;
    }

    inTransaction = true;
    nativeDb.exec("BEGIN IMMEDIATE;");
    try {
      await task(executor);
      nativeDb.exec("COMMIT;");
    } catch (error) {
      nativeDb.exec("ROLLBACK;");
      throw error;
    } finally {
      inTransaction = false;
    }
  };

  const db = {
    ...executor,
    withExclusiveTransactionAsync: executeTransaction,
    withTransactionAsync: (task: () => Promise<void>) =>
      executeTransaction(async () => task()),
  } as unknown as DatabaseConnection;

  await runMigrations(db);
  await seedDatabase(db);

  return {
    db,
    close: () => nativeDb.close(),
  };
}
