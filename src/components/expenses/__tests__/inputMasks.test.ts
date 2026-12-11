import {
  applyDateMask,
  digitsToAmountCents,
  displayDateToIsoDate,
  formatCurrencyMask,
  isoDateToDisplayDate,
} from "@/components/expenses/inputMasks";

describe("expense input masks", () => {
  describe("digitsToAmountCents and formatCurrencyMask", () => {
    it("converts typed digits directly to integer cents without floating-point arithmetic", () => {
      expect(digitsToAmountCents("")).toBe(0);
      expect(digitsToAmountCents("0")).toBe(0);
      expect(digitsToAmountCents("1")).toBe(1);
      expect(digitsToAmountCents("1999")).toBe(1999);
      expect(digitsToAmountCents("R$ 1.250,90")).toBe(125090);
      expect(digitsToAmountCents("abc")).toBe(0);
    });

    it("caps excessively long digit sequences to preserve safe integer precision", () => {
      const capped = digitsToAmountCents("999999999999999999");
      expect(Number.isSafeInteger(capped)).toBe(true);
      expect(capped).toBe(99999999999);
    });

    it("formats amountCents into R$ mask string or empty string for zero", () => {
      expect(formatCurrencyMask(0)).toBe("");
      expect(formatCurrencyMask(-100)).toBe("");
      expect(formatCurrencyMask(1)).toBe("R$ 0,01");
      expect(formatCurrencyMask(1999)).toBe("R$ 19,99");
      expect(formatCurrencyMask(125090)).toBe("R$ 1.250,90");
    });
  });

  describe("date mask helpers", () => {
    it("inserts slashes progressively as DD/MM/YYYY", () => {
      expect(applyDateMask("")).toBe("");
      expect(applyDateMask("31")).toBe("31");
      expect(applyDateMask("310")).toBe("31/0");
      expect(applyDateMask("3108")).toBe("31/08");
      expect(applyDateMask("31082026")).toBe("31/08/2026");
      expect(applyDateMask("31/08/202699")).toBe("31/08/2026");
    });

    it("converts valid DD/MM/YYYY to YYYY-MM-DD and rejects invalid calendar dates", () => {
      expect(displayDateToIsoDate("31/08/2026")).toBe("2026-08-31");
      expect(displayDateToIsoDate("29/02/2024")).toBe("2024-02-29");
      expect(displayDateToIsoDate("29/02/2026")).toBeNull();
      expect(displayDateToIsoDate("30/02/2026")).toBeNull();
      expect(displayDateToIsoDate("31/04/2026")).toBeNull();
      expect(displayDateToIsoDate("31/08")).toBeNull();
    });

    it("converts valid ISO dates back to DD/MM/YYYY", () => {
      expect(isoDateToDisplayDate("2026-08-31")).toBe("31/08/2026");
      expect(isoDateToDisplayDate("invalid")).toBe("");
    });
  });
});
