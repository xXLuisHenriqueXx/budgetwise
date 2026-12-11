import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { initializeDatabase } from "@/database/initialize";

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
              : new Error("Não foi possível inicializar o banco de dados local.");
          setError(normalizedError);
          setIsReady(false);
        }
      }
    }

    bootstrap();

    return () => {
      isMounted = false;
    };
  }, [attempt]);

  if (error) {
    return (
      <DatabaseContext.Provider value={{ isReady, error, retry }}>
        <View className="flex-1 items-center justify-center bg-background px-6 gap-y-4">
          <Text className="text-xl font-bold text-foreground text-center">
            Erro ao iniciar seus dados locais
          </Text>
          <Text className="text-sm text-foreground/75 text-center">
            {error.message}
          </Text>
          <Pressable
            onPress={retry}
            accessibilityRole="button"
            accessibilityLabel="Tentar inicializar o banco de dados novamente"
            className="min-h-12 px-6 rounded-full bg-primary items-center justify-center"
          >
            <Text className="text-base font-medium text-foreground">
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
          className="flex-1 items-center justify-center bg-background gap-y-3"
          accessibilityLabel="Carregando banco de dados local"
        >
          <ActivityIndicator size="large" color="#7B64EE" />
          <Text className="text-sm text-foreground/75">
            Carregando seus dados...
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
