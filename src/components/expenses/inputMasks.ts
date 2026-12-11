import type { IsoDateString } from "@/domain/types";
import { formatCurrency } from "@/utils/currency";
import { formatDisplayDate, isValidIsoDate } from "@/utils/dates";

const MAX_CURRENCY_DIGITS = 11;

/**
 * Converte a sequência de dígitos digitada pelo usuário diretamente para
 * centavos inteiros, sem usar ponto flutuante.
 */
export function digitsToAmountCents(raw: string): number {
  const digitsOnly = raw.replace(/\D/g, "").slice(0, MAX_CURRENCY_DIGITS);
  if (digitsOnly.length === 0) {
    return 0;
  }

  const parsed = Number.parseInt(digitsOnly, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return 0;
  }

  return parsed;
}

/**
 * Formata centavos inteiros em máscara R$ para exibição no campo monetário.
 */
export function formatCurrencyMask(amountCents: number): string {
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    return "";
  }
  return formatCurrency(Math.round(amountCents));
}

/**
 * Aplica máscara progressiva DD/MM/YYYY sobre uma entrada de texto.
 */
export function applyDateMask(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Converte uma data exibida em DD/MM/YYYY para YYYY-MM-DD validada no calendário real.
 */
export function displayDateToIsoDate(displayValue: string): IsoDateString | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(displayValue.trim());
  if (!match) {
    return null;
  }

  const [, day, month, year] = match;
  const isoDate = `${year}-${month}-${day}`;
  return isValidIsoDate(isoDate) ? isoDate : null;
}

/**
 * Converte uma data ISO YYYY-MM-DD válida para exibição DD/MM/YYYY.
 */
export function isoDateToDisplayDate(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) {
    return "";
  }
  return formatDisplayDate(isoDate);
}
