import { Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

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
  return (
    <Card
      className="items-center gap-y-3 border-error/40 py-7"
      accessibilityRole="alert"
    >
      <Text className="text-center text-lg font-semibold text-error">
        {title}
      </Text>
      <Text className="text-center text-sm leading-5 text-foreground/80">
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
