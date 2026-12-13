import { EXPENSE_TYPE } from "@/domain/constants/expense";
import {
  buildNotificationSchedulePlan,
  MAX_SCHEDULED_NOTIFICATIONS,
  type PlannerFixedExpenseInput,
  type PlannerVariableExpenseInput,
} from "@/utils/notificationPlanner";

function makeFixedRule(
  overrides: Partial<PlannerFixedExpenseInput> = {},
): PlannerFixedExpenseInput {
  return {
    id: "fixed-1",
    serviceName: "Netflix",
    serviceIsCustom: false,
    planName: "Padrão",
    customTitle: null,
    amountCents: 5990,
    startDate: "2026-01-15",
    endDate: null,
    active: true,
    ...overrides,
  };
}

function makeVariableExpense(
  overrides: Partial<PlannerVariableExpenseInput> = {},
): PlannerVariableExpenseInput {
  return {
    id: "var-1",
    title: "Consulta médica",
    amountCents: 25000,
    expenseDate: "2026-02-10",
    type: EXPENSE_TYPE.VARIABLE,
    ...overrides,
  };
}

describe("notificationPlanner", () => {
  it("generates reminders for the next 2 months for active fixed expenses including day 31 clamped to February", () => {
    const fixedRule = makeFixedRule({
      id: "fixed-31",
      serviceName: "Netflix",
      amountCents: 5990,
      startDate: "2026-01-31",
    });

    const now = new Date(2026, 0, 20, 8, 0, 0, 0).getTime();

    const plan = buildNotificationSchedulePlan({
      fixedExpenses: [fixedRule],
      skips: [],
      variableExpenses: [],
      todayIsoDate: "2026-01-20",
      nowTimestamp: now,
      daysBefore: 1,
      reminderTime: "09:00",
      includeVariable: true,
      isPrivacyMode: false,
      horizonDays: 60,
    });

    expect(plan).toHaveLength(2);
    expect(plan[0]).toMatchObject({
      dueDateIso: "2026-01-31",
      triggerDateIso: "2026-01-30",
      title: "Netflix vence amanhã",
      body: "Valor previsto: R$ 59,90",
      itemCount: 1,
      totalAmountCents: 5990,
    });
    expect(plan[1]).toMatchObject({
      dueDateIso: "2026-02-28",
      triggerDateIso: "2026-02-27",
      title: "Netflix vence amanhã",
      body: "Valor previsto: R$ 59,90",
    });
  });

  it("ignores paused/ended fixed expenses and months present in fixed_expense_skips", () => {
    const activeWithSkip = makeFixedRule({
      id: "fixed-skip",
      serviceName: "Spotify",
      amountCents: 2190,
      startDate: "2026-01-10",
    });
    const pausedRule = makeFixedRule({
      id: "fixed-paused",
      serviceName: "Disney+",
      active: false,
      endDate: "2026-01-05",
      startDate: "2025-10-10",
    });
    const endedRule = makeFixedRule({
      id: "fixed-ended",
      serviceName: "HBO Max",
      active: true,
      startDate: "2025-10-10",
      endDate: "2026-02-01",
    });

    const now = new Date(2026, 1, 1, 7, 0, 0, 0).getTime();

    const plan = buildNotificationSchedulePlan({
      fixedExpenses: [activeWithSkip, pausedRule, endedRule],
      skips: [{ fixedExpenseId: "fixed-skip", billingMonth: "2026-02" }],
      variableExpenses: [],
      todayIsoDate: "2026-02-01",
      nowTimestamp: now,
      daysBefore: 3,
      reminderTime: "09:00",
      includeVariable: false,
      isPrivacyMode: false,
      horizonDays: 60,
    });

    // February is skipped for fixed-skip; only March should be planned.
    expect(plan).toHaveLength(1);
    expect(plan[0]).toMatchObject({
      dueDateIso: "2026-03-10",
      triggerDateIso: "2026-03-07",
      title: "Spotify vence em 3 dias",
      body: "Valor previsto: R$ 21,90",
    });
  });

  it("includes future variable expenses only when includeVariable is true", () => {
    const variableFuture = makeVariableExpense({
      id: "var-future",
      title: "Conta de luz",
      amountCents: 18500,
      expenseDate: "2026-03-15",
    });
    const variablePast = makeVariableExpense({
      id: "var-past",
      title: "Almoço passado",
      amountCents: 4500,
      expenseDate: "2026-03-01",
    });

    const now = new Date(2026, 2, 10, 8, 0, 0, 0).getTime();

    const withVariable = buildNotificationSchedulePlan({
      fixedExpenses: [],
      skips: [],
      variableExpenses: [variableFuture, variablePast],
      todayIsoDate: "2026-03-10",
      nowTimestamp: now,
      daysBefore: 0,
      reminderTime: "09:00",
      includeVariable: true,
      isPrivacyMode: false,
    });

    expect(withVariable).toHaveLength(1);
    expect(withVariable[0]).toMatchObject({
      dueDateIso: "2026-03-15",
      triggerDateIso: "2026-03-15",
      title: "Conta de luz vence hoje",
      body: "Valor previsto: R$ 185,00",
    });

    const withoutVariable = buildNotificationSchedulePlan({
      fixedExpenses: [],
      skips: [],
      variableExpenses: [variableFuture, variablePast],
      todayIsoDate: "2026-03-10",
      nowTimestamp: now,
      daysBefore: 0,
      reminderTime: "09:00",
      includeVariable: false,
      isPrivacyMode: false,
    });

    expect(withoutVariable).toHaveLength(0);
  });

  it("groups multiple expenses due on the same day into a single consolidated notification", () => {
    const now = new Date(2026, 4, 1, 8, 0, 0, 0).getTime();

    const plan = buildNotificationSchedulePlan({
      fixedExpenses: [
        makeFixedRule({
          id: "f1",
          serviceName: "Netflix",
          amountCents: 5990,
          startDate: "2026-01-10",
        }),
        makeFixedRule({
          id: "f2",
          serviceName: "Spotify",
          amountCents: 3500,
          startDate: "2026-02-10",
        }),
        makeFixedRule({
          id: "f3",
          serviceName: "Outro serviço",
          serviceIsCustom: true,
          customTitle: "Internet",
          amountCents: 2510,
          startDate: "2026-03-10",
        }),
      ],
      skips: [],
      variableExpenses: [],
      todayIsoDate: "2026-05-01",
      nowTimestamp: now,
      daysBefore: 1,
      reminderTime: "09:00",
      includeVariable: true,
      isPrivacyMode: false,
      horizonDays: 20,
    });

    expect(plan).toHaveLength(1);
    expect(plan[0]).toMatchObject({
      dueDateIso: "2026-05-10",
      triggerDateIso: "2026-05-09",
      title: "3 gastos vencem amanhã",
      body: "Netflix, Spotify e +1 — Total: R$ 120,00",
      itemCount: 3,
      totalAmountCents: 12000,
    });
  });

  it("omits currency values from notification body when privacy mode is enabled", () => {
    const now = new Date(2026, 4, 1, 8, 0, 0, 0).getTime();

    const singlePlan = buildNotificationSchedulePlan({
      fixedExpenses: [
        makeFixedRule({
          id: "f1",
          serviceName: "Netflix",
          amountCents: 5990,
          startDate: "2026-01-10",
        }),
      ],
      skips: [],
      variableExpenses: [],
      todayIsoDate: "2026-05-01",
      nowTimestamp: now,
      daysBefore: 1,
      reminderTime: "09:00",
      includeVariable: false,
      isPrivacyMode: true,
      horizonDays: 20,
    });

    expect(singlePlan[0].body).not.toContain("R$");
    expect(singlePlan[0].body).toBe("Abra o app para conferir os detalhes.");

    const multiPlan = buildNotificationSchedulePlan({
      fixedExpenses: [
        makeFixedRule({
          id: "f1",
          serviceName: "Netflix",
          amountCents: 5990,
          startDate: "2026-01-10",
        }),
        makeFixedRule({
          id: "f2",
          serviceName: "Spotify",
          amountCents: 3500,
          startDate: "2026-02-10",
        }),
        makeFixedRule({
          id: "f3",
          serviceName: "Amazon Prime",
          amountCents: 1990,
          startDate: "2026-03-10",
        }),
      ],
      skips: [],
      variableExpenses: [],
      todayIsoDate: "2026-05-01",
      nowTimestamp: now,
      daysBefore: 1,
      reminderTime: "09:00",
      includeVariable: false,
      isPrivacyMode: true,
      horizonDays: 20,
    });

    expect(multiPlan[0].body).not.toContain("R$");
    expect(multiPlan[0].body).toBe(
      "Netflix, Spotify e +1. Abra o app para conferir.",
    );
  });

  it("discards reminders in the past and caps scheduled notifications at 45", () => {
    const nowAlreadyPastNine = new Date(2026, 5, 1, 10, 0, 0, 0).getTime();

    const sameDayPast = buildNotificationSchedulePlan({
      fixedExpenses: [],
      skips: [],
      variableExpenses: [
        makeVariableExpense({
          id: "past-time",
          title: "Conta de hoje cedo",
          expenseDate: "2026-06-01",
        }),
      ],
      todayIsoDate: "2026-06-01",
      nowTimestamp: nowAlreadyPastNine,
      daysBefore: 0,
      reminderTime: "09:00",
      includeVariable: true,
      isPrivacyMode: false,
    });

    expect(sameDayPast).toHaveLength(0);

    // 55 distinct future days -> should be capped at MAX_SCHEDULED_NOTIFICATIONS (45)
    const manyVariables: PlannerVariableExpenseInput[] = Array.from(
      { length: 55 },
      (_, index) => {
        const dayOffset = index + 2;
        const month = dayOffset <= 30 ? "06" : "07";
        const day = String(dayOffset <= 30 ? dayOffset : dayOffset - 30).padStart(
          2,
          "0",
        );
        return makeVariableExpense({
          id: `v-${index}`,
          title: `Gasto ${index + 1}`,
          expenseDate: `2026-${month}-${day}`,
        });
      },
    );

    const cappedPlan = buildNotificationSchedulePlan({
      fixedExpenses: [],
      skips: [],
      variableExpenses: manyVariables,
      todayIsoDate: "2026-06-01",
      nowTimestamp: nowAlreadyPastNine,
      daysBefore: 0,
      reminderTime: "09:00",
      includeVariable: true,
      isPrivacyMode: false,
      horizonDays: 60,
    });

    expect(cappedPlan).toHaveLength(MAX_SCHEDULED_NOTIFICATIONS);
    expect(cappedPlan).toHaveLength(45);
  });
});
