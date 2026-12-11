import {
  mapCategoryRow,
  mapExpenseRow,
  mapExpenseWithCategoryRow,
  mapFixedExpenseRow,
  mapFixedExpenseWithDetailsRow,
  mapPlanRow,
  mapServiceRow,
} from "@/database/repositories/mappers";

describe("database row mappers", () => {
  it("maps CategoryRow from snake_case to camelCase", () => {
    expect(
      mapCategoryRow({
        id: "cat_lazer",
        name: "Lazer",
        type: "VARIABLE",
        created_at: "2026-08-01T00:00:00.000Z",
      }),
    ).toEqual({
      id: "cat_lazer",
      name: "Lazer",
      type: "VARIABLE",
      createdAt: "2026-08-01T00:00:00.000Z",
    });
  });

  it("maps ServiceRow converting integer is_custom to boolean", () => {
    expect(
      mapServiceRow({
        id: "srv_custom",
        name: "Outro serviço",
        category_id: "cat_assinaturas",
        is_custom: 1,
        created_at: "2026-08-01T00:00:00.000Z",
      }),
    ).toEqual({
      id: "srv_custom",
      name: "Outro serviço",
      categoryId: "cat_assinaturas",
      isCustom: true,
      createdAt: "2026-08-01T00:00:00.000Z",
    });

    expect(
      mapServiceRow({
        id: "srv_netflix",
        name: "Netflix",
        category_id: "cat_streaming",
        is_custom: 0,
        created_at: "2026-08-01T00:00:00.000Z",
      }).isCustom,
    ).toBe(false);
  });

  it("maps PlanRow preserving integer defaultAmountCents", () => {
    expect(
      mapPlanRow({
        id: "pln_netflix_premium",
        service_id: "srv_netflix",
        name: "Premium",
        default_amount_cents: 5990,
        created_at: "2026-08-01T00:00:00.000Z",
      }),
    ).toEqual({
      id: "pln_netflix_premium",
      serviceId: "srv_netflix",
      name: "Premium",
      defaultAmountCents: 5990,
      createdAt: "2026-08-01T00:00:00.000Z",
    });
  });

  it("maps FixedExpenseRow and FixedExpenseWithDetailsRow converting integer flags", () => {
    const baseRow = {
      id: "fe_1",
      service_id: "srv_netflix",
      plan_id: "pln_netflix_premium",
      custom_title: null,
      amount_cents: 5990,
      category_id: "cat_streaming",
      start_date: "2026-08-01",
      end_date: null,
      active: 1,
      created_at: "2026-08-01T10:00:00.000Z",
      updated_at: "2026-08-01T10:00:00.000Z",
    };

    expect(mapFixedExpenseRow(baseRow)).toEqual({
      id: "fe_1",
      serviceId: "srv_netflix",
      planId: "pln_netflix_premium",
      customTitle: null,
      amountCents: 5990,
      categoryId: "cat_streaming",
      startDate: "2026-08-01",
      endDate: null,
      active: true,
      createdAt: "2026-08-01T10:00:00.000Z",
      updatedAt: "2026-08-01T10:00:00.000Z",
    });

    expect(
      mapFixedExpenseWithDetailsRow({
        ...baseRow,
        active: 0,
        end_date: "2026-09-30",
        service_name: "Netflix",
        service_is_custom: 0,
        plan_name: "Premium",
        category_name: "Streaming",
        category_type: "SYSTEM",
      }),
    ).toEqual({
      id: "fe_1",
      serviceId: "srv_netflix",
      planId: "pln_netflix_premium",
      customTitle: null,
      amountCents: 5990,
      categoryId: "cat_streaming",
      startDate: "2026-08-01",
      endDate: "2026-09-30",
      active: false,
      createdAt: "2026-08-01T10:00:00.000Z",
      updatedAt: "2026-08-01T10:00:00.000Z",
      serviceName: "Netflix",
      serviceIsCustom: false,
      planName: "Premium",
      categoryName: "Streaming",
      categoryType: "SYSTEM",
    });
  });

  it("maps ExpenseRow and ExpenseWithCategoryRow", () => {
    const baseRow = {
      id: "exp_1",
      type: "FIXED" as const,
      title: "Netflix - Premium",
      amount_cents: 5990,
      category_id: "cat_streaming",
      expense_date: "2026-08-01",
      billing_month: "2026-08",
      fixed_expense_id: "fe_1",
      notes: "Plano compartilhado",
      created_at: "2026-08-01T10:00:00.000Z",
      updated_at: "2026-08-01T10:00:00.000Z",
    };

    expect(mapExpenseRow(baseRow)).toEqual({
      id: "exp_1",
      type: "FIXED",
      title: "Netflix - Premium",
      amountCents: 5990,
      categoryId: "cat_streaming",
      expenseDate: "2026-08-01",
      billingMonth: "2026-08",
      fixedExpenseId: "fe_1",
      notes: "Plano compartilhado",
      createdAt: "2026-08-01T10:00:00.000Z",
      updatedAt: "2026-08-01T10:00:00.000Z",
    });

    expect(
      mapExpenseWithCategoryRow({
        ...baseRow,
        category_name: "Streaming",
        category_type: "SYSTEM",
      }),
    ).toEqual({
      id: "exp_1",
      type: "FIXED",
      title: "Netflix - Premium",
      amountCents: 5990,
      categoryId: "cat_streaming",
      expenseDate: "2026-08-01",
      billingMonth: "2026-08",
      fixedExpenseId: "fe_1",
      notes: "Plano compartilhado",
      createdAt: "2026-08-01T10:00:00.000Z",
      updatedAt: "2026-08-01T10:00:00.000Z",
      categoryName: "Streaming",
      categoryType: "SYSTEM",
    });
  });
});
