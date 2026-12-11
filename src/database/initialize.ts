import { getDatabase, resetDatabaseClient } from "@/database/client";
import { runMigrations } from "@/database/migrations";
import { seedDatabase } from "@/database/seed";

let initPromise: Promise<void> | null = null;

/**
 * Abre o banco SQLite, executa migrations pendentes e aplica o seed idempotente
 * uma única vez por ciclo de vida do app. Em caso de falha, limpa o cache para
 * permitir nova tentativa via retry().
 */
export function initializeDatabase(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const db = await getDatabase();
      await runMigrations(db);
      await seedDatabase(db);
    })().catch((error) => {
      initPromise = null;
      resetDatabaseClient();
      throw error;
    });
  }

  return initPromise;
}

export function resetDatabaseInitialization(): void {
  initPromise = null;
}
