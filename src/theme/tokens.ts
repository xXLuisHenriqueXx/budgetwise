import { EXPENSE_TYPE, type ExpenseType } from "@/domain/constants/expense";

export const TOUCH_TARGET_MIN = 44;

export const COLORS = {
  background: "#16141E",
  surface: "#24232C",
  surfaceElevated: "#2E2C38",
  foreground: "#E0DCF5",
  mutedForeground: "#A39EB8",
  border: "rgba(224, 220, 245, 0.12)",
  primary: "#7B64EE",
  primarySoft: "rgba(123, 100, 238, 0.18)",
  success: "#B2FBA5",
  successSoft: "rgba(178, 251, 165, 0.14)",
  error: "#FF7896",
  errorSoft: "rgba(255, 120, 150, 0.14)",
  alert: "#FFEE8C",
  alertSoft: "rgba(255, 238, 140, 0.14)",
  overlay: "rgba(10, 8, 16, 0.72)",
} as const;

export const EXPENSE_TYPE_COLORS: Record<ExpenseType, string> = {
  [EXPENSE_TYPE.FIXED]: "#7B64EE",
  [EXPENSE_TYPE.VARIABLE]: "#38BDF8",
};

export const EXPENSE_TYPE_LABELS: Record<ExpenseType, string> = {
  [EXPENSE_TYPE.FIXED]: "Fixo",
  [EXPENSE_TYPE.VARIABLE]: "Variável",
};

export const CATEGORY_COLOR_MAP: Record<string, string> = {
  cat_supermercado: "#34D399",
  cat_alimentacao: "#FB923C",
  cat_transporte: "#38BDF8",
  cat_lazer: "#F472B6",
  cat_educacao: "#FACC15",
  cat_contas_consumo: "#A78BFA",
  cat_assinaturas: "#7B64EE",
  cat_streaming: "#60A5FA",
};

export const CATEGORY_FALLBACK_PALETTE: readonly string[] = [
  "#34D399",
  "#FB923C",
  "#38BDF8",
  "#F472B6",
  "#FACC15",
  "#A78BFA",
  "#7B64EE",
  "#60A5FA",
];

export function getCategoryColor(categoryId: string, index = 0): string {
  return (
    CATEGORY_COLOR_MAP[categoryId] ??
    CATEGORY_FALLBACK_PALETTE[
      Math.abs(index) % CATEGORY_FALLBACK_PALETTE.length
    ]
  );
}
