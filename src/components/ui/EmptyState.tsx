import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { usePreferences } from "@/providers/PreferencesProvider";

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
  const { theme } = usePreferences();

  return (
    <Card className="items-center gap-y-3 py-8">
      {icon ? (
        <View
          className="mb-1 h-14 w-14 items-center justify-center rounded-full"
          style={{ backgroundColor: theme.primarySoft }}
        >
          {icon}
        </View>
      ) : null}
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
