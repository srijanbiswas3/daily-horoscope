import AsyncStorage from '@react-native-async-storage/async-storage';
import { CACHE_PREFIX } from '../api/horoscopeService';
import { getSupabaseClient } from '../lib/supabase';

const PROFILE_STORAGE_KEY = 'daily_horoscope_user_profile_v1';

export interface UserProfile {
  name: string;
  dob: string; // YYYY-MM-DD
  birthTime?: string;
  birthPlace?: string;
  updatedAt: string;
}

export async function loadUserProfile(userId?: string | null): Promise<UserProfile | null> {
  if (userId) {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('profiles')
        .select('name, dob, birth_time, birth_place, updated_at')
        .eq('id', userId)
        .maybeSingle();

      if (data && data.name && data.dob) {
        const cloudProfile: UserProfile = {
          name: data.name,
          dob: data.dob,
          birthTime: data.birth_time ?? undefined,
          birthPlace: data.birth_place ?? undefined,
          updatedAt: data.updated_at ?? new Date().toISOString(),
        };
        await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(cloudProfile));
        return cloudProfile;
      }
    }
  }

  const raw = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    if (
      typeof parsed.name === 'string' &&
      parsed.name.trim().length > 0 &&
      typeof parsed.dob === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.dob)
    ) {
      return {
        name: parsed.name.trim(),
        dob: parsed.dob,
        birthTime: parsed.birthTime,
        birthPlace: parsed.birthPlace,
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveUserProfile(
  name: string,
  dob: string,
  options?: { userId?: string | null; birthTime?: string; birthPlace?: string }
): Promise<UserProfile> {
  const profile: UserProfile = {
    name: name.trim(),
    dob,
    birthTime: options?.birthTime?.trim() || undefined,
    birthPlace: options?.birthPlace?.trim() || undefined,
    updatedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));

  if (options?.userId) {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.from('profiles').upsert(
        {
          id: options.userId,
          name: profile.name,
          dob: profile.dob,
          birth_time: profile.birthTime ?? null,
          birth_place: profile.birthPlace ?? null,
          updated_at: profile.updatedAt,
        },
        { onConflict: 'id' }
      );
    }
  }

  return profile;
}

export async function clearHoroscopeCache(): Promise<number> {
  const allKeys = await AsyncStorage.getAllKeys();
  const cacheKeys = allKeys.filter(
    (k) => k.startsWith(CACHE_PREFIX) || k.startsWith('ai_horoscope_cache_v1:')
  );
  if (cacheKeys.length > 0) {
    await AsyncStorage.multiRemove(cacheKeys);
  }
  return cacheKeys.length;
}
