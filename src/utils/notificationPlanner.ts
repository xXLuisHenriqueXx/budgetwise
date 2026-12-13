import { EXPENSE_TYPE } from "@/domain/constants/expense";
import type {
  Expense,
  FixedExpenseSkip,
  FixedExpenseWithDetails,
} from "@/domain/entities";
import type {
  IsoDateString,
  NotificationDaysBefore,
  YearMonth,
} from "@/domain/types";
import { formatCurrency } from "@/utils/currency";
import {
  addDaysToIsoDate,
  buildOccurrenceDateForMonth,
  getNextYearMonth,
  isValidIsoDate,
} from "@/utils/dates";

export const DEFAULT_NOTIFICATION_HORIZON_DAYS = 60;
export const MAX_SCHEDULED_NOTIFICATIONS = 45;

const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export type PlannerFixedExpenseInput = Pick<
  FixedExpenseWithDetails,
  | "id"
  | "serviceName"
  | "serviceIsCustom"
  | "planName"
  | "customTitle"
  | "amountCents"
  | "startDate"
  | "endDate"
  | "active"
>;

export type PlannerSkipInput = Pick<
  FixedExpenseSkip,
  "fixedExpenseId" | "billingMonth"
>;

export type PlannerVariableExpenseInput = Pick<
  Expense,
  "id" | "title" | "amountCents" | "expenseDate" | "type"
>;

export interface PlannedReminderItem {
  sourceType: "FIXED" | "VARIABLE";
  sourceId: string;
  title: string;
  amountCents: number;
  dueDateIso: IsoDateString;
}

export interface PlannedNotification {
  key: string;
  triggerDateIso: IsoDateString;
  dueDateIso: IsoDateString;
  triggerAt: Date;
  title: string;
  body: string;
  itemCount: number;
  totalAmountCents: number;
  items: PlannedReminderItem[];
}

export interface BuildNotificationSchedulePlanInput {
  fixedExpenses: readonly PlannerFixedExpenseInput[];
  skips: readonly PlannerSkipInput[];
  variableExpenses: readonly PlannerVariableExpenseInput[];
  todayIsoDate: IsoDateString;
  nowTimestamp: number;
  daysBefore: NotificationDaysBefore;
  reminderTime: string;
  includeVariable: boolean;
  isPrivacyMode: boolean;
  horizonDays?: number;
  maxNotifications?: number;
}

function parseReminderTime(reminderTime: string): {
  hour: number;
  minute: number;
} {
  const match = TIME_24H_REGEX.exec(reminderTime);
  if (!match) {
    return { hour: 9, minute: 0 };
  }
  return {
    hour: Number(match[1]),
    minute: Number(match[2]),
  };
}

function buildLocalTriggerDate(
  triggerDateIso: IsoDateString,
  hour: number,
  minute: number,
): Date {
  const year = Number(triggerDateIso.slice(0, 4));
  const month = Number(triggerDateIso.slice(5, 7));
  const day = Number(triggerDateIso.slice(8, 10));
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

function listYearMonthsBetween(
  startYearMonth: YearMonth,
  endYearMonth: YearMonth,
): YearMonth[] {
  const months: YearMonth[] = [];
  let cursor = startYearMonth;
  let guard = 0;

  while (cursor <= endYearMonth && guard < 24) {
    months.push(cursor);
    cursor = getNextYearMonth(cursor);
    guard += 1;
  }

  return months;
}

function resolveFixedReminderTitle(rule: PlannerFixedExpenseInput): string {
  if (rule.serviceIsCustom && rule.customTitle?.trim()) {
    return rule.customTitle.trim();
  }
  return rule.serviceName.trim();
}

function buildDuePhrase(
  daysBefore: NotificationDaysBefore,
  isPlural: boolean,
): string {
  if (daysBefore === 0) {
    return isPlural ? "vencem hoje" : "vence hoje";
  }
  if (daysBefore === 1) {
    return isPlural ? "vencem amanhã" : "vence amanhã";
  }
  return isPlural
    ? `vencem em ${daysBefore} dias`
    : `vence em ${daysBefore} dias`;
}

function formatGroupedNotificationCopy(
  items: readonly PlannedReminderItem[],
  daysBefore: NotificationDaysBefore,
  isPrivacyMode: boolean,
): { title: string; body: string; totalAmountCents: number } {
  const totalAmountCents = items.reduce(
    (sum, item) => sum + item.amountCents,
    0,
  );

  if (items.length === 1) {
    const [single] = items;
    const title = `${single.title} ${buildDuePhrase(daysBefore, false)}`;
    const body = isPrivacyMode
      ? "Abra o app para conferir os detalhes."
      : `Valor previsto: ${formatCurrency(single.amountCents)}`;

    return { title, body, totalAmountCents };
  }

  const title = `${items.length} gastos ${buildDuePhrase(daysBefore, true)}`;
  const remainingCount = items.length - 2;
  const namesSummary =
    items.length === 2
      ? `${items[0].title} e ${items[1].title}`
      : `${items[0].title}, ${items[1].title} e +${remainingCount}`;

  const body = isPrivacyMode
    ? `${namesSummary}. Abra o app para conferir.`
    : `${namesSummary} — Total: ${formatCurrency(totalAmountCents)}`;

  return { title, body, totalAmountCents };
}

/**
 * Motor puro de planejamento de lembretes locais offline.
 * Calcula vencimentos de gastos fixos ativos (respeitando skips e end_date)
 * e gastos variáveis futuros no horizonte informado, agrupando por dia de disparo.
 */
export function buildNotificationSchedulePlan(
  input: BuildNotificationSchedulePlanInput,
): PlannedNotification[] {
  if (!isValidIsoDate(input.todayIsoDate)) {
    return [];
  }

  const horizonDays =
    input.horizonDays !== undefined && input.horizonDays >= 0
      ? Math.trunc(input.horizonDays)
      : DEFAULT_NOTIFICATION_HORIZON_DAYS;

  const maxNotifications =
    input.maxNotifications !== undefined && input.maxNotifications > 0
      ? Math.trunc(input.maxNotifications)
      : MAX_SCHEDULED_NOTIFICATIONS;

  const horizonEndIso = addDaysToIsoDate(input.todayIsoDate, horizonDays);
  const coveredMonths = listYearMonthsBetween(
    input.todayIsoDate.slice(0, 7),
    horizonEndIso.slice(0, 7),
  );
  const { hour, minute } = parseReminderTime(input.reminderTime);

  const skipKeySet = new Set(
    input.skips.map((skip) => `${skip.fixedExpenseId}:${skip.billingMonth}`),
  );

  const candidateItems: PlannedReminderItem[] = [];

  for (const rule of input.fixedExpenses) {
    if (!rule.active || !isValidIsoDate(rule.startDate)) {
      continue;
    }

    for (const yearMonth of coveredMonths) {
      if (skipKeySet.has(`${rule.id}:${yearMonth}`)) {
        continue;
      }

      const dueDateIso = buildOccurrenceDateForMonth(rule.startDate, yearMonth);

      if (dueDateIso < rule.startDate) {
        continue;
      }
      if (rule.endDate && dueDateIso > rule.endDate) {
        continue;
      }
      if (dueDateIso < input.todayIsoDate || dueDateIso > horizonEndIso) {
        continue;
      }

      candidateItems.push({
        sourceType: "FIXED",
        sourceId: `${rule.id}:${yearMonth}`,
        title: resolveFixedReminderTitle(rule),
        amountCents: rule.amountCents,
        dueDateIso,
      });
    }
  }

  if (input.includeVariable) {
    for (const expense of input.variableExpenses) {
      if (
        expense.type !== EXPENSE_TYPE.VARIABLE ||
        !isValidIsoDate(expense.expenseDate)
      ) {
        continue;
      }

      if (
        expense.expenseDate < input.todayIsoDate ||
        expense.expenseDate > horizonEndIso
      ) {
        continue;
      }

      candidateItems.push({
        sourceType: "VARIABLE",
        sourceId: expense.id,
        title: expense.title.trim(),
        amountCents: expense.amountCents,
        dueDateIso: expense.expenseDate,
      });
    }
  }

  const groupedByKey = new Map<
    string,
    {
      triggerDateIso: IsoDateString;
      dueDateIso: IsoDateString;
      triggerAt: Date;
      items: PlannedReminderItem[];
    }
  >();

  for (const item of candidateItems) {
    const triggerDateIso = addDaysToIsoDate(item.dueDateIso, -input.daysBefore);
    const triggerAt = buildLocalTriggerDate(triggerDateIso, hour, minute);

    if (triggerAt.getTime() <= input.nowTimestamp) {
      continue;
    }

    const key = `${triggerDateIso}_${item.dueDateIso}`;
    const existing = groupedByKey.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      groupedByKey.set(key, {
        triggerDateIso,
        dueDateIso: item.dueDateIso,
        triggerAt,
        items: [item],
      });
    }
  }

  const planned: PlannedNotification[] = [];

  for (const [key, group] of groupedByKey.entries()) {
    const sortedItems = [...group.items].sort((a, b) => {
      if (b.amountCents !== a.amountCents) {
        return b.amountCents - a.amountCents;
      }
      return a.title.localeCompare(b.title, "pt-BR");
    });

    const { title, body, totalAmountCents } = formatGroupedNotificationCopy(
      sortedItems,
      input.daysBefore,
      input.isPrivacyMode,
    );

    planned.push({
      key,
      triggerDateIso: group.triggerDateIso,
      dueDateIso: group.dueDateIso,
      triggerAt: group.triggerAt,
      title,
      body,
      itemCount: sortedItems.length,
      totalAmountCents,
      items: sortedItems,
    });
  }

  planned.sort((a, b) => a.triggerAt.getTime() - b.triggerAt.getTime());

  return planned.slice(0, maxNotifications);
}
