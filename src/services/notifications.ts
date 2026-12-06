import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DAILY_RIDE_CHANNEL_ID = 'daily-ride-reminders';
let isHandlerConfigured = false;

async function loadNotifications() {
  const Notifications = await import('expo-notifications');
  if (!isHandlerConfigured) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    isHandlerConfigured = true;
  }
  return Notifications;
}

function isExpoGo() {
  return Constants.executionEnvironment === 'storeClient';
}

async function ensureAndroidChannel(
  Notifications: typeof import('expo-notifications'),
) {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync(DAILY_RIDE_CHANNEL_ID, {
    name: 'Daily riding log',
    description: 'Reminders to record the distance ridden today.',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export async function enableDailyRideReminder(
  hour: number,
  minute: number,
  previousIdentifier: string | null,
) {
  if (isExpoGo()) {
    throw new Error(
      'Daily notifications are unavailable in Expo Go. Install a development or release build to enable them.',
    );
  }

  const Notifications = await loadNotifications();
  await ensureAndroidChannel(Notifications);

  const existingPermission = await Notifications.getPermissionsAsync();
  const permission =
    existingPermission.status === 'granted'
      ? existingPermission
      : await Notifications.requestPermissionsAsync();

  if (permission.status !== 'granted') {
    throw new Error(
      'Notification permission was not granted. Enable it in device settings to use daily reminders.',
    );
  }

  if (previousIdentifier) {
    await Notifications.cancelScheduledNotificationAsync(previousIdentifier);
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Update your motorcycle mileage',
      body: 'Record how many kilometres you rode today.',
      data: { destination: 'add-ride' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: DAILY_RIDE_CHANNEL_ID,
    },
  });
}

export async function disableDailyRideReminder(
  notificationIdentifier: string | null,
) {
  if (notificationIdentifier) {
    const Notifications = await loadNotifications();
    await Notifications.cancelScheduledNotificationAsync(
      notificationIdentifier,
    );
  }
}

export async function notifyOilChangeDue(motorcycleName: string) {
  if (isExpoGo()) {
    return;
  }

  const Notifications = await loadNotifications();
  const permission = await Notifications.getPermissionsAsync();
  if (permission.status !== 'granted') {
    return;
  }

  await ensureAndroidChannel(Notifications);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Oil change due',
      body: `${motorcycleName} has reached its oil-change interval.`,
      data: { destination: 'dashboard' },
    },
    trigger: null,
  });
}
