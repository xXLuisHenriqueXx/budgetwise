import { CATEGORY_IDS, expenseRepository } from "@/database";
import { EXPENSE_TYPE } from "@/domain/constants/expense";
import {
  createTestDatabase,
  type TestDatabaseHandle,
} from "@/database/testing/createTestDatabase";
import {
  listCatalogServices,
  listCategories,
  listServicePlans,
  listVariableCategories,
} from "@/services/catalog";
import { NotFoundError, ValidationError } from "@/services/errors";
import {
  createVariableExpense,
  deleteExpense,
  getExpenseById,
  getFrequentVariableExpenses,
  getMonthlyExpenses,
  getMonthlySummary,
  updateExpense,
} from "@/services/expenses";
import { createFixedExpense } from "@/services/fixed-expenses";

jest.mock("expo-crypto", () => ({
  randomUUID: jest.fn(() => crypto.randomUUID()),
}));

describe("expenses and catalog services", () => {
  let handle: TestDatabaseHandle;

  beforeEach(async () => {
    handle = await createTestDatabase();
  });

  afterEach(() => {
    handle.close();
  });

  describe("createVariableExpense and getExpenseById", () => {
    it("creates a variable expense and retrieves it with category details", async () => {
      const created = await createVariableExpense(
        {
          title: "  Mercado do mês  ",
          amountCents: 34580,
          categoryId: CATEGORY_IDS.SUPERMERCADO,
          expenseDate: "2026-08-12",
        },
        handle.db,
      );

      expect(created.title).toBe("Mercado do mês");
      expect(created.type).toBe(EXPENSE_TYPE.VARIABLE);
      expect(created.amountCents).toBe(34580);
      expect(created.billingMonth).toBeNull();
      expect(created.fixedExpenseId).toBeNull();

      const fetched = await getExpenseById(created.id, handle.db);
      expect(fetched).toMatchObject({
        id: created.id,
        title: "Mercado do mês",
        categoryName: "Supermercado",
        categoryType: "VARIABLE",
      });
    });

    it("rejects SYSTEM categories and unknown categories for variable expenses", async () => {
      await expect(
        createVariableExpense(
          {
            title: "Streaming avulso",
            amountCents: 3990,
            categoryId: CATEGORY_IDS.STREAMING,
            expenseDate: "2026-08-12",
          },
          handle.db,
        ),
      ).rejects.toThrow(ValidationError);

      await expect(
        createVariableExpense(
          {
            title: "Item desconhecido",
            amountCents: 1000,
            categoryId: "cat_inexistente",
            expenseDate: "2026-08-12",
          },
          handle.db,
        ),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe("updateExpense", () => {
    it("updates a variable expense and rejects changing to a SYSTEM category", async () => {
      const created = await createVariableExpense(
        {
          title: "Uber",
          amountCents: 2500,
          categoryId: CATEGORY_IDS.TRANSPORTE,
          expenseDate: "2026-08-10",
        },
        handle.db,
      );

      const updated = await updateExpense(
        created.id,
        {
          title: "Uber Aeroporto",
          amountCents: 6800,
          categoryId: CATEGORY_IDS.LAZER,
          expenseDate: "2026-08-11",
        },
        handle.db,
      );

      expect(updated).toMatchObject({
        title: "Uber Aeroporto",
        amountCents: 6800,
        categoryId: CATEGORY_IDS.LAZER,
        categoryName: "Lazer",
        expenseDate: "2026-08-11",
      });

      await expect(
        updateExpense(
          created.id,
          { categoryId: CATEGORY_IDS.ASSINATURAS },
          handle.db,
        ),
      ).rejects.toThrow(ValidationError);
    });

    it("updates only the targeted fixed occurrence without altering other months", async () => {
      const fixed = await createFixedExpense(
        {
          serviceId: "srv_netflix",
          planId: "pln_netflix_standard",
          amountCents: 4490,
          startDate: "2026-07-10",
        },
        { db: handle.db, referenceYearMonth: "2026-08" },
      );

      const augustOccurrence =
        await expenseRepository.findByFixedExpenseAndMonth(
          handle.db,
          fixed.id,
          "2026-08",
        );
      expect(augustOccurrence).not.toBeNull();

      await updateExpense(
        augustOccurrence!.id,
        { amountCents: 4990, title: "Netflix - Padrão (ajuste agosto)" },
        handle.db,
      );

      const julyOccurrence = await expenseRepository.findByFixedExpenseAndMonth(
        handle.db,
        fixed.id,
        "2026-07",
      );
      const refreshedAugust = await getExpenseById(
        augustOccurrence!.id,
        handle.db,
      );

      expect(julyOccurrence?.amountCents).toBe(4490);
      expect(refreshedAugust?.amountCents).toBe(4990);
      expect(refreshedAugust?.title).toBe("Netflix - Padrão (ajuste agosto)");

      await expect(
        updateExpense(
          augustOccurrence!.id,
          { categoryId: CATEGORY_IDS.LAZER },
          handle.db,
        ),
      ).rejects.toThrow(ValidationError);
    });

    it("throws NotFoundError when updating or deleting a non-existent expense", async () => {
      await expect(
        updateExpense("exp_missing", { amountCents: 1000 }, handle.db),
      ).rejects.toThrow(NotFoundError);

      await expect(deleteExpense("exp_missing", handle.db)).rejects.toThrow(
        NotFoundError,
      );
    });
  });

  describe("deleteExpense and fixed_expense_skips protection", () => {
    it("records a skip when deleting a fixed occurrence so reopening the month never recreates it", async () => {
      const fixed = await createFixedExpense(
        {
          serviceId: "srv_spotify",
          planId: "pln_spotify_individual",
          amountCents: 2390,
          startDate: "2026-08-05",
        },
        { db: handle.db, referenceYearMonth: "2026-08" },
      );

      const augustListBefore = await getMonthlyExpenses(
        "2026-08",
        undefined,
        handle.db,
      );
      expect(augustListBefore).toHaveLength(1);

      await deleteExpense(augustListBefore[0].id, handle.db);

      const isSkipped = await expenseRepository.isSkipped(
        handle.db,
        fixed.id,
        "2026-08",
      );
      expect(isSkipped).toBe(true);

      // Reopening August must NOT recreate the deleted occurrence
      const augustListAfter = await getMonthlyExpenses(
        "2026-08",
        undefined,
        handle.db,
      );
      expect(augustListAfter).toHaveLength(0);

      // Next month (September) still materializes normally
      const septemberList = await getMonthlyExpenses(
        "2026-09",
        undefined,
        handle.db,
      );
      expect(septemberList).toHaveLength(1);
      expect(septemberList[0].fixedExpenseId).toBe(fixed.id);
    });
  });

  describe("getMonthlyExpenses and getMonthlySummary", () => {
    it("combines filters without mutating data and computes accurate SQLite aggregations", async () => {
      await createVariableExpense(
        {
          title: "Supermercado Julho",
          amountCents: 10000,
          categoryId: CATEGORY_IDS.SUPERMERCADO,
          expenseDate: "2026-07-10",
        },
        handle.db,
      );

      await createFixedExpense(
        {
          serviceId: "srv_netflix",
          planId: "pln_netflix_standard",
          amountCents: 5000,
          startDate: "2026-08-01",
        },
        { db: handle.db, referenceYearMonth: "2026-08" },
      );

      await createVariableExpense(
        {
          title: "Supermercado Agosto",
          amountCents: 15000,
          categoryId: CATEGORY_IDS.SUPERMERCADO,
          expenseDate: "2026-08-15",
        },
        handle.db,
      );

      const filtered = await getMonthlyExpenses(
        "2026-08",
        {
          type: EXPENSE_TYPE.VARIABLE,
          categoryId: CATEGORY_IDS.SUPERMERCADO,
          search: "agosto",
        },
        handle.db,
      );
      expect(filtered).toHaveLength(1);
      expect(filtered[0].title).toBe("Supermercado Agosto");

      // Unfiltered query still sees both records untouched
      const allAugust = await getMonthlyExpenses("2026-08", {}, handle.db);
      expect(allAugust).toHaveLength(2);

      const summary = await getMonthlySummary("2026-08", handle.db);
      expect(summary.yearMonth).toBe("2026-08");
      expect(summary.totalCents).toBe(20000);
      expect(summary.previousMonthTotalCents).toBe(10000);
      expect(summary.variationPercentage).toBe(100);
      expect(summary.byCategory).toEqual([
        {
          categoryId: CATEGORY_IDS.SUPERMERCADO,
          categoryName: "Supermercado",
          totalCents: 15000,
          percentage: 75,
        },
        {
          categoryId: CATEGORY_IDS.STREAMING,
          categoryName: "Streaming",
          totalCents: 5000,
          percentage: 25,
        },
      ]);
      expect(summary.byType).toEqual([
        { type: EXPENSE_TYPE.FIXED, totalCents: 5000, percentage: 25 },
        { type: EXPENSE_TYPE.VARIABLE, totalCents: 15000, percentage: 75 },
      ]);
    });
  });

  describe("notes, period, sortBy, frequent shortcuts and daily average", () => {
    it("persists notes, searches inside notes case-insensitively, and rejects notes > 200 chars", async () => {
      await createVariableExpense(
        {
          title: "Farmácia",
          amountCents: 6500,
          categoryId: CATEGORY_IDS.ALIMENTACAO,
          expenseDate: "2026-08-15",
          notes: "Vitamina D e protetor solar",
        },
        handle.db,
      );

      await expect(
        createVariableExpense(
          {
            title: "Nota longa",
            amountCents: 1000,
            categoryId: CATEGORY_IDS.LAZER,
            expenseDate: "2026-08-15",
            notes: "a".repeat(201),
          },
          handle.db,
        ),
      ).rejects.toThrow(ValidationError);

      const matchedByNote = await getMonthlyExpenses(
        "2026-08",
        { search: "vitamina" },
        handle.db,
        "2026-08-15",
      );
      expect(matchedByNote).toHaveLength(1);
      expect(matchedByNote[0].title).toBe("Farmácia");
      expect(matchedByNote[0].notes).toBe("Vitamina D e protetor solar");
    });

    it("supports period sub-ranges, AMOUNT_DESC sorting, frequent variable shortcuts, and dailyAverageCents", async () => {
      await createVariableExpense(
        {
          title: "café",
          amountCents: 800,
          categoryId: CATEGORY_IDS.ALIMENTACAO,
          expenseDate: "2026-08-02",
        },
        handle.db,
      );
      await createVariableExpense(
        {
          title: "Café",
          amountCents: 1200,
          categoryId: CATEGORY_IDS.ALIMENTACAO,
          expenseDate: "2026-08-15",
        },
        handle.db,
      );
      await createVariableExpense(
        {
          title: "Mercado Grande",
          amountCents: 28000,
          categoryId: CATEGORY_IDS.SUPERMERCADO,
          expenseDate: "2026-08-10",
        },
        handle.db,
      );

      const sortedByAmount = await getMonthlyExpenses(
        "2026-08",
        { sortBy: "AMOUNT_DESC" },
        handle.db,
        "2026-08-15",
      );
      expect(sortedByAmount.map((e) => e.amountCents)).toEqual([
        28000, 1200, 800,
      ]);

      const todayOnly = await getMonthlyExpenses(
        "2026-08",
        { period: "TODAY" },
        handle.db,
        "2026-08-15",
      );
      expect(todayOnly).toHaveLength(1);
      expect(todayOnly[0].expenseDate).toBe("2026-08-15");

      const frequent = await getFrequentVariableExpenses(6, handle.db);
      expect(frequent[0]).toMatchObject({
        title: "Café",
        categoryId: CATEGORY_IDS.ALIMENTACAO,
        count: 2,
        lastAmountCents: 1200,
      });

      const summaryCurrent = await getMonthlySummary(
        "2026-08",
        handle.db,
        "2026-08-15",
      );
      expect(summaryCurrent.dailyAverageCents).toBe(2000);

      const summaryFuture = await getMonthlySummary(
        "2026-09",
        handle.db,
        "2026-08-15",
      );
      expect(summaryFuture.dailyAverageCents).toBeNull();
    });
  });

  describe("catalog service", () => {
    it("lists seeded categories, variable categories, services, and plans", async () => {
      const allCategories = await listCategories(handle.db);
      const variableCategories = await listVariableCategories(handle.db);
      const services = await listCatalogServices(handle.db);
      const netflixPlans = await listServicePlans("srv_netflix", handle.db);

      expect(allCategories).toHaveLength(8);
      expect(variableCategories).toHaveLength(6);
      expect(services).toHaveLength(11);
      expect(netflixPlans).toHaveLength(3);
    });
  });
});
