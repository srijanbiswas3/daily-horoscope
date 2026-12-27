import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File } from 'expo-file-system';
import { widgetsDirectory } from 'expo-widgets';
import { Platform } from 'react-native';
import { getDailyAstrologyMeme } from '../api/memeService';
import { loadUserProfile } from '../storage/profileStorage';
import {
  calculateMoonSign,
  calculateRisingSign,
  calculateSunSign,
} from '../utils/astronomy';
import { toLocalIsoDate } from '../utils/date';
import { personalizeReadingText } from '../utils/personalizeReading';
import { getZodiacSignById, getZodiacSignFromDob, ZodiacSignId } from '../utils/zodiac';
import BigThreeWidget from '../widgets/BigThreeWidget';
import DailyHoroscopeWidget from '../widgets/DailyHoroscopeWidget';
import DailyMemeWidget from '../widgets/DailyMemeWidget';
import { loadUserStats } from './retentionService';

const WIDGET_PAYLOAD_KEY = 'daily_horoscope_widget_teaser_v1';
const ASTROLOGY_SYSTEM_KEY = 'daily_horoscope_astrology_system_v1';
const LANGUAGE_KEY = 'daily_horoscope_language_v1';
const DAILY_MEME_KEY_PREFIX = 'astrodrop_daily_meme_v1:';
const HOROSCOPE_CACHE_PREFIX = 'horoscope_cache_v1:';

export interface WidgetTeaserData {
  signName: string;
  sunSign?: string;
  userName?: string;
  moonSign?: string;
  risingSign?: string;
  systemLabel?: string;
  streak: number;
  moonSummary: string;
  teaserLine: string;
  cautionLine?: string;
  deepLinkUrl: string;
  updatedAt: string;
}

function getWidgetDateLabel(date: Date = new Date()): string {
  try {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'Today';
  }
}

function splitWidgetReading(
  readingText?: string,
  userName?: string | null,
  signName?: string | null
): { teaserLine: string; cautionLine: string } {
  const raw = (readingText ?? '').trim();
  if (!raw) {
    return {
      teaserLine: 'Open AstroDrop once to load today’s personalized forecast.',
      cautionLine: '',
    };
  }
  const personalized = personalizeReadingText(raw, {
    userName,
    signName,
    period: 'daily',
  });
  const cautionIdx = personalized.indexOf('⚠️');
  const bodyRaw =
    cautionIdx >= 0 ? personalized.slice(0, cautionIdx) : personalized;
  const cautionRaw =
    cautionIdx >= 0
      ? personalized.slice(cautionIdx).replace(/^⚠️\s*/, '')
      : '';

  const body = bodyRaw.replace(/\s+/g, ' ').trim();
  const cautionLine = cautionRaw.replace(/\s+/g, ' ').trim().slice(0, 140);

  const maxChars = cautionLine ? 210 : 320;
  if (body.length <= maxChars) {
    return { teaserLine: body, cautionLine };
  }
  const sliced = body.slice(0, maxChars);
  const lastSentenceEnd = Math.max(
    sliced.lastIndexOf('. '),
    sliced.lastIndexOf('! '),
    sliced.lastIndexOf('? '),
    sliced.lastIndexOf('। ')
  );
  const teaserLine =
    lastSentenceEnd >= 90
      ? sliced.slice(0, lastSentenceEnd + 1).trim()
      : `${sliced.replace(/\s+\S*$/, '').trim()}…`;
  return { teaserLine, cautionLine };
}

function pushToNativeWidget(payload: WidgetTeaserData): void {
  try {
    const props = {
      signName: payload.signName,
      streak: payload.streak,
      moonSummary: payload.moonSummary,
      teaserLine: payload.teaserLine,
      cautionLine: payload.cautionLine ?? '',
      deepLinkUrl: payload.deepLinkUrl,
    };

    const bigThreeProps = {
      sunSign: payload.sunSign || payload.signName,
      moonSign: payload.moonSign || '—',
      risingSign: payload.risingSign || '—',
      systemLabel: payload.systemLabel || 'Vedic',
      deepLinkUrl: 'astrodrop://chart?from=big3_widget',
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
            moonSummary: getWidgetDateLabel(midnight),
            teaserLine: `New day for ${payload.signName} — open AstroDrop to sync today’s forecast.`,
            cautionLine: '',
          },
        },
      ]);
      BigThreeWidget.updateSnapshot(bigThreeProps);
      return;
    }

    DailyHoroscopeWidget.updateSnapshot(props);
    BigThreeWidget.updateSnapshot(bigThreeProps);
  } catch {
    // Ignore when native widget module isn't available (e.g., Expo Go or Web).
  }
}

/**
 * Stores today's personalized reading, caution note, & Big 3 snapshot for Android/iOS home-screen widgets
 * so the actual forecast is readable directly on the widget (no "tap to reveal" gate).
 */
export async function updateWidgetTeaser(params: {
  signName: string;
  sunSign?: string | null;
  userName?: string | null;
  streak: number;
  readingText?: string;
  moonSign?: string | null;
  risingSign?: string | null;
  systemLabel?: string;
}): Promise<WidgetTeaserData> {
  const { teaserLine, cautionLine } = splitWidgetReading(
    params.readingText,
    params.userName,
    params.signName
  );
  const payload: WidgetTeaserData = {
    signName: params.signName,
    sunSign: params.sunSign ?? params.signName,
    userName: params.userName ?? undefined,
    moonSign: params.moonSign ?? undefined,
    risingSign: params.risingSign ?? undefined,
    systemLabel: params.systemLabel ?? undefined,
    streak: params.streak,
    moonSummary: getWidgetDateLabel(),
    teaserLine,
    cautionLine,
    deepLinkUrl: 'astrodrop://today?from=widget',
    updatedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(WIDGET_PAYLOAD_KEY, JSON.stringify(payload));
  pushToNativeWidget(payload);
  return payload;
}

function normalizeFileUri(uri: string): string {
  // Java's File.toURI().toString() returns "file:/data/..." (single slash).
  // Normalize to standard RFC "file:///data/..." for expo-file-system & ImageDecoder.
  return uri.replace(/^file:\/(?!\/\/)/, 'file:///');
}

export async function updateDailyMemeWidget(params: {
  title: string;
  signName: string;
  subreddit: string;
  author: string;
  imageUrl: string;
}): Promise<void> {
  const credit = `Source: r/${params.subreddit} · u/${params.author}`;
  const deepLinkUrl = 'astrodrop://today?from=meme_widget';

  if (Platform.OS === 'web') {
    return;
  }

  let localImageUri = '';
  try {
    if (widgetsDirectory && params.imageUrl.startsWith('https://')) {
      const safeDirUri = normalizeFileUri(widgetsDirectory);
      const dir = new Directory(safeDirUri);
      if (!dir.exists) {
        dir.create({ intermediates: true, idempotent: true });
      }
      // Clean up older meme downloads so storage stays tiny and Glance never reuses a stale URI.
      try {
        for (const entry of dir.list()) {
          if (entry instanceof File && entry.name.startsWith('daily_meme_')) {
            entry.delete();
          }
        }
      } catch {
        // Ignore cleanup errors
      }

      const cleanPath = params.imageUrl.split('?')[0].toLowerCase();
      const ext =
        cleanPath.endsWith('.jpg') || cleanPath.endsWith('.jpeg')
          ? 'jpg'
          : cleanPath.endsWith('.webp')
          ? 'webp'
          : 'png';
      const target = new File(dir, `daily_meme_${Date.now()}.${ext}`);
      const downloaded = await File.downloadFileAsync(params.imageUrl, target, {
        idempotent: true,
      });
      if (downloaded.exists && (downloaded.size ?? 0) > 0) {
        localImageUri = normalizeFileUri(downloaded.uri);
      }
    }
  } catch {
    // Keep text fallback if widget directory or network image download is unavailable.
  }

  try {
    DailyMemeWidget.updateSnapshot({
      title: params.title,
      signName: params.signName,
      credit,
      imageUri: localImageUri,
      deepLinkUrl,
    });
  } catch {
    // Ignore when native widget module isn't registered yet.
  }
}

export async function loadWidgetTeaser(): Promise<WidgetTeaserData | null> {
  try {
    const raw = await AsyncStorage.getItem(WIDGET_PAYLOAD_KEY);
    return raw ? (JSON.parse(raw) as WidgetTeaserData) : null;
  } catch {
    return null;
  }
}

async function readCachedDailyReading(
  signName: string,
  system: 'vedic' | 'western'
): Promise<string | undefined> {
  try {
    const rawLang = (await AsyncStorage.getItem(LANGUAGE_KEY)) || 'en';
    const todayIso = toLocalIsoDate(new Date());
    const signId = signName.toLowerCase();
    const todayKey = `${HOROSCOPE_CACHE_PREFIX}${rawLang}:${system}:${signId}:daily:today:${todayIso}`;
    const lastKey = `${HOROSCOPE_CACHE_PREFIX}last:${rawLang}:${system}:${signId}:daily:today`;

    const raw =
      (await AsyncStorage.getItem(todayKey)) ??
      (await AsyncStorage.getItem(lastKey));
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { text?: string };
    return parsed?.text?.trim() || undefined;
  } catch {
    return undefined;
  }
}

async function syncCachedMemeWidget(signName: string): Promise<void> {
  try {
    const signId = signName.toLowerCase();
    const todayIso = toLocalIsoDate(new Date());
    const raw = await AsyncStorage.getItem(
      `${DAILY_MEME_KEY_PREFIX}${signId}:${todayIso}`
    );
    if (raw) {
      const parsed = JSON.parse(raw) as {
        title?: string;
        subreddit?: string;
        author?: string;
        url?: string;
      };
      if (parsed?.title && parsed?.url) {
        await updateDailyMemeWidget({
          title: parsed.title,
          signName,
          subreddit: parsed.subreddit || 'astrologymemes',
          author: parsed.author || 'reddit',
          imageUrl: parsed.url,
        });
        return;
      }
    }

    // Fetch today's sign-safe meme immediately so the widget never stays stuck on placeholder text.
    const signInfo = getZodiacSignById(signId as ZodiacSignId);
    const picked = await getDailyAstrologyMeme({
      signId,
      signName,
      rulingPlanet: signInfo?.rulingPlanet,
    });
    if (picked) {
      await updateDailyMemeWidget({
        title: picked.title,
        signName,
        subreddit: picked.subreddit,
        author: picked.author,
        imageUrl: picked.url,
      });
    }
  } catch {
    // Non-fatal
  }
}

export async function syncNativeWidgetFromStorage(): Promise<void> {
  const cached = await loadWidgetTeaser();

  try {
    const [profile, stats, rawSystem] = await Promise.all([
      loadUserProfile(),
      loadUserStats(),
      AsyncStorage.getItem(ASTROLOGY_SYSTEM_KEY),
    ]);
    const system: 'vedic' | 'western' = rawSystem === 'western' ? 'western' : 'vedic';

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
              timezone: profile.birthTimezone,
              system,
            })
          : null;
      const actualSunSign = sunCalc?.sign ?? fallbackSign?.name ?? 'Aries';
      const signName =
        system === 'vedic'
          ? risingCalc?.sign ?? moonCalc?.sign ?? actualSunSign
          : actualSunSign;

      const cachedDailyText = await readCachedDailyReading(signName, system);
      const readingText = cachedDailyText || cached?.teaserLine;

      await updateWidgetTeaser({
        signName,
        sunSign: actualSunSign,
        userName: profile.name,
        streak: stats.currentStreak,
        readingText,
        moonSign: moonCalc?.sign ?? null,
        risingSign: risingCalc?.sign ?? null,
        systemLabel: system === 'vedic' ? 'Vedic' : 'Western',
      });
      await syncCachedMemeWidget(signName);
      return;
    }

    if (cached && cached.signName && cached.signName !== 'AstroDrop') {
      pushToNativeWidget(cached);
      await syncCachedMemeWidget(cached.signName);
      return;
    }

    pushToNativeWidget({
      signName: 'AstroDrop',
      sunSign: '—',
      moonSign: '—',
      risingSign: '—',
      systemLabel: system === 'vedic' ? 'Vedic' : 'Western',
      streak: stats.currentStreak,
      moonSummary: getWidgetDateLabel(),
      teaserLine: 'Add your birth date in AstroDrop to display your daily reading right here.',
      cautionLine: '',
      deepLinkUrl: 'astrodrop://today?from=widget',
      updatedAt: new Date().toISOString(),
    });
  } catch {
    if (cached) {
      pushToNativeWidget(cached);
    }
  }
}
