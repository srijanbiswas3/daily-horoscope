import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const NOTIF_PREF_KEY = 'daily_horoscope_notifications_enabled_v1';

export async function loadNotificationsEnabled(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(NOTIF_PREF_KEY)) === 'true';
  } catch {
    return false;
  }
}

export async function setDailyReminderEnabled(
  enabled: boolean,
  signName?: string
): Promise<{ enabled: boolean; message: string }> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(NOTIF_PREF_KEY, String(enabled));
    return {
      enabled,
      message: enabled
        ? 'Morning reminders will activate on your Android/iOS build.'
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

  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: signName ? `${signName} · Your Daily Shift Is Ready` : 'Your Daily Horoscope Is Ready',
      body: 'Tap to reveal today’s reading & claim your +1 Cosmic Token!',
      data: { route: 'today' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 8,
      minute: 0,
    },
  });

  await AsyncStorage.setItem(NOTIF_PREF_KEY, 'true');
  return { enabled: true, message: 'Daily 8:00 AM reminder scheduled.' };
}
