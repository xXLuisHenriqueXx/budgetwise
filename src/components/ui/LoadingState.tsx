import { ActivityIndicator, Text, View } from "react-native";

import { usePreferences } from "@/providers/PreferencesProvider";

export interface LoadingStateProps {
  message?: string;
}

export function LoadingState({
  message = "Carregando...",
}: LoadingStateProps) {
  const { theme } = usePreferences();

  return (
    <View
      className="items-center justify-center gap-y-3 py-10"
      accessibilityRole="progressbar"
      accessibilityLabel={message}
    >
      <ActivityIndicator size="large" color={theme.primary} />
      <Text className="text-sm" style={{ color: theme.mutedForeground }}>
        {message}
      </Text>
    </View>
  );
}
