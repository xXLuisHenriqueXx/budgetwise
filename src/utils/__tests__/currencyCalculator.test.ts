import { ValidationError } from "@/services/errors";
import {
  divideCentsByTwo,
  evaluateCurrencyExpressionToCents,
} from "@/utils/currencyCalculator";

describe("currencyCalculator utils", () => {
  describe("evaluateCurrencyExpressionToCents", () => {
    it("evaluates pt-BR addition and subtraction strictly in integer cents", () => {
      expect(evaluateCurrencyExpressionToCents("18,50 + 12,00")).toBe(3050);
      expect(evaluateCurrencyExpressionToCents("100,00 - 15,50")).toBe(8450);
      expect(evaluateCurrencyExpressionToCents("19,99 + 0,01")).toBe(2000);
      expect(evaluateCurrencyExpressionToCents("0,10 + 0,20")).toBe(30);
      expect(
        evaluateCurrencyExpressionToCents("R$ 50,00 + 25,50 - 10,25"),
      ).toBe(6525);
      expect(evaluateCurrencyExpressionToCents("1.000,00 - 250")).toBe(75000);
    });

    it("rejects empty, malformed, or non-positive expressions with ValidationError", () => {
      expect(() => evaluateCurrencyExpressionToCents("")).toThrow(
        ValidationError,
      );
      expect(() => evaluateCurrencyExpressionToCents("10,00 +")).toThrow(
        ValidationError,
      );
      expect(() => evaluateCurrencyExpressionToCents("+ 10,00")).toThrow(
        ValidationError,
      );
      expect(() => evaluateCurrencyExpressionToCents("10,00 ++ 5,00")).toThrow(
        ValidationError,
      );
      expect(() => evaluateCurrencyExpressionToCents("10,00 * 2")).toThrow(
        ValidationError,
      );
      expect(() => evaluateCurrencyExpressionToCents("10,00 - 10,00")).toThrow(
        ValidationError,
      );
      expect(() => evaluateCurrencyExpressionToCents("10,00 - 25,00")).toThrow(
        ValidationError,
      );
    });
  });

  describe("divideCentsByTwo", () => {
    it("divides integer cents by 2 rounding to nearest integer cent", () => {
      expect(divideCentsByTwo(2000)).toBe(1000);
      expect(divideCentsByTwo(1999)).toBe(1000);
      expect(divideCentsByTwo(1)).toBe(1);
      expect(divideCentsByTwo(105)).toBe(53);
    });

    it("rejects zero, negative, or non-integer values", () => {
      expect(() => divideCentsByTwo(0)).toThrow(ValidationError);
      expect(() => divideCentsByTwo(-100)).toThrow(ValidationError);
      expect(() => divideCentsByTwo(19.99)).toThrow(ValidationError);
    });
  });
});
