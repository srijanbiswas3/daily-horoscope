import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabaseClient } from '../lib/supabase';

export type PlanTier = 'free' | 'premium';

const PLAN_STORAGE_KEY = 'daily_horoscope_plan_tier_v1';
const TOKENS_STORAGE_KEY = 'daily_horoscope_tokens_balance_v1';
const UNLOCKS_STORAGE_KEY = 'daily_horoscope_token_unlocks_v1';
const SIGNUP_BONUS_CLAIMED_PREFIX = 'daily_horoscope_signup_bonus_claimed_v1:';
const GUEST_STARTER_TOKENS = 0;
const SIGNUP_BONUS_TOKENS = 15;
export const TOKEN_COST_PER_QUESTION = 5;
export const DOB_CHANGE_TOKEN_COST = 5;

export type TokenUnlockFeature =
  | 'ai_question'
  | 'compatibility_match'
  | 'dosha_reveal'
  | 'dob_change'
  | 'theme';

export function isDevMode(): boolean {
  // Never allow client-side dev tools or free entitlement grants in production builds.
  if (typeof __DEV__ === 'undefined' || !__DEV__) {
    return false;
  }
  return (
    process.env.EXPO_PUBLIC_ENABLE_DEV_TOOLS?.trim().toLowerCase() === 'true'
  );
}

export function getConfiguredCouponCode(): string | null {
  const code = process.env.EXPO_PUBLIC_DEV_COUPON_CODE?.trim().toUpperCase();
  return code ? code : null;
}

export async function loadPlanTier(): Promise<PlanTier> {
  try {
    const val = await AsyncStorage.getItem(PLAN_STORAGE_KEY);
    return val === 'premium' ? 'premium' : 'free';
  } catch {
    return 'free';
  }
}

export async function savePlanTier(tier: PlanTier): Promise<PlanTier> {
  await AsyncStorage.setItem(PLAN_STORAGE_KEY, tier);
  return tier;
}

export async function loadVerifiedPlanTier(userId?: string | null): Promise<PlanTier> {
  const supabase = getSupabaseClient();
  if (userId && supabase) {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('status, expires_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (!error) {
      const isActive =
        Boolean(data) &&
        (data?.status === 'active' || data?.status === 'trialing') &&
        (!data?.expires_at || new Date(data.expires_at).getTime() > Date.now());
      const verified: PlanTier = isActive ? 'premium' : 'free';
      await AsyncStorage.setItem(PLAN_STORAGE_KEY, verified).catch(() => {});
      return verified;
    }
    // Never grant Plus from stale local storage if server check fails for a signed-in user.
    return 'free';
  }

  if (supabase && !isDevMode()) {
    await AsyncStorage.setItem(PLAN_STORAGE_KEY, 'free').catch(() => {});
    return 'free';
  }

  return loadPlanTier();
}

export async function loadTokenBalance(userId?: string | null): Promise<number> {
  if (userId) {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('profiles')
        .select('tokens_balance')
        .eq('id', userId)
        .maybeSingle();

      if (data && typeof data.tokens_balance === 'number') {
        await AsyncStorage.setItem(TOKENS_STORAGE_KEY, String(data.tokens_balance));
        return data.tokens_balance;
      }
      // Server (public.profiles default 15) grants the 15-token sign-up bonus once the profile row is created.
      return GUEST_STARTER_TOKENS;
    }

    const claimedKey = `${SIGNUP_BONUS_CLAIMED_PREFIX}${userId}`;
    const alreadyClaimed = (await AsyncStorage.getItem(claimedKey).catch(() => null)) === '1';
    if (!alreadyClaimed) {
      const rawLocal = await AsyncStorage.getItem(TOKENS_STORAGE_KEY).catch(() => null);
      const existingLocal =
        rawLocal !== null && Number.isFinite(Number(rawLocal)) ? Math.max(0, Number(rawLocal)) : 0;
      const withBonus = existingLocal + SIGNUP_BONUS_TOKENS;
      await AsyncStorage.setItem(claimedKey, '1').catch(() => {});
      return persistTokenBalance(withBonus, userId);
    }
  }

  if (!userId && getSupabaseClient() && !isDevMode()) {
    await AsyncStorage.setItem(TOKENS_STORAGE_KEY, String(GUEST_STARTER_TOKENS)).catch(() => {});
    return GUEST_STARTER_TOKENS;
  }

  try {
    const raw = await AsyncStorage.getItem(TOKENS_STORAGE_KEY);
    if (raw === null) {
      await AsyncStorage.setItem(TOKENS_STORAGE_KEY, String(GUEST_STARTER_TOKENS));
      return GUEST_STARTER_TOKENS;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : GUEST_STARTER_TOKENS;
  } catch {
    return GUEST_STARTER_TOKENS;
  }
}

async function persistTokenBalance(nextBalance: number, userId?: string | null): Promise<number> {
  const clamped = Math.max(0, Math.trunc(nextBalance));
  await AsyncStorage.setItem(TOKENS_STORAGE_KEY, String(clamped));

  if (userId) {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase
        .from('profiles')
        .update({ tokens_balance: clamped, updated_at: new Date().toISOString() })
        .eq('id', userId);
    }
  }
  return clamped;
}

interface LocalUnlockEntry {
  key: string;
  unlockedAt: number;
}

async function recordLocalUnlock(
  feature: TokenUnlockFeature,
  targetKey: string
): Promise<void> {
  if (!targetKey || feature === 'ai_question') return;
  try {
    const raw = await AsyncStorage.getItem(UNLOCKS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, (string | LocalUnlockEntry)[]>) : {};
    const list = Array.isArray(parsed[feature]) ? parsed[feature] : [];
    const filtered = list.filter(
      (item) => (typeof item === 'string' ? item : item.key) !== targetKey
    );
    filtered.push({ key: targetKey, unlockedAt: Date.now() });
    parsed[feature] = filtered;
    await AsyncStorage.setItem(UNLOCKS_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore cache write errors
  }
}

export async function loadUnlockedTargets(
  feature: TokenUnlockFeature,
  userId?: string | null,
  maxAgeHours?: number
): Promise<string[]> {
  const cutoffMs =
    typeof maxAgeHours === 'number' && maxAgeHours > 0
      ? Date.now() - maxAgeHours * 60 * 60 * 1000
      : 0;

  let localEntries: LocalUnlockEntry[] = [];
  try {
    const raw = await AsyncStorage.getItem(UNLOCKS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, (string | LocalUnlockEntry)[]>) : {};
    if (Array.isArray(parsed[feature])) {
      localEntries = parsed[feature]
        .map((item) =>
          typeof item === 'string'
            ? { key: item, unlockedAt: cutoffMs > 0 ? 0 : Date.now() }
            : item
        )
        .filter((entry) => entry && typeof entry.key === 'string' && entry.unlockedAt >= cutoffMs);
    }
  } catch {
    localEntries = [];
  }

  const localKeys = localEntries.map((e) => e.key);

  if (userId) {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('token_unlocks')
        .select('target_key, created_at')
        .eq('user_id', userId)
        .eq('feature', feature);

      if (cutoffMs > 0) {
        query = query.gte('created_at', new Date(cutoffMs).toISOString());
      }

      const { data, error } = await query;

      if (!error && Array.isArray(data)) {
        const cloudEntries: LocalUnlockEntry[] = data
          .filter((row) => typeof row.target_key === 'string' && row.target_key.length > 0)
          .map((row) => ({
            key: row.target_key as string,
            unlockedAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
          }));

        // Trust server-verified unlocks strictly for signed-in users so local storage edits cannot grant free unlocks.
        try {
          const raw = await AsyncStorage.getItem(UNLOCKS_STORAGE_KEY);
          const parsed = raw ? (JSON.parse(raw) as Record<string, (string | LocalUnlockEntry)[]>) : {};
          parsed[feature] = cloudEntries;
          await AsyncStorage.setItem(UNLOCKS_STORAGE_KEY, JSON.stringify(parsed));
        } catch {
          // Ignore cache write errors
        }
        return Array.from(new Set(cloudEntries.map((e) => e.key)));
      }
      // Fail closed on cloud fetch errors for signed-in users.
      return [];
    }
  }

  return Array.from(new Set(localKeys));
}

export async function spendCosmicToken(
  userId?: string | null,
  cost: number = TOKEN_COST_PER_QUESTION,
  feature: TokenUnlockFeature = 'ai_question',
  targetKey: string = ''
): Promise<{ ok: boolean; remaining: number }> {
  if (userId) {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('spend_cosmic_tokens', {
        p_cost: cost,
        p_feature: feature,
        p_target_key: targetKey,
      });

      if (!error && data && typeof data === 'object') {
        const result = data as { ok?: boolean; remaining?: number };
        const remaining =
          typeof result.remaining === 'number'
            ? result.remaining
            : await loadTokenBalance(userId);
        await AsyncStorage.setItem(TOKENS_STORAGE_KEY, String(remaining));
        if (result.ok) {
          await recordLocalUnlock(feature, targetKey);
          return { ok: true, remaining };
        }
        return { ok: false, remaining };
      }

      // Do not fall back to client-side balance mutation when Supabase is configured.
      const serverBalance = await loadTokenBalance(userId);
      return { ok: false, remaining: serverBalance };
    }
  }

  const current = await loadTokenBalance(null);
  if (current < cost) {
    return { ok: false, remaining: current };
  }
  const remaining = await persistTokenBalance(current - cost, null);
  await recordLocalUnlock(feature, targetKey);
  return { ok: true, remaining };
}

export async function addCosmicTokens(
  amount: number,
  userId?: string | null
): Promise<number> {
  // Server-backed accounts cannot mint tokens client-side; return verified server balance unless in dev mode.
  if (userId && getSupabaseClient() && !isDevMode()) {
    return loadTokenBalance(userId);
  }
  const current = await loadTokenBalance(userId);
  return persistTokenBalance(current + amount, userId);
}
