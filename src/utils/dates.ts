// src/utils/dates.ts

/**
 * Retorna a data atual no formato padronizado YYYY-MM-DD.
 */
export function getTodayDateString(): string {
  const today = new Date();
  return formatDateToISO(today);
}

/**
 * Retorna o mês/ano atual no formato YYYY-MM.
 */
export function getCurrentYearMonth(): string {
  const today = new Date();
  return formatYearMonth(today);
}

/**
 * Converte um objeto Date para a string YYYY-MM-DD sem sofrer com timezone.
 */
export function formatDateToISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Extrai o ano e mês (YYYY-MM) de uma data no formato YYYY-MM-DD ou Date.
 */
export function formatYearMonth(date: Date | string): string {
  if (typeof date === "string") {
    return date.substring(0, 7); // Ex: "2026-08-31" -> "2026-08"
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

/**
 * Calcula o mês anterior com base no parâmetro YYYY-MM.
 * Exemplo: "2026-08" -> "2026-07" | "2026-01" -> "2025-12"
 */
export function getPreviousMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const date = new Date(year, month - 1 - 1, 1);
  return formatYearMonth(date);
}

/**
 * Calcula o próximo mês com base no parâmetro YYYY-MM.
 * Exemplo: "2026-08" -> "2026-09"
 */
export function getNextMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const date = new Date(year, month - 1 + 1, 1);
  return formatYearMonth(date);
}

/**
 * Formata um YYYY-MM para exibição amigável do cabeçalho do Dashboard.
 * Exemplo: "2026-08" -> "Agosto 2026"
 */
export function formatMonthForDisplay(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const date = new Date(year, month - 1, 1);

  const monthName = date.toLocaleString("pt-BR", { month: "long" });
  const capitalizedMonth =
    monthName.charAt(0).toUpperCase() + monthName.slice(1);

  return `${capitalizedMonth} ${year}`;
}

/**
 * Formata a data YYYY-MM-DD para o formato exibido nas listas de gastos.
 * Exemplo: "2026-08-31" -> "31/08/2026"
 */
export function formatDateForDisplay(dateString: string): string {
  const [year, month, day] = dateString.split("-");
  return `${day}/${month}/${year}`;
}
