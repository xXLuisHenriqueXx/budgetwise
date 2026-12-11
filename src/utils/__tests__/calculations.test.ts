import {
  calculateBudgetProgress,
  calculateDailyAverageCents,
  calculatePercentage,
  calculateVariationPercentage,
} from "@/utils/calculations";

describe("calculations utils", () => {
  describe("calculatePercentage", () => {
    it("calculates rounded integer percentages from integer cents", () => {
      expect(calculatePercentage(2500, 10000)).toBe(25);
      expect(calculatePercentage(10000, 10000)).toBe(100);
      expect(calculatePercentage(1, 3)).toBe(33);
      expect(calculatePercentage(2, 3)).toBe(67);
    });

    it("returns 0 when total or part is zero, negative, or non-finite", () => {
      expect(calculatePercentage(1000, 0)).toBe(0);
      expect(calculatePercentage(1000, -500)).toBe(0);
      expect(calculatePercentage(0, 1000)).toBe(0);
      expect(calculatePercentage(-100, 1000)).toBe(0);
      expect(calculatePercentage(Number.NaN, 1000)).toBe(0);
      expect(calculatePercentage(1000, Number.POSITIVE_INFINITY)).toBe(0);
    });
  });

  describe("calculateVariationPercentage", () => {
    it("returns null when previous month total is zero, negative, or non-finite", () => {
      expect(calculateVariationPercentage(10000, 0)).toBeNull();
      expect(calculateVariationPercentage(0, 0)).toBeNull();
      expect(calculateVariationPercentage(10000, -100)).toBeNull();
      expect(calculateVariationPercentage(Number.NaN, 10000)).toBeNull();
      expect(calculateVariationPercentage(10000, Number.NaN)).toBeNull();
    });

    it("calculates positive, negative, and zero percentage variation", () => {
      expect(calculateVariationPercentage(15000, 10000)).toBe(50);
      expect(calculateVariationPercentage(7500, 10000)).toBe(-25);
      expect(calculateVariationPercentage(10000, 10000)).toBe(0);
      expect(calculateVariationPercentage(0, 10000)).toBe(-100);
      expect(calculateVariationPercentage(11000, 30000)).toBe(-63);
    });
  });

  describe("calculateDailyAverageCents", () => {
    it("divides by current day of month for the active month", () => {
      expect(calculateDailyAverageCents(10000, "2026-08", "2026-08-10")).toBe(
        1000,
      );
      expect(calculateDailyAverageCents(3500, "2026-08", "2026-08-01")).toBe(
        3500,
      );
    });

    it("divides by total days in month for past months including leap February", () => {
      expect(calculateDailyAverageCents(31000, "2026-07", "2026-08-10")).toBe(
        1000,
      );
      expect(calculateDailyAverageCents(29000, "2024-02", "2026-08-10")).toBe(
        1000,
      );
      expect(calculateDailyAverageCents(28000, "2026-02", "2026-08-10")).toBe(
        1000,
      );
    });

    it("returns null for future months", () => {
      expect(
        calculateDailyAverageCents(5000, "2026-09", "2026-08-10"),
      ).toBeNull();
    });
  });

  describe("calculateBudgetProgress", () => {
    it("computes remaining, exact, and exceeded budget progress in integer cents", () => {
      expect(calculateBudgetProgress(72000, 100000)).toEqual({
        percentage: 72,
        remainingCents: 28000,
        exceededCents: 0,
        isExceeded: false,
      });

      expect(calculateBudgetProgress(100000, 100000)).toEqual({
        percentage: 100,
        remainingCents: 0,
        exceededCents: 0,
        isExceeded: false,
      });

      expect(calculateBudgetProgress(112000, 100000)).toEqual({
        percentage: 112,
        remainingCents: 0,
        exceededCents: 12000,
        isExceeded: true,
      });
    });
  });
});
