import { CATEGORY_TYPE, EXPENSE_TYPE } from "@/domain/constants/expense";
import type { ExpenseWithCategory } from "@/domain/entities";
import {
  buildOccurrenceDateForMonth,
  formatDisplayDate,
  formatExpenseSectionDate,
  formatMonthLabel,
  getCurrentYearMonth,
  getMonthDateRange,
  getNextYearMonth,
  getPreviousYearMonth,
  getSubPeriodRangeWithinMonth,
  getTodayIsoDate,
  groupExpensesByDate,
  isValidIsoDate,
} from "@/utils/dates";

describe("dates utils", () => {
  describe("getCurrentYearMonth and getTodayIsoDate", () => {
    it("formats local referenceDate into YYYY-MM and YYYY-MM-DD", () => {
      const ref = new Date(2026, 7, 5, 23, 59, 59); // 2026-08-05 local time
      expect(getCurrentYearMonth(ref)).toBe("2026-08");
      expect(getTodayIsoDate(ref)).toBe("2026-08-05");
    });

    it("pads single-digit month and day with leading zeros", () => {
      const ref = new Date(2026, 0, 1, 0, 0, 0); // 2026-01-01 local time
      expect(getCurrentYearMonth(ref)).toBe("2026-01");
      expect(getTodayIsoDate(ref)).toBe("2026-01-01");
    });
  });

  describe("getPreviousYearMonth and getNextYearMonth", () => {
    it("navigates across months within the same year", () => {
      expect(getPreviousYearMonth("2026-08")).toBe("2026-07");
      expect(getNextYearMonth("2026-08")).toBe("2026-09");
    });

    it("handles year rollover on January and December", () => {
      expect(getPreviousYearMonth("2026-01")).toBe("2025-12");
      expect(getNextYearMonth("2026-12")).toBe("2027-01");
    });

    it("throws RangeError on invalid yearMonth strings", () => {
      expect(() => getPreviousYearMonth("2026-13")).toThrow(RangeError);
      expect(() => getNextYearMonth("2026-00")).toThrow(RangeError);
      expect(() => getNextYearMonth("2026-8")).toThrow(RangeError);
    });
  });

  describe("getMonthDateRange", () => {
    it("returns closed-open date range for SQLite index queries", () => {
      expect(getMonthDateRange("2026-08")).toEqual({
        startDate: "2026-08-01",
        endDateExclusive: "2026-09-01",
      });
    });

    it("handles December rollover into next year January", () => {
      expect(getMonthDateRange("2026-12")).toEqual({
        startDate: "2026-12-01",
        endDateExclusive: "2027-01-01",
      });
    });
  });

  describe("formatMonthLabel", () => {
    it("formats YYYY-MM as Portuguese month name with year", () => {
      expect(formatMonthLabel("2026-01")).toBe("Janeiro de 2026");
      expect(formatMonthLabel("2026-03")).toBe("Março de 2026");
      expect(formatMonthLabel("2026-08")).toBe("Agosto de 2026");
      expect(formatMonthLabel("2026-12")).toBe("Dezembro de 2026");
    });
  });

  describe("formatDisplayDate", () => {
    it("formats valid ISO date into DD/MM/YYYY", () => {
      expect(formatDisplayDate("2026-08-31")).toBe("31/08/2026");
      expect(formatDisplayDate("2026-01-05")).toBe("05/01/2026");
    });

    it("throws RangeError for invalid ISO dates", () => {
      expect(() => formatDisplayDate("2026-02-30")).toThrow(RangeError);
    });
  });

  describe("isValidIsoDate", () => {
    it("accepts valid calendar dates including leap-year February 29", () => {
      expect(isValidIsoDate("2026-08-31")).toBe(true);
      expect(isValidIsoDate("2024-02-29")).toBe(true);
      expect(isValidIsoDate("2000-02-29")).toBe(true);
      expect(isValidIsoDate("2026-04-30")).toBe(true);
    });

    it("rejects non-existent calendar dates and malformed strings", () => {
      expect(isValidIsoDate("2026-02-29")).toBe(false);
      expect(isValidIsoDate("1900-02-29")).toBe(false);
      expect(isValidIsoDate("2026-02-30")).toBe(false);
      expect(isValidIsoDate("2026-04-31")).toBe(false);
      expect(isValidIsoDate("2026-13-01")).toBe(false);
      expect(isValidIsoDate("2026-00-10")).toBe(false);
      expect(isValidIsoDate("2026-08-00")).toBe(false);
      expect(isValidIsoDate("2026-8-1")).toBe(false);
      expect(isValidIsoDate("31/08/2026")).toBe(false);
      expect(isValidIsoDate("")).toBe(false);
    });
  });

  describe("buildOccurrenceDateForMonth", () => {
    it("keeps original day when valid in target month", () => {
      expect(buildOccurrenceDateForMonth("2026-01-15", "2026-08")).toBe(
        "2026-08-15",
      );
      expect(buildOccurrenceDateForMonth("2026-01-31", "2026-03")).toBe(
        "2026-03-31",
      );
    });

    it("clamps day 31 to day 30 in 30-day months", () => {
      expect(buildOccurrenceDateForMonth("2026-01-31", "2026-04")).toBe(
        "2026-04-30",
      );
      expect(buildOccurrenceDateForMonth("2026-01-31", "2026-06")).toBe(
        "2026-06-30",
      );
      expect(buildOccurrenceDateForMonth("2026-01-31", "2026-09")).toBe(
        "2026-09-30",
      );
      expect(buildOccurrenceDateForMonth("2026-01-31", "2026-11")).toBe(
        "2026-11-30",
      );
    });

    it("clamps day 31 to February 28 in common years and February 29 in leap years", () => {
      expect(buildOccurrenceDateForMonth("2026-01-31", "2026-02")).toBe(
        "2026-02-28",
      );
      expect(buildOccurrenceDateForMonth("2024-01-31", "2024-02")).toBe(
        "2024-02-29",
      );
      expect(buildOccurrenceDateForMonth("2024-01-30", "2024-02")).toBe(
        "2024-02-29",
      );
    });

    it("throws RangeError if startDate or yearMonth is invalid", () => {
      expect(() => buildOccurrenceDateForMonth("2026-02-30", "2026-03")).toThrow(
        RangeError,
      );
      expect(() => buildOccurrenceDateForMonth("2026-01-15", "2026-13")).toThrow(
        RangeError,
      );
    });
  });

  describe("formatExpenseSectionDate", () => {
    it("formats Hoje, Ontem (including month/year rollover), DD/MM and DD/MM/YYYY", () => {
      expect(formatExpenseSectionDate("2026-08-15", "2026-08-15")).toBe("Hoje");
      expect(formatExpenseSectionDate("2026-08-14", "2026-08-15")).toBe(
        "Ontem",
      );
      expect(formatExpenseSectionDate("2025-12-31", "2026-01-01")).toBe(
        "Ontem",
      );
      expect(formatExpenseSectionDate("2026-08-08", "2026-08-15")).toBe(
        "08/08",
      );
      expect(formatExpenseSectionDate("2025-12-20", "2026-01-05")).toBe(
        "20/12/2025",
      );
    });
  });

  describe("getSubPeriodRangeWithinMonth", () => {
    it("clamps TODAY and LAST_7_DAYS strictly within the selected month", () => {
      expect(
        getSubPeriodRangeWithinMonth("2026-08", "FULL_MONTH", "2026-08-03"),
      ).toEqual({
        startDate: "2026-08-01",
        endDateExclusive: "2026-09-01",
      });

      expect(
        getSubPeriodRangeWithinMonth("2026-08", "TODAY", "2026-08-03"),
      ).toEqual({
        startDate: "2026-08-03",
        endDateExclusive: "2026-08-04",
      });

      // On day 3 of August, LAST_7_DAYS must NOT leak back into July
      expect(
        getSubPeriodRangeWithinMonth("2026-08", "LAST_7_DAYS", "2026-08-03"),
      ).toEqual({
        startDate: "2026-08-01",
        endDateExclusive: "2026-08-04",
      });

      expect(
        getSubPeriodRangeWithinMonth("2026-08", "LAST_7_DAYS", "2026-08-20"),
      ).toEqual({
        startDate: "2026-08-14",
        endDateExclusive: "2026-08-21",
      });
    });
  });

  describe("groupExpensesByDate", () => {
    it("groups expenses by date preserving order and summing integer subtotals", () => {
      const makeExpense = (
        id: string,
        expenseDate: string,
        amountCents: number,
      ): ExpenseWithCategory => ({
        id,
        type: EXPENSE_TYPE.VARIABLE,
        title: `Gasto ${id}`,
        amountCents,
        categoryId: "cat_lazer",
        categoryName: "Lazer",
        categoryType: CATEGORY_TYPE.VARIABLE,
        expenseDate,
        billingMonth: null,
        fixedExpenseId: null,
        notes: null,
        createdAt: `${expenseDate}T10:00:00.000Z`,
        updatedAt: `${expenseDate}T10:00:00.000Z`,
      });

      const sections = groupExpensesByDate(
        [
          makeExpense("1", "2026-08-15", 1999),
          makeExpense("2", "2026-08-15", 1),
          makeExpense("3", "2026-08-14", 4500),
        ],
        "2026-08-15",
      );

      expect(sections).toHaveLength(2);
      expect(sections[0]).toMatchObject({
        date: "2026-08-15",
        title: "Hoje",
        subtotalCents: 2000,
      });
      expect(sections[0].data).toHaveLength(2);
      expect(sections[1]).toMatchObject({
        date: "2026-08-14",
        title: "Ontem",
        subtotalCents: 4500,
      });
    });
  });
});
