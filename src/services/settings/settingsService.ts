import {
  getDatabase,
  settingsRepository,
  type DatabaseConnection,
} from "@/database";
import type {
  AppPreferences,
  NotificationDaysBefore,
  ThemePreference,
} from "@/domain/types";
import { ValidationError } from "@/services/errors";

const VALID_THEMES = new Set<ThemePreference>(["light", "dark", "system"]);
const VALID_DAYS_BEFORE = new Set<NotificationDaysBefore>([0, 1, 3]);
const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  monthlyBudgetLimitCents: null,
  privacyMode: false,
  themePreference: "system",
  notificationsOnboardingSeen: false,
  notificationsEnabled: false,
  notificationsDaysBefore: 1,
  notificationsTime: "09:00",
  notificationsIncludeVariable: true,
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

  const notificationsOnboardingSeen =
    map.get("notifications_onboarding_seen") === "true";

  const notificationsEnabled = map.get("notifications_enabled") === "true";

  const rawDaysBefore = map.get("notifications_days_before");
  let notificationsDaysBefore: NotificationDaysBefore =
    DEFAULT_APP_PREFERENCES.notificationsDaysBefore;
  if (rawDaysBefore !== undefined) {
    const parsedDays = Number.parseInt(rawDaysBefore, 10);
    if (VALID_DAYS_BEFORE.has(parsedDays as NotificationDaysBefore)) {
      notificationsDaysBefore = parsedDays as NotificationDaysBefore;
    }
  }

  const rawTime = map.get("notifications_time");
  const notificationsTime =
    rawTime && TIME_24H_REGEX.test(rawTime)
      ? rawTime
      : DEFAULT_APP_PREFERENCES.notificationsTime;

  const rawIncludeVariable = map.get("notifications_include_variable");
  const notificationsIncludeVariable =
    rawIncludeVariable === undefined ? true : rawIncludeVariable === "true";

  return {
    monthlyBudgetLimitCents,
    privacyMode,
    themePreference,
    notificationsOnboardingSeen,
    notificationsEnabled,
    notificationsDaysBefore,
    notificationsTime,
    notificationsIncludeVariable,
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

export async function setNotificationsOnboardingSeen(
  seen: boolean,
  db?: DatabaseConnection,
): Promise<boolean> {
  const conn = db ?? (await getDatabase());
  const now = new Date().toISOString();
  await settingsRepository.upsert(
    conn,
    "notifications_onboarding_seen",
    seen ? "true" : "false",
    now,
  );
  return seen;
}

export async function setNotificationsEnabled(
  enabled: boolean,
  db?: DatabaseConnection,
): Promise<boolean> {
  const conn = db ?? (await getDatabase());
  const now = new Date().toISOString();
  await settingsRepository.upsert(
    conn,
    "notifications_enabled",
    enabled ? "true" : "false",
    now,
  );
  return enabled;
}

export async function setNotificationsDaysBefore(
  daysBefore: NotificationDaysBefore,
  db?: DatabaseConnection,
): Promise<NotificationDaysBefore> {
  if (!VALID_DAYS_BEFORE.has(daysBefore)) {
    throw new ValidationError({
      notificationsDaysBefore:
        "Antecedência inválida. Escolha no dia (0), 1 dia antes ou 3 dias antes.",
    });
  }

  const conn = db ?? (await getDatabase());
  const now = new Date().toISOString();
  await settingsRepository.upsert(
    conn,
    "notifications_days_before",
    String(daysBefore),
    now,
  );
  return daysBefore;
}

export async function setNotificationsTime(
  time: string,
  db?: DatabaseConnection,
): Promise<string> {
  if (!TIME_24H_REGEX.test(time)) {
    throw new ValidationError({
      notificationsTime: "Horário inválido. Use o formato HH:MM.",
    });
  }

  const conn = db ?? (await getDatabase());
  const now = new Date().toISOString();
  await settingsRepository.upsert(conn, "notifications_time", time, now);
  return time;
}

export async function setNotificationsIncludeVariable(
  includeVariable: boolean,
  db?: DatabaseConnection,
): Promise<boolean> {
  const conn = db ?? (await getDatabase());
  const now = new Date().toISOString();
  await settingsRepository.upsert(
    conn,
    "notifications_include_variable",
    includeVariable ? "true" : "false",
    now,
  );
  return includeVariable;
}
