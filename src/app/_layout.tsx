import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { DatabaseProvider } from "@/providers/DatabaseProvider";
import {
  PreferencesProvider,
  usePreferences,
} from "@/providers/PreferencesProvider";
import { configureNotificationHandler } from "@/services/notifications/config";
import "../global.css";

configureNotificationHandler();

function AppNavigator() {
  const { theme, isDark } = usePreferences();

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
