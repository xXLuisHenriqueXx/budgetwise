import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { usePreferences } from "@/providers/PreferencesProvider";
import {
  getNotificationPermissionStatus,
  openSystemNotificationSettings,
  requestNotificationPermission,
  rescheduleAllNotificationsBestEffort,
  sendTestNotification,
  type NotificationPermissionState,
  type SendTestNotificationResult,
} from "@/services/notifications";

export interface EnableNotificationsResult {
  granted: boolean;
  canAskAgain: boolean;
}

export interface UseNotificationsResult {
  permissionStatus: NotificationPermissionState["status"];
  canAskAgain: boolean;
  isCheckingPermission: boolean;
  isRequestingPermission: boolean;
  isSendingTest: boolean;
  refreshPermissionStatus: () => Promise<NotificationPermissionState>;
  enableNotifications: () => Promise<EnableNotificationsResult>;
  disableNotifications: () => Promise<void>;
  sendTest: () => Promise<SendTestNotificationResult>;
  openSystemSettings: () => Promise<void>;
  reschedule: () => Promise<void>;
}

export function useNotifications(): UseNotificationsResult {
  const { setNotificationsEnabled } = usePreferences();
  const [permission, setPermission] = useState<NotificationPermissionState>({
    status: "undetermined",
    canAskAgain: true,
  });
  const [isCheckingPermission, setIsCheckingPermission] = useState(true);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);

  const refreshPermissionStatus = useCallback(async () => {
    setIsCheckingPermission(true);
    try {
      const state = await getNotificationPermissionStatus();
      setPermission(state);
      return state;
    } finally {
      setIsCheckingPermission(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadInitialStatus() {
      const state = await getNotificationPermissionStatus();
      if (isMounted) {
        setPermission(state);
        setIsCheckingPermission(false);
      }
    }

    void loadInitialStatus();

    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void getNotificationPermissionStatus().then((state) => {
          if (isMounted) {
            setPermission(state);
            setIsCheckingPermission(false);
          }
        });
      }
    });

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  const enableNotifications =
    useCallback(async (): Promise<EnableNotificationsResult> => {
      setIsRequestingPermission(true);
      try {
        let state = await getNotificationPermissionStatus();
        if (state.status !== "granted" && state.canAskAgain) {
          state = await requestNotificationPermission();
        }
        setPermission(state);

        if (state.status === "granted") {
          await setNotificationsEnabled(true);
          return { granted: true, canAskAgain: state.canAskAgain };
        }

        await setNotificationsEnabled(false);
        return { granted: false, canAskAgain: state.canAskAgain };
      } finally {
        setIsRequestingPermission(false);
      }
    }, [setNotificationsEnabled]);

  const disableNotifications = useCallback(async () => {
    await setNotificationsEnabled(false);
  }, [setNotificationsEnabled]);

  const sendTest = useCallback(async () => {
    setIsSendingTest(true);
    try {
      const result = await sendTestNotification();
      await refreshPermissionStatus();
      return result;
    } finally {
      setIsSendingTest(false);
    }
  }, [refreshPermissionStatus]);

  const openSystemSettings = useCallback(async () => {
    await openSystemNotificationSettings();
  }, []);

  const reschedule = useCallback(async () => {
    await rescheduleAllNotificationsBestEffort();
  }, []);

  return {
    permissionStatus: permission.status,
    canAskAgain: permission.canAskAgain,
    isCheckingPermission,
    isRequestingPermission,
    isSendingTest,
    refreshPermissionStatus,
    enableNotifications,
    disableNotifications,
    sendTest,
    openSystemSettings,
    reschedule,
  };
}
