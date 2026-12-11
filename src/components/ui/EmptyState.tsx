import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <Card className="items-center gap-y-3 py-8">
      {icon ? <View className="mb-1">{icon}</View> : null}
      <Text className="text-center text-lg font-semibold text-foreground">
        {title}
      </Text>
      <Text className="text-center text-sm leading-5 text-foreground/70">
        {description}
      </Text>
      {actionLabel && onAction ? (
        <View className="mt-2">
          <Button label={actionLabel} onPress={onAction} size="sm" />
        </View>
      ) : null}
    </Card>
  );
}
