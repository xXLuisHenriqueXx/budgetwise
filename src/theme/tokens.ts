import type { TextStyle, ViewStyle } from "react-native";

import { EXPENSE_TYPE, type ExpenseType } from "@/domain/constants/expense";

export const TOUCH_TARGET_MIN = 48;

export const TABULAR_NUMS_STYLE: TextStyle = {
  fontVariant: ["tabular-nums"],
};

export const RADII = {
  card: 20,
  inner: 12,
  control: 14,
  pill: 999,
} as const;

export const LIGHT_CARD_SHADOW: ViewStyle = {
  shadowColor: "#14121F",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.05,
  shadowRadius: 8,
  elevation: 1,
};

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
  background: "#14131B",
  surface: "#1E1D27",
  surfaceElevated: "#292835",
  foreground: "#ECE9F8",
  mutedForeground: "#A09BB5",
  border: "rgba(236, 233, 248, 0.09)",
  primary: "#7B64EE",
  primaryForeground: "#FFFFFF",
  primarySoft: "rgba(123, 100, 238, 0.16)",
  success: "#86EFAC",
  successSoft: "rgba(134, 239, 172, 0.12)",
  error: "#FB7185",
  errorForeground: "#14131B",
  errorSoft: "rgba(251, 113, 133, 0.14)",
  alert: "#FDE047",
  alertSoft: "rgba(253, 224, 71, 0.14)",
  overlay: "rgba(10, 9, 15, 0.72)",
  fixedColor: "#8B75F8",
  variableColor: "#38BDF8",
};

export const lightTheme: ThemeTokens = {
  background: "#F5F4F8",
  surface: "#FFFFFF",
  surfaceElevated: "#ECEAF3",
  foreground: "#171522",
  mutedForeground: "#5B5670",
  border: "rgba(23, 21, 34, 0.09)",
  primary: "#5B42D8",
  primaryForeground: "#FFFFFF",
  primarySoft: "rgba(91, 66, 216, 0.10)",
  success: "#15803D",
  successSoft: "rgba(21, 128, 61, 0.10)",
  error: "#BE123C",
  errorForeground: "#FFFFFF",
  errorSoft: "rgba(190, 18, 60, 0.10)",
  alert: "#A16207",
  alertSoft: "rgba(161, 98, 7, 0.10)",
  overlay: "rgba(16, 14, 24, 0.50)",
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
  [EXPENSE_TYPE.VARIABLE]: "Dia a dia",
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
