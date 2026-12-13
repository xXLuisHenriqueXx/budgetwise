import {
  categoryRepository,
  expenseRepository,
  getDatabase,
  runInTransaction,
  type DatabaseConnection,
} from "@/database";
import { CATEGORY_TYPE, EXPENSE_TYPE } from "@/domain/constants/expense";
import type { Expense, ExpenseWithCategory } from "@/domain/entities";
import type {
  CategorySummaryItem,
  CreateVariableExpenseInput,
  ExpenseFilters,
  FrequentVariableExpense,
  IsoDateString,
  MonthlySummary,
  TypeSummaryItem,
  UpdateExpenseInput,
  YearMonth,
} from "@/domain/types";
import { NotFoundError, ValidationError } from "@/services/errors";
import { syncFixedExpensesForMonth } from "@/services/fixed-expenses";
import { rescheduleAllNotificationsBestEffort } from "@/services/notifications";
import {
  validateCreateVariableExpenseInput,
  validateUpdateExpenseInput,
  validateYearMonth,
} from "@/services/validation";
import {
  calculateDailyAverageCents,
  calculatePercentage,
  calculateVariationPercentage,
} from "@/utils/calculations";
import {
  getMonthDateRange,
  getPreviousYearMonth,
  getSubPeriodRangeWithinMonth,
  getTodayIsoDate,
} from "@/utils/dates";
import { generateId } from "@/utils/id";

/**
 * Valida e cria um gasto variável em SQLite.
 */
export async function createVariableExpense(
  input: CreateVariableExpenseInput,
  db?: DatabaseConnection,
): Promise<Expense> {
  validateCreateVariableExpenseInput(input);
  const conn = db ?? (await getDatabase());

  const category = await categoryRepository.findById(conn, input.categoryId);
  if (!category) {
    throw new ValidationError({
      categoryId: "Categoria selecionada não encontrada.",
    });
  }
  if (category.type !== CATEGORY_TYPE.VARIABLE) {
    throw new ValidationError({
      categoryId: "Gastos variáveis só podem usar categorias do tipo variável.",
    });
  }

  const now = new Date().toISOString();
  const record: Expense = {
    id: generateId(),
    type: EXPENSE_TYPE.VARIABLE,
    title: input.title.trim(),
    amountCents: input.amountCents,
    categoryId: category.id,
    expenseDate: input.expenseDate,
    billingMonth: null,
    fixedExpenseId: null,
    notes:
      input.notes !== undefined &&
      input.notes !== null &&
      input.notes.trim().length > 0
        ? input.notes.trim()
        : null,
    createdAt: now,
    updatedAt: now,
  };

  await expenseRepository.create(conn, record);
  await rescheduleAllNotificationsBestEffort(conn);
  return record;
}

/**
 * Atualiza somente o registro específico em expenses, preservando o histórico
 * de outros meses e regras recorrentes.
 */
export async function updateExpense(
  id: string,
  input: UpdateExpenseInput,
  db?: DatabaseConnection,
): Promise<ExpenseWithCategory> {
  validateUpdateExpenseInput(input);
  const conn = db ?? (await getDatabase());

  const existing = await expenseRepository.findByIdWithCategory(conn, id);
  if (!existing) {
    throw new NotFoundError("Gasto não encontrado.");
  }

  if (
    input.categoryId !== undefined &&
    input.categoryId !== existing.categoryId
  ) {
    if (existing.type === EXPENSE_TYPE.FIXED) {
      throw new ValidationError({
        categoryId: "A categoria de um gasto fixo não pode ser alterada aqui.",
      });
    }

    const category = await categoryRepository.findById(conn, input.categoryId);
    if (!category) {
      throw new ValidationError({
        categoryId: "Categoria selecionada não encontrada.",
      });
    }
    if (category.type !== CATEGORY_TYPE.VARIABLE) {
      throw new ValidationError({
        categoryId:
          "Gastos variáveis só podem usar categorias do tipo variável.",
      });
    }
  }

  const now = new Date().toISOString();

  const normalizedNotes =
    input.notes === undefined
      ? undefined
      : input.notes === null || input.notes.trim().length === 0
        ? null
        : input.notes.trim();

  await expenseRepository.update(conn, id, {
    title: input.title !== undefined ? input.title.trim() : undefined,
    amountCents: input.amountCents,
    categoryId: input.categoryId,
    expenseDate: input.expenseDate,
    notes: normalizedNotes,
    updatedAt: now,
  });

  const updated = await expenseRepository.findByIdWithCategory(conn, id);
  if (!updated) {
    throw new NotFoundError("Gasto não encontrado após atualização.");
  }

  await rescheduleAllNotificationsBestEffort(conn);
  return updated;
}

/**
 * Exclui um gasto em transação. Quando for ocorrência de gasto fixo,
 * grava o skip em fixed_expense_skips para impedir recriação ao reabrir o mês.
 */
export async function deleteExpense(
  id: string,
  db?: DatabaseConnection,
): Promise<void> {
  const conn = db ?? (await getDatabase());
  const now = new Date().toISOString();

  await runInTransaction(conn, async (tx) => {
    const existing = await expenseRepository.findByIdWithCategory(tx, id);
    if (!existing) {
      throw new NotFoundError("Gasto não encontrado.");
    }

    if (
      existing.type === EXPENSE_TYPE.FIXED &&
      existing.fixedExpenseId &&
      existing.billingMonth
    ) {
      await expenseRepository.addSkip(tx, {
        id: generateId(),
        fixedExpenseId: existing.fixedExpenseId,
        billingMonth: existing.billingMonth,
        createdAt: now,
      });
    }

    await expenseRepository.deleteById(tx, id);
  });

  await rescheduleAllNotificationsBestEffort(conn);
}

export async function getExpenseById(
  id: string,
  db?: DatabaseConnection,
): Promise<ExpenseWithCategory | null> {
  const conn = db ?? (await getDatabase());
  return expenseRepository.findByIdWithCategory(conn, id);
}

/**
 * Sincroniza ocorrências fixas do mês e consulta os gastos com filtros combináveis.
 */
export async function getMonthlyExpenses(
  yearMonth: YearMonth,
  filters?: ExpenseFilters,
  db?: DatabaseConnection,
  todayIsoDate: IsoDateString = getTodayIsoDate(),
): Promise<ExpenseWithCategory[]> {
  validateYearMonth(yearMonth);
  const conn = db ?? (await getDatabase());

  await syncFixedExpensesForMonth(yearMonth, conn);

  const period = filters?.period ?? "FULL_MONTH";
  const { startDate, endDateExclusive } = getSubPeriodRangeWithinMonth(
    yearMonth,
    period,
    todayIsoDate,
  );
  return expenseRepository.findByMonthWithFilters(conn, {
    startDate,
    endDateExclusive,
    categoryId: filters?.categoryId ?? null,
    type: filters?.type ?? null,
    search: filters?.search,
    sortBy: filters?.sortBy ?? "DATE_DESC",
  });
}

export async function getFrequentVariableExpenses(
  limit = 6,
  db?: DatabaseConnection,
): Promise<FrequentVariableExpense[]> {
  const conn = db ?? (await getDatabase());
  const safeLimit = Number.isInteger(limit) && limit > 0 ? limit : 6;
  return expenseRepository.findFrequentVariableExpenses(conn, safeLimit);
}

/**
 * Sincroniza o mês selecionado e agrega totais, comparativo mensal, média diária
 * e distribuições diretamente via consultas SQLite (SUM / GROUP BY).
 */
export async function getMonthlySummary(
  yearMonth: YearMonth,
  db?: DatabaseConnection,
  todayIsoDate: IsoDateString = getTodayIsoDate(),
): Promise<MonthlySummary> {
  validateYearMonth(yearMonth);
  const conn = db ?? (await getDatabase());

  await syncFixedExpensesForMonth(yearMonth, conn);

  const currentRange = getMonthDateRange(yearMonth);
  const previousRange = getMonthDateRange(getPreviousYearMonth(yearMonth));

  const [totalCents, previousMonthTotalCents, rawByCategory, rawByType] =
    await Promise.all([
      expenseRepository.getMonthlyTotalCents(
        conn,
        currentRange.startDate,
        currentRange.endDateExclusive,
      ),
      expenseRepository.getMonthlyTotalCents(
        conn,
        previousRange.startDate,
        previousRange.endDateExclusive,
      ),
      expenseRepository.getTotalsByCategory(
        conn,
        currentRange.startDate,
        currentRange.endDateExclusive,
      ),
      expenseRepository.getTotalsByType(
        conn,
        currentRange.startDate,
        currentRange.endDateExclusive,
      ),
    ]);

  const byCategory: CategorySummaryItem[] = rawByCategory.map((item) => ({
    categoryId: item.categoryId,
    categoryName: item.categoryName,
    totalCents: item.totalCents,
    percentage: calculatePercentage(item.totalCents, totalCents),
  }));

  const typeTotalsMap = new Map(
    rawByType.map((item) => [item.type, item.totalCents]),
  );

  const byType: TypeSummaryItem[] = [
    EXPENSE_TYPE.FIXED,
    EXPENSE_TYPE.VARIABLE,
  ].map((type) => {
    const typeTotalCents = typeTotalsMap.get(type) ?? 0;
    return {
      type,
      totalCents: typeTotalCents,
      percentage: calculatePercentage(typeTotalCents, totalCents),
    };
  });

  return {
    yearMonth,
    totalCents,
    previousMonthTotalCents,
    variationPercentage: calculateVariationPercentage(
      totalCents,
      previousMonthTotalCents,
    ),
    dailyAverageCents: calculateDailyAverageCents(
      totalCents,
      yearMonth,
      todayIsoDate,
    ),
    byCategory,
    byType,
  };
}
