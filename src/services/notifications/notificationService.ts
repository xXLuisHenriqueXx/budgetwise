import * as Notifications from "expo-notifications";
import { Linking, Platform } from "react-native";

import {
  expenseRepository,
  fixedExpenseRepository,
  getDatabase,
  type DatabaseConnection,
} from "@/database";
import type { IsoDateString } from "@/domain/types";
import {
  ensureAndroidNotificationChannel,
  NOTIFICATION_CHANNEL_ID,
} from "@/services/notifications/config";
import { getAppPreferences } from "@/services/settings/settingsService";
import { addDaysToIsoDate, getTodayIsoDate } from "@/utils/dates";
import {
  buildNotificationSchedulePlan,
  DEFAULT_NOTIFICATION_HORIZON_DAYS,
} from "@/utils/notificationPlanner";

export type NotificationPermissionStatus =
  | "granted"
  | "denied"
  | "undetermined";

export interface NotificationPermissionState {
  status: NotificationPermissionStatus;
  canAskAgain: boolean;
}

export interface RescheduleNotificationsOptions {
  db?: DatabaseConnection;
  todayIsoDate?: IsoDateString;
  nowTimestamp?: number;
  horizonDays?: number;
}

export interface RescheduleNotificationsResult {
  scheduledCount: number;
  skippedReason?: "disabled" | "permission_denied" | "unsupported_platform";
  error?: string;
}

export interface SendTestNotificationResult {
  ok: boolean;
  error?: string;
}

function normalizePermissionResponse(
  response:
    | Pick<Notifications.PermissionResponse, "status" | "canAskAgain">
    | null
    | undefined,
): NotificationPermissionState {
  if (!response) {
    return { status: "denied", canAskAgain: false };
  }

  const status: NotificationPermissionStatus =
    response.status === "granted"
      ? "granted"
      : response.status === "denied"
        ? "denied"
        : "undetermined";

  return {
    status,
    canAskAgain: Boolean(response.canAskAgain),
  };
}

/**
 * Consulta o status atual da permissão nativa de notificações.
 */
export async function getNotificationPermissionStatus(): Promise<NotificationPermissionState> {
  if (Platform.OS === "web") {
    return { status: "denied", canAskAgain: false };
  }

  try {
    const response = await Notifications.getPermissionsAsync();
    return normalizePermissionResponse(response);
  } catch (error) {
    if (__DEV__) {
      console.warn("Erro ao consultar permissão de notificações:", error);
    }
    return { status: "denied", canAskAgain: false };
  }
}

/**
 * Garante a criação do canal Android e solicita permissão nativa ao usuário.
 */
export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (Platform.OS === "web") {
    return { status: "denied", canAskAgain: false };
  }

  await ensureAndroidNotificationChannel();
  const response = await Notifications.requestPermissionsAsync();
  return normalizePermissionResponse(response);
}

/**
 * Abre as configurações nativas do aplicativo no aparelho.
 */
export async function openSystemNotificationSettings(): Promise<void> {
  await Linking.openSettings();
}

/**
 * Cancela agendamentos locais anteriores e reagenda todos os lembretes elegíveis
 * de forma 100% idempotente, sem propagar exceções que quebrem operações de CRUD.
 */
export async function rescheduleAllNotifications(
  options?: RescheduleNotificationsOptions,
): Promise<RescheduleNotificationsResult> {
  if (Platform.OS === "web") {
    return { scheduledCount: 0, skippedReason: "unsupported_platform" };
  }

  try {
    const conn = options?.db ?? (await getDatabase());
    const prefs = await getAppPreferences(conn);

    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!prefs.notificationsEnabled) {
      return { scheduledCount: 0, skippedReason: "disabled" };
    }

    const permission = await getNotificationPermissionStatus();
    if (permission.status !== "granted") {
      return { scheduledCount: 0, skippedReason: "permission_denied" };
    }

    await ensureAndroidNotificationChannel();

    const nowTimestamp = options?.nowTimestamp ?? Date.now();
    const todayIsoDate =
      options?.todayIsoDate ?? getTodayIsoDate(new Date(nowTimestamp));
    const horizonDays =
      options?.horizonDays ?? DEFAULT_NOTIFICATION_HORIZON_DAYS;
    const horizonEndIso = addDaysToIsoDate(todayIsoDate, horizonDays);

    const [fixedExpenses, skips, variableExpenses] = await Promise.all([
      fixedExpenseRepository.findAllWithDetails(conn),
      expenseRepository.findSkipsFromBillingMonth(
        conn,
        todayIsoDate.slice(0, 7),
      ),
      prefs.notificationsIncludeVariable
        ? expenseRepository.findFutureVariableExpenses(
            conn,
            todayIsoDate,
            horizonEndIso,
          )
        : Promise.resolve([]),
    ]);

    const plan = buildNotificationSchedulePlan({
      fixedExpenses,
      skips,
      variableExpenses,
      todayIsoDate,
      nowTimestamp,
      daysBefore: prefs.notificationsDaysBefore,
      reminderTime: prefs.notificationsTime,
      includeVariable: prefs.notificationsIncludeVariable,
      isPrivacyMode: prefs.privacyMode,
      horizonDays,
    });

    for (const item of plan) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: item.title,
          body: item.body,
          sound: true,
          data: {
            dueDateIso: item.dueDateIso,
            triggerDateIso: item.triggerDateIso,
            itemCount: item.itemCount,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: item.triggerAt,
          channelId: NOTIFICATION_CHANNEL_ID,
        },
      });
    }

    return { scheduledCount: plan.length };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível reagendar os lembretes locais.";
    if (__DEV__) {
      console.warn("Falha ao reconciliar lembretes locais:", error);
    }
    return { scheduledCount: 0, error: message };
  }
}

/**
 * Executa a reconciliação em modo best-effort após mutações no SQLite.
 * Nunca lança erro para o chamador.
 */
export async function rescheduleAllNotificationsBestEffort(
  db?: DatabaseConnection,
): Promise<RescheduleNotificationsResult> {
  return rescheduleAllNotifications({ db });
}

/**
 * Agenda uma notificação local de demonstração em 2 segundos, respeitando o modo privacidade.
 */
export async function sendTestNotification(options?: {
  db?: DatabaseConnection;
}): Promise<SendTestNotificationResult> {
  if (Platform.OS === "web") {
    return {
      ok: false,
      error: "Lembretes locais estão disponíveis apenas no celular.",
    };
  }

  try {
    await ensureAndroidNotificationChannel();

    let permission = await getNotificationPermissionStatus();
    if (permission.status !== "granted" && permission.canAskAgain) {
      permission = await requestNotificationPermission();
    }

    if (permission.status !== "granted") {
      return {
        ok: false,
        error:
          "Permissão de notificações desativada. Libere nos ajustes do celular para testar.",
      };
    }

    const conn = options?.db ?? (await getDatabase());
    const prefs = await getAppPreferences(conn);

    const body = prefs.privacyMode
      ? "Seus avisos de vencimento vão aparecer assim, sem mostrar valores na tela."
      : "Seus avisos de vencimento vão aparecer assim. Ex.: Netflix — R$ 59,90.";

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Tudo certo com seus lembretes",
        body,
        sound: true,
        data: { isTest: true },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + 2000),
        channelId: NOTIFICATION_CHANNEL_ID,
      },
    });

    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível enviar o lembrete de teste.";
    if (__DEV__) {
      console.warn("Falha ao agendar lembrete de teste:", error);
    }
    return { ok: false, error: message };
  }
}
