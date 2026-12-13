import { Stack, usePathname, useRouter, type Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { DatabaseProvider } from "@/providers/DatabaseProvider";
import {
  PreferencesProvider,
  usePreferences,
} from "@/providers/PreferencesProvider";
import {
  configureNotificationHandler,
  rescheduleAllNotificationsBestEffort,
} from "@/services/notifications";
import "../global.css";

configureNotificationHandler();

const FOREGROUND_RESCHEDULE_COOLDOWN_MS = 5_000;

function AppNavigator() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    theme,
    isDark,
    isLoaded,
    notificationsOnboardingSeen,
    notificationsEnabled,
  } = usePreferences();
  const lastForegroundSyncRef = useRef(0);
  const onboardingRedirectedRef = useRef(false);

  useEffect(() => {
    if (!isLoaded || notificationsOnboardingSeen) {
      return;
    }

    if (
      pathname !== "/notifications-onboarding" &&
      !onboardingRedirectedRef.current
    ) {
      onboardingRedirectedRef.current = true;
      router.replace("/notifications-onboarding" as Href);
    }
  }, [isLoaded, notificationsOnboardingSeen, pathname, router]);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active" || !notificationsEnabled) {
        return;
      }

      const now = Date.now();
      if (now - lastForegroundSyncRef.current < FOREGROUND_RESCHEDULE_COOLDOWN_MS) {
        return;
      }

      lastForegroundSyncRef.current = now;
      void rescheduleAllNotificationsBestEffort();
    });

    return () => {
      subscription.remove();
    };
  }, [isLoaded, notificationsEnabled]);

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.background },
          headerTintColor: theme.foreground,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: "minimal",
          animation: "slide_from_right",
          contentStyle: { flex: 1, backgroundColor: theme.background },
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: "BudgetWise",
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="notifications-onboarding"
          options={{
            title: "Lembretes",
            headerShown: false,
            animation: "fade",
          }}
        />
        <Stack.Screen
          name="expenses/add"
          options={{
            title: "Novo gasto",
          }}
        />
        <Stack.Screen
          name="expenses/[id]"
          options={{
            title: "Detalhes do gasto",
          }}
        />
        <Stack.Screen
          name="fixed-expenses"
          options={{
            title: "Assinaturas e fixos",
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            title: "Preferências",
          }}
        />
        <Stack.Screen
          name="backup"
          options={{
            title: "Cópia de segurança",
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider style={{ flex: 1 }}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <DatabaseProvider>
          <PreferencesProvider>
            <AppNavigator />
          </PreferencesProvider>
        </DatabaseProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
