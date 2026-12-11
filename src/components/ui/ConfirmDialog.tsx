import { Modal, Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { usePreferences } from "@/providers/PreferencesProvider";

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { theme } = usePreferences();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: theme.overlay }}
      >
        <Pressable
          className="absolute inset-0"
          onPress={loading ? undefined : onCancel}
          accessibilityRole="button"
          accessibilityLabel="Fechar diálogo"
        />

        <View
          className="w-full max-w-md gap-y-4 rounded-3xl border p-6"
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          accessibilityViewIsModal
        >
          <View className="gap-y-2">
            <Text
              className="text-xl font-bold"
              style={{ color: theme.foreground }}
            >
              {title}
            </Text>
            <Text
              className="text-sm leading-5"
              style={{ color: theme.mutedForeground }}
            >
              {description}
            </Text>
          </View>

          <View className="mt-2 flex-row justify-end gap-x-3">
            <Button
              label={cancelLabel}
              variant="outline"
              size="sm"
              disabled={loading}
              onPress={onCancel}
              className="flex-1"
            />
            <Button
              label={confirmLabel}
              variant={destructive ? "destructive" : "default"}
              size="sm"
              loading={loading}
              onPress={onConfirm}
              className="flex-1"
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
