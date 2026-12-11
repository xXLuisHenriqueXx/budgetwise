import type { Migration } from "@/database/migrations/001_initial_schema";
import type { DatabaseExecutor } from "@/database/types";

export const migration002NotesAndSettings: Migration = {
  version: 2,
  name: "002_notes_and_settings",
  up: async (tx: DatabaseExecutor) => {
    await tx.execAsync(`
      ALTER TABLE expenses ADD COLUMN notes TEXT;

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
  },
};
