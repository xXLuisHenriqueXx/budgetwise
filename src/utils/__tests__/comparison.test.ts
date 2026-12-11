import {
  formatMonthlyComparison,
  formatPreviousMonthReference,
} from "@/utils/comparison";

describe("monthly comparison formatter", () => {
  describe("formatPreviousMonthReference", () => {
    it("uses lowercase full Portuguese month name within the same year", () => {
      expect(formatPreviousMonthReference("2026-08")).toBe("julho");
      expect(formatPreviousMonthReference("2026-04")).toBe("março");
      expect(formatPreviousMonthReference("2026-12")).toBe("novembro");
    });

    it("uses abbreviated month and year across year rollover", () => {
      expect(formatPreviousMonthReference("2026-01")).toBe("dez/2025");
    });
  });

  describe("formatMonthlyComparison", () => {
    it("returns null when both current and previous month totals are 0", () => {
      expect(
        formatMonthlyComparison({
          yearMonth: "2026-08",
          totalCents: 0,
          previousMonthTotalCents: 0,
          variationPercentage: null,
        }),
      ).toBeNull();
    });

    it("returns neutral message when previous month is 0 and current month is positive", () => {
      expect(
        formatMonthlyComparison({
          yearMonth: "2026-08",
          totalCents: 15000,
          previousMonthTotalCents: 0,
          variationPercentage: null,
        }),
      ).toEqual({
        trend: "no-baseline",
        text: "Sem gastos em julho",
        previousMonthLabel: "julho",
      });

      expect(
        formatMonthlyComparison({
          yearMonth: "2026-01",
          totalCents: 15000,
          previousMonthTotalCents: 0,
          variationPercentage: null,
        }),
      ).toEqual({
        trend: "no-baseline",
        text: "Sem gastos em dez/2025",
        previousMonthLabel: "dez/2025",
      });
    });

    it("formats positive increase, negative decrease, year rollover, and equal value", () => {
      expect(
        formatMonthlyComparison({
          yearMonth: "2026-08",
          totalCents: 10800,
          previousMonthTotalCents: 10000,
          variationPercentage: 8,
        }),
      ).toEqual({
        trend: "up",
        text: "+8% em relação a julho",
        previousMonthLabel: "julho",
      });

      expect(
        formatMonthlyComparison({
          yearMonth: "2026-01",
          totalCents: 8800,
          previousMonthTotalCents: 10000,
          variationPercentage: -12,
        }),
      ).toEqual({
        trend: "down",
        text: "-12% em relação a dez/2025",
        previousMonthLabel: "dez/2025",
      });

      expect(
        formatMonthlyComparison({
          yearMonth: "2026-08",
          totalCents: 10000,
          previousMonthTotalCents: 10000,
          variationPercentage: 0,
        }),
      ).toEqual({
        trend: "equal",
        text: "Mesmo valor que julho",
        previousMonthLabel: "julho",
      });
    });
  });
});
