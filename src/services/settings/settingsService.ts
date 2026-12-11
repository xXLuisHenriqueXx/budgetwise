import {
  getDatabase,
  settingsRepository,
  type DatabaseConnection,
} from "@/database";
import type { AppPreferences, ThemePreference } from "@/domain/types";
import { ValidationError } from "@/services/errors";

const VALID_THEMES = new Set<ThemePreference>(["light", "dark", "system"]);

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  monthlyBudgetLimitCents: null,
  privacyMode: false,
  themePreference: "system",
};

export async function getAppPreferences(
  db?: DatabaseConnection,
): Promise<AppPreferences> {
  const conn = db ?? (await getDatabase());
  const rows = await settingsRepository.findAll(conn);
  const map = new Map(rows.map((row) => [row.key, row.value]));

  const rawLimit = map.get("monthly_budget_limit_cents");
  let monthlyBudgetLimitCents: number | null = null;
  if (rawLimit !== undefined) {
    const parsed = Number.parseInt(rawLimit, 10);
    if (Number.isInteger(parsed) && parsed > 0) {
      monthlyBudgetLimitCents = parsed;
    }
  }

  const rawPrivacy = map.get("privacy_mode");
  const privacyMode = rawPrivacy === "true";

  const rawTheme = map.get("theme_preference");
  const themePreference: ThemePreference =
    rawTheme && VALID_THEMES.has(rawTheme as ThemePreference)
      ? (rawTheme as ThemePreference)
      : "system";

  return {
    monthlyBudgetLimitCents,
    privacyMode,
    themePreference,
  };
}

export async function setMonthlyBudgetLimit(
  limitCents: number | null,
  db?: DatabaseConnection,
): Promise<number | null> {
  const conn = db ?? (await getDatabase());

  if (limitCents === null) {
    await settingsRepository.deleteByKey(conn, "monthly_budget_limit_cents");
    return null;
  }

  if (!Number.isInteger(limitCents) || limitCents <= 0) {
    throw new ValidationError({
      monthlyBudgetLimitCents:
        "Informe um teto mensal inteiro em centavos maior que zero.",
    });
  }

  const now = new Date().toISOString();
  await settingsRepository.upsert(
    conn,
    "monthly_budget_limit_cents",
    String(limitCents),
    now,
  );
  return limitCents;
}

export async function setPrivacyMode(
  enabled: boolean,
  db?: DatabaseConnection,
): Promise<boolean> {
  const conn = db ?? (await getDatabase());
  const now = new Date().toISOString();
  await settingsRepository.upsert(
    conn,
    "privacy_mode",
    enabled ? "true" : "false",
    now,
  );
  return enabled;
}

export async function setThemePreference(
  theme: ThemePreference,
  db?: DatabaseConnection,
): Promise<ThemePreference> {
  if (!VALID_THEMES.has(theme)) {
    throw new ValidationError({
      themePreference: "Tema inválido. Use Claro, Escuro ou Sistema.",
    });
  }

  const conn = db ?? (await getDatabase());
  const now = new Date().toISOString();
  await settingsRepository.upsert(conn, "theme_preference", theme, now);
  return theme;
}
