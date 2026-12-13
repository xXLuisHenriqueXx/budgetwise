import {
  createTestDatabase,
  type TestDatabaseHandle,
} from "@/database/testing/createTestDatabase";
import { ValidationError } from "@/services/errors";
import {
  getAppPreferences,
  setMonthlyBudgetLimit,
  setNotificationsDaysBefore,
  setNotificationsEnabled,
  setNotificationsIncludeVariable,
  setNotificationsOnboardingSeen,
  setNotificationsTime,
  setPrivacyMode,
  setThemePreference,
} from "@/services/settings/settingsService";

describe("settingsService", () => {
  let handle: TestDatabaseHandle;

  beforeEach(async () => {
    handle = await createTestDatabase();
  });

  afterEach(() => {
    handle.close();
  });

  it("returns safe default preferences when app_settings is empty", async () => {
    const prefs = await getAppPreferences(handle.db);

    expect(prefs).toEqual({
      monthlyBudgetLimitCents: null,
      privacyMode: false,
      themePreference: "system",
      notificationsOnboardingSeen: false,
      notificationsEnabled: false,
      notificationsDaysBefore: 1,
      notificationsTime: "09:00",
      notificationsIncludeVariable: true,
    });
  });

  it("persists and removes monthly budget limit, privacy mode, theme, and notification preferences", async () => {
    await setMonthlyBudgetLimit(250000, handle.db);
    await setPrivacyMode(true, handle.db);
    await setThemePreference("light", handle.db);
    await setNotificationsOnboardingSeen(true, handle.db);
    await setNotificationsEnabled(true, handle.db);
    await setNotificationsDaysBefore(3, handle.db);
    await setNotificationsTime("18:00", handle.db);
    await setNotificationsIncludeVariable(false, handle.db);

    const saved = await getAppPreferences(handle.db);
    expect(saved).toEqual({
      monthlyBudgetLimitCents: 250000,
      privacyMode: true,
      themePreference: "light",
      notificationsOnboardingSeen: true,
      notificationsEnabled: true,
      notificationsDaysBefore: 3,
      notificationsTime: "18:00",
      notificationsIncludeVariable: false,
    });

    await setMonthlyBudgetLimit(null, handle.db);
    await setPrivacyMode(false, handle.db);
    await setThemePreference("dark", handle.db);
    await setNotificationsEnabled(false, handle.db);
    await setNotificationsDaysBefore(0, handle.db);
    await setNotificationsTime("08:00", handle.db);
    await setNotificationsIncludeVariable(true, handle.db);

    const updated = await getAppPreferences(handle.db);
    expect(updated).toEqual({
      monthlyBudgetLimitCents: null,
      privacyMode: false,
      themePreference: "dark",
      notificationsOnboardingSeen: true,
      notificationsEnabled: false,
      notificationsDaysBefore: 0,
      notificationsTime: "08:00",
      notificationsIncludeVariable: true,
    });
  });

  it("rejects invalid budget limits, themes, and notification settings", async () => {
    await expect(setMonthlyBudgetLimit(0, handle.db)).rejects.toThrow(
      ValidationError,
    );
    await expect(setMonthlyBudgetLimit(-500, handle.db)).rejects.toThrow(
      ValidationError,
    );
    await expect(setMonthlyBudgetLimit(19.99, handle.db)).rejects.toThrow(
      ValidationError,
    );
    await expect(
      setThemePreference("sepia" as never, handle.db),
    ).rejects.toThrow(ValidationError);
    await expect(
      setNotificationsDaysBefore(2 as never, handle.db),
    ).rejects.toThrow(ValidationError);
    await expect(setNotificationsTime("25:00", handle.db)).rejects.toThrow(
      ValidationError,
    );
    await expect(setNotificationsTime("9:00", handle.db)).rejects.toThrow(
      ValidationError,
    );
  });
});
