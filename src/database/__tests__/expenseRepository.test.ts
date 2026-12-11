import {
  buildMonthlyExpensesFilterQuery,
  expenseRepository,
} from "@/database/repositories/expenseRepository";
import type { DatabaseExecutor } from "@/database/types";
import { EXPENSE_TYPE } from "@/domain/constants/expense";

function createMockDb(): DatabaseExecutor & {
  runAsync: jest.Mock;
  getFirstAsync: jest.Mock;
  getAllAsync: jest.Mock;
  execAsync: jest.Mock;
} {
  return {
    execAsync: jest.fn(),
    runAsync: jest.fn().mockResolvedValue({ changes: 1, lastInsertRowId: 1 }),
    getFirstAsync: jest.fn().mockResolvedValue(null),
    getAllAsync: jest.fn().mockResolvedValue([]),
  } as unknown as DatabaseExecutor & {
    runAsync: jest.Mock;
    getFirstAsync: jest.Mock;
    getAllAsync: jest.Mock;
    execAsync: jest.Mock;
  };
}

describe("expenseRepository", () => {
  describe("buildMonthlyExpensesFilterQuery", () => {
    it("builds a closed-open date range query ordered by expense_date DESC, created_at DESC", () => {
      const { sql, params } = buildMonthlyExpensesFilterQuery({
        startDate: "2026-08-01",
        endDateExclusive: "2026-09-01",
      });

      expect(sql).toContain("e.expense_date >= ? AND e.expense_date < ?");
      expect(sql).toContain("ORDER BY e.expense_date DESC, e.created_at DESC");
      expect(params).toEqual(["2026-08-01", "2026-09-01"]);
    });

    it("combines categoryId, type, and search safely using parameterized placeholders", () => {
      const maliciousSearch = "'; DROP TABLE expenses; -- 100%_test";
      const { sql, params } = buildMonthlyExpensesFilterQuery({
        startDate: "2026-08-01",
        endDateExclusive: "2026-09-01",
        categoryId: "cat_supermercado",
        type: EXPENSE_TYPE.VARIABLE,
        search: maliciousSearch,
      });

      expect(sql).not.toContain("DROP TABLE");
      expect(sql).toContain("e.category_id = ?");
      expect(sql).toContain("e.type = ?");
      expect(sql).toContain(
        "(LOWER(e.title) LIKE LOWER(?) ESCAPE '\\' OR LOWER(COALESCE(e.notes, '')) LIKE LOWER(?) ESCAPE '\\')",
      );
      expect(params).toEqual([
        "2026-08-01",
        "2026-09-01",
        "cat_supermercado",
        "VARIABLE",
        "%'; DROP TABLE expenses; -- 100\\%\\_test%",
        "%'; DROP TABLE expenses; -- 100\\%\\_test%",
      ]);
    });

    it("sorts by amount_cents DESC when sortBy is AMOUNT_DESC", () => {
      const { sql } = buildMonthlyExpensesFilterQuery({
        startDate: "2026-08-01",
        endDateExclusive: "2026-09-01",
        sortBy: "AMOUNT_DESC",
      });

      expect(sql).toContain(
        "ORDER BY e.amount_cents DESC, e.expense_date DESC, e.created_at DESC",
      );
    });

    it("ignores blank whitespace search strings", () => {
      const { sql, params } = buildMonthlyExpensesFilterQuery({
        startDate: "2026-08-01",
        endDateExclusive: "2026-09-01",
        search: "   ",
      });

      expect(sql).not.toContain("LIKE");
      expect(params).toEqual(["2026-08-01", "2026-09-01"]);
    });
  });

  describe("SQLite aggregations and recurrence helpers", () => {
    it("queries getMonthlyTotalCents with COALESCE(SUM(amount_cents), 0) and closed-open interval", async () => {
      const db = createMockDb();
      db.getFirstAsync.mockResolvedValueOnce({ total_cents: 15990 });

      const total = await expenseRepository.getMonthlyTotalCents(
        db,
        "2026-08-01",
        "2026-09-01",
      );

      expect(total).toBe(15990);
      const [sql, params] = db.getFirstAsync.mock.calls[0];
      expect(sql).toContain("COALESCE(SUM(amount_cents), 0)");
      expect(sql).toContain("expense_date >= ? AND expense_date < ?");
      expect(params).toEqual(["2026-08-01", "2026-09-01"]);
    });

    it("queries getTotalsByCategory using GROUP BY and JOIN categories", async () => {
      const db = createMockDb();
      db.getAllAsync.mockResolvedValueOnce([
        {
          category_id: "cat_supermercado",
          category_name: "Supermercado",
          total_cents: 45000,
        },
      ]);

      const totals = await expenseRepository.getTotalsByCategory(
        db,
        "2026-08-01",
        "2026-09-01",
      );

      expect(totals).toEqual([
        {
          categoryId: "cat_supermercado",
          categoryName: "Supermercado",
          totalCents: 45000,
        },
      ]);
      const [sql, params] = db.getAllAsync.mock.calls[0];
      expect(sql).toContain("INNER JOIN categories");
      expect(sql).toContain("GROUP BY");
      expect(sql).toContain("e.expense_date >= ? AND e.expense_date < ?");
      expect(params).toEqual(["2026-08-01", "2026-09-01"]);
    });

    it("queries getTotalsByType using GROUP BY type", async () => {
      const db = createMockDb();
      db.getAllAsync.mockResolvedValueOnce([
        { type: "FIXED", total_cents: 5990 },
        { type: "VARIABLE", total_cents: 12000 },
      ]);

      const totals = await expenseRepository.getTotalsByType(
        db,
        "2026-08-01",
        "2026-09-01",
      );

      expect(totals).toEqual([
        { type: "FIXED", totalCents: 5990 },
        { type: "VARIABLE", totalCents: 12000 },
      ]);
      const [sql, params] = db.getAllAsync.mock.calls[0];
      expect(sql).toContain("GROUP BY type");
      expect(sql).toContain("expense_date >= ? AND expense_date < ?");
      expect(params).toEqual(["2026-08-01", "2026-09-01"]);
    });

    it("checks existence and skip status for fixed expenses in a billing month", async () => {
      const db = createMockDb();
      db.getFirstAsync
        .mockResolvedValueOnce({ found: 1 })
        .mockResolvedValueOnce(null);

      const exists = await expenseRepository.existsForFixedExpenseInMonth(
        db,
        "fe_1",
        "2026-08",
      );
      const skipped = await expenseRepository.isSkipped(db, "fe_1", "2026-08");

      expect(exists).toBe(true);
      expect(skipped).toBe(false);

      await expenseRepository.addSkip(db, {
        id: "skip_1",
        fixedExpenseId: "fe_1",
        billingMonth: "2026-08",
        createdAt: "2026-08-15T12:00:00.000Z",
      });

      const [skipSql, skipParams] = db.runAsync.mock.calls[0];
      expect(skipSql).toContain("INSERT OR IGNORE INTO fixed_expense_skips");
      expect(skipParams).toEqual([
        "skip_1",
        "fe_1",
        "2026-08",
        "2026-08-15T12:00:00.000Z",
      ]);
    });
  });
});
