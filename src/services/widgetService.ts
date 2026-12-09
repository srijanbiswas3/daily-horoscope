import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getMoonPhase } from '../utils/astronomy';
import BigThreeWidget from '../widgets/BigThreeWidget';
import DailyHoroscopeWidget from '../widgets/DailyHoroscopeWidget';
import MoonPhaseWidget from '../widgets/MoonPhaseWidget';

const WIDGET_PAYLOAD_KEY = 'daily_horoscope_widget_teaser_v1';

export interface WidgetTeaserData {
  signName: string;
  moonSign?: string;
  risingSign?: string;
  systemLabel?: string;
  streak: number;
  moonSummary: string;
  teaserLine: string;
  deepLinkUrl: string;
  updatedAt: string;
}

function formatOneLineSnippet(readingText?: string): string {
  const cleaned = (readingText ?? '').replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return 'Tap to view today’s horoscope...';
  }
  if (cleaned.length <= 72) {
    return cleaned.endsWith('...') ? cleaned : `${cleaned}...`;
  }
  const sliced = cleaned.slice(0, 69).replace(/\s+\S*$/, '');
  return `${sliced || cleaned.slice(0, 69)}...`;
}

function pushToNativeWidget(payload: WidgetTeaserData): void {
  const moon = getMoonPhase();
  try {
    const props = {
      signName: payload.signName,
      streak: payload.streak,
      moonSummary: payload.moonSummary,
      teaserLine: payload.teaserLine,
      deepLinkUrl: payload.deepLinkUrl,
    };

    const moonProps = {
      moonEmoji: moon.emoji,
      moonName: moon.name,
      illuminationPct: moon.illuminationPct,
      streak: payload.streak,
      signName: payload.signName,
      deepLinkUrl: 'dailyhoroscope://today?from=moon_widget',
    };

    const bigThreeProps = {
      sunSign: payload.signName,
      moonSign: payload.moonSign || '—',
      risingSign: payload.risingSign || '—',
      systemLabel: payload.systemLabel || 'Vedic',
      deepLinkUrl: 'dailyhoroscope://today?from=big3_widget',
    };

    if (
      Platform.OS === 'ios' &&
      'updateTimeline' in DailyHoroscopeWidget &&
      typeof (DailyHoroscopeWidget as { updateTimeline?: unknown }).updateTimeline === 'function'
    ) {
      const midnight = new Date();
      midnight.setHours(24, 0, 5, 0);
      (
        DailyHoroscopeWidget as {
          updateTimeline: (entries: { date: Date; props: typeof props }[]) => void;
        }
      ).updateTimeline([
        { date: new Date(), props },
        {
          date: midnight,
          props: {
            ...props,
            teaserLine: `New ${payload.signName} reading ready — tap to reveal...`,
          },
        },
      ]);
      MoonPhaseWidget.updateSnapshot(moonProps);
      BigThreeWidget.updateSnapshot(bigThreeProps);
      return;
    }

    DailyHoroscopeWidget.updateSnapshot(props);
    MoonPhaseWidget.updateSnapshot(moonProps);
    BigThreeWidget.updateSnapshot(bigThreeProps);
  } catch {
    // Ignore when native widget module isn't available (e.g., Expo Go or Web).
  }
}

/**
 * Stores a 1-line truncated teaser for the Android/iOS home-screen widget.
 * Never reveals the full reading so tapping the widget opens the app to view today's horoscope.
 */
export async function updateWidgetTeaser(params: {
  signName: string;
  streak: number;
  readingText?: string;
  moonSign?: string | null;
  risingSign?: string | null;
  systemLabel?: string;
}): Promise<WidgetTeaserData> {
  const moon = getMoonPhase();
  const payload: WidgetTeaserData = {
    signName: params.signName,
    moonSign: params.moonSign ?? undefined,
    risingSign: params.risingSign ?? undefined,
    systemLabel: params.systemLabel ?? undefined,
    streak: params.streak,
    moonSummary: `${moon.emoji} ${moon.name}`,
    teaserLine: formatOneLineSnippet(params.readingText),
    deepLinkUrl: 'dailyhoroscope://today?from=widget',
    updatedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(WIDGET_PAYLOAD_KEY, JSON.stringify(payload));
  pushToNativeWidget(payload);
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

export async function syncNativeWidgetFromStorage(): Promise<void> {
  const cached = await loadWidgetTeaser();
  if (cached) {
    pushToNativeWidget(cached);
  }
}
