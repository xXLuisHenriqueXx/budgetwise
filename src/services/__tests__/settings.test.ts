import {
  createTestDatabase,
  type TestDatabaseHandle,
} from "@/database/testing/createTestDatabase";
import { ValidationError } from "@/services/errors";
import {
  getAppPreferences,
  setMonthlyBudgetLimit,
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
    });
  });

  it("persists and removes monthly budget limit, privacy mode, and theme preference", async () => {
    await setMonthlyBudgetLimit(250000, handle.db);
    await setPrivacyMode(true, handle.db);
    await setThemePreference("light", handle.db);

    const saved = await getAppPreferences(handle.db);
    expect(saved).toEqual({
      monthlyBudgetLimitCents: 250000,
      privacyMode: true,
      themePreference: "light",
    });

    await setMonthlyBudgetLimit(null, handle.db);
    await setPrivacyMode(false, handle.db);
    await setThemePreference("dark", handle.db);

    const updated = await getAppPreferences(handle.db);
    expect(updated).toEqual({
      monthlyBudgetLimitCents: null,
      privacyMode: false,
      themePreference: "dark",
    });
  });

  it("rejects invalid budget limits and unsupported theme values", async () => {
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
  });
});
