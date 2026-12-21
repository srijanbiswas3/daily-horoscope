import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabaseClient } from '../lib/supabase';

const REFERRAL_CODE_KEY = 'daily_horoscope_my_referral_code_v1';
const REDEEMED_REF_KEY = 'daily_horoscope_redeemed_ref_v1';

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `COSMIC-${suffix}`;
}

export async function getOrCreateReferralCode(userId?: string | null): Promise<string> {
  if (!userId) {
    return '';
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data } = await supabase
      .from('profiles')
      .select('referral_code')
      .eq('id', userId)
      .maybeSingle();

    if (data?.referral_code) {
      await AsyncStorage.setItem(`${REFERRAL_CODE_KEY}:${userId}`, data.referral_code);
      return data.referral_code;
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const freshCode = generateCode();
      const { error } = await supabase
        .from('profiles')
        .update({ referral_code: freshCode })
        .eq('id', userId);
      if (!error) {
        await AsyncStorage.setItem(`${REFERRAL_CODE_KEY}:${userId}`, freshCode);
        return freshCode;
      }
    }
  }

  const perUserKey = `${REFERRAL_CODE_KEY}:${userId}`;
  const existing = await AsyncStorage.getItem(perUserKey);
  if (existing) return existing;
  const localCode = generateCode();
  await AsyncStorage.setItem(perUserKey, localCode);
  return localCode;
}

export async function hasRedeemedReferral(userId?: string | null): Promise<boolean> {
  if (!userId) return false;
  const scopedKey = `${REDEEMED_REF_KEY}:${userId}`;
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data } = await supabase
      .from('profiles')
      .select('referred_by')
      .eq('id', userId)
      .maybeSingle();
    if (data?.referred_by) {
      await AsyncStorage.setItem(scopedKey, 'true');
      return true;
    }
    return false;
  }
  return (await AsyncStorage.getItem(scopedKey)) === 'true';
}

export async function redeemReferralCode(
  code: string,
  userId?: string | null
): Promise<{ ok: boolean; message: string }> {
  if (!userId) {
    return { ok: false, message: 'Sign in or create an account first to redeem a referral code.' };
  }

  const trimmed = code.trim().toUpperCase();
  if (!trimmed || !trimmed.startsWith('COSMIC-')) {
    return { ok: false, message: 'Enter a valid referral code (e.g. COSMIC-XXXXXX).' };
  }

  const myCode = await getOrCreateReferralCode(userId);
  if (trimmed === myCode) {
    return { ok: false, message: 'You cannot redeem your own referral code.' };
  }

  const supabase = getSupabaseClient();
  if (supabase && userId) {
    const { data, error } = await supabase.rpc('redeem_referral_code', {
      p_code: trimmed,
    });
    if (error) {
      return { ok: false, message: error.message };
    }
    const result = data as { ok?: boolean; error?: string } | null;
    if (!result?.ok) {
      return { ok: false, message: result?.error ?? 'Could not redeem referral code.' };
    }
    await AsyncStorage.setItem(`${REDEEMED_REF_KEY}:${userId}`, 'true');
    return {
      ok: true,
      message: 'Referral applied! Both you and your friend received +5 Cosmic Tokens.',
    };
  }

  return {
    ok: false,
    message: 'Sign in with Google or Email to redeem a friend’s referral code.',
  };
}
