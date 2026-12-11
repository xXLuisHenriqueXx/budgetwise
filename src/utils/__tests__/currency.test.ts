import {
  formatCentsToInput,
  formatCurrency,
  parseCurrencyInputToCents,
} from "@/utils/currency";

describe("currency utils", () => {
  describe("formatCurrency", () => {
    it("formats positive integer cents in pt-BR BRL format", () => {
      expect(formatCurrency(0)).toBe("R$ 0,00");
      expect(formatCurrency(1)).toBe("R$ 0,01");
      expect(formatCurrency(50)).toBe("R$ 0,50");
      expect(formatCurrency(1999)).toBe("R$ 19,99");
      expect(formatCurrency(1999 + 1)).toBe("R$ 20,00");
      expect(formatCurrency(123456)).toBe("R$ 1.234,56");
    });

    it("formats large monetary values accurately without float drift", () => {
      expect(formatCurrency(100000000)).toBe("R$ 1.000.000,00");
      expect(formatCurrency(12345678901)).toBe("R$ 123.456.789,01");
    });

    it("formats negative cent values with leading minus sign", () => {
      expect(formatCurrency(-1999)).toBe("-R$ 19,99");
      expect(formatCurrency(-123456)).toBe("-R$ 1.234,56");
    });

    it("returns R$ 0,00 for non-finite numbers", () => {
      expect(formatCurrency(Number.NaN)).toBe("R$ 0,00");
      expect(formatCurrency(Number.POSITIVE_INFINITY)).toBe("R$ 0,00");
    });
  });

  describe("parseCurrencyInputToCents", () => {
    it("parses Brazilian currency strings with comma decimals and thousand dots", () => {
      expect(parseCurrencyInputToCents("183,50")).toBe(18350);
      expect(parseCurrencyInputToCents("R$ 1.250,90")).toBe(125090);
      expect(parseCurrencyInputToCents("R$ 19,99")).toBe(1999);
      expect(parseCurrencyInputToCents("0,01")).toBe(1);
      expect(parseCurrencyInputToCents("0,5")).toBe(50);
      expect(parseCurrencyInputToCents("1.000.000,99")).toBe(100000099);
    });

    it("parses dot-decimal and whole integer inputs without floating-point errors", () => {
      expect(parseCurrencyInputToCents("59.90")).toBe(5990);
      expect(parseCurrencyInputToCents("19.99")).toBe(1999);
      expect(parseCurrencyInputToCents("100")).toBe(10000);
      expect(parseCurrencyInputToCents("1.000")).toBe(100000);
      expect(parseCurrencyInputToCents("1,250.90")).toBe(125090);
    });

    it("preserves exact integer addition for classic floating-point edge cases", () => {
      const a = parseCurrencyInputToCents("19,99");
      const b = parseCurrencyInputToCents("0,01");
      expect(a + b).toBe(2000);
      expect(
        parseCurrencyInputToCents("0,10") + parseCurrencyInputToCents("0,20"),
      ).toBe(30);
    });

    it("returns 0 for empty or invalid strings", () => {
      expect(parseCurrencyInputToCents("")).toBe(0);
      expect(parseCurrencyInputToCents("   ")).toBe(0);
      expect(parseCurrencyInputToCents("abc")).toBe(0);
      expect(parseCurrencyInputToCents("R$ ")).toBe(0);
      expect(parseCurrencyInputToCents("-10,00")).toBe(0);
      expect(parseCurrencyInputToCents("12a34")).toBe(0);
      expect(parseCurrencyInputToCents("10,20,30")).toBe(0);
      expect(parseCurrencyInputToCents("10,123")).toBe(0);
      expect(parseCurrencyInputToCents("10,")).toBe(0);
    });
  });

  describe("formatCentsToInput", () => {
    it("formats integer cents for editable numeric fields", () => {
      expect(formatCentsToInput(0)).toBe("0,00");
      expect(formatCentsToInput(5)).toBe("0,05");
      expect(formatCentsToInput(5990)).toBe("59,90");
      expect(formatCentsToInput(1999 + 1)).toBe("20,00");
      expect(formatCentsToInput(123456)).toBe("1234,56");
    });

    it("returns 0,00 for non-finite values", () => {
      expect(formatCentsToInput(Number.NaN)).toBe("0,00");
    });
  });
});
