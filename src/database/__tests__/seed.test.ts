import { CATEGORY_TYPE } from "@/domain/constants/expense";
import {
  SEED_CATEGORIES,
  SEED_PLANS,
  SEED_SERVICES,
  seedDatabase,
} from "@/database/seed";
import type { DatabaseConnection, DatabaseExecutor } from "@/database/types";

describe("database seed", () => {
  it("defines the exact 8 initial categories, 10 streaming services plus 1 custom service, and integer-cent plans", () => {
    expect(SEED_CATEGORIES).toHaveLength(8);
    expect(
      SEED_CATEGORIES.filter((c) => c.type === CATEGORY_TYPE.VARIABLE),
    ).toHaveLength(6);
    expect(
      SEED_CATEGORIES.filter((c) => c.type === CATEGORY_TYPE.SYSTEM),
    ).toHaveLength(2);

    expect(SEED_SERVICES).toHaveLength(11);
    const customServices = SEED_SERVICES.filter((s) => s.isCustom);
    expect(customServices).toHaveLength(1);

    const catalogServiceIds = new Set(
      SEED_SERVICES.filter((s) => !s.isCustom).map((s) => s.id),
    );
    expect(catalogServiceIds.size).toBe(10);

    for (const serviceId of catalogServiceIds) {
      const plansForService = SEED_PLANS.filter(
        (p) => p.serviceId === serviceId,
      );
      expect(plansForService.length).toBeGreaterThanOrEqual(1);
    }

    for (const plan of SEED_PLANS) {
      expect(Number.isInteger(plan.defaultAmountCents)).toBe(true);
      expect(plan.defaultAmountCents).toBeGreaterThan(0);
    }
  });

  it("executes all inserts idempotently via INSERT OR IGNORE inside a single transaction", async () => {
    const runCalls: { sql: string; params: unknown[] }[] = [];

    const tx = {
      execAsync: jest.fn(),
      runAsync: jest.fn(async (sql: string, params: unknown[]) => {
        runCalls.push({ sql, params });
        return { changes: 1, lastInsertRowId: 1 };
      }),
      getFirstAsync: jest.fn(),
      getAllAsync: jest.fn(),
    } as unknown as DatabaseExecutor;

    const db = {
      withExclusiveTransactionAsync: jest.fn(async (task) => {
        await task(tx);
      }),
      withTransactionAsync: jest.fn(async (task) => {
        await task();
      }),
    } as unknown as DatabaseConnection;

    await seedDatabase(db);

    expect(db.withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
    expect(runCalls).toHaveLength(
      SEED_CATEGORIES.length + SEED_SERVICES.length + SEED_PLANS.length,
    );
    for (const call of runCalls) {
      expect(call.sql).toContain("INSERT OR IGNORE INTO");
    }
  });
});
