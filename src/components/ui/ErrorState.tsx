import { Text, View } from "react-native";

import { Warning2 } from "iconsax-react-nativejs";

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
  title = "Não foi possível carregar",
  message,
  retryLabel = "Tentar novamente",
  onRetry,
}: ErrorStateProps) {
  const { theme } = usePreferences();

  return (
    <Card
      className="items-center gap-y-3 py-7"
      accessibilityRole="alert"
    >
      <View
        className="h-12 w-12 items-center justify-center rounded-full"
        style={{ backgroundColor: theme.errorSoft }}
      >
        <Warning2 size={24} color={theme.error} variant="Outline" />
      </View>
      <Text
        className="text-center text-lg font-semibold"
        style={{ color: theme.foreground }}
      >
        {title}
      </Text>
      <Text
        className="max-w-xs text-center text-sm leading-5"
        style={{ color: theme.mutedForeground }}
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
