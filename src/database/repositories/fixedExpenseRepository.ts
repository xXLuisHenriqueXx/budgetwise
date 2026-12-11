import {
  mapFixedExpenseRow,
  mapFixedExpenseWithDetailsRow,
  type FixedExpenseRow,
  type FixedExpenseWithDetailsRow,
} from "@/database/repositories/mappers";
import type { DatabaseExecutor } from "@/database/types";
import type { FixedExpense, FixedExpenseWithDetails } from "@/domain/entities";
import type { IsoDateString } from "@/domain/types";

export interface UpdateFixedExpenseRecord {
  planId?: string | null;
  customTitle?: string | null;
  amountCents?: number;
  categoryId?: string;
  endDate?: IsoDateString | null;
  active?: boolean;
  updatedAt: string;
}

const SELECT_WITH_DETAILS = `
  SELECT
    fe.id,
    fe.service_id,
    fe.plan_id,
    fe.custom_title,
    fe.amount_cents,
    fe.category_id,
    fe.start_date,
    fe.end_date,
    fe.active,
    fe.created_at,
    fe.updated_at,
    s.name AS service_name,
    s.is_custom AS service_is_custom,
    p.name AS plan_name,
    c.name AS category_name,
    c.type AS category_type
  FROM fixed_expenses fe
  INNER JOIN services s ON s.id = fe.service_id
  LEFT JOIN plans p ON p.id = fe.plan_id
  INNER JOIN categories c ON c.id = fe.category_id
`;

export const fixedExpenseRepository = {
  async create(db: DatabaseExecutor, record: FixedExpense): Promise<void> {
    await db.runAsync(
      `INSERT INTO fixed_expenses (
         id,
         service_id,
         plan_id,
         custom_title,
         amount_cents,
         category_id,
         start_date,
         end_date,
         active,
         created_at,
         updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        record.id,
        record.serviceId,
        record.planId,
        record.customTitle,
        record.amountCents,
        record.categoryId,
        record.startDate,
        record.endDate,
        record.active ? 1 : 0,
        record.createdAt,
        record.updatedAt,
      ],
    );
  },

  async update(
    db: DatabaseExecutor,
    id: string,
    data: UpdateFixedExpenseRecord,
  ): Promise<void> {
    const sets: string[] = [];
    const params: (string | number | null)[] = [];

    if (data.planId !== undefined) {
      sets.push("plan_id = ?");
      params.push(data.planId);
    }
    if (data.customTitle !== undefined) {
      sets.push("custom_title = ?");
      params.push(data.customTitle);
    }
    if (data.amountCents !== undefined) {
      sets.push("amount_cents = ?");
      params.push(data.amountCents);
    }
    if (data.categoryId !== undefined) {
      sets.push("category_id = ?");
      params.push(data.categoryId);
    }
    if (data.endDate !== undefined) {
      sets.push("end_date = ?");
      params.push(data.endDate);
    }
    if (data.active !== undefined) {
      sets.push("active = ?");
      params.push(data.active ? 1 : 0);
    }

    sets.push("updated_at = ?");
    params.push(data.updatedAt);
    params.push(id);

    await db.runAsync(
      `UPDATE fixed_expenses
       SET ${sets.join(", ")}
       WHERE id = ?;`,
      params,
    );
  },

  async findById(
    db: DatabaseExecutor,
    id: string,
  ): Promise<FixedExpense | null> {
    const row = await db.getFirstAsync<FixedExpenseRow>(
      `SELECT
         id,
         service_id,
         plan_id,
         custom_title,
         amount_cents,
         category_id,
         start_date,
         end_date,
         active,
         created_at,
         updated_at
       FROM fixed_expenses
       WHERE id = ?;`,
      [id],
    );
    return row ? mapFixedExpenseRow(row) : null;
  },

  async findAllWithDetails(
    db: DatabaseExecutor,
  ): Promise<FixedExpenseWithDetails[]> {
    const rows = await db.getAllAsync<FixedExpenseWithDetailsRow>(
      `${SELECT_WITH_DETAILS}
       ORDER BY fe.active DESC, s.name ASC, fe.created_at DESC;`,
    );
    return rows.map(mapFixedExpenseWithDetailsRow);
  },

  async findActiveForMonthRange(
    db: DatabaseExecutor,
    startDate: IsoDateString,
    endDateExclusive: IsoDateString,
  ): Promise<FixedExpenseWithDetails[]> {
    const rows = await db.getAllAsync<FixedExpenseWithDetailsRow>(
      `${SELECT_WITH_DETAILS}
       WHERE fe.start_date < ?
         AND (fe.end_date IS NULL OR fe.end_date >= ?)
         AND (fe.active = 1 OR fe.end_date >= ?)
       ORDER BY fe.start_date ASC, fe.created_at ASC;`,
      [endDateExclusive, startDate, startDate],
    );
    return rows.map(mapFixedExpenseWithDetailsRow);
  },
};
