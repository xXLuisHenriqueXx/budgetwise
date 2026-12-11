import type {
  CreateFixedExpenseInput,
  CreateVariableExpenseInput,
  UpdateExpenseInput,
  UpdateFixedExpenseInput,
} from "@/domain/types";
import { ValidationError } from "@/services/errors";
import { isValidIsoDate } from "@/utils/dates";

const YEAR_MONTH_REGEX = /^(\d{4})-(\d{2})$/;

function throwIfErrors(fieldErrors: Record<string, string>): void {
  if (Object.keys(fieldErrors).length > 0) {
    throw new ValidationError(fieldErrors);
  }
}

export function validateTitle(title: string): string | null {
  if (typeof title !== "string" || title.trim().length < 1) {
    return "Informe um título com pelo menos 1 caractere.";
  }
  return null;
}

export function validateAmountCents(amountCents: number): string | null {
  if (
    typeof amountCents !== "number" ||
    !Number.isInteger(amountCents) ||
    amountCents <= 0
  ) {
    return "Informe um valor inteiro em centavos maior que zero.";
  }
  return null;
}

export function validateIsoDateField(value: string): string | null {
  if (typeof value !== "string" || !isValidIsoDate(value)) {
    return "Informe uma data válida no formato YYYY-MM-DD.";
  }
  return null;
}

export function validateYearMonth(yearMonth: string): void {
  const match = YEAR_MONTH_REGEX.exec(yearMonth);
  if (!match) {
    throw new ValidationError({
      yearMonth: "Informe um mês de referência válido no formato YYYY-MM.",
    });
  }

  const month = Number(match[2]);
  if (month < 1 || month > 12) {
    throw new ValidationError({
      yearMonth: "Informe um mês de referência válido entre 01 e 12.",
    });
  }
}

export const MAX_NOTES_LENGTH = 200;

export function validateNotes(notes?: string | null): string | null {
  if (notes === undefined || notes === null) {
    return null;
  }
  if (typeof notes !== "string") {
    return "Observação inválida.";
  }
  if (notes.trim().length > MAX_NOTES_LENGTH) {
    return `A observação pode ter no máximo ${MAX_NOTES_LENGTH} caracteres.`;
  }
  return null;
}

export function validateCreateVariableExpenseInput(
  input: CreateVariableExpenseInput,
): void {
  const fieldErrors: Record<string, string> = {};

  const titleError = validateTitle(input.title);
  if (titleError) fieldErrors.title = titleError;

  const amountError = validateAmountCents(input.amountCents);
  if (amountError) fieldErrors.amountCents = amountError;

  if (!input.categoryId || input.categoryId.trim().length === 0) {
    fieldErrors.categoryId = "Selecione uma categoria.";
  }

  const dateError = validateIsoDateField(input.expenseDate);
  if (dateError) fieldErrors.expenseDate = dateError;

  const notesError = validateNotes(input.notes);
  if (notesError) fieldErrors.notes = notesError;

  throwIfErrors(fieldErrors);
}

export function validateUpdateExpenseInput(input: UpdateExpenseInput): void {
  const fieldErrors: Record<string, string> = {};

  const hasAnyField =
    input.title !== undefined ||
    input.amountCents !== undefined ||
    input.categoryId !== undefined ||
    input.expenseDate !== undefined ||
    input.notes !== undefined;

  if (!hasAnyField) {
    fieldErrors.form = "Informe ao menos um campo para atualizar.";
  }

  if (input.title !== undefined) {
    const titleError = validateTitle(input.title);
    if (titleError) fieldErrors.title = titleError;
  }

  if (input.amountCents !== undefined) {
    const amountError = validateAmountCents(input.amountCents);
    if (amountError) fieldErrors.amountCents = amountError;
  }

  if (input.categoryId !== undefined && input.categoryId.trim().length === 0) {
    fieldErrors.categoryId = "Selecione uma categoria válida.";
  }

  if (input.expenseDate !== undefined) {
    const dateError = validateIsoDateField(input.expenseDate);
    if (dateError) fieldErrors.expenseDate = dateError;
  }

  if (input.notes !== undefined) {
    const notesError = validateNotes(input.notes);
    if (notesError) fieldErrors.notes = notesError;
  }

  throwIfErrors(fieldErrors);
}

export function validateCreateFixedExpenseInput(
  input: CreateFixedExpenseInput,
): void {
  const fieldErrors: Record<string, string> = {};

  if (!input.serviceId || input.serviceId.trim().length === 0) {
    fieldErrors.serviceId = "Selecione um serviço.";
  }

  const amountError = validateAmountCents(input.amountCents);
  if (amountError) fieldErrors.amountCents = amountError;

  const dateError = validateIsoDateField(input.startDate);
  if (dateError) fieldErrors.startDate = dateError;

  if (input.customTitle !== undefined && input.customTitle !== null) {
    const titleError = validateTitle(input.customTitle);
    if (titleError) fieldErrors.customTitle = titleError;
  }

  throwIfErrors(fieldErrors);
}

export function validateUpdateFixedExpenseInput(
  input: UpdateFixedExpenseInput,
): void {
  const fieldErrors: Record<string, string> = {};

  const hasAnyField =
    input.planId !== undefined ||
    input.customTitle !== undefined ||
    input.amountCents !== undefined ||
    input.categoryId !== undefined ||
    input.active !== undefined ||
    input.endDate !== undefined;

  if (!hasAnyField) {
    fieldErrors.form = "Informe ao menos um campo para atualizar.";
  }

  if (input.amountCents !== undefined) {
    const amountError = validateAmountCents(input.amountCents);
    if (amountError) fieldErrors.amountCents = amountError;
  }

  if (input.customTitle !== undefined && input.customTitle !== null) {
    const titleError = validateTitle(input.customTitle);
    if (titleError) fieldErrors.customTitle = titleError;
  }

  if (input.endDate !== undefined && input.endDate !== null) {
    const endDateError = validateIsoDateField(input.endDate);
    if (endDateError) fieldErrors.endDate = endDateError;
  }

  throwIfErrors(fieldErrors);
}
