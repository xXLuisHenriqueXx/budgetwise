import { EXPENSE_TYPE, type ExpenseType } from "@/domain/constants/expense";

export const TOUCH_TARGET_MIN = 44;

export interface ThemeTokens {
  background: string;
  surface: string;
  surfaceElevated: string;
  foreground: string;
  mutedForeground: string;
  border: string;
  primary: string;
  primaryForeground: string;
  primarySoft: string;
  success: string;
  successSoft: string;
  error: string;
  errorForeground: string;
  errorSoft: string;
  alert: string;
  alertSoft: string;
  overlay: string;
  fixedColor: string;
  variableColor: string;
}

export const darkTheme: ThemeTokens = {
  background: "#16141E",
  surface: "#24232C",
  surfaceElevated: "#2E2C38",
  foreground: "#E0DCF5",
  mutedForeground: "#A39EB8",
  border: "rgba(224, 220, 245, 0.14)",
  primary: "#7B64EE",
  primaryForeground: "#FFFFFF",
  primarySoft: "rgba(123, 100, 238, 0.18)",
  success: "#B2FBA5",
  successSoft: "rgba(178, 251, 165, 0.14)",
  error: "#FF7896",
  errorForeground: "#16141E",
  errorSoft: "rgba(255, 120, 150, 0.16)",
  alert: "#FFEE8C",
  alertSoft: "rgba(255, 238, 140, 0.16)",
  overlay: "rgba(10, 8, 16, 0.72)",
  fixedColor: "#7B64EE",
  variableColor: "#38BDF8",
};

export const lightTheme: ThemeTokens = {
  background: "#F6F5FA",
  surface: "#FFFFFF",
  surfaceElevated: "#ECEAF4",
  foreground: "#181624",
  mutedForeground: "#59546E",
  border: "rgba(24, 22, 36, 0.12)",
  primary: "#5B42D8",
  primaryForeground: "#FFFFFF",
  primarySoft: "rgba(91, 66, 216, 0.12)",
  success: "#15803D",
  successSoft: "rgba(21, 128, 61, 0.12)",
  error: "#C81E4A",
  errorForeground: "#FFFFFF",
  errorSoft: "rgba(200, 30, 74, 0.12)",
  alert: "#A16207",
  alertSoft: "rgba(161, 98, 7, 0.12)",
  overlay: "rgba(16, 14, 24, 0.55)",
  fixedColor: "#5B42D8",
  variableColor: "#0284C7",
};

export const COLORS = darkTheme;

export const EXPENSE_TYPE_COLORS: Record<ExpenseType, string> = {
  [EXPENSE_TYPE.FIXED]: darkTheme.fixedColor,
  [EXPENSE_TYPE.VARIABLE]: darkTheme.variableColor,
};

export function getExpenseTypeColor(
  type: ExpenseType,
  theme: ThemeTokens,
): string {
  return type === EXPENSE_TYPE.FIXED ? theme.fixedColor : theme.variableColor;
}

export const EXPENSE_TYPE_LABELS: Record<ExpenseType, string> = {
  [EXPENSE_TYPE.FIXED]: "Fixo",
  [EXPENSE_TYPE.VARIABLE]: "Variável",
};

export const CATEGORY_COLOR_MAP: Record<string, string> = {
  cat_supermercado: "#10B981",
  cat_alimentacao: "#EA580C",
  cat_transporte: "#0284C7",
  cat_lazer: "#DB2777",
  cat_educacao: "#CA8A04",
  cat_contas_consumo: "#7C3AED",
  cat_assinaturas: "#5B42D8",
  cat_streaming: "#2563EB",
};

export const CATEGORY_FALLBACK_PALETTE: readonly string[] = [
  "#10B981",
  "#EA580C",
  "#0284C7",
  "#DB2777",
  "#CA8A04",
  "#7C3AED",
  "#5B42D8",
  "#2563EB",
];

export function getCategoryColor(categoryId: string, index = 0): string {
  return (
    CATEGORY_COLOR_MAP[categoryId] ??
    CATEGORY_FALLBACK_PALETTE[
      Math.abs(index) % CATEGORY_FALLBACK_PALETTE.length
    ]
  );
}
