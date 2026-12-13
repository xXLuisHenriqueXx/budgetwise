export {
  configureNotificationHandler,
  ensureAndroidNotificationChannel,
  NOTIFICATION_CHANNEL_ID,
  NOTIFICATION_CHANNEL_NAME,
  resetNotificationHandlerStateForTests,
} from "@/services/notifications/config";
export {
  getNotificationPermissionStatus,
  openSystemNotificationSettings,
  requestNotificationPermission,
  rescheduleAllNotifications,
  rescheduleAllNotificationsBestEffort,
  sendTestNotification,
  type NotificationPermissionState,
  type NotificationPermissionStatus,
  type RescheduleNotificationsOptions,
  type RescheduleNotificationsResult,
  type SendTestNotificationResult,
} from "@/services/notifications/notificationService";
