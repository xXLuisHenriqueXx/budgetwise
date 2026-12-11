import { CATEGORY_IDS, CUSTOM_SERVICE_ID, expenseRepository } from "@/database";
import { EXPENSE_TYPE } from "@/domain/constants/expense";
import {
  createTestDatabase,
  type TestDatabaseHandle,
} from "@/services/__tests__/helpers/createTestDatabase";
import { ValidationError } from "@/services/errors";
import {
  createFixedExpense,
  listFixedExpenses,
  syncFixedExpensesForMonth,
  toggleFixedExpenseStatus,
  updateFixedExpense,
} from "@/services/fixed-expenses";

jest.mock("expo-crypto", () => ({
  randomUUID: jest.fn(() => crypto.randomUUID()),
}));

describe("fixed-expenses service and recurrence engine", () => {
  let handle: TestDatabaseHandle;

  beforeEach(async () => {
    handle = await createTestDatabase();
  });

  afterEach(() => {
    handle.close();
  });

  describe("createFixedExpense", () => {
    it("creates a catalog fixed expense and materializes its start month occurrence in a single transaction", async () => {
      const created = await createFixedExpense(
        {
          serviceId: "srv_netflix",
          planId: "pln_netflix_standard",
          amountCents: 4490,
          startDate: "2026-08-10",
        },
        { db: handle.db, referenceYearMonth: "2026-08" },
      );

      expect(created.serviceId).toBe("srv_netflix");
      expect(created.planId).toBe("pln_netflix_standard");
      expect(created.categoryId).toBe(CATEGORY_IDS.STREAMING);
      expect(created.amountCents).toBe(4490);
      expect(created.active).toBe(true);

      const expenses = await expenseRepository.findByMonthWithFilters(
        handle.db,
        {
          startDate: "2026-08-01",
          endDateExclusive: "2026-09-01",
        },
      );

      expect(expenses).toHaveLength(1);
      expect(expenses[0]).toMatchObject({
        type: EXPENSE_TYPE.FIXED,
        title: "Netflix - Padrão",
        amountCents: 4490,
        categoryId: CATEGORY_IDS.STREAMING,
        expenseDate: "2026-08-10",
        billingMonth: "2026-08",
        fixedExpenseId: created.id,
      });
    });

    it("materializes both start month and current reference month when startDate is earlier", async () => {
      const created = await createFixedExpense(
        {
          serviceId: "srv_spotify",
          planId: "pln_spotify_individual",
          amountCents: 2390,
          startDate: "2026-07-15",
        },
        { db: handle.db, referenceYearMonth: "2026-08" },
      );

      const july = await expenseRepository.findByFixedExpenseAndMonth(
        handle.db,
        created.id,
        "2026-07",
      );
      const august = await expenseRepository.findByFixedExpenseAndMonth(
        handle.db,
        created.id,
        "2026-08",
      );

      expect(july?.expenseDate).toBe("2026-07-15");
      expect(august?.expenseDate).toBe("2026-08-15");
    });

    it("rejects incompatible category or mismatched plan for catalog services", async () => {
      await expect(
        createFixedExpense(
          {
            serviceId: "srv_netflix",
            planId: "pln_netflix_standard",
            categoryId: CATEGORY_IDS.LAZER,
            amountCents: 4490,
            startDate: "2026-08-10",
          },
          { db: handle.db, referenceYearMonth: "2026-08" },
        ),
      ).rejects.toThrow(ValidationError);

      await expect(
        createFixedExpense(
          {
            serviceId: "srv_netflix",
            planId: "pln_spotify_individual",
            amountCents: 4490,
            startDate: "2026-08-10",
          },
          { db: handle.db, referenceYearMonth: "2026-08" },
        ),
      ).rejects.toThrow(ValidationError);
    });

    it("supports custom fixed expenses with Assinaturas or Contas de consumo categories", async () => {
      const custom = await createFixedExpense(
        {
          serviceId: CUSTOM_SERVICE_ID,
          customTitle: "Internet Fibra",
          categoryId: CATEGORY_IDS.CONTAS_CONSUMO,
          amountCents: 11990,
          startDate: "2026-08-05",
        },
        { db: handle.db, referenceYearMonth: "2026-08" },
      );

      expect(custom.planId).toBeNull();
      expect(custom.customTitle).toBe("Internet Fibra");
      expect(custom.categoryId).toBe(CATEGORY_IDS.CONTAS_CONSUMO);

      await expect(
        createFixedExpense(
          {
            serviceId: CUSTOM_SERVICE_ID,
            customTitle: "Academia",
            categoryId: CATEGORY_IDS.LAZER,
            amountCents: 9990,
            startDate: "2026-08-05",
          },
          { db: handle.db, referenceYearMonth: "2026-08" },
        ),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe("syncFixedExpensesForMonth", () => {
    it("is strictly idempotent across repeated calls for the same month", async () => {
      await createFixedExpense(
        {
          serviceId: "srv_netflix",
          planId: "pln_netflix_premium",
          amountCents: 5990,
          startDate: "2026-01-31",
        },
        { db: handle.db, referenceYearMonth: "2026-01" },
      );

      const firstSync = await syncFixedExpensesForMonth("2026-02", handle.db);
      const secondSync = await syncFixedExpensesForMonth("2026-02", handle.db);
      const thirdSync = await syncFixedExpensesForMonth("2026-02", handle.db);

      expect(firstSync).toHaveLength(1);
      expect(firstSync[0].expenseDate).toBe("2026-02-28");
      expect(secondSync).toHaveLength(0);
      expect(thirdSync).toHaveLength(0);

      const febExpenses = await expenseRepository.findByMonthWithFilters(
        handle.db,
        {
          startDate: "2026-02-01",
          endDateExclusive: "2026-03-01",
        },
      );
      expect(febExpenses).toHaveLength(1);
    });

    it("does not materialize before startDate or when skipped via fixed_expense_skips", async () => {
      const fixed = await createFixedExpense(
        {
          serviceId: "srv_amazon_prime",
          planId: "pln_amazon_prime_monthly",
          amountCents: 1990,
          startDate: "2026-08-01",
        },
        { db: handle.db, referenceYearMonth: "2026-08" },
      );

      const julySync = await syncFixedExpensesForMonth("2026-07", handle.db);
      expect(julySync).toHaveLength(0);

      await expenseRepository.addSkip(handle.db, {
        id: "skip_sep",
        fixedExpenseId: fixed.id,
        billingMonth: "2026-09",
        createdAt: "2026-09-01T00:00:00.000Z",
      });

      const sepSync = await syncFixedExpensesForMonth("2026-09", handle.db);
      expect(sepSync).toHaveLength(0);
    });
  });

  describe("updateFixedExpense and history preservation", () => {
    it("preserves past month occurrence snapshots while applying new price/plan to future months", async () => {
      const fixed = await createFixedExpense(
        {
          serviceId: "srv_netflix",
          planId: "pln_netflix_standard",
          amountCents: 4490,
          startDate: "2026-08-10",
        },
        { db: handle.db, referenceYearMonth: "2026-08" },
      );

      await updateFixedExpense(
        fixed.id,
        {
          planId: "pln_netflix_premium",
          amountCents: 5990,
        },
        { db: handle.db, currentYearMonth: "2026-09" },
      );

      await syncFixedExpensesForMonth("2026-09", handle.db);

      const august = await expenseRepository.findByFixedExpenseAndMonth(
        handle.db,
        fixed.id,
        "2026-08",
      );
      const september = await expenseRepository.findByFixedExpenseAndMonth(
        handle.db,
        fixed.id,
        "2026-09",
      );

      expect(august?.amountCents).toBe(4490);
      expect(august?.title).toBe("Netflix - Padrão");
      expect(september?.amountCents).toBe(5990);
      expect(september?.title).toBe("Netflix - Premium");
    });

    it("updates only current month occurrence when applyToCurrentMonth is true, keeping past months unchanged", async () => {
      const fixed = await createFixedExpense(
        {
          serviceId: "srv_netflix",
          planId: "pln_netflix_standard",
          amountCents: 4490,
          startDate: "2026-07-10",
        },
        { db: handle.db, referenceYearMonth: "2026-08" },
      );

      await updateFixedExpense(
        fixed.id,
        {
          planId: "pln_netflix_premium",
          amountCents: 5990,
          applyToCurrentMonth: true,
        },
        { db: handle.db, currentYearMonth: "2026-08" },
      );

      const july = await expenseRepository.findByFixedExpenseAndMonth(
        handle.db,
        fixed.id,
        "2026-07",
      );
      const august = await expenseRepository.findByFixedExpenseAndMonth(
        handle.db,
        fixed.id,
        "2026-08",
      );

      expect(july?.amountCents).toBe(4490);
      expect(july?.title).toBe("Netflix - Padrão");
      expect(august?.amountCents).toBe(5990);
      expect(august?.title).toBe("Netflix - Premium");
    });
  });

  describe("toggleFixedExpenseStatus and listFixedExpenses", () => {
    it("pauses without deleting past occurrences and reactivates cleanly", async () => {
      const fixed = await createFixedExpense(
        {
          serviceId: "srv_spotify",
          planId: "pln_spotify_individual",
          amountCents: 2390,
          startDate: "2026-08-05",
        },
        { db: handle.db, referenceYearMonth: "2026-08" },
      );

      const paused = await toggleFixedExpenseStatus(
        fixed.id,
        false,
        "2026-08-31",
        handle.db,
      );
      expect(paused.active).toBe(false);
      expect(paused.endDate).toBe("2026-08-31");

      const augustStillExists =
        await expenseRepository.findByFixedExpenseAndMonth(
          handle.db,
          fixed.id,
          "2026-08",
        );
      expect(augustStillExists).not.toBeNull();

      const sepWhilePaused = await syncFixedExpensesForMonth(
        "2026-09",
        handle.db,
      );
      expect(sepWhilePaused).toHaveLength(0);

      const reactivated = await toggleFixedExpenseStatus(
        fixed.id,
        true,
        "2026-09-05",
        handle.db,
      );
      expect(reactivated.active).toBe(true);
      expect(reactivated.endDate).toBeNull();

      const sepAfterReactivation = await syncFixedExpensesForMonth(
        "2026-09",
        handle.db,
      );
      expect(sepAfterReactivation).toHaveLength(1);

      const rules = await listFixedExpenses(handle.db);
      expect(rules).toHaveLength(1);
      expect(rules[0]).toMatchObject({
        serviceName: "Spotify",
        planName: "Individual",
        categoryName: "Streaming",
      });
    });
  });
});
