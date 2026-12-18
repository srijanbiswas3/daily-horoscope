import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { loadUserProfile } from '../storage/profileStorage';
import {
  calculateMoonSign,
  calculateRisingSign,
  calculateSunSign,
  getMoonPhase,
} from '../utils/astronomy';
import { getZodiacSignFromDob } from '../utils/zodiac';
import BigThreeWidget from '../widgets/BigThreeWidget';
import DailyHoroscopeWidget from '../widgets/DailyHoroscopeWidget';
import MoonPhaseWidget from '../widgets/MoonPhaseWidget';
import { loadUserStats } from './retentionService';

const WIDGET_PAYLOAD_KEY = 'daily_horoscope_widget_teaser_v1';
const ASTROLOGY_SYSTEM_KEY = 'daily_horoscope_astrology_system_v1';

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
    return 'Your daily cosmic forecast is ready — tap to reveal your full reading...';
  }
  if (cleaned.length <= 135) {
    return cleaned.endsWith('...') ? cleaned : `${cleaned}...`;
  }
  const sliced = cleaned.slice(0, 132).replace(/\s+\S*$/, '');
  return `${sliced || cleaned.slice(0, 132)}...`;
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
      deepLinkUrl: 'dailyhoroscope://explore?from=moon_widget',
    };

    const bigThreeProps = {
      sunSign: payload.signName,
      moonSign: payload.moonSign || '—',
      risingSign: payload.risingSign || '—',
      systemLabel: payload.systemLabel || 'Vedic',
      deepLinkUrl: 'dailyhoroscope://chart?from=big3_widget',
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
  if (cached && cached.signName && cached.signName !== 'Daily Horoscope') {
    pushToNativeWidget(cached);
    return;
  }

  try {
    const [profile, stats, rawSystem] = await Promise.all([
      loadUserProfile(),
      loadUserStats(),
      AsyncStorage.getItem(ASTROLOGY_SYSTEM_KEY),
    ]);
    const system: 'vedic' | 'western' = rawSystem === 'western' ? 'western' : 'vedic';
    const moon = getMoonPhase();

    if (profile?.dob) {
      const sunCalc = calculateSunSign({
        dobIso: profile.dob,
        birthTime: profile.birthTime,
        system,
      });
      const fallbackSign = getZodiacSignFromDob(profile.dob);
      const moonCalc = calculateMoonSign({
        dobIso: profile.dob,
        birthTime: profile.birthTime,
        system,
      });
      const risingCalc =
        profile.birthTime &&
        typeof profile.birthLat === 'number' &&
        typeof profile.birthLng === 'number'
          ? calculateRisingSign({
              dobIso: profile.dob,
              birthTime: profile.birthTime,
              lat: profile.birthLat,
              lng: profile.birthLng,
              system,
            })
          : null;
      const signName =
        system === 'vedic'
          ? risingCalc?.sign ?? moonCalc?.sign ?? sunCalc?.sign ?? fallbackSign?.name ?? 'Aries'
          : sunCalc?.sign ?? fallbackSign?.name ?? 'Aries';

      await updateWidgetTeaser({
        signName,
        streak: stats.currentStreak,
        readingText:
          cached?.teaserLine ||
          `Today's ${system === 'vedic' ? 'Vedic' : 'Western'} ${signName} reading & ${moon.name} insights are ready — tap to open`,
        moonSign: moonCalc?.sign ?? null,
        risingSign: risingCalc?.sign ?? null,
        systemLabel: system === 'vedic' ? 'Vedic' : 'Western',
      });
      return;
    }

    pushToNativeWidget({
      signName: 'Daily Horoscope',
      moonSign: '—',
      risingSign: '—',
      systemLabel: system === 'vedic' ? 'Vedic' : 'Western',
      streak: stats.currentStreak,
      moonSummary: `${moon.emoji} ${moon.name}`,
      teaserLine: `Tonight's ${moon.name} (${moon.illuminationPct}%) is live — tap to set your sign & read today's forecast...`,
      deepLinkUrl: 'dailyhoroscope://today?from=widget',
      updatedAt: new Date().toISOString(),
    });
  } catch {
    if (cached) {
      pushToNativeWidget(cached);
    }
  }
}
