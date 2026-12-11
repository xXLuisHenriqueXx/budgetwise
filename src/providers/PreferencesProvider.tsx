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

import type { ThemePreference } from "@/domain/types";
import {
  DEFAULT_APP_PREFERENCES,
  getAppPreferences,
  setMonthlyBudgetLimit as persistMonthlyBudgetLimit,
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
  isLoaded: boolean;
  setThemePreference: (theme: ThemePreference) => Promise<void>;
  setPrivacyMode: (enabled: boolean) => Promise<void>;
  togglePrivacyMode: () => Promise<void>;
  setMonthlyBudgetLimit: (limitCents: number | null) => Promise<void>;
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
  const [isLoaded, setIsLoaded] = useState(false);

  const reloadPreferences = useCallback(async () => {
    const prefs = await getAppPreferences();
    setThemePreferenceState(prefs.themePreference);
    setIsPrivacyModeState(prefs.privacyMode);
    setMonthlyBudgetLimitState(prefs.monthlyBudgetLimitCents);
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const prefs = await getAppPreferences();
        if (isMounted) {
          setThemePreferenceState(prefs.themePreference);
          setIsPrivacyModeState(prefs.privacyMode);
          setMonthlyBudgetLimitState(prefs.monthlyBudgetLimitCents);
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
  }, []);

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
  }, []);

  const togglePrivacyMode = useCallback(async () => {
    const next = !isPrivacyMode;
    await persistPrivacyMode(next);
    setIsPrivacyModeState(next);
  }, [isPrivacyMode]);

  const setMonthlyBudgetLimit = useCallback(
    async (limitCents: number | null) => {
      const saved = await persistMonthlyBudgetLimit(limitCents);
      setMonthlyBudgetLimitState(saved);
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
      isLoaded,
      setThemePreference,
      setPrivacyMode,
      togglePrivacyMode,
      setMonthlyBudgetLimit,
      maskCurrency,
      reloadPreferences,
    }),
    [
      theme,
      themePreference,
      isDark,
      isPrivacyMode,
      monthlyBudgetLimitCents,
      isLoaded,
      setThemePreference,
      setPrivacyMode,
      togglePrivacyMode,
      setMonthlyBudgetLimit,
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
