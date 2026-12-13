import * as Notifications from "expo-notifications";

import { CATEGORY_IDS, SEED_PLANS, SEED_SERVICES } from "@/database";
import {
  createTestDatabase,
  type TestDatabaseHandle,
} from "@/database/testing/createTestDatabase";
import { createVariableExpense } from "@/services/expenses";
import { createFixedExpense } from "@/services/fixed-expenses";
import {
  NOTIFICATION_CHANNEL_ID,
  rescheduleAllNotifications,
  sendTestNotification,
} from "@/services/notifications";
import {
  setNotificationsDaysBefore,
  setNotificationsEnabled,
  setNotificationsIncludeVariable,
  setNotificationsTime,
  setPrivacyMode,
} from "@/services/settings/settingsService";

jest.mock("expo-crypto", () => ({
  randomUUID: jest.fn(() => crypto.randomUUID()),
}));

jest.mock("expo-notifications", () => ({
  SchedulableTriggerInputTypes: {
    DATE: "date",
  },
  AndroidImportance: {
    DEFAULT: 3,
  },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn().mockResolvedValue(null),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn().mockResolvedValue(undefined),
  scheduleNotificationAsync: jest.fn().mockResolvedValue("notif-id"),
}));

const mockedNotifications = jest.mocked(Notifications);

describe("notificationService", () => {
  let handle: TestDatabaseHandle;

  beforeEach(async () => {
    jest.clearAllMocks();
    handle = await createTestDatabase();
    mockedNotifications.getPermissionsAsync.mockResolvedValue({
      status: "granted",
      canAskAgain: true,
      granted: true,
      expires: "never",
    } as Notifications.PermissionResponse);
  });

  afterEach(() => {
    handle.close();
  });

  it("cancels previous schedules and reschedules idempotently with DATE trigger and channelId", async () => {
    const netflix = SEED_SERVICES.find((item) => item.name === "Netflix")!;
    const netflixPlan = SEED_PLANS.find((item) => item.serviceId === netflix.id)!;

    await createFixedExpense(
      {
        serviceId: netflix.id,
        planId: netflixPlan.id,
        amountCents: 5990,
        startDate: "2026-08-15",
      },
      { db: handle.db, referenceYearMonth: "2026-08" },
    );

    await createVariableExpense(
      {
        title: "Dentista",
        amountCents: 22000,
        categoryId: CATEGORY_IDS.EDUCACAO,
        expenseDate: "2026-08-20",
      },
      handle.db,
    );

    await setNotificationsEnabled(true, handle.db);
    await setNotificationsDaysBefore(1, handle.db);
    await setNotificationsTime("09:00", handle.db);
    await setNotificationsIncludeVariable(true, handle.db);

    jest.clearAllMocks();

    const now = new Date(2026, 7, 1, 8, 0, 0, 0).getTime();

    const first = await rescheduleAllNotifications({
      db: handle.db,
      todayIsoDate: "2026-08-01",
      nowTimestamp: now,
    });

    const second = await rescheduleAllNotifications({
      db: handle.db,
      todayIsoDate: "2026-08-01",
      nowTimestamp: now,
    });

    // Aug 15 (fixed), Aug 20 (variable), Sep 15 (fixed) => 3 reminders each run
    expect(first).toEqual({ scheduledCount: 3 });
    expect(second).toEqual({ scheduledCount: 3 });
    expect(
      mockedNotifications.cancelAllScheduledNotificationsAsync,
    ).toHaveBeenCalledTimes(2);
    expect(mockedNotifications.scheduleNotificationAsync).toHaveBeenCalledTimes(
      6,
    );

    const firstScheduledArg =
      mockedNotifications.scheduleNotificationAsync.mock.calls[0][0];
    expect(firstScheduledArg.content.title).toBe("Netflix vence amanhã");
    expect(firstScheduledArg.content.body).toBe("Valor previsto: R$ 59,90");
    expect(firstScheduledArg.trigger).toEqual(
      expect.objectContaining({
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        channelId: NOTIFICATION_CHANNEL_ID,
      }),
    );
  });

  it("cancels all scheduled notifications and schedules nothing when user disables reminders", async () => {
    await setNotificationsEnabled(false, handle.db);
    jest.clearAllMocks();

    const result = await rescheduleAllNotifications({
      db: handle.db,
      todayIsoDate: "2026-08-01",
      nowTimestamp: new Date(2026, 7, 1, 8, 0, 0, 0).getTime(),
    });

    expect(result).toEqual({ scheduledCount: 0, skippedReason: "disabled" });
    expect(
      mockedNotifications.cancelAllScheduledNotificationsAsync,
    ).toHaveBeenCalledTimes(1);
    expect(
      mockedNotifications.scheduleNotificationAsync,
    ).not.toHaveBeenCalled();
  });

  it("fails safely without scheduling when notification permission is denied", async () => {
    await setNotificationsEnabled(true, handle.db);
    mockedNotifications.getPermissionsAsync.mockResolvedValue({
      status: "denied",
      canAskAgain: false,
      granted: false,
      expires: "never",
    } as Notifications.PermissionResponse);
    jest.clearAllMocks();

    const result = await rescheduleAllNotifications({
      db: handle.db,
      todayIsoDate: "2026-08-01",
      nowTimestamp: new Date(2026, 7, 1, 8, 0, 0, 0).getTime(),
    });

    expect(result).toEqual({
      scheduledCount: 0,
      skippedReason: "permission_denied",
    });
    expect(
      mockedNotifications.cancelAllScheduledNotificationsAsync,
    ).toHaveBeenCalledTimes(1);
    expect(
      mockedNotifications.scheduleNotificationAsync,
    ).not.toHaveBeenCalled();
  });

  it("sends a test notification respecting privacy mode and denies cleanly when permission is missing", async () => {
    await setPrivacyMode(true, handle.db);
    jest.clearAllMocks();

    const okResult = await sendTestNotification({ db: handle.db });
    expect(okResult).toEqual({ ok: true });
    expect(
      mockedNotifications.scheduleNotificationAsync,
    ).toHaveBeenCalledTimes(1);
    expect(
      mockedNotifications.scheduleNotificationAsync.mock.calls[0][0].content
        .body,
    ).not.toContain("R$");

    mockedNotifications.getPermissionsAsync.mockResolvedValue({
      status: "denied",
      canAskAgain: false,
      granted: false,
      expires: "never",
    } as Notifications.PermissionResponse);

    const deniedResult = await sendTestNotification({ db: handle.db });
    expect(deniedResult.ok).toBe(false);
    expect(deniedResult.error).toBeTruthy();
  });
});
