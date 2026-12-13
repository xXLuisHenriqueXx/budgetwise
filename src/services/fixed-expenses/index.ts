import {
  CATEGORY_IDS,
  catalogRepository,
  categoryRepository,
  expenseRepository,
  fixedExpenseRepository,
  getDatabase,
  runInTransaction,
  type DatabaseConnection,
  type DatabaseExecutor,
} from "@/database";
import { EXPENSE_TYPE } from "@/domain/constants/expense";
import type {
  Expense,
  FixedExpense,
  FixedExpenseWithDetails,
} from "@/domain/entities";
import type {
  CreateFixedExpenseInput,
  IsoDateString,
  UpdateFixedExpenseInput,
  YearMonth,
} from "@/domain/types";
import { NotFoundError, ValidationError } from "@/services/errors";
import { rescheduleAllNotificationsBestEffort } from "@/services/notifications";
import {
  validateCreateFixedExpenseInput,
  validateIsoDateField,
  validateTitle,
  validateUpdateFixedExpenseInput,
  validateYearMonth,
} from "@/services/validation";
import {
  buildOccurrenceDateForMonth,
  getCurrentYearMonth,
  getMonthDateRange,
  getTodayIsoDate,
} from "@/utils/dates";
import { generateId } from "@/utils/id";

const CUSTOM_FIXED_ALLOWED_CATEGORY_IDS = new Set<string>([
  CATEGORY_IDS.ASSINATURAS,
  CATEGORY_IDS.CONTAS_CONSUMO,
]);

export interface FixedExpenseServiceOptions {
  db?: DatabaseConnection;
  referenceYearMonth?: YearMonth;
}

export interface UpdateFixedExpenseOptions {
  db?: DatabaseConnection;
  currentYearMonth?: YearMonth;
}

export function buildFixedExpenseTitle(params: {
  serviceName: string;
  serviceIsCustom: boolean;
  planName: string | null;
  customTitle: string | null;
}): string {
  if (params.serviceIsCustom && params.customTitle) {
    return params.customTitle.trim();
  }
  if (params.planName) {
    return `${params.serviceName} - ${params.planName}`;
  }
  return params.serviceName;
}

async function materializeOccurrenceIfNeeded(
  tx: DatabaseExecutor,
  rule: {
    id: string;
    serviceName: string;
    serviceIsCustom: boolean;
    planName: string | null;
    customTitle: string | null;
    amountCents: number;
    categoryId: string;
    startDate: IsoDateString;
  },
  yearMonth: YearMonth,
  now: string,
): Promise<Expense | null> {
  const alreadyExists = await expenseRepository.existsForFixedExpenseInMonth(
    tx,
    rule.id,
    yearMonth,
  );
  if (alreadyExists) {
    return null;
  }

  const skipped = await expenseRepository.isSkipped(tx, rule.id, yearMonth);
  if (skipped) {
    return null;
  }

  const occurrence: Expense = {
    id: generateId(),
    type: EXPENSE_TYPE.FIXED,
    title: buildFixedExpenseTitle(rule),
    amountCents: rule.amountCents,
    categoryId: rule.categoryId,
    expenseDate: buildOccurrenceDateForMonth(rule.startDate, yearMonth),
    billingMonth: yearMonth,
    fixedExpenseId: rule.id,
    notes: null,
    createdAt: now,
    updatedAt: now,
  };

  await expenseRepository.create(tx, occurrence);
  return occurrence;
}

/**
 * Materializa de forma 100% idempotente todas as ocorrências pendentes
 * de gastos fixos elegíveis para o mês de referência.
 */
export async function syncFixedExpensesForMonth(
  yearMonth: YearMonth,
  db?: DatabaseConnection,
): Promise<Expense[]> {
  validateYearMonth(yearMonth);
  const conn = db ?? (await getDatabase());
  const { startDate, endDateExclusive } = getMonthDateRange(yearMonth);
  const now = new Date().toISOString();

  return runInTransaction(conn, async (tx) => {
    const eligibleRules = await fixedExpenseRepository.findActiveForMonthRange(
      tx,
      startDate,
      endDateExclusive,
    );

    const created: Expense[] = [];
    for (const rule of eligibleRules) {
      const occurrence = await materializeOccurrenceIfNeeded(
        tx,
        rule,
        yearMonth,
        now,
      );
      if (occurrence) {
        created.push(occurrence);
      }
    }

    return created;
  });
}

/**
 * Cria uma regra recorrente em fixed_expenses e materializa imediatamente
 * a ocorrência do mês de início (e do mês corrente, se aplicável) em uma única transação.
 */
export async function createFixedExpense(
  input: CreateFixedExpenseInput,
  options?: FixedExpenseServiceOptions,
): Promise<FixedExpense> {
  validateCreateFixedExpenseInput(input);
  const conn = options?.db ?? (await getDatabase());
  const referenceYearMonth = options?.referenceYearMonth ?? getCurrentYearMonth();
  validateYearMonth(referenceYearMonth);

  const now = new Date().toISOString();

  const created = await runInTransaction(conn, async (tx) => {
    const service = await catalogRepository.findServiceById(tx, input.serviceId);
    if (!service) {
      throw new ValidationError({
        serviceId: "Serviço selecionado não encontrado.",
      });
    }

    let resolvedPlanId: string | null = null;
    let resolvedPlanName: string | null = null;
    let resolvedCustomTitle: string | null = null;
    let resolvedCategoryId = service.categoryId;

    if (service.isCustom) {
      const titleError = validateTitle(input.customTitle ?? "");
      if (titleError) {
        throw new ValidationError({ customTitle: titleError });
      }
      resolvedCustomTitle = input.customTitle!.trim();

      if (input.planId) {
        throw new ValidationError({
          planId: "Serviços personalizados não utilizam planos do catálogo.",
        });
      }

      if (input.categoryId !== undefined) {
        if (!CUSTOM_FIXED_ALLOWED_CATEGORY_IDS.has(input.categoryId)) {
          throw new ValidationError({
            categoryId:
              "Serviços personalizados devem usar a categoria Assinaturas ou Contas de consumo.",
          });
        }
        const category = await categoryRepository.findById(tx, input.categoryId);
        if (!category) {
          throw new ValidationError({
            categoryId: "Categoria selecionada não encontrada.",
          });
        }
        resolvedCategoryId = category.id;
      }
    } else {
      if (!input.planId) {
        throw new ValidationError({
          planId: "Selecione um plano para este serviço.",
        });
      }

      const plan = await catalogRepository.findPlanById(tx, input.planId);
      if (!plan || plan.serviceId !== service.id) {
        throw new ValidationError({
          planId: "O plano selecionado não pertence ao serviço escolhido.",
        });
      }

      if (
        input.categoryId !== undefined &&
        input.categoryId !== service.categoryId
      ) {
        throw new ValidationError({
          categoryId:
            "A categoria de serviços do catálogo é definida automaticamente.",
        });
      }

      resolvedPlanId = plan.id;
      resolvedPlanName = plan.name;
      resolvedCategoryId = service.categoryId;
    }

    const record: FixedExpense = {
      id: generateId(),
      serviceId: service.id,
      planId: resolvedPlanId,
      customTitle: resolvedCustomTitle,
      amountCents: input.amountCents,
      categoryId: resolvedCategoryId,
      startDate: input.startDate,
      endDate: null,
      active: true,
      createdAt: now,
      updatedAt: now,
    };

    await fixedExpenseRepository.create(tx, record);

    const startYearMonth: YearMonth = record.startDate.slice(0, 7);
    const ruleSummary = {
      id: record.id,
      serviceName: service.name,
      serviceIsCustom: service.isCustom,
      planName: resolvedPlanName,
      customTitle: record.customTitle,
      amountCents: record.amountCents,
      categoryId: record.categoryId,
      startDate: record.startDate,
    };

    await materializeOccurrenceIfNeeded(tx, ruleSummary, startYearMonth, now);

    if (referenceYearMonth > startYearMonth) {
      await materializeOccurrenceIfNeeded(
        tx,
        ruleSummary,
        referenceYearMonth,
        now,
      );
    }

    return record;
  });

  await rescheduleAllNotificationsBestEffort(conn);
  return created;
}

/**
 * Atualiza uma regra recorrente sem alterar ocorrências já gravadas de meses passados.
 * Quando applyToCurrentMonth = true, atualiza apenas a ocorrência do mês corrente.
 */
export async function updateFixedExpense(
  id: string,
  input: UpdateFixedExpenseInput,
  options?: UpdateFixedExpenseOptions,
): Promise<FixedExpense> {
  validateUpdateFixedExpenseInput(input);
  const conn = options?.db ?? (await getDatabase());
  const currentYearMonth = options?.currentYearMonth ?? getCurrentYearMonth();
  validateYearMonth(currentYearMonth);

  const now = new Date().toISOString();

  const updated = await runInTransaction(conn, async (tx) => {
    const existing = await fixedExpenseRepository.findById(tx, id);
    if (!existing) {
      throw new NotFoundError("Gasto fixo não encontrado.");
    }

    const service = await catalogRepository.findServiceById(
      tx,
      existing.serviceId,
    );
    if (!service) {
      throw new NotFoundError("Serviço associado ao gasto fixo não encontrado.");
    }

    let nextPlanId = existing.planId;
    let nextPlanName: string | null = null;
    let nextCustomTitle = existing.customTitle;
    let nextCategoryId = existing.categoryId;

    if (service.isCustom) {
      if (input.planId !== undefined && input.planId !== null) {
        throw new ValidationError({
          planId: "Serviços personalizados não utilizam planos do catálogo.",
        });
      }
      if (input.customTitle !== undefined) {
        const titleError = validateTitle(input.customTitle ?? "");
        if (titleError) {
          throw new ValidationError({ customTitle: titleError });
        }
        nextCustomTitle = input.customTitle!.trim();
      }
      if (input.categoryId !== undefined) {
        if (!CUSTOM_FIXED_ALLOWED_CATEGORY_IDS.has(input.categoryId)) {
          throw new ValidationError({
            categoryId:
              "Serviços personalizados devem usar a categoria Assinaturas ou Contas de consumo.",
          });
        }
        const category = await categoryRepository.findById(tx, input.categoryId);
        if (!category) {
          throw new ValidationError({
            categoryId: "Categoria selecionada não encontrada.",
          });
        }
        nextCategoryId = category.id;
      }
    } else {
      if (
        input.categoryId !== undefined &&
        input.categoryId !== service.categoryId
      ) {
        throw new ValidationError({
          categoryId:
            "A categoria de serviços do catálogo é definida automaticamente.",
        });
      }

      if (input.planId !== undefined) {
        if (!input.planId) {
          throw new ValidationError({
            planId: "Selecione um plano válido para este serviço.",
          });
        }
        const plan = await catalogRepository.findPlanById(tx, input.planId);
        if (!plan || plan.serviceId !== service.id) {
          throw new ValidationError({
            planId: "O plano selecionado não pertence ao serviço escolhido.",
          });
        }
        nextPlanId = plan.id;
        nextPlanName = plan.name;
      } else if (existing.planId) {
        const currentPlan = await catalogRepository.findPlanById(
          tx,
          existing.planId,
        );
        nextPlanName = currentPlan?.name ?? null;
      }
    }

    const nextAmountCents = input.amountCents ?? existing.amountCents;
    const nextActive = input.active ?? existing.active;
    const nextEndDate =
      input.endDate !== undefined ? input.endDate : existing.endDate;

    await fixedExpenseRepository.update(tx, id, {
      planId: nextPlanId,
      customTitle: nextCustomTitle,
      amountCents: nextAmountCents,
      categoryId: nextCategoryId,
      active: nextActive,
      endDate: nextEndDate,
      updatedAt: now,
    });

    if (input.applyToCurrentMonth) {
      const currentOccurrence =
        await expenseRepository.findByFixedExpenseAndMonth(
          tx,
          id,
          currentYearMonth,
        );
      if (currentOccurrence) {
        await expenseRepository.update(tx, currentOccurrence.id, {
          title: buildFixedExpenseTitle({
            serviceName: service.name,
            serviceIsCustom: service.isCustom,
            planName: nextPlanName,
            customTitle: nextCustomTitle,
          }),
          amountCents: nextAmountCents,
          categoryId: nextCategoryId,
          updatedAt: now,
        });
      }
    }

    return {
      ...existing,
      planId: nextPlanId,
      customTitle: nextCustomTitle,
      amountCents: nextAmountCents,
      categoryId: nextCategoryId,
      active: nextActive,
      endDate: nextEndDate,
      updatedAt: now,
    };
  });

  await rescheduleAllNotificationsBestEffort(conn);
  return updated;
}

/**
 * Pausa (active = false, gravando endDate sem apagar histórico) ou reativa
 * (active = true, limpando endDate) uma regra recorrente.
 */
export async function toggleFixedExpenseStatus(
  id: string,
  active: boolean,
  referenceDate: IsoDateString = getTodayIsoDate(),
  db?: DatabaseConnection,
): Promise<FixedExpense> {
  const dateError = validateIsoDateField(referenceDate);
  if (dateError) {
    throw new ValidationError({ referenceDate: dateError });
  }

  const conn = db ?? (await getDatabase());
  const now = new Date().toISOString();

  const toggled = await runInTransaction(conn, async (tx) => {
    const existing = await fixedExpenseRepository.findById(tx, id);
    if (!existing) {
      throw new NotFoundError("Gasto fixo não encontrado.");
    }

    const nextEndDate = active ? null : referenceDate;

    await fixedExpenseRepository.update(tx, id, {
      active,
      endDate: nextEndDate,
      updatedAt: now,
    });

    return {
      ...existing,
      active,
      endDate: nextEndDate,
      updatedAt: now,
    };
  });

  await rescheduleAllNotificationsBestEffort(conn);
  return toggled;
}

export async function listFixedExpenses(
  db?: DatabaseConnection,
): Promise<FixedExpenseWithDetails[]> {
  const conn = db ?? (await getDatabase());
  return fixedExpenseRepository.findAllWithDetails(conn);
}
