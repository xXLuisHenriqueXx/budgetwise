import { ActivityIndicator, Text, View } from "react-native";

import { COLORS } from "@/theme/tokens";

export interface LoadingStateProps {
  message?: string;
}

export function LoadingState({
  message = "Carregando...",
}: LoadingStateProps) {
  return (
    <View
      className="items-center justify-center gap-y-3 py-10"
      accessibilityRole="progressbar"
      accessibilityLabel={message}
    >
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text className="text-sm text-foreground/70">{message}</Text>
    </View>
  );
}
