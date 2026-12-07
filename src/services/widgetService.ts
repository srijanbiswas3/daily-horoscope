import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMoonPhase } from '../utils/astronomy';
import DailyHoroscopeWidget from '../widgets/DailyHoroscopeWidget';

const WIDGET_PAYLOAD_KEY = 'daily_horoscope_widget_teaser_v1';

export interface WidgetTeaserData {
  signName: string;
  streak: number;
  moonSummary: string;
  teaserLine: string;
  deepLinkUrl: string;
  updatedAt: string;
}

/**
 * Stores a deliberately truncated teaser for the Android/iOS home-screen widget.
 * Never reveals the full reading so tapping the widget opens the app and keeps the streak alive.
 */
export async function updateWidgetTeaser(params: {
  signName: string;
  streak: number;
}): Promise<WidgetTeaserData> {
  const moon = getMoonPhase();
  const payload: WidgetTeaserData = {
    signName: params.signName,
    streak: params.streak,
    moonSummary: `${moon.emoji} ${moon.name}`,
    teaserLine: `🔥 ${params.streak}d Streak · ${params.signName}: Your daily shift is ready — tap to reveal & claim +1 token`,
    deepLinkUrl: 'dailyhoroscope://today?from=widget',
    updatedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(WIDGET_PAYLOAD_KEY, JSON.stringify(payload));
  try {
    DailyHoroscopeWidget.updateSnapshot({
      signName: payload.signName,
      streak: payload.streak,
      moonSummary: payload.moonSummary,
      teaserLine: payload.teaserLine,
      deepLinkUrl: payload.deepLinkUrl,
    });
  } catch {
    // Ignore when native widget module isn't available (e.g., Expo Go or Web).
  }
  return payload;
}

export async function loadWidgetTeaser(): Promise<WidgetTeaserData | null> {
  try {
    const raw = await AsyncStorage.getItem(WIDGET_PAYLOAD_KEY);
    return raw ? (JSON.parse(raw) as WidgetTeaserData) : null;
  } catch {
    return null;
  }
}
