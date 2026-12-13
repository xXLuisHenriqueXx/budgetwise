import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

import {
  backupRepository,
  getDatabase,
  runInTransaction,
  type BackupDataSnapshot,
  type DatabaseConnection,
} from "@/database";
import {
  CATEGORY_TYPES,
  EXPENSE_TYPES,
  type CategoryType,
  type ExpenseType,
} from "@/domain/constants/expense";
import type {
  Category,
  Expense,
  FixedExpense,
  FixedExpenseSkip,
  Plan,
  Service,
} from "@/domain/entities";
import type { AppSetting, AppSettingKey, YearMonth } from "@/domain/types";
import { ValidationError } from "@/services/errors";
import { getMonthlyExpenses } from "@/services/expenses";
import { rescheduleAllNotificationsBestEffort } from "@/services/notifications";
import { validateYearMonth } from "@/services/validation";
import { formatMonthlyExpensesToCsv } from "@/utils/csv";
import { getTodayIsoDate, isValidIsoDate } from "@/utils/dates";

export const BACKUP_SCHEMA_VERSION = 2;
export const SUPPORTED_BACKUP_SCHEMA_VERSIONS = new Set([1, 2]);
export const BACKUP_APP_VERSION = "1.0.0";

const VALID_SETTING_KEYS = new Set<AppSettingKey>([
  "monthly_budget_limit_cents",
  "privacy_mode",
  "theme_preference",
  "notifications_onboarding_seen",
  "notifications_enabled",
  "notifications_days_before",
  "notifications_time",
  "notifications_include_variable",
]);

const YEAR_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  appVersion: string;
  data: BackupDataSnapshot;
}

export interface ExportFileResult {
  fileName: string;
  fileUri: string;
  shared: boolean;
}

export interface ImportBackupResult {
  categoriesCount: number;
  servicesCount: number;
  plansCount: number;
  fixedExpensesCount: number;
  expensesCount: number;
  fixedExpenseSkipsCount: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ValidationError({
      [field]: `Campo obrigatório inválido no backup (${field}).`,
    });
  }
  return value;
}

function assertNullableString(value: unknown, field: string): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== "string") {
    throw new ValidationError({
      [field]: `Campo textual inválido no backup (${field}).`,
    });
  }
  return value;
}

function assertPositiveInt(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    throw new ValidationError({
      [field]: `Valor monetário deve ser inteiro positivo em centavos (${field}).`,
    });
  }
  return value;
}

function assertNonNegativeInt(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new ValidationError({
      [field]: `Valor monetário deve ser inteiro não negativo em centavos (${field}).`,
    });
  }
  return value;
}

function assertBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") {
    throw new ValidationError({
      [field]: `Campo booleano inválido no backup (${field}).`,
    });
  }
  return value;
}

function assertIsoDate(value: unknown, field: string): string {
  if (typeof value !== "string" || !isValidIsoDate(value)) {
    throw new ValidationError({
      [field]: `Data inválida no backup (${field}). Esperado YYYY-MM-DD.`,
    });
  }
  return value;
}

function assertYearMonth(value: unknown, field: string): YearMonth {
  if (typeof value !== "string" || !YEAR_MONTH_REGEX.test(value)) {
    throw new ValidationError({
      [field]: `Mês de referência inválido no backup (${field}). Esperado YYYY-MM.`,
    });
  }
  return value;
}

function validateCategory(raw: unknown, index: number): Category {
  if (!isRecord(raw)) {
    throw new ValidationError({
      categories: `Categoria #${index + 1} inválida.`,
    });
  }
  const type = raw.type;
  if (
    typeof type !== "string" ||
    !CATEGORY_TYPES.includes(type as CategoryType)
  ) {
    throw new ValidationError({
      categories: `Tipo de categoria inválido em #${index + 1}.`,
    });
  }
  return {
    id: assertNonEmptyString(raw.id, `categories[${index}].id`),
    name: assertNonEmptyString(raw.name, `categories[${index}].name`),
    type: type as CategoryType,
    createdAt: assertNonEmptyString(
      raw.createdAt,
      `categories[${index}].createdAt`,
    ),
  };
}

function validateService(raw: unknown, index: number): Service {
  if (!isRecord(raw)) {
    throw new ValidationError({
      services: `Serviço #${index + 1} inválido.`,
    });
  }
  return {
    id: assertNonEmptyString(raw.id, `services[${index}].id`),
    name: assertNonEmptyString(raw.name, `services[${index}].name`),
    categoryId: assertNonEmptyString(
      raw.categoryId,
      `services[${index}].categoryId`,
    ),
    isCustom: assertBoolean(raw.isCustom, `services[${index}].isCustom`),
    createdAt: assertNonEmptyString(
      raw.createdAt,
      `services[${index}].createdAt`,
    ),
  };
}

function validatePlan(raw: unknown, index: number): Plan {
  if (!isRecord(raw)) {
    throw new ValidationError({
      plans: `Plano #${index + 1} inválido.`,
    });
  }
  return {
    id: assertNonEmptyString(raw.id, `plans[${index}].id`),
    serviceId: assertNonEmptyString(
      raw.serviceId,
      `plans[${index}].serviceId`,
    ),
    name: assertNonEmptyString(raw.name, `plans[${index}].name`),
    defaultAmountCents: assertNonNegativeInt(
      raw.defaultAmountCents,
      `plans[${index}].defaultAmountCents`,
    ),
    createdAt: assertNonEmptyString(raw.createdAt, `plans[${index}].createdAt`),
  };
}

function validateFixedExpense(raw: unknown, index: number): FixedExpense {
  if (!isRecord(raw)) {
    throw new ValidationError({
      fixedExpenses: `Gasto fixo #${index + 1} inválido.`,
    });
  }
  const endDate =
    raw.endDate === null || raw.endDate === undefined
      ? null
      : assertIsoDate(raw.endDate, `fixedExpenses[${index}].endDate`);

  return {
    id: assertNonEmptyString(raw.id, `fixedExpenses[${index}].id`),
    serviceId: assertNonEmptyString(
      raw.serviceId,
      `fixedExpenses[${index}].serviceId`,
    ),
    planId: assertNullableString(raw.planId, `fixedExpenses[${index}].planId`),
    customTitle: assertNullableString(
      raw.customTitle,
      `fixedExpenses[${index}].customTitle`,
    ),
    amountCents: assertPositiveInt(
      raw.amountCents,
      `fixedExpenses[${index}].amountCents`,
    ),
    categoryId: assertNonEmptyString(
      raw.categoryId,
      `fixedExpenses[${index}].categoryId`,
    ),
    startDate: assertIsoDate(raw.startDate, `fixedExpenses[${index}].startDate`),
    endDate,
    active: assertBoolean(raw.active, `fixedExpenses[${index}].active`),
    createdAt: assertNonEmptyString(
      raw.createdAt,
      `fixedExpenses[${index}].createdAt`,
    ),
    updatedAt: assertNonEmptyString(
      raw.updatedAt,
      `fixedExpenses[${index}].updatedAt`,
    ),
  };
}

function validateExpense(raw: unknown, index: number): Expense {
  if (!isRecord(raw)) {
    throw new ValidationError({
      expenses: `Gasto #${index + 1} inválido.`,
    });
  }
  const type = raw.type;
  if (
    typeof type !== "string" ||
    !EXPENSE_TYPES.includes(type as ExpenseType)
  ) {
    throw new ValidationError({
      expenses: `Tipo de gasto inválido em #${index + 1}.`,
    });
  }

  const billingMonth =
    raw.billingMonth === null || raw.billingMonth === undefined
      ? null
      : assertYearMonth(raw.billingMonth, `expenses[${index}].billingMonth`);

  const notes = assertNullableString(raw.notes, `expenses[${index}].notes`);

  return {
    id: assertNonEmptyString(raw.id, `expenses[${index}].id`),
    type: type as ExpenseType,
    title: assertNonEmptyString(raw.title, `expenses[${index}].title`),
    amountCents: assertPositiveInt(
      raw.amountCents,
      `expenses[${index}].amountCents`,
    ),
    categoryId: assertNonEmptyString(
      raw.categoryId,
      `expenses[${index}].categoryId`,
    ),
    expenseDate: assertIsoDate(
      raw.expenseDate,
      `expenses[${index}].expenseDate`,
    ),
    billingMonth,
    fixedExpenseId: assertNullableString(
      raw.fixedExpenseId,
      `expenses[${index}].fixedExpenseId`,
    ),
    notes: notes !== null && notes.trim().length > 0 ? notes.trim() : null,
    createdAt: assertNonEmptyString(
      raw.createdAt,
      `expenses[${index}].createdAt`,
    ),
    updatedAt: assertNonEmptyString(
      raw.updatedAt,
      `expenses[${index}].updatedAt`,
    ),
  };
}

function validateAppSetting(raw: unknown, index: number): AppSetting {
  if (!isRecord(raw)) {
    throw new ValidationError({
      appSettings: `Preferência #${index + 1} inválida.`,
    });
  }
  const key = assertNonEmptyString(raw.key, `appSettings[${index}].key`);
  if (!VALID_SETTING_KEYS.has(key as AppSettingKey)) {
    throw new ValidationError({
      appSettings: `Chave de preferência desconhecida em #${index + 1}: ${key}.`,
    });
  }
  return {
    key: key as AppSettingKey,
    value: assertNonEmptyString(raw.value, `appSettings[${index}].value`),
    updatedAt: assertNonEmptyString(
      raw.updatedAt,
      `appSettings[${index}].updatedAt`,
    ),
  };
}

function validateSkip(raw: unknown, index: number): FixedExpenseSkip {
  if (!isRecord(raw)) {
    throw new ValidationError({
      fixedExpenseSkips: `Registro de skip #${index + 1} inválido.`,
    });
  }
  return {
    id: assertNonEmptyString(raw.id, `fixedExpenseSkips[${index}].id`),
    fixedExpenseId: assertNonEmptyString(
      raw.fixedExpenseId,
      `fixedExpenseSkips[${index}].fixedExpenseId`,
    ),
    billingMonth: assertYearMonth(
      raw.billingMonth,
      `fixedExpenseSkips[${index}].billingMonth`,
    ),
    createdAt: assertNonEmptyString(
      raw.createdAt,
      `fixedExpenseSkips[${index}].createdAt`,
    ),
  };
}

/**
 * Valida estritamente o JSON de backup antes de qualquer operação no SQLite.
 */
export function validateBackupPayload(rawJson: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new ValidationError(
      { file: "O arquivo selecionado não contém um JSON válido." },
      "Arquivo de backup JSON malformado.",
    );
  }

  if (!isRecord(parsed)) {
    throw new ValidationError({
      file: "Estrutura do arquivo de backup inválida.",
    });
  }

  if (
    typeof parsed.schemaVersion !== "number" ||
    !SUPPORTED_BACKUP_SCHEMA_VERSIONS.has(parsed.schemaVersion)
  ) {
    throw new ValidationError({
      schemaVersion: `Versão de schema incompatível (${String(parsed.schemaVersion)}). Versões suportadas: 1 e 2.`,
    });
  }

  const schemaVersion = parsed.schemaVersion;
  const exportedAt = assertNonEmptyString(parsed.exportedAt, "exportedAt");
  const appVersion = assertNonEmptyString(parsed.appVersion, "appVersion");

  if (!isRecord(parsed.data)) {
    throw new ValidationError({
      data: "O objeto 'data' está ausente no arquivo de backup.",
    });
  }

  const {
    categories,
    services,
    plans,
    fixedExpenses,
    expenses,
    fixedExpenseSkips,
    appSettings,
  } = parsed.data;

  if (
    !Array.isArray(categories) ||
    !Array.isArray(services) ||
    !Array.isArray(plans) ||
    !Array.isArray(fixedExpenses) ||
    !Array.isArray(expenses) ||
    !Array.isArray(fixedExpenseSkips)
  ) {
    throw new ValidationError({
      data: "Todas as tabelas obrigatórias do backup devem ser listas válidas.",
    });
  }

  let validatedAppSettings: AppSetting[] | undefined;
  if (appSettings !== undefined) {
    if (!Array.isArray(appSettings)) {
      throw new ValidationError({
        appSettings: "O campo 'appSettings' deve ser uma lista válida.",
      });
    }
    validatedAppSettings = appSettings.map(validateAppSetting);
  }

  return {
    schemaVersion,
    exportedAt,
    appVersion,
    data: {
      categories: categories.map(validateCategory),
      services: services.map(validateService),
      plans: plans.map(validatePlan),
      fixedExpenses: fixedExpenses.map(validateFixedExpense),
      expenses: expenses.map(validateExpense),
      fixedExpenseSkips: fixedExpenseSkips.map(validateSkip),
      appSettings: validatedAppSettings,
    },
  };
}

async function writeCacheAndShare(
  fileName: string,
  content: string,
  options: { mimeType: string; dialogTitle: string; UTI?: string },
): Promise<ExportFileResult> {
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(content);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, options);
  }

  return {
    fileName,
    fileUri: file.uri,
    shared: canShare,
  };
}

export async function buildFullBackupJson(
  db?: DatabaseConnection,
): Promise<string> {
  const conn = db ?? (await getDatabase());
  const data = await backupRepository.exportAllTables(conn);

  const payload: BackupPayload = {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    appVersion: BACKUP_APP_VERSION,
    data,
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Gera e compartilha o backup completo em JSON (budgetwise-backup-YYYY-MM-DD.json).
 */
export async function exportFullBackupJson(
  db?: DatabaseConnection,
): Promise<ExportFileResult> {
  const jsonContent = await buildFullBackupJson(db);
  const fileName = `budgetwise-backup-${getTodayIsoDate()}.json`;

  return writeCacheAndShare(fileName, jsonContent, {
    mimeType: "application/json",
    dialogTitle: "Exportar backup BudgetWise (.json)",
    UTI: "public.json",
  });
}

/**
 * Valida o JSON e restaura todas as tabelas em uma única transação atômica
 * com rollback automático em caso de qualquer falha.
 */
export async function importFullBackupJson(
  rawJson: string,
  db?: DatabaseConnection,
): Promise<ImportBackupResult> {
  const payload = validateBackupPayload(rawJson);
  const conn = db ?? (await getDatabase());

  await runInTransaction(conn, async (tx) => {
    await backupRepository.restoreAllTables(tx, payload.data);
  });

  await rescheduleAllNotificationsBestEffort(conn);

  return {
    categoriesCount: payload.data.categories.length,
    servicesCount: payload.data.services.length,
    plansCount: payload.data.plans.length,
    fixedExpensesCount: payload.data.fixedExpenses.length,
    expensesCount: payload.data.expenses.length,
    fixedExpenseSkipsCount: payload.data.fixedExpenseSkips.length,
  };
}

export async function buildMonthlyExpensesCsv(
  yearMonth: YearMonth,
  db?: DatabaseConnection,
): Promise<string> {
  validateYearMonth(yearMonth);
  const conn = db ?? (await getDatabase());
  const expenses = await getMonthlyExpenses(yearMonth, undefined, conn);
  return formatMonthlyExpensesToCsv(expenses);
}

/**
 * Gera e compartilha o relatório CSV do mês selecionado (budgetwise-YYYY-MM.csv)
 * compatível com Excel pt-BR (BOM UTF-8 + separador ';').
 */
export async function exportMonthlyExpensesCsv(
  yearMonth: YearMonth,
  db?: DatabaseConnection,
): Promise<ExportFileResult> {
  const csvContent = await buildMonthlyExpensesCsv(yearMonth, db);
  const fileName = `budgetwise-${yearMonth}.csv`;

  return writeCacheAndShare(fileName, csvContent, {
    mimeType: "text/csv",
    dialogTitle: `Exportar gastos de ${yearMonth} (.csv)`,
    UTI: "public.comma-separated-values-text",
  });
}
