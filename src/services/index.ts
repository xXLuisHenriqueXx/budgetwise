export {
  BACKUP_APP_VERSION,
  BACKUP_SCHEMA_VERSION,
  buildFullBackupJson,
  buildMonthlyExpensesCsv,
  exportFullBackupJson,
  exportMonthlyExpensesCsv,
  importFullBackupJson,
  validateBackupPayload,
  type BackupPayload,
  type ExportFileResult,
  type ImportBackupResult,
} from "@/services/backup";
export {
  listCatalogServices,
  listCategories,
  listServicePlans,
  listVariableCategories,
} from "@/services/catalog";
export { AppError, NotFoundError, ValidationError } from "@/services/errors";
export {
  createVariableExpense,
  deleteExpense,
  getExpenseById,
  getFrequentVariableExpenses,
  getMonthlyExpenses,
  getMonthlySummary,
  updateExpense,
} from "@/services/expenses";
export {
  DEFAULT_APP_PREFERENCES,
  getAppPreferences,
  setMonthlyBudgetLimit,
  setPrivacyMode,
  setThemePreference,
} from "@/services/settings/settingsService";
export {
  buildFixedExpenseTitle,
  createFixedExpense,
  listFixedExpenses,
  syncFixedExpensesForMonth,
  toggleFixedExpenseStatus,
  updateFixedExpense,
  type FixedExpenseServiceOptions,
  type UpdateFixedExpenseOptions,
} from "@/services/fixed-expenses";
export {
  validateAmountCents,
  validateCreateFixedExpenseInput,
  validateCreateVariableExpenseInput,
  validateIsoDateField,
  validateTitle,
  validateUpdateExpenseInput,
  validateUpdateFixedExpenseInput,
  validateYearMonth,
} from "@/services/validation";
