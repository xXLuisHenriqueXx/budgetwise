import {
  mapExpenseRow,
  mapExpenseWithCategoryRow,
  type CategoryTotalRow,
  type ExpenseRow,
  type ExpenseWithCategoryRow,
  type TypeTotalRow,
} from "@/database/repositories/mappers";
import type { DatabaseExecutor } from "@/database/types";
import type { ExpenseType } from "@/domain/constants/expense";
import type {
  Expense,
  ExpenseWithCategory,
  FixedExpenseSkip,
} from "@/domain/entities";
import type {
  ExpenseSortBy,
  FrequentVariableExpense,
  IsoDateString,
  YearMonth,
} from "@/domain/types";

export interface ExpenseMonthFilterQuery {
  startDate: IsoDateString;
  endDateExclusive: IsoDateString;
  categoryId?: string | null;
  type?: ExpenseType | null;
  search?: string;
  sortBy?: ExpenseSortBy;
}

export interface UpdateExpenseRecord {
  title?: string;
  amountCents?: number;
  categoryId?: string;
  expenseDate?: IsoDateString;
  notes?: string | null;
  updatedAt: string;
}

export interface CategoryTotal {
  categoryId: string;
  categoryName: string;
  totalCents: number;
}

export interface TypeTotal {
  type: ExpenseType;
  totalCents: number;
}

interface FrequentExpenseRow {
  title: string;
  category_id: string;
  category_name: string;
  usage_count: number;
  last_amount_cents: number;
  last_expense_date: IsoDateString;
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

export function buildMonthlyExpensesFilterQuery(
  query: ExpenseMonthFilterQuery,
): { sql: string; params: (string | number)[] } {
  const conditions: string[] = ["e.expense_date >= ? AND e.expense_date < ?"];
  const params: (string | number)[] = [query.startDate, query.endDateExclusive];

  if (query.categoryId) {
    conditions.push("e.category_id = ?");
    params.push(query.categoryId);
  }

  if (query.type) {
    conditions.push("e.type = ?");
    params.push(query.type);
  }

  const trimmedSearch = query.search?.trim();
  if (trimmedSearch) {
    const pattern = `%${escapeLikePattern(trimmedSearch)}%`;
    conditions.push(
      "(LOWER(e.title) LIKE LOWER(?) ESCAPE '\\' OR LOWER(COALESCE(e.notes, '')) LIKE LOWER(?) ESCAPE '\\')",
    );
    params.push(pattern, pattern);
  }

  const orderBy =
    query.sortBy === "AMOUNT_DESC"
      ? "e.amount_cents DESC, e.expense_date DESC, e.created_at DESC"
      : "e.expense_date DESC, e.created_at DESC";

  const sql = `
    SELECT
      e.id,
      e.type,
      e.title,
      e.amount_cents,
      e.category_id,
      e.expense_date,
      e.billing_month,
      e.fixed_expense_id,
      e.notes,
      e.created_at,
      e.updated_at,
      c.name AS category_name,
      c.type AS category_type
    FROM expenses e
    INNER JOIN categories c ON c.id = e.category_id
    WHERE ${conditions.join(" AND ")}
    ORDER BY ${orderBy};
  `.trim();

  return { sql, params };
}

export const expenseRepository = {
  async create(db: DatabaseExecutor, record: Expense): Promise<void> {
    await db.runAsync(
      `INSERT INTO expenses (
         id,
         type,
         title,
         amount_cents,
         category_id,
         expense_date,
         billing_month,
         fixed_expense_id,
         notes,
         created_at,
         updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        record.id,
        record.type,
        record.title,
        record.amountCents,
        record.categoryId,
        record.expenseDate,
        record.billingMonth,
        record.fixedExpenseId,
        record.notes ?? null,
        record.createdAt,
        record.updatedAt,
      ],
    );
  },

  async update(
    db: DatabaseExecutor,
    id: string,
    data: UpdateExpenseRecord,
  ): Promise<void> {
    const sets: string[] = [];
    const params: (string | number | null)[] = [];

    if (data.title !== undefined) {
      sets.push("title = ?");
      params.push(data.title);
    }
    if (data.amountCents !== undefined) {
      sets.push("amount_cents = ?");
      params.push(data.amountCents);
    }
    if (data.categoryId !== undefined) {
      sets.push("category_id = ?");
      params.push(data.categoryId);
    }
    if (data.expenseDate !== undefined) {
      sets.push("expense_date = ?");
      params.push(data.expenseDate);
    }
    if (data.notes !== undefined) {
      sets.push("notes = ?");
      params.push(data.notes);
    }

    sets.push("updated_at = ?");
    params.push(data.updatedAt);
    params.push(id);

    await db.runAsync(
      `UPDATE expenses
       SET ${sets.join(", ")}
       WHERE id = ?;`,
      params,
    );
  },

  async deleteById(db: DatabaseExecutor, id: string): Promise<void> {
    await db.runAsync(`DELETE FROM expenses WHERE id = ?;`, [id]);
  },

  async findByIdWithCategory(
    db: DatabaseExecutor,
    id: string,
  ): Promise<ExpenseWithCategory | null> {
    const row = await db.getFirstAsync<ExpenseWithCategoryRow>(
      `SELECT
         e.id,
         e.type,
         e.title,
         e.amount_cents,
         e.category_id,
         e.expense_date,
         e.billing_month,
         e.fixed_expense_id,
         e.notes,
         e.created_at,
         e.updated_at,
         c.name AS category_name,
         c.type AS category_type
       FROM expenses e
       INNER JOIN categories c ON c.id = e.category_id
       WHERE e.id = ?;`,
      [id],
    );
    return row ? mapExpenseWithCategoryRow(row) : null;
  },

  async findByMonthWithFilters(
    db: DatabaseExecutor,
    query: ExpenseMonthFilterQuery,
  ): Promise<ExpenseWithCategory[]> {
    const { sql, params } = buildMonthlyExpensesFilterQuery(query);
    const rows = await db.getAllAsync<ExpenseWithCategoryRow>(sql, params);
    return rows.map(mapExpenseWithCategoryRow);
  },

  async findFrequentVariableExpenses(
    db: DatabaseExecutor,
    limit = 6,
  ): Promise<FrequentVariableExpense[]> {
    const rows = await db.getAllAsync<FrequentExpenseRow>(
      `WITH ranked AS (
         SELECT
           e.title,
           e.category_id,
           c.name AS category_name,
           e.amount_cents,
           e.expense_date,
           e.created_at,
           COUNT(*) OVER (PARTITION BY LOWER(TRIM(e.title)), e.category_id) AS usage_count,
           MAX(e.expense_date) OVER (PARTITION BY LOWER(TRIM(e.title)), e.category_id) AS max_date,
           ROW_NUMBER() OVER (
             PARTITION BY LOWER(TRIM(e.title)), e.category_id
             ORDER BY e.expense_date DESC, e.created_at DESC
           ) AS rn
         FROM expenses e
         INNER JOIN categories c ON c.id = e.category_id
         WHERE e.type = 'VARIABLE'
       )
       SELECT
         title,
         category_id,
         category_name,
         usage_count,
         amount_cents AS last_amount_cents,
         max_date AS last_expense_date
       FROM ranked
       WHERE rn = 1
       ORDER BY usage_count DESC, max_date DESC, created_at DESC
       LIMIT ?;`,
      [limit],
    );

    return rows.map((row) => ({
      title: row.title,
      categoryId: row.category_id,
      categoryName: row.category_name,
      count: Number(row.usage_count),
      lastAmountCents: Number(row.last_amount_cents),
      lastExpenseDate: row.last_expense_date,
    }));
  },

  async getMonthlyTotalCents(
    db: DatabaseExecutor,
    startDate: IsoDateString,
    endDateExclusive: IsoDateString,
  ): Promise<number> {
    const row = await db.getFirstAsync<{ total_cents: number }>(
      `SELECT COALESCE(SUM(amount_cents), 0) AS total_cents
       FROM expenses
       WHERE expense_date >= ? AND expense_date < ?;`,
      [startDate, endDateExclusive],
    );
    return row?.total_cents ?? 0;
  },

  async getTotalsByCategory(
    db: DatabaseExecutor,
    startDate: IsoDateString,
    endDateExclusive: IsoDateString,
  ): Promise<CategoryTotal[]> {
    const rows = await db.getAllAsync<CategoryTotalRow>(
      `SELECT
         c.id AS category_id,
         c.name AS category_name,
         COALESCE(SUM(e.amount_cents), 0) AS total_cents
       FROM expenses e
       INNER JOIN categories c ON c.id = e.category_id
       WHERE e.expense_date >= ? AND e.expense_date < ?
       GROUP BY c.id, c.name
       ORDER BY total_cents DESC, c.name ASC;`,
      [startDate, endDateExclusive],
    );
    return rows.map((row) => ({
      categoryId: row.category_id,
      categoryName: row.category_name,
      totalCents: row.total_cents,
    }));
  },

  async getTotalsByType(
    db: DatabaseExecutor,
    startDate: IsoDateString,
    endDateExclusive: IsoDateString,
  ): Promise<TypeTotal[]> {
    const rows = await db.getAllAsync<TypeTotalRow>(
      `SELECT
         type,
         COALESCE(SUM(amount_cents), 0) AS total_cents
       FROM expenses
       WHERE expense_date >= ? AND expense_date < ?
       GROUP BY type;`,
      [startDate, endDateExclusive],
    );
    return rows.map((row) => ({
      type: row.type,
      totalCents: row.total_cents,
    }));
  },

  async existsForFixedExpenseInMonth(
    db: DatabaseExecutor,
    fixedExpenseId: string,
    billingMonth: YearMonth,
  ): Promise<boolean> {
    const row = await db.getFirstAsync<{ found: number }>(
      `SELECT 1 AS found
       FROM expenses
       WHERE fixed_expense_id = ? AND billing_month = ?
       LIMIT 1;`,
      [fixedExpenseId, billingMonth],
    );
    return row !== null;
  },

  async findByFixedExpenseAndMonth(
    db: DatabaseExecutor,
    fixedExpenseId: string,
    billingMonth: YearMonth,
  ): Promise<Expense | null> {
    const row = await db.getFirstAsync<ExpenseRow>(
      `SELECT
         id,
         type,
         title,
         amount_cents,
         category_id,
         expense_date,
         billing_month,
         fixed_expense_id,
         notes,
         created_at,
         updated_at
       FROM expenses
       WHERE fixed_expense_id = ? AND billing_month = ?
       LIMIT 1;`,
      [fixedExpenseId, billingMonth],
    );
    return row ? mapExpenseRow(row) : null;
  },

  async addSkip(db: DatabaseExecutor, skip: FixedExpenseSkip): Promise<void> {
    await db.runAsync(
      `INSERT OR IGNORE INTO fixed_expense_skips (
         id,
         fixed_expense_id,
         billing_month,
         created_at
       ) VALUES (?, ?, ?, ?);`,
      [skip.id, skip.fixedExpenseId, skip.billingMonth, skip.createdAt],
    );
  },

  async isSkipped(
    db: DatabaseExecutor,
    fixedExpenseId: string,
    billingMonth: YearMonth,
  ): Promise<boolean> {
    const row = await db.getFirstAsync<{ found: number }>(
      `SELECT 1 AS found
       FROM fixed_expense_skips
       WHERE fixed_expense_id = ? AND billing_month = ?
       LIMIT 1;`,
      [fixedExpenseId, billingMonth],
    );
    return row !== null;
  },

  async findSkipsFromBillingMonth(
    db: DatabaseExecutor,
    fromBillingMonth: YearMonth,
  ): Promise<FixedExpenseSkip[]> {
    const rows = await db.getAllAsync<{
      id: string;
      fixed_expense_id: string;
      billing_month: YearMonth;
      created_at: string;
    }>(
      `SELECT id, fixed_expense_id, billing_month, created_at
       FROM fixed_expense_skips
       WHERE billing_month >= ?
       ORDER BY billing_month ASC;`,
      [fromBillingMonth],
    );

    return rows.map((row) => ({
      id: row.id,
      fixedExpenseId: row.fixed_expense_id,
      billingMonth: row.billing_month,
      createdAt: row.created_at,
    }));
  },

  async findFutureVariableExpenses(
    db: DatabaseExecutor,
    startDate: IsoDateString,
    endDateInclusive: IsoDateString,
  ): Promise<Expense[]> {
    const rows = await db.getAllAsync<ExpenseRow>(
      `SELECT
         id,
         type,
         title,
         amount_cents,
         category_id,
         expense_date,
         billing_month,
         fixed_expense_id,
         notes,
         created_at,
         updated_at
       FROM expenses
       WHERE type = 'VARIABLE'
         AND expense_date >= ?
         AND expense_date <= ?
       ORDER BY expense_date ASC, created_at ASC;`,
      [startDate, endDateInclusive],
    );

    return rows.map(mapExpenseRow);
  },
};
