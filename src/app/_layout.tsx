import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { DatabaseProvider } from "@/providers/DatabaseProvider";
import { COLORS } from "@/theme/tokens";
import "../global.css";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <DatabaseProvider>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: COLORS.background },
            headerTintColor: COLORS.foreground,
            headerShadowVisible: false,
            headerBackButtonDisplayMode: "minimal",
            animation: "slide_from_right",
            contentStyle: { backgroundColor: COLORS.background },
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
              title: "Gastos fixos",
            }}
          />
          <Stack.Screen
            name="backup"
            options={{
              title: "Backup e exportação",
            }}
          />
        </Stack>
      </DatabaseProvider>
    </SafeAreaProvider>
  );
}
