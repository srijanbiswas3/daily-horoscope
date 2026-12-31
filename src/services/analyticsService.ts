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
  | 'streak_checkin'
  | 'screen_viewed'
  | 'checkout_clicked'
  | 'feature_clicked'
  | 'app_error';

const DISTINCT_ID_KEY = 'astrodrop_distinct_id_v1';
const APP_VERSION = '1.0.0';
const MAX_ERRORS_PER_SESSION = 10;

const posthogKey = process.env.EXPO_PUBLIC_POSTHOG_KEY?.trim() ?? '';
const posthogHost =
  process.env.EXPO_PUBLIC_POSTHOG_HOST?.trim() || 'https://us.i.posthog.com';

let cachedDistinctId: string | null = null;
let currentUserId: string | null = null;
let currentScreen = 'unknown';
let errorsReportedThisSession = 0;
let lastErrorSignature = '';
let globalHandlersInstalled = false;

function currentPlatform(): 'android' | 'ios' | 'web' {
  return Platform.OS === 'android' || Platform.OS === 'ios' || Platform.OS === 'web'
    ? Platform.OS
    : 'web';
}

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

export function setCurrentScreen(screen: string): void {
  const clean = screen.trim().slice(0, 64);
  if (clean) currentScreen = clean;
}

export function getCurrentScreen(): string {
  return currentScreen;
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
          platform: currentPlatform(),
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
      clean[key] = typeof value === 'string' ? value.slice(0, 140) : value;
    }
  }
  return clean;
}

export function trackEvent(
  event: AnalyticsEventName,
  properties: Record<string, unknown> = {}
): void {
  const safeProps = sanitizeProperties({ screen: currentScreen, ...properties });
  const platform = currentPlatform();

  void getOrCreateDistinctId().then((anonId) => {
    const distinctId = currentUserId ?? anonId;
    const enrichedProps = {
      ...safeProps,
      platform,
      app_version: APP_VERSION,
    };

    // 1. Built-in Supabase tracking ($0 commercial, easy Excel/CSV export)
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

export function trackScreenView(screen: string, properties: Record<string, unknown> = {}): void {
  const clean = screen.trim().slice(0, 64);
  if (!clean) return;
  setCurrentScreen(clean);
  trackEvent('screen_viewed', { screen: clean, ...properties });
}

export function trackCheckoutClick(params: {
  productId: string;
  kind: 'combo' | 'tokens';
  stage: 'selected' | 'confirm_clicked' | 'signin_required';
  currency: string;
  amountMinor: number;
  couponCode?: string | null;
}): void {
  trackEvent('checkout_clicked', {
    product: params.productId,
    kind: params.kind,
    stage: params.stage,
    currency: params.currency,
    amount_minor: params.amountMinor,
    coupon: params.couponCode || null,
  });
}

export function trackFeatureClick(
  action: string,
  properties: Record<string, unknown> = {}
): void {
  trackEvent('feature_clicked', { action: action.slice(0, 64), ...properties });
}

/**
 * Logs JS / UI / unhandled promise crashes to Supabase `public.app_crashes`
 * (full stack trace) + a lightweight `app_error` row in `public.analytics_events`.
 * Deduplicated & capped at 10 reports/session so error loops never spam the DB.
 */
export function reportAppError(
  error: unknown,
  opts: { source?: string; fatal?: boolean; extraStack?: string } = {}
): void {
  if (errorsReportedThisSession >= MAX_ERRORS_PER_SESSION) return;
  const errObj = error instanceof Error ? error : null;
  const rawMessage = errObj?.message || (typeof error === 'string' ? error : String(error ?? 'Unknown error'));
  const message = rawMessage.trim().slice(0, 600) || 'Unknown error';
  const rawStack = [errObj?.stack, opts.extraStack].filter(Boolean).join('\n').trim();
  const stack = rawStack ? rawStack.slice(0, 4000) : null;
  const source = (opts.source || 'js').slice(0, 40);
  const fatal = Boolean(opts.fatal);
  const sig = `${source}:${currentScreen}:${message.slice(0, 120)}`;
  if (sig === lastErrorSignature) return;
  lastErrorSignature = sig;
  errorsReportedThisSession += 1;

  const platform = currentPlatform();
  void getOrCreateDistinctId().then((anonId) => {
    const distinctId = currentUserId ?? anonId;
    const supabase = getSupabaseClient();
    if (supabase) {
      void supabase
        .from('app_crashes')
        .insert({
          user_id: currentUserId,
          distinct_id: distinctId,
          platform,
          app_version: APP_VERSION,
          screen: currentScreen,
          source,
          is_fatal: fatal,
          message,
          stack,
        })
        .then(() => {}, () => {});
    }

    trackEvent('app_error', {
      source,
      fatal,
      message: message.slice(0, 140),
    });
  });
}

/**
 * Installs lightweight global crash & unhandled rejection listeners (Web + Android + iOS).
 * Safe to call once at app boot.
 */
export function installGlobalCrashHandlers(): void {
  if (globalHandlersInstalled) return;
  globalHandlersInstalled = true;

  // React Native global JS error handler (Android & iOS)
  const g = globalThis as {
    ErrorUtils?: {
      getGlobalHandler?: () => ((err: unknown, isFatal?: boolean) => void) | undefined;
      setGlobalHandler?: (fn: (err: unknown, isFatal?: boolean) => void) => void;
    };
  };
  if (g.ErrorUtils?.setGlobalHandler) {
    const prev = g.ErrorUtils.getGlobalHandler?.();
    g.ErrorUtils.setGlobalHandler((err: unknown, isFatal?: boolean) => {
      reportAppError(err, { source: 'rn_global', fatal: Boolean(isFatal) });
      if (typeof prev === 'function') prev(err, isFatal);
    });
  }

  // Web global error + unhandled promise rejection listeners
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.addEventListener('error', (event) => {
      reportAppError(event.error ?? event.message, {
        source: 'web_error',
        fatal: false,
      });
    });
    window.addEventListener('unhandledrejection', (event) => {
      reportAppError(event.reason, {
        source: 'web_promise',
        fatal: false,
      });
    });
  }
}
