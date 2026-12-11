import { EXPENSE_TYPE } from "@/domain/constants/expense";
import type { ExpenseWithCategory } from "@/domain/entities";
import { formatCurrency } from "@/utils/currency";
import { formatDisplayDate } from "@/utils/dates";

export const UTF8_BOM = "\uFEFF";
export const CSV_SEPARATOR = ";";
export const CSV_HEADER = "Data;Titulo;Categoria;Tipo;Valor (R$);Observacoes";

/**
 * Escapa uma célula CSV para separador ';' (Excel pt-BR),
 * envolvendo entre aspas duplas quando houver ';', '"' ou quebra de linha.
 */
export function escapeCsvCell(value: string): string {
  const needsQuotes = /[;"\r\n]/.test(value);
  if (!needsQuotes) {
    return value;
  }
  return `"${value.replaceAll('"', '""')}"`;
}

/**
 * Gera string CSV compatível com Excel pt-BR (BOM UTF-8 + separador ';').
 */
export function formatMonthlyExpensesToCsv(
  expenses: readonly ExpenseWithCategory[],
): string {
  const rows = expenses.map((expense) => {
    const typeLabel =
      expense.type === EXPENSE_TYPE.FIXED ? "Fixo" : "Variável";

    return [
      escapeCsvCell(formatDisplayDate(expense.expenseDate)),
      escapeCsvCell(expense.title),
      escapeCsvCell(expense.categoryName),
      escapeCsvCell(typeLabel),
      escapeCsvCell(formatCurrency(expense.amountCents)),
      escapeCsvCell(expense.notes ?? ""),
    ].join(CSV_SEPARATOR);
  });

  return `${UTF8_BOM}${[CSV_HEADER, ...rows].join("\r\n")}`;
}
