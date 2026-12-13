import {
  AndroidImportance,
  setNotificationChannelAsync,
  setNotificationHandler,
} from "expo-notifications";
import { Platform } from "react-native";

export const NOTIFICATION_CHANNEL_ID = "due-reminders";
export const NOTIFICATION_CHANNEL_NAME = "Lembretes de vencimento";

let isHandlerConfigured = false;

/**
 * Configura o handler global de notificações locais para permitir exibir alertas
 * mesmo quando o aplicativo está aberto em primeiro plano.
 */
export function configureNotificationHandler(): void {
  if (isHandlerConfigured || Platform.OS === "web") {
    return;
  }

  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  isHandlerConfigured = true;
}

/**
 * Garante a criação do canal Android dedicado aos lembretes de vencimento
 * antes de solicitar permissão ou agendar avisos locais.
 */
export async function ensureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== "android") {
    return;
  }

  await setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
    name: NOTIFICATION_CHANNEL_NAME,
    importance: AndroidImportance.DEFAULT,
    vibrationPattern: [0, 180, 100, 180],
    lightColor: "#5B42D8",
  });
}

export function resetNotificationHandlerStateForTests(): void {
  isHandlerConfigured = false;
}
