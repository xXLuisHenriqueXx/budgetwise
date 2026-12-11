import {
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
});
