import type * as ExpoNotifications from "expo-notifications";
import { Platform } from "react-native";

import type { TaskRecord } from "@/lib/task-types";

export const REMINDER_CHANNEL_ID = "daymark-reminders";
export const REMINDER_DATA_KIND = "task-reminder";

export type ReminderScheduleResult =
  | "scheduled"
  | "unsupported"
  | "permission-denied"
  | "blocked"
  | "past"
  | "failed";

type ReminderCancelResult = "cancelled" | "unsupported" | "failed";

let channelPromise: Promise<void> | null = null;
let handlerConfigured = false;
const taskOperations = new Map<string, Promise<unknown>>();

/** Keep expo-notifications out of the Web runtime until a native feature needs it. */
function getNotifications(): typeof ExpoNotifications {
  return require("expo-notifications") as typeof ExpoNotifications;
}

/** Serialize schedule/cancel work per task so quick complete + undo cannot race. */
function enqueueTaskOperation<T>(
  taskId: string,
  operation: () => Promise<T>,
): Promise<T> {
  const previous = taskOperations.get(taskId) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(operation);
  taskOperations.set(taskId, next);
  void next
    .finally(() => {
      if (taskOperations.get(taskId) === next) {
        taskOperations.delete(taskId);
      }
    })
    .catch(() => undefined);
  return next;
}

function notificationPermissionGranted(
  status: ExpoNotifications.NotificationPermissionsStatus,
): boolean {
  const Notifications = getNotifications();
  return (
    status.granted ||
    status.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL ||
    status.ios?.status === Notifications.IosAuthorizationStatus.EPHEMERAL
  );
}

function notificationDeliveryAllowed(
  status: ExpoNotifications.NotificationPermissionsStatus,
): boolean {
  if (!notificationPermissionGranted(status)) return false;
  if (Platform.OS === "ios" && status.ios?.allowsAlert === false) return false;
  return true;
}

async function androidChannelBlocked(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  try {
    const Notifications = getNotifications();
    const channel = await Notifications.getNotificationChannelAsync(REMINDER_CHANNEL_ID);
    return channel?.importance === Notifications.AndroidImportance.NONE;
  } catch {
    return false;
  }
}

/** Configure foreground presentation and the gentle Android reminder channel. */
export async function configureNotifications(): Promise<void> {
  if (Platform.OS === "web") return;
  const Notifications = getNotifications();

  if (!handlerConfigured) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        priority: Notifications.AndroidNotificationPriority.DEFAULT,
      }),
    });
    handlerConfigured = true;
  }

  if (Platform.OS === "android" && !channelPromise) {
    channelPromise = Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: "Daymark 提醒",
      description: "到点时轻轻提醒你还有一件小事",
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: "default",
      enableVibrate: true,
      vibrationPattern: [0, 180, 140, 180],
      lightColor: "#F59E0B",
      showBadge: true,
    })
      .then(() => undefined)
      .catch((error) => {
        channelPromise = null;
        console.warn("[Reminders] Failed to configure Android channel", error);
      });
  }

  await channelPromise;
}

/** Ask for notification permission only after the user opts into a reminder. */
export async function requestReminderPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;

  try {
    await configureNotifications();
    const Notifications = getNotifications();
    const current = await Notifications.getPermissionsAsync();
    if (notificationPermissionGranted(current)) return true;
    if (!current.canAskAgain) return false;

    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: false,
        allowSound: true,
      },
    });
    return notificationPermissionGranted(requested);
  } catch (error) {
    console.warn("[Reminders] Permission request failed", error);
    return false;
  }
}

function taskReminderId(
  notification: ExpoNotifications.NotificationRequest,
): string | null {
  const data = notification.content.data;
  if (!data || data.kind !== REMINDER_DATA_KIND) return null;
  return typeof data.taskId === "string" ? data.taskId : null;
}

async function cancelTaskReminderInternal(taskId: string): Promise<ReminderCancelResult> {
  if (Platform.OS === "web") return "unsupported";

  try {
    const Notifications = getNotifications();
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const matching = scheduled.filter(
      (notification) => taskReminderId(notification) === taskId,
    );
    await Promise.all(
      matching.map((notification) =>
        Notifications.cancelScheduledNotificationAsync(notification.identifier),
      ),
    );
    return "cancelled";
  } catch (error) {
    console.warn("[Reminders] Failed to cancel reminder", error);
    return "failed";
  }
}

/** Remove any scheduled notification associated with a task. */
export function cancelTaskReminder(taskId: string): Promise<ReminderCancelResult> {
  return enqueueTaskOperation(taskId, () => cancelTaskReminderInternal(taskId));
}

async function scheduleTaskReminderInternal(
  task: Pick<TaskRecord, "id" | "title" | "reminderAt" | "repeatRule">,
): Promise<ReminderScheduleResult> {
  if (Platform.OS === "web") return "unsupported";
  if (!task.reminderAt) return "failed";

  const date = new Date(task.reminderAt);
  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    return "past";
  }

  try {
    await configureNotifications();
    const Notifications = getNotifications();
    const permissions = await Notifications.getPermissionsAsync();
    if (!notificationPermissionGranted(permissions)) return "permission-denied";
    if (!notificationDeliveryAllowed(permissions) || (await androidChannelBlocked())) {
      return "blocked";
    }

    const cancelled = await cancelTaskReminderInternal(task.id);
    if (cancelled === "failed") return "failed";

    const channelId = REMINDER_CHANNEL_ID;
    const baseTrigger = { channelId };
    const triggers = task.repeatRule === "daily"
      ? [{ ...baseTrigger, type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: date.getHours(), minute: date.getMinutes() }]
      : task.repeatRule === "weekly"
        ? [{ ...baseTrigger, type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: date.getDay() + 1, hour: date.getHours(), minute: date.getMinutes() }]
        : task.repeatRule === "weekdays"
          ? [2, 3, 4, 5, 6].map((weekday) => ({ ...baseTrigger, type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour: date.getHours(), minute: date.getMinutes() }))
          : task.repeatRule === "custom-2" || task.repeatRule === "custom-3"
            ? [{ ...baseTrigger, type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: (task.repeatRule === "custom-2" ? 2 : 3) * 24 * 60 * 60, repeats: true }]
            : [{ ...baseTrigger, type: Notifications.SchedulableTriggerInputTypes.DATE, date }];
    await Promise.all(
      triggers.map((trigger) => Notifications.scheduleNotificationAsync({
        content: {
          title: "Daymark · 轻轻提醒",
          body: task.title,
          data: { kind: REMINDER_DATA_KIND, taskId: task.id },
          sound: "default",
          color: "#F59E0B",
          priority: Notifications.AndroidNotificationPriority.DEFAULT,
        },
        trigger,
      })),
    );
    return "scheduled";
  } catch (error) {
    console.warn("[Reminders] Failed to schedule reminder", error);
    return "failed";
  }
}

/** Schedule one local reminder without prompting for permission again. */
export function scheduleTaskReminder(
  task: Pick<TaskRecord, "id" | "title" | "reminderAt" | "repeatRule">,
): Promise<ReminderScheduleResult> {
  return enqueueTaskOperation(task.id, () => scheduleTaskReminderInternal(task));
}

export type ReminderDiagnosticItem = {
  taskId: string;
  title: string;
  /** ISO string of the next trigger time, or null when it cannot be derived. */
  triggerAt: string | null;
};

export type ReminderDiagnostics = {
  permission: "granted" | "denied" | "undetermined" | "unsupported";
  channelBlocked: boolean;
  scheduledCount: number;
  upcoming: ReminderDiagnosticItem[];
};

function triggerToNextDate(
  trigger: unknown,
  fallback: Date | null,
): Date | null {
  if (!trigger || typeof trigger !== "object") return fallback;
  const record = trigger as Record<string, unknown>;
  const hour = typeof record.hour === "number" ? record.hour : null;
  const minute = typeof record.minute === "number" ? record.minute : 0;
  if (record.type === "date" && typeof record.date === "number") {
    const date = new Date(record.date);
    return Number.isNaN(date.getTime()) ? fallback : date;
  }
  if (record.type === "date" && typeof record.date === "string") {
    const date = new Date(record.date);
    return Number.isNaN(date.getTime()) ? fallback : date;
  }
  if (hour === null) return fallback;
  const next = new Date();
  next.setHours(hour, minute, 0, 0);
  if (record.type === "daily") {
    if (next.getTime() <= Date.now()) next.setDate(next.getDate() + 1);
    return next;
  }
  if (record.type === "weekly" && typeof record.weekday === "number") {
    // expo-notifications weekdays are 1 (Sunday) .. 7 (Saturday).
    const targetDay = (record.weekday - 1) % 7;
    let delta = (targetDay - next.getDay() + 7) % 7;
    if (delta === 0 && next.getTime() <= Date.now()) delta = 7;
    next.setDate(next.getDate() + delta);
    return next;
  }
  return fallback;
}

/**
 * Read-only diagnostics for the reminder self-check card on the home screen:
 * notification permission, whether the Android channel is silenced, how many
 * Daymark reminders are currently scheduled, and the next ones with their
 * trigger times. Never prompts for permission and never reschedules.
 */
export async function getReminderDiagnostics(
  tasks: TaskRecord[] = [],
): Promise<ReminderDiagnostics> {
  if (Platform.OS === "web") {
    return {
      permission: "unsupported",
      channelBlocked: false,
      scheduledCount: 0,
      upcoming: [],
    };
  }

  try {
    const Notifications = getNotifications();
    const permissions = await Notifications.getPermissionsAsync();
    const permission: ReminderDiagnostics["permission"] =
      notificationPermissionGranted(permissions)
        ? "granted"
        : permissions.status === "denied"
          ? "denied"
          : "undetermined";
    const channelBlocked = await androidChannelBlocked();
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const taskById = new Map(tasks.map((task) => [task.id, task]));
    const items: ReminderDiagnosticItem[] = [];
    for (const notification of scheduled) {
      const taskId = taskReminderId(notification);
      if (!taskId) continue;
      const task = taskById.get(taskId);
      const reminderAt = task?.reminderAt ? new Date(task.reminderAt) : null;
      const next = triggerToNextDate(
        notification.trigger,
        reminderAt && !Number.isNaN(reminderAt.getTime()) ? reminderAt : null,
      );
      items.push({
        taskId,
        title: task?.title ?? (typeof notification.content.body === "string" ? notification.content.body : "任务提醒"),
        triggerAt: next ? next.toISOString() : null,
      });
    }
    items.sort((left, right) => {
      if (!left.triggerAt) return 1;
      if (!right.triggerAt) return -1;
      return left.triggerAt.localeCompare(right.triggerAt);
    });
    return {
      permission,
      channelBlocked,
      scheduledCount: items.length,
      upcoming: items.slice(0, 5),
    };
  } catch (error) {
    console.warn("[Reminders] Failed to read reminder diagnostics", error);
    return {
      permission: "undetermined",
      channelBlocked: false,
      scheduledCount: 0,
      upcoming: [],
    };
  }
}

/**
 * Reconcile native scheduled notifications with the current task list without
 * prompting the user. Cancellation runs even when notification permission is
 * unavailable; only new schedules require permission.
 */
export async function syncTaskReminders(tasks: TaskRecord[]): Promise<void> {
  if (Platform.OS === "web") return;

  try {
    const Notifications = getNotifications();
    const permissions = await Notifications.getPermissionsAsync();
    const canSchedule = notificationPermissionGranted(permissions);
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const taskReminders = scheduled.filter((notification) =>
      Boolean(taskReminderId(notification)),
    );
    const seenTaskIds = new Set<string>();
    const now = Date.now();
    const activeReminders = new Map(
      tasks
        .filter(
          (task) =>
            !task.completed &&
            task.reminderAt &&
            new Date(task.reminderAt).getTime() > now,
        )
        .map((task) => [task.id, task]),
    );

    await Promise.all(
      taskReminders.map(async (notification) => {
        const taskId = taskReminderId(notification);
        if (!taskId) return;
        if (!activeReminders.has(taskId) || seenTaskIds.has(taskId)) {
          await cancelTaskReminder(taskId);
          return;
        }
        seenTaskIds.add(taskId);
      }),
    );

    if (!canSchedule) return;

    const missing = [...activeReminders.values()].filter(
      (task) => !seenTaskIds.has(task.id),
    );
    await Promise.all(missing.map((task) => scheduleTaskReminder(task)));
  } catch (error) {
    console.warn("[Reminders] Failed to reconcile reminders", error);
  }
}
