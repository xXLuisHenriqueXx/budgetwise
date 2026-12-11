import AppTabs from "@/components/AppTabs";

import { migrateDbIfNeeded } from "@/database/migrations";
import { SQLiteProvider } from "expo-sqlite";
import { Suspense } from "react";
import { ActivityIndicator, View } from "react-native";
import "../global.css";

function LoadingFallback() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator size="large" color="#0000ff" />
    </View>
  );
}

export default function TabLayout() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <SQLiteProvider
        databaseName="budgetwise.db"
        onInit={migrateDbIfNeeded}
        useSuspense
      >
        <AppTabs />
      </SQLiteProvider>
    </Suspense>
  );
}
