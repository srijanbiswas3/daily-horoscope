import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { parseBirthTime } from '../utils/birthTime';

const NOTIF_PREF_KEY = 'daily_horoscope_notifications_enabled_v1';
const NOTIF_TIME_KEY = 'daily_horoscope_notifications_time_v1';
const DEFAULT_REMINDER_TIME = '08:00 AM';
const ANDROID_CHANNEL_ID = 'daily-horoscope';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function loadNotificationsEnabled(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(NOTIF_PREF_KEY);
    // Default ON for new users until they explicitly toggle reminders off.
    return val !== 'false';
  } catch {
    return true;
  }
}

export async function ensureDefaultDailyReminder(signName?: string): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(NOTIF_PREF_KEY);
    if (saved !== null) return;
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(NOTIF_PREF_KEY, 'true');
      return;
    }
    await setDailyReminderEnabled(true, signName);
  } catch {
    // Ignore transient scheduling errors on startup
  }
}

export async function loadReminderTime(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(NOTIF_TIME_KEY);
    return saved && parseBirthTime(saved) ? saved : DEFAULT_REMINDER_TIME;
  } catch {
    return DEFAULT_REMINDER_TIME;
  }
}

export async function saveReminderTime(timeStr: string): Promise<void> {
  await AsyncStorage.setItem(NOTIF_TIME_KEY, timeStr).catch(() => {});
}

export async function setDailyReminderEnabled(
  enabled: boolean,
  signName?: string,
  timeOverride?: string
): Promise<{ enabled: boolean; message: string }> {
  const chosenTime = timeOverride ?? (await loadReminderTime());
  const parsed = parseBirthTime(chosenTime) ?? { hours: 8, minutes: 0 };

  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(NOTIF_PREF_KEY, String(enabled));
    return {
      enabled,
      message: enabled
        ? `Morning reminders (${chosenTime}) will activate on your Android/iOS build.`
        : 'Morning reminders turned off.',
    };
  }

  if (!enabled) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await AsyncStorage.setItem(NOTIF_PREF_KEY, 'false');
    return { enabled: false, message: 'Daily reminder turned off.' };
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const req = await Notifications.requestPermissionsAsync();
    finalStatus = req.status;
  }

  if (finalStatus !== 'granted') {
    await AsyncStorage.setItem(NOTIF_PREF_KEY, 'false');
    return {
      enabled: false,
      message: 'Notification permission denied. Enable it in device settings.',
    };
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'AstroDrop',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 100, 200],
      lightColor: '#E8C97A',
    });
  }

  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: signName ? `${signName} · Your Daily Shift Is Ready` : 'Your AstroDrop Is Ready',
      body: 'Tap to reveal today’s reading & claim your +1 Cosmic Token!',
      data: { route: 'today' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: parsed.hours,
      minute: parsed.minutes,
      ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
    },
  });

  await AsyncStorage.setItem(NOTIF_PREF_KEY, 'true');
  return { enabled: true, message: `Daily reminder scheduled for ${chosenTime}.` };
}
