import type {
  IsoDateString,
  MonthDateRange,
  YearMonth,
} from "@/domain/types";

const MONTH_NAMES_PT_BR = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const YEAR_MONTH_REGEX = /^(\d{4})-(\d{2})$/;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function getDaysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

function parseYearMonth(yearMonth: YearMonth): { year: number; month: number } {
  const match = YEAR_MONTH_REGEX.exec(yearMonth);
  if (!match) {
    throw new RangeError(`Invalid YearMonth format: "${yearMonth}"`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);

  if (month < 1 || month > 12) {
    throw new RangeError(`Invalid month in YearMonth: "${yearMonth}"`);
  }

  return { year, month };
}

function parseIsoDate(isoDate: IsoDateString): {
  year: number;
  month: number;
  day: number;
} {
  const match = ISO_DATE_REGEX.exec(isoDate);
  if (!match) {
    throw new RangeError(`Invalid ISO date format: "${isoDate}"`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12) {
    throw new RangeError(`Invalid month in ISO date: "${isoDate}"`);
  }

  const maxDay = getDaysInMonth(year, month);
  if (day < 1 || day > maxDay) {
    throw new RangeError(`Invalid day in ISO date: "${isoDate}"`);
  }

  return { year, month, day };
}

/**
 * Retorna o mês/ano atual (ou da data de referência) no formato YYYY-MM.
 */
export function getCurrentYearMonth(referenceDate: Date = new Date()): YearMonth {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth() + 1;
  return `${year}-${pad2(month)}`;
}

/**
 * Retorna a data atual (ou da data de referência) no formato YYYY-MM-DD.
 */
export function getTodayIsoDate(referenceDate: Date = new Date()): IsoDateString {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth() + 1;
  const day = referenceDate.getDate();
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Retorna o mês anterior no formato YYYY-MM, tratando virada de ano (2026-01 -> 2025-12).
 */
export function getPreviousYearMonth(yearMonth: YearMonth): YearMonth {
  const { year, month } = parseYearMonth(yearMonth);
  if (month === 1) {
    return `${year - 1}-12`;
  }
  return `${year}-${pad2(month - 1)}`;
}

/**
 * Retorna o próximo mês no formato YYYY-MM, tratando virada de ano (2026-12 -> 2027-01).
 */
export function getNextYearMonth(yearMonth: YearMonth): YearMonth {
  const { year, month } = parseYearMonth(yearMonth);
  if (month === 12) {
    return `${year + 1}-01`;
  }
  return `${year}-${pad2(month + 1)}`;
}

/**
 * Retorna o intervalo fechado-aberto [startDate, endDateExclusive) do mês
 * para aproveitamento de índices SQLite.
 */
export function getMonthDateRange(yearMonth: YearMonth): MonthDateRange {
  parseYearMonth(yearMonth);
  const nextMonth = getNextYearMonth(yearMonth);
  return {
    startDate: `${yearMonth}-01`,
    endDateExclusive: `${nextMonth}-01`,
  };
}

/**
 * Formata YYYY-MM para exibição em português (ex.: "2026-08" -> "Agosto de 2026").
 */
export function formatMonthLabel(yearMonth: YearMonth): string {
  const { year, month } = parseYearMonth(yearMonth);
  const monthName = MONTH_NAMES_PT_BR[month - 1];
  return `${monthName} de ${year}`;
}

/**
 * Formata uma data ISO YYYY-MM-DD para exibição DD/MM/YYYY (ex.: "31/08/2026").
 */
export function formatDisplayDate(isoDate: IsoDateString): string {
  const { year, month, day } = parseIsoDate(isoDate);
  return `${pad2(day)}/${pad2(month)}/${year}`;
}

/**
 * Valida se uma string representa uma data real no calendário gregoriano (YYYY-MM-DD),
 * incluindo anos bissextos e rejeitando datas inexistentes como 2026-02-30.
 */
export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_REGEX.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12) {
    return false;
  }

  return day >= 1 && day <= getDaysInMonth(year, month);
}

/**
 * Calcula a data de ocorrência mensal de um gasto fixo para o yearMonth alvo,
 * ajustando dias inexistentes (ex.: dia 31 -> 28/29 em fevereiro ou 30 em abril).
 */
export function buildOccurrenceDateForMonth(
  startDate: IsoDateString,
  yearMonth: YearMonth,
): IsoDateString {
  const { day: startDay } = parseIsoDate(startDate);
  const { year, month } = parseYearMonth(yearMonth);

  const clampedDay = Math.min(startDay, getDaysInMonth(year, month));
  return `${year}-${pad2(month)}-${pad2(clampedDay)}`;
}
