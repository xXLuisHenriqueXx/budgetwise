import * as Sharing from "expo-sharing";

import { CATEGORY_IDS } from "@/database";
import {
  createTestDatabase,
  type TestDatabaseHandle,
} from "@/database/testing/createTestDatabase";
import {
  BACKUP_SCHEMA_VERSION,
  buildFullBackupJson,
  buildMonthlyExpensesCsv,
  exportFullBackupJson,
  exportMonthlyExpensesCsv,
  importFullBackupJson,
  validateBackupPayload,
} from "@/services/backup";
import { ValidationError } from "@/services/errors";
import {
  createVariableExpense,
  deleteExpense,
  getMonthlyExpenses,
} from "@/services/expenses";
import { createFixedExpense, listFixedExpenses } from "@/services/fixed-expenses";
import {
  getAppPreferences,
  setMonthlyBudgetLimit,
  setPrivacyMode,
  setThemePreference,
} from "@/services/settings/settingsService";

jest.mock("expo-crypto", () => ({
  randomUUID: jest.fn(() => crypto.randomUUID()),
}));

jest.mock("expo-file-system", () => {
  const mockCreate = jest.fn();
  const mockWrite = jest.fn().mockResolvedValue(undefined);
  return {
    Paths: { cache: { uri: "file:///cache" } },
    File: jest.fn().mockImplementation((_dir: unknown, fileName: string) => ({
      uri: `file:///cache/${fileName}`,
      create: mockCreate,
      write: mockWrite,
    })),
  };
});

jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));

describe("backup and export service", () => {
  let handle: TestDatabaseHandle;

  beforeEach(async () => {
    jest.clearAllMocks();
    handle = await createTestDatabase();
  });

  afterEach(() => {
    handle.close();
  });

  describe("validateBackupPayload", () => {
    it("rejects malformed JSON strings", () => {
      expect(() => validateBackupPayload("{not-valid-json")).toThrow(
        ValidationError,
      );
    });

    it("rejects unsupported schemaVersion", () => {
      const invalid = JSON.stringify({
        schemaVersion: 999,
        exportedAt: "2026-08-15T12:00:00.000Z",
        appVersion: "1.0.0",
        data: {
          categories: [],
          services: [],
          plans: [],
          fixedExpenses: [],
          expenses: [],
          fixedExpenseSkips: [],
        },
      });
      expect(() => validateBackupPayload(invalid)).toThrow(ValidationError);
    });

    it("rejects decimal, zero, or negative amountCents and invalid calendar dates", () => {
      const makePayload = (expenseOverride: Record<string, unknown>) =>
        JSON.stringify({
          schemaVersion: BACKUP_SCHEMA_VERSION,
          exportedAt: "2026-08-15T12:00:00.000Z",
          appVersion: "1.0.0",
          data: {
            categories: [
              {
                id: "cat_1",
                name: "Lazer",
                type: "VARIABLE",
                createdAt: "2026-08-01T00:00:00.000Z",
              },
            ],
            services: [],
            plans: [],
            fixedExpenses: [],
            expenses: [
              {
                id: "exp_1",
                type: "VARIABLE",
                title: "Cinema",
                amountCents: 3500,
                categoryId: "cat_1",
                expenseDate: "2026-08-10",
                billingMonth: null,
                fixedExpenseId: null,
                createdAt: "2026-08-10T00:00:00.000Z",
                updatedAt: "2026-08-10T00:00:00.000Z",
                ...expenseOverride,
              },
            ],
            fixedExpenseSkips: [],
          },
        });

      expect(() => validateBackupPayload(makePayload({ amountCents: 19.99 }))).toThrow(
        ValidationError,
      );
      expect(() => validateBackupPayload(makePayload({ amountCents: -100 }))).toThrow(
        ValidationError,
      );
      expect(() => validateBackupPayload(makePayload({ amountCents: 0 }))).toThrow(
        ValidationError,
      );
      expect(() =>
        validateBackupPayload(makePayload({ expenseDate: "2026-02-30" })),
      ).toThrow(ValidationError);
      expect(() =>
        validateBackupPayload(makePayload({ type: "UNKNOWN" })),
      ).toThrow(ValidationError);
    });
  });

  describe("full JSON backup and transactional restore", () => {
    it("exports all tables including notes and appSettings in v2 and restores atomically", async () => {
      await setMonthlyBudgetLimit(300000, handle.db);
      await setPrivacyMode(true, handle.db);
      await setThemePreference("dark", handle.db);

      await createVariableExpense(
        {
          title: "Supermercado original",
          amountCents: 21050,
          categoryId: CATEGORY_IDS.SUPERMERCADO,
          expenseDate: "2026-08-10",
          notes: "Compras mensais",
        },
        handle.db,
      );

      const fixed = await createFixedExpense(
        {
          serviceId: "srv_netflix",
          planId: "pln_netflix_standard",
          amountCents: 4490,
          startDate: "2026-08-01",
        },
        { db: handle.db, referenceYearMonth: "2026-08" },
      );

      // Delete August fixed occurrence to also populate fixed_expense_skips
      const augBefore = await getMonthlyExpenses("2026-08", undefined, handle.db);
      const fixedOccurrence = augBefore.find((e) => e.fixedExpenseId === fixed.id);
      expect(fixedOccurrence).toBeDefined();
      await deleteExpense(fixedOccurrence!.id, handle.db);

      const backupJson = await buildFullBackupJson(handle.db);
      const parsed = validateBackupPayload(backupJson);
      expect(parsed.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
      expect(parsed.schemaVersion).toBe(2);
      expect(parsed.data.categories).toHaveLength(8);
      expect(parsed.data.fixedExpenses).toHaveLength(1);
      expect(parsed.data.fixedExpenseSkips).toHaveLength(1);
      expect(parsed.data.expenses).toHaveLength(1);
      expect(parsed.data.expenses[0].notes).toBe("Compras mensais");
      expect(parsed.data.appSettings).toHaveLength(3);

      // Mutate database and preferences before restoring
      await setMonthlyBudgetLimit(null, handle.db);
      await setThemePreference("light", handle.db);
      await createVariableExpense(
        {
          title: "Gasto temporário que deve sumir",
          amountCents: 9900,
          categoryId: CATEGORY_IDS.LAZER,
          expenseDate: "2026-08-20",
        },
        handle.db,
      );

      const restoreResult = await importFullBackupJson(backupJson, handle.db);
      expect(restoreResult.expensesCount).toBe(1);
      expect(restoreResult.fixedExpensesCount).toBe(1);

      // Reopen August: skipped fixed occurrence must still stay skipped and temporary expense must be gone
      const augAfter = await getMonthlyExpenses("2026-08", undefined, handle.db);
      expect(augAfter).toHaveLength(1);
      expect(augAfter[0].title).toBe("Supermercado original");
      expect(augAfter[0].notes).toBe("Compras mensais");

      const restoredPrefs = await getAppPreferences(handle.db);
      expect(restoredPrefs).toMatchObject({
        monthlyBudgetLimitCents: 300000,
        privacyMode: true,
        themePreference: "dark",
      });

      const fixedRulesAfter = await listFixedExpenses(handle.db);
      expect(fixedRulesAfter).toHaveLength(1);
    });

    it("remains backward-compatible when importing schemaVersion 1 backups without notes or appSettings", async () => {
      await setThemePreference("light", handle.db);
      await setMonthlyBudgetLimit(180000, handle.db);

      const v1BackupJson = JSON.stringify({
        schemaVersion: 1,
        exportedAt: "2026-08-15T12:00:00.000Z",
        appVersion: "1.0.0",
        data: {
          categories: [
            {
              id: CATEGORY_IDS.SUPERMERCADO,
              name: "Supermercado",
              type: "VARIABLE",
              createdAt: "2026-08-01T00:00:00.000Z",
            },
          ],
          services: [],
          plans: [],
          fixedExpenses: [],
          expenses: [
            {
              id: "exp_v1",
              type: "VARIABLE",
              title: "Compra legada v1",
              amountCents: 4200,
              categoryId: CATEGORY_IDS.SUPERMERCADO,
              expenseDate: "2026-08-10",
              billingMonth: null,
              fixedExpenseId: null,
              createdAt: "2026-08-10T00:00:00.000Z",
              updatedAt: "2026-08-10T00:00:00.000Z",
            },
          ],
          fixedExpenseSkips: [],
        },
      });

      const result = await importFullBackupJson(v1BackupJson, handle.db);
      expect(result.expensesCount).toBe(1);

      const aug = await getMonthlyExpenses("2026-08", undefined, handle.db);
      expect(aug).toHaveLength(1);
      expect(aug[0].title).toBe("Compra legada v1");
      expect(aug[0].notes).toBeNull();

      // Existing local preferences must be preserved when importing v1 backup
      const prefs = await getAppPreferences(handle.db);
      expect(prefs.themePreference).toBe("light");
      expect(prefs.monthlyBudgetLimitCents).toBe(180000);
    });

    it("rolls back completely if restoring fails a foreign key constraint", async () => {
      await createVariableExpense(
        {
          title: "Dado existente seguro",
          amountCents: 5000,
          categoryId: CATEGORY_IDS.LAZER,
          expenseDate: "2026-08-12",
        },
        handle.db,
      );

      const brokenFkJson = JSON.stringify({
        schemaVersion: BACKUP_SCHEMA_VERSION,
        exportedAt: "2026-08-15T12:00:00.000Z",
        appVersion: "1.0.0",
        data: {
          categories: [],
          services: [],
          plans: [],
          fixedExpenses: [],
          expenses: [
            {
              id: "exp_broken",
              type: "VARIABLE",
              title: "Órfão",
              amountCents: 1000,
              categoryId: "cat_does_not_exist",
              expenseDate: "2026-08-12",
              billingMonth: null,
              fixedExpenseId: null,
              createdAt: "2026-08-12T00:00:00.000Z",
              updatedAt: "2026-08-12T00:00:00.000Z",
            },
          ],
          fixedExpenseSkips: [],
        },
      });

      await expect(
        importFullBackupJson(brokenFkJson, handle.db),
      ).rejects.toThrow();

      // Existing data must remain untouched thanks to atomic rollback
      const stillThere = await getMonthlyExpenses("2026-08", undefined, handle.db);
      expect(stillThere).toHaveLength(1);
      expect(stillThere[0].title).toBe("Dado existente seguro");
    });
  });

  describe("CSV export and native sharing", () => {
    it("builds monthly CSV with BOM and semicolon columns and shares when available", async () => {
      await createVariableExpense(
        {
          title: "Café; Padaria",
          amountCents: 1850,
          categoryId: CATEGORY_IDS.ALIMENTACAO,
          expenseDate: "2026-08-14",
        },
        handle.db,
      );

      const csv = await buildMonthlyExpensesCsv("2026-08", handle.db);
      expect(csv.startsWith("\uFEFF")).toBe(true);
      expect(csv).toContain("Data;Titulo;Categoria;Tipo;Valor (R$);Observacoes");
      expect(csv).toContain(
        '14/08/2026;"Café; Padaria";Alimentação;Variável;R$ 18,50;',
      );

      const csvExport = await exportMonthlyExpensesCsv("2026-08", handle.db);
      expect(csvExport.fileName).toBe("budgetwise-2026-08.csv");
      expect(csvExport.shared).toBe(true);
      expect(Sharing.shareAsync).toHaveBeenCalledTimes(1);

      (Sharing.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
      const jsonExport = await exportFullBackupJson(handle.db);
      expect(jsonExport.shared).toBe(false);
      expect(jsonExport.fileName).toMatch(/^budgetwise-backup-\d{4}-\d{2}-\d{2}\.json$/);
    });
  });
});
