import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  useColorScheme,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { initializeDatabase } from "@/database/initialize";
import { darkTheme, lightTheme } from "@/theme/tokens";

export interface DatabaseContextValue {
  isReady: boolean;
  error: Error | null;
  retry: () => void;
}

const DatabaseContext = createContext<DatabaseContextValue | null>(null);

interface DatabaseProviderProps {
  children: ReactNode;
}

export function DatabaseProvider({ children }: DatabaseProviderProps) {
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const bootTheme = colorScheme === "light" ? lightTheme : darkTheme;

  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setIsReady(false);
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function bootstrap() {
      try {
        await initializeDatabase();
        if (isMounted) {
          setIsReady(true);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          const normalizedError =
            err instanceof Error
              ? err
              : new Error("Não foi possível abrir seus dados salvos no aparelho.");
          setError(normalizedError);
          setIsReady(false);
        }
      }
    }

    void bootstrap();

    return () => {
      isMounted = false;
    };
  }, [attempt]);

  if (error) {
    return (
      <DatabaseContext.Provider value={{ isReady, error, retry }}>
        <View
          className="flex-1 items-center justify-center gap-y-4 px-6"
          style={{
            flex: 1,
            backgroundColor: bootTheme.background,
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
          }}
        >
          <Text
            className="text-center text-xl font-semibold"
            style={{ color: bootTheme.foreground }}
          >
            Não conseguimos abrir seus dados
          </Text>
          <Text
            className="text-center text-sm leading-5"
            style={{ color: bootTheme.mutedForeground }}
          >
            {error.message}
          </Text>
          <Pressable
            onPress={retry}
            accessibilityRole="button"
            accessibilityLabel="Tentar abrir novamente"
            className="min-h-12 items-center justify-center rounded-2xl px-6 active:opacity-85"
            style={{ backgroundColor: bootTheme.primary }}
          >
            <Text
              className="text-base font-semibold"
              style={{ color: bootTheme.primaryForeground }}
            >
              Tentar novamente
            </Text>
          </Pressable>
        </View>
      </DatabaseContext.Provider>
    );
  }

  if (!isReady) {
    return (
      <DatabaseContext.Provider value={{ isReady, error, retry }}>
        <View
          className="flex-1 items-center justify-center gap-y-3"
          style={{
            flex: 1,
            backgroundColor: bootTheme.background,
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
          }}
          accessibilityLabel="Preparando seus gastos"
        >
          <ActivityIndicator size="large" color={bootTheme.primary} />
          <Text
            className="text-sm"
            style={{ color: bootTheme.mutedForeground }}
          >
            Preparando seus gastos...
          </Text>
        </View>
      </DatabaseContext.Provider>
    );
  }

  return (
    <DatabaseContext.Provider value={{ isReady, error, retry }}>
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabaseStatus(): DatabaseContextValue {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error(
      "useDatabaseStatus must be used within a DatabaseProvider.",
    );
  }
  return context;
}
