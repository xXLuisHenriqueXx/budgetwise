import {
  buildOccurrenceDateForMonth,
  formatDisplayDate,
  formatMonthLabel,
  getCurrentYearMonth,
  getMonthDateRange,
  getNextYearMonth,
  getPreviousYearMonth,
  getTodayIsoDate,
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
});
