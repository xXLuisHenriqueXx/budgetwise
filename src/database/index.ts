export {
  DATABASE_NAME,
  getDatabase,
  resetDatabaseClient,
  runInTransaction,
} from "@/database/client";
export {
  initializeDatabase,
  resetDatabaseInitialization,
} from "@/database/initialize";
export { MIGRATIONS, runMigrations } from "@/database/migrations";
export {
  backupRepository,
  type BackupDataSnapshot,
} from "@/database/repositories/backupRepository";
export { catalogRepository } from "@/database/repositories/catalogRepository";
export { categoryRepository } from "@/database/repositories/categoryRepository";
export {
  buildMonthlyExpensesFilterQuery,
  expenseRepository,
  type CategoryTotal,
  type ExpenseMonthFilterQuery,
  type TypeTotal,
  type UpdateExpenseRecord,
} from "@/database/repositories/expenseRepository";
export {
  fixedExpenseRepository,
  type UpdateFixedExpenseRecord,
} from "@/database/repositories/fixedExpenseRepository";
export { settingsRepository } from "@/database/repositories/settingsRepository";
export {
  CATEGORY_IDS,
  CUSTOM_SERVICE_ID,
  SEED_CATEGORIES,
  SEED_PLANS,
  SEED_SERVICES,
  seedDatabase,
} from "@/database/seed";
export type { DatabaseConnection, DatabaseExecutor } from "@/database/types";
