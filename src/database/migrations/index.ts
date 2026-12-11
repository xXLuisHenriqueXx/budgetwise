import { runInTransaction } from "@/database/client";
import {
  migration001InitialSchema,
  type Migration,
} from "@/database/migrations/001_initial_schema";
import { migration002NotesAndSettings } from "@/database/migrations/002_notes_and_settings";
import type { DatabaseConnection } from "@/database/types";

export type { Migration };

export const MIGRATIONS: readonly Migration[] = [
  migration001InitialSchema,
  migration002NotesAndSettings,
];

/**
 * Executa todas as migrations pendentes em ordem crescente de versão,
 * cada uma dentro de uma transação atômica atualizando PRAGMA user_version.
 */
export async function runMigrations(
  db: DatabaseConnection,
  migrations: readonly Migration[] = MIGRATIONS,
): Promise<number> {
  const versionRow = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version;",
  );
  let currentVersion = versionRow?.user_version ?? 0;

  const pendingMigrations = [...migrations]
    .filter((migration) => migration.version > currentVersion)
    .sort((a, b) => a.version - b.version);

  for (const migration of pendingMigrations) {
    await runInTransaction(db, async (tx) => {
      await migration.up(tx);
      await tx.execAsync(`PRAGMA user_version = ${migration.version};`);
    });
    currentVersion = migration.version;
  }

  return currentVersion;
}
