import { Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { usePreferences } from "@/providers/PreferencesProvider";

export interface ErrorStateProps {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Algo deu errado",
  message,
  retryLabel = "Tentar novamente",
  onRetry,
}: ErrorStateProps) {
  const { theme } = usePreferences();

  return (
    <Card
      className="items-center gap-y-3 py-7"
      style={{ borderColor: theme.error }}
      accessibilityRole="alert"
    >
      <Text
        className="text-center text-lg font-semibold"
        style={{ color: theme.error }}
      >
        {title}
      </Text>
      <Text
        className="text-center text-sm leading-5"
        style={{ color: theme.foreground }}
      >
        {message}
      </Text>
      {onRetry ? (
        <View className="mt-1">
          <Button
            label={retryLabel}
            onPress={onRetry}
            variant="outline"
            size="sm"
          />
        </View>
      ) : null}
    </Card>
  );
}
