import {
  mapCategoryRow,
  type CategoryRow,
} from "@/database/repositories/mappers";
import type { DatabaseExecutor } from "@/database/types";
import type { CategoryType } from "@/domain/constants/expense";
import type { Category } from "@/domain/entities";

export const categoryRepository = {
  async findAll(db: DatabaseExecutor): Promise<Category[]> {
    const rows = await db.getAllAsync<CategoryRow>(
      `SELECT id, name, type, created_at
       FROM categories
       ORDER BY name ASC;`,
    );
    return rows.map(mapCategoryRow);
  },

  async findByType(
    db: DatabaseExecutor,
    type: CategoryType,
  ): Promise<Category[]> {
    const rows = await db.getAllAsync<CategoryRow>(
      `SELECT id, name, type, created_at
       FROM categories
       WHERE type = ?
       ORDER BY name ASC;`,
      [type],
    );
    return rows.map(mapCategoryRow);
  },

  async findById(db: DatabaseExecutor, id: string): Promise<Category | null> {
    const row = await db.getFirstAsync<CategoryRow>(
      `SELECT id, name, type, created_at
       FROM categories
       WHERE id = ?;`,
      [id],
    );
    return row ? mapCategoryRow(row) : null;
  },
};
