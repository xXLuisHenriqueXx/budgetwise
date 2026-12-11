import { type SQLiteDatabase } from "expo-sqlite";

import { getMonthRange } from "@/utils/getMonthRange";

interface ExpenseRow {
  id: string;
  type: "FIXED" | "VARIABLE";
  title: string;
  amountCents: number;
  categoryId: string;
  expenseDate: string;
  fixedExpenseId: string | null;
}

export interface ExpenseDTO {
  id: string;
  type: "FIXED" | "VARIABLE";
  title: string;
  amountCents: number;
  categoryId: string;
  expenseDate: string;
  fixedExpenseId?: string | null;
}

export interface SummaryByCategory {
  categoryId: string;
  categoryName: string;
  totalCents: number;
}

export class ExpenseRepository {
  constructor(private db: SQLiteDatabase) {}

  async create(data: ExpenseDTO): Promise<void> {
    await this.db.runAsync(
      `INSERT INTO expenses (id, type, title, amount_cents, category_id, expense_date, fixed_expense_id)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [
        data.id,
        data.type,
        data.title,
        data.amountCents,
        data.categoryId,
        data.expenseDate,
        data.fixedExpenseId ?? null,
      ],
    );
  }

  async findByMonth(yearMonth: string): Promise<ExpenseDTO[]> {
    const { start, end } = getMonthRange(yearMonth);

    const rows = await this.db.getAllAsync<ExpenseRow>(
      `SELECT id, type, title, amount_cents as amountCents, category_id as categoryId, 
              expense_date as expenseDate, fixed_expense_id as fixedExpenseId
       FROM expenses
       WHERE expense_date >= ? AND expense_date <= ?
       ORDER BY expense_date DESC;`,
      [start, end],
    );

    return rows;
  }

  async getMonthlySummaryByCategory(
    yearMonth: string,
  ): Promise<SummaryByCategory[]> {
    const { start, end } = getMonthRange(yearMonth);

    return await this.db.getAllAsync<SummaryByCategory>(
      `SELECT c.id as categoryId, c.name as categoryName, SUM(e.amount_cents) as totalCents
       FROM expenses e
       INNER JOIN categories c ON c.id = e.category_id
       WHERE e.expense_date >= ? AND e.expense_date <= ?
       GROUP BY e.category_id;`,
      [start, end],
    );
  }

  async createFixedExpenseWithOccurrence(data: {
    fixedExpenseId: string;
    serviceId: string;
    planId: string;
    categoryId: string;
    amountCents: number;
    startDate: string;
    expenseId: string;
    title: string;
  }): Promise<void> {
    await this.db.withTransactionAsync(async () => {
      await this.db.runAsync(
        `INSERT INTO fixed_expenses (id, service_id, plan_id, category_id, amount_cents, start_date)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [
          data.fixedExpenseId,
          data.serviceId,
          data.planId,
          data.categoryId,
          data.amountCents,
          data.startDate,
        ],
      );

      await this.db.runAsync(
        `INSERT INTO expenses (id, type, title, amount_cents, category_id, expense_date, fixed_expense_id)
         VALUES (?, 'FIXED', ?, ?, ?, ?, ?);`,
        [
          data.expenseId,
          data.title,
          data.amountCents,
          data.categoryId,
          data.startDate,
          data.fixedExpenseId,
        ],
      );
    });
  }
}
