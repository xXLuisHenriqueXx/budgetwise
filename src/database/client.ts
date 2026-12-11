import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";
import { Platform } from "react-native";

import type { DatabaseConnection, DatabaseExecutor } from "@/database/types";

export const DATABASE_NAME = "budgetwise.db";

let databasePromise: Promise<SQLiteDatabase> | null = null;

async function openAndConfigureDatabase(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);
  return db;
}

/**
 * Retorna a instância singleton do SQLite já configurada com WAL e foreign_keys.
 */
export function getDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openAndConfigureDatabase().catch((error) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

/**
 * Executa operações multi-tabela de forma atômica.
 * Usa withExclusiveTransactionAsync nas plataformas nativas e withTransactionAsync na web.
 */
export async function runInTransaction<T>(
  db: DatabaseConnection,
  callback: (tx: DatabaseExecutor) => Promise<T>,
): Promise<T> {
  let result!: T;

  if (
    Platform.OS !== "web" &&
    typeof db.withExclusiveTransactionAsync === "function"
  ) {
    await db.withExclusiveTransactionAsync(async (tx) => {
      result = await callback(tx);
    });
  } else {
    await db.withTransactionAsync(async () => {
      result = await callback(db);
    });
  }

  return result;
}

/**
 * Reseta o cache singleton (uso em testes unitários ou recuperação explícita).
 */
export function resetDatabaseClient(): void {
  databasePromise = null;
}
