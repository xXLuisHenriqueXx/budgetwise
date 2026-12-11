import type { DatabaseExecutor } from "@/database/types";
import type { AppSetting, AppSettingKey } from "@/domain/types";

interface AppSettingRow {
  key: AppSettingKey;
  value: string;
  updated_at: string;
}

function mapAppSettingRow(row: AppSettingRow): AppSetting {
  return {
    key: row.key,
    value: row.value,
    updatedAt: row.updated_at,
  };
}

export const settingsRepository = {
  async findAll(db: DatabaseExecutor): Promise<AppSetting[]> {
    const rows = await db.getAllAsync<AppSettingRow>(
      `SELECT key, value, updated_at
       FROM app_settings
       ORDER BY key ASC;`,
    );
    return rows.map(mapAppSettingRow);
  },

  async findByKey(
    db: DatabaseExecutor,
    key: AppSettingKey,
  ): Promise<AppSetting | null> {
    const row = await db.getFirstAsync<AppSettingRow>(
      `SELECT key, value, updated_at
       FROM app_settings
       WHERE key = ?;`,
      [key],
    );
    return row ? mapAppSettingRow(row) : null;
  },

  async upsert(
    db: DatabaseExecutor,
    key: AppSettingKey,
    value: string,
    updatedAt: string,
  ): Promise<void> {
    await db.runAsync(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value = excluded.value,
         updated_at = excluded.updated_at;`,
      [key, value, updatedAt],
    );
  },

  async deleteByKey(db: DatabaseExecutor, key: AppSettingKey): Promise<void> {
    await db.runAsync(`DELETE FROM app_settings WHERE key = ?;`, [key]);
  },
};
