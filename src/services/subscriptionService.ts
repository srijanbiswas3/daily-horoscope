import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabaseClient } from '../lib/supabase';

export type PlanTier = 'free' | 'premium';

const PLAN_STORAGE_KEY = 'daily_horoscope_plan_tier_v1';
const TOKENS_STORAGE_KEY = 'daily_horoscope_tokens_balance_v1';
const DEFAULT_STARTER_TOKENS = 15;
export const TOKEN_COST_PER_QUESTION = 5;

export function isDevMode(): boolean {
  return typeof __DEV__ !== 'undefined' && __DEV__;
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
  if (userId) {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('subscriptions')
        .select('status, expires_at')
        .eq('user_id', userId)
        .maybeSingle();

      if (data && (data.status === 'active' || data.status === 'trialing')) {
        if (!data.expires_at || new Date(data.expires_at).getTime() > Date.now()) {
          return 'premium';
        }
      }
    }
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
    }
  }

  try {
    const raw = await AsyncStorage.getItem(TOKENS_STORAGE_KEY);
    if (raw === null) {
      await AsyncStorage.setItem(TOKENS_STORAGE_KEY, String(DEFAULT_STARTER_TOKENS));
      return DEFAULT_STARTER_TOKENS;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_STARTER_TOKENS;
  } catch {
    return DEFAULT_STARTER_TOKENS;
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

export async function spendCosmicToken(
  userId?: string | null,
  cost: number = TOKEN_COST_PER_QUESTION
): Promise<{ ok: boolean; remaining: number }> {
  const current = await loadTokenBalance(userId);
  if (current < cost) {
    return { ok: false, remaining: current };
  }
  const remaining = await persistTokenBalance(current - cost, userId);
  return { ok: true, remaining };
}

export async function addCosmicTokens(
  amount: number,
  userId?: string | null
): Promise<number> {
  const current = await loadTokenBalance(userId);
  return persistTokenBalance(current + amount, userId);
}
