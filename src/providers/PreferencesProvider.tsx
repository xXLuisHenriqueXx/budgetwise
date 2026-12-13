import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useColorScheme } from "react-native";

import type { NotificationDaysBefore, ThemePreference } from "@/domain/types";
import { rescheduleAllNotificationsBestEffort } from "@/services/notifications";
import {
  DEFAULT_APP_PREFERENCES,
  getAppPreferences,
  setMonthlyBudgetLimit as persistMonthlyBudgetLimit,
  setNotificationsDaysBefore as persistNotificationsDaysBefore,
  setNotificationsEnabled as persistNotificationsEnabled,
  setNotificationsIncludeVariable as persistNotificationsIncludeVariable,
  setNotificationsOnboardingSeen as persistNotificationsOnboardingSeen,
  setNotificationsTime as persistNotificationsTime,
  setPrivacyMode as persistPrivacyMode,
  setThemePreference as persistThemePreference,
} from "@/services/settings/settingsService";
import { darkTheme, lightTheme, type ThemeTokens } from "@/theme/tokens";

export const MASKED_CURRENCY_TEXT = "R$ •••••";

export interface PreferencesContextValue {
  theme: ThemeTokens;
  themePreference: ThemePreference;
  isDark: boolean;
  isPrivacyMode: boolean;
  monthlyBudgetLimitCents: number | null;
  notificationsOnboardingSeen: boolean;
  notificationsEnabled: boolean;
  notificationsDaysBefore: NotificationDaysBefore;
  notificationsTime: string;
  notificationsIncludeVariable: boolean;
  isLoaded: boolean;
  setThemePreference: (theme: ThemePreference) => Promise<void>;
  setPrivacyMode: (enabled: boolean) => Promise<void>;
  togglePrivacyMode: () => Promise<void>;
  setMonthlyBudgetLimit: (limitCents: number | null) => Promise<void>;
  setNotificationsOnboardingSeen: (seen: boolean) => Promise<void>;
  setNotificationsEnabled: (enabled: boolean) => Promise<void>;
  setNotificationsDaysBefore: (
    daysBefore: NotificationDaysBefore,
  ) => Promise<void>;
  setNotificationsTime: (time: string) => Promise<void>;
  setNotificationsIncludeVariable: (include: boolean) => Promise<void>;
  maskCurrency: (formatted: string) => string;
  reloadPreferences: () => Promise<void>;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

interface PreferencesProviderProps {
  children: ReactNode;
}

export function PreferencesProvider({ children }: PreferencesProviderProps) {
  const systemColorScheme = useColorScheme();
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(
    DEFAULT_APP_PREFERENCES.themePreference,
  );
  const [isPrivacyMode, setIsPrivacyModeState] = useState<boolean>(
    DEFAULT_APP_PREFERENCES.privacyMode,
  );
  const [monthlyBudgetLimitCents, setMonthlyBudgetLimitState] = useState<
    number | null
  >(DEFAULT_APP_PREFERENCES.monthlyBudgetLimitCents);
  const [notificationsOnboardingSeen, setNotificationsOnboardingSeenState] =
    useState<boolean>(DEFAULT_APP_PREFERENCES.notificationsOnboardingSeen);
  const [notificationsEnabled, setNotificationsEnabledState] =
    useState<boolean>(DEFAULT_APP_PREFERENCES.notificationsEnabled);
  const [notificationsDaysBefore, setNotificationsDaysBeforeState] =
    useState<NotificationDaysBefore>(
      DEFAULT_APP_PREFERENCES.notificationsDaysBefore,
    );
  const [notificationsTime, setNotificationsTimeState] = useState<string>(
    DEFAULT_APP_PREFERENCES.notificationsTime,
  );
  const [notificationsIncludeVariable, setNotificationsIncludeVariableState] =
    useState<boolean>(DEFAULT_APP_PREFERENCES.notificationsIncludeVariable);
  const [isLoaded, setIsLoaded] = useState(false);

  const applyPreferences = useCallback(
    (prefs: typeof DEFAULT_APP_PREFERENCES) => {
      setThemePreferenceState(prefs.themePreference);
      setIsPrivacyModeState(prefs.privacyMode);
      setMonthlyBudgetLimitState(prefs.monthlyBudgetLimitCents);
      setNotificationsOnboardingSeenState(prefs.notificationsOnboardingSeen);
      setNotificationsEnabledState(prefs.notificationsEnabled);
      setNotificationsDaysBeforeState(prefs.notificationsDaysBefore);
      setNotificationsTimeState(prefs.notificationsTime);
      setNotificationsIncludeVariableState(prefs.notificationsIncludeVariable);
    },
    [],
  );

  const reloadPreferences = useCallback(async () => {
    const prefs = await getAppPreferences();
    applyPreferences(prefs);
  }, [applyPreferences]);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const prefs = await getAppPreferences();
        if (isMounted) {
          applyPreferences(prefs);
        }
      } catch (error) {
        console.error("Erro ao carregar preferências locais:", error);
      } finally {
        if (isMounted) {
          setIsLoaded(true);
        }
      }
    }

    void load();

    return () => {
      isMounted = false;
    };
  }, [applyPreferences]);

  const isDark =
    themePreference === "dark" ||
    (themePreference === "system" && systemColorScheme !== "light");

  const theme = isDark ? darkTheme : lightTheme;

  const setThemePreference = useCallback(async (next: ThemePreference) => {
    await persistThemePreference(next);
    setThemePreferenceState(next);
  }, []);

  const setPrivacyMode = useCallback(async (enabled: boolean) => {
    await persistPrivacyMode(enabled);
    setIsPrivacyModeState(enabled);
    void rescheduleAllNotificationsBestEffort();
  }, []);

  const togglePrivacyMode = useCallback(async () => {
    const next = !isPrivacyMode;
    await persistPrivacyMode(next);
    setIsPrivacyModeState(next);
    void rescheduleAllNotificationsBestEffort();
  }, [isPrivacyMode]);

  const setMonthlyBudgetLimit = useCallback(
    async (limitCents: number | null) => {
      const saved = await persistMonthlyBudgetLimit(limitCents);
      setMonthlyBudgetLimitState(saved);
    },
    [],
  );

  const setNotificationsOnboardingSeen = useCallback(async (seen: boolean) => {
    await persistNotificationsOnboardingSeen(seen);
    setNotificationsOnboardingSeenState(seen);
  }, []);

  const setNotificationsEnabled = useCallback(async (enabled: boolean) => {
    await persistNotificationsEnabled(enabled);
    setNotificationsEnabledState(enabled);
    void rescheduleAllNotificationsBestEffort();
  }, []);

  const setNotificationsDaysBefore = useCallback(
    async (daysBefore: NotificationDaysBefore) => {
      await persistNotificationsDaysBefore(daysBefore);
      setNotificationsDaysBeforeState(daysBefore);
      void rescheduleAllNotificationsBestEffort();
    },
    [],
  );

  const setNotificationsTime = useCallback(async (time: string) => {
    await persistNotificationsTime(time);
    setNotificationsTimeState(time);
    void rescheduleAllNotificationsBestEffort();
  }, []);

  const setNotificationsIncludeVariable = useCallback(
    async (include: boolean) => {
      await persistNotificationsIncludeVariable(include);
      setNotificationsIncludeVariableState(include);
      void rescheduleAllNotificationsBestEffort();
    },
    [],
  );

  const maskCurrency = useCallback(
    (formatted: string) => (isPrivacyMode ? MASKED_CURRENCY_TEXT : formatted),
    [isPrivacyMode],
  );

  const value = useMemo<PreferencesContextValue>(
    () => ({
      theme,
      themePreference,
      isDark,
      isPrivacyMode,
      monthlyBudgetLimitCents,
      notificationsOnboardingSeen,
      notificationsEnabled,
      notificationsDaysBefore,
      notificationsTime,
      notificationsIncludeVariable,
      isLoaded,
      setThemePreference,
      setPrivacyMode,
      togglePrivacyMode,
      setMonthlyBudgetLimit,
      setNotificationsOnboardingSeen,
      setNotificationsEnabled,
      setNotificationsDaysBefore,
      setNotificationsTime,
      setNotificationsIncludeVariable,
      maskCurrency,
      reloadPreferences,
    }),
    [
      theme,
      themePreference,
      isDark,
      isPrivacyMode,
      monthlyBudgetLimitCents,
      notificationsOnboardingSeen,
      notificationsEnabled,
      notificationsDaysBefore,
      notificationsTime,
      notificationsIncludeVariable,
      isLoaded,
      setThemePreference,
      setPrivacyMode,
      togglePrivacyMode,
      setMonthlyBudgetLimit,
      setNotificationsOnboardingSeen,
      setNotificationsEnabled,
      setNotificationsDaysBefore,
      setNotificationsTime,
      setNotificationsIncludeVariable,
      maskCurrency,
      reloadPreferences,
    ],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error(
      "usePreferences must be used within a PreferencesProvider.",
    );
  }
  return context;
}
