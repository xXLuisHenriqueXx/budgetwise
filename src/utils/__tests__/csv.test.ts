import { CATEGORY_TYPE, EXPENSE_TYPE } from "@/domain/constants/expense";
import type { ExpenseWithCategory } from "@/domain/entities";
import {
  CSV_HEADER,
  UTF8_BOM,
  escapeCsvCell,
  formatMonthlyExpensesToCsv,
} from "@/utils/csv";

describe("csv utils", () => {
  describe("escapeCsvCell", () => {
    it("keeps plain text and Portuguese accents unquoted", () => {
      expect(escapeCsvCell("Alimentação")).toBe("Alimentação");
      expect(escapeCsvCell("R$ 1.250,90")).toBe("R$ 1.250,90");
    });

    it("quotes and escapes cells containing semicolons, quotes, or line breaks", () => {
      expect(escapeCsvCell("Mercado; Padaria")).toBe('"Mercado; Padaria"');
      expect(escapeCsvCell('Café "Especial"')).toBe('"Café ""Especial"""');
      expect(escapeCsvCell("Linha 1\nLinha 2")).toBe('"Linha 1\nLinha 2"');
      expect(escapeCsvCell('Combo; "A"\r\nB')).toBe('"Combo; ""A""\r\nB"');
    });
  });

  describe("formatMonthlyExpensesToCsv", () => {
    it("prefixes UTF-8 BOM and uses semicolon-separated Excel pt-BR header", () => {
      const csv = formatMonthlyExpensesToCsv([]);
      expect(csv.startsWith(UTF8_BOM)).toBe(true);
      expect(csv).toBe(`${UTF8_BOM}${CSV_HEADER}`);
    });

    it("formats expenses with DD/MM/YYYY date, escaped title, category, localized type, and BRL amount", () => {
      const expenses: ExpenseWithCategory[] = [
        {
          id: "exp_1",
          type: EXPENSE_TYPE.FIXED,
          title: 'Netflix; "Padrão"',
          amountCents: 4490,
          categoryId: "cat_streaming",
          categoryName: "Streaming",
          categoryType: CATEGORY_TYPE.SYSTEM,
          expenseDate: "2026-08-10",
          billingMonth: "2026-08",
          fixedExpenseId: "fe_1",
          notes: null,
          createdAt: "2026-08-10T10:00:00.000Z",
          updatedAt: "2026-08-10T10:00:00.000Z",
        },
        {
          id: "exp_2",
          type: EXPENSE_TYPE.VARIABLE,
          title: "Almoço com café",
          amountCents: 125090,
          categoryId: "cat_alimentacao",
          categoryName: "Alimentação",
          categoryType: CATEGORY_TYPE.VARIABLE,
          expenseDate: "2026-08-15",
          billingMonth: null,
          fixedExpenseId: null,
          notes: 'Mesa; "VIP"',
          createdAt: "2026-08-15T12:00:00.000Z",
          updatedAt: "2026-08-15T12:00:00.000Z",
        },
      ];

      const csv = formatMonthlyExpensesToCsv(expenses);
      const lines = csv.slice(1).split("\r\n");

      expect(csv.startsWith("\uFEFF")).toBe(true);
      expect(lines).toEqual([
        "Data;Titulo;Categoria;Tipo;Valor (R$);Observacoes",
        '10/08/2026;"Netflix; ""Padrão""";Streaming;Fixo;R$ 44,90;',
        '15/08/2026;Almoço com café;Alimentação;Variável;R$ 1.250,90;"Mesa; ""VIP"""',
      ]);
    });
  });
});
