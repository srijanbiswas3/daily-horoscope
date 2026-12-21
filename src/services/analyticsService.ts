import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getSupabaseClient } from '../lib/supabase';

export type AnalyticsEventName =
  | 'app_open'
  | 'onboarding_complete'
  | 'auth_success'
  | 'reading_viewed'
  | 'reading_feedback'
  | 'sign_explored'
  | 'share_tapped'
  | 'ai_question_asked'
  | 'paywall_opened'
  | 'coupon_applied'
  | 'token_spent'
  | 'streak_checkin';

const DISTINCT_ID_KEY = 'astrodrop_distinct_id_v1';
const APP_VERSION = '1.0.0';

const posthogKey = process.env.EXPO_PUBLIC_POSTHOG_KEY?.trim() ?? '';
const posthogHost =
  process.env.EXPO_PUBLIC_POSTHOG_HOST?.trim() || 'https://us.i.posthog.com';

let cachedDistinctId: string | null = null;
let currentUserId: string | null = null;

function generateDistinctId(): string {
  const randomPart = Math.random().toString(36).slice(2, 12);
  const timePart = Date.now().toString(36);
  return `ad_${timePart}_${randomPart}`;
}

async function getOrCreateDistinctId(): Promise<string> {
  if (cachedDistinctId) return cachedDistinctId;
  try {
    const existing = await AsyncStorage.getItem(DISTINCT_ID_KEY);
    if (existing && existing.length >= 6 && existing.length <= 80) {
      cachedDistinctId = existing;
      return existing;
    }
    const fresh = generateDistinctId();
    cachedDistinctId = fresh;
    await AsyncStorage.setItem(DISTINCT_ID_KEY, fresh);
    return fresh;
  } catch {
    cachedDistinctId = generateDistinctId();
    return cachedDistinctId;
  }
}

export function identifyAnalyticsUser(userId: string | null): void {
  const prev = currentUserId;
  currentUserId = userId;

  if (!posthogKey || !userId || userId === prev) return;
  void getOrCreateDistinctId().then((anonId) => {
    fetch(`${posthogHost.replace(/\/$/, '')}/capture/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: posthogKey,
        event: '$identify',
        distinct_id: userId,
        properties: {
          $anon_distinct_id: anonId,
          platform: Platform.OS,
          app_version: APP_VERSION,
        },
        timestamp: new Date().toISOString(),
      }),
    }).catch(() => {});
  });
}

function sanitizeProperties(properties: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      clean[key] = typeof value === 'string' ? value.slice(0, 120) : value;
    }
  }
  return clean;
}

export function trackEvent(
  event: AnalyticsEventName,
  properties: Record<string, unknown> = {}
): void {
  const safeProps = sanitizeProperties(properties);
  const platform =
    Platform.OS === 'android' || Platform.OS === 'ios' || Platform.OS === 'web'
      ? Platform.OS
      : 'web';

  void getOrCreateDistinctId().then((anonId) => {
    const distinctId = currentUserId ?? anonId;
    const enrichedProps = {
      ...safeProps,
      platform,
      app_version: APP_VERSION,
    };

    // 1. Built-in Supabase retention tracking ($0 commercial, zero extra accounts)
    const supabase = getSupabaseClient();
    if (supabase) {
      void supabase
        .from('analytics_events')
        .insert({
          user_id: currentUserId,
          distinct_id: distinctId,
          event,
          platform,
          properties: safeProps,
        })
        .then(() => {}, () => {});
    }

    // 2. Optional PostHog mirroring ($0 up to 1M events/mo, commercial OK)
    if (posthogKey) {
      fetch(`${posthogHost.replace(/\/$/, '')}/capture/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: posthogKey,
          event,
          distinct_id: distinctId,
          properties: enrichedProps,
          timestamp: new Date().toISOString(),
        }),
      }).catch(() => {
        // Never block UX on analytics failures
      });
    }
  });
}
