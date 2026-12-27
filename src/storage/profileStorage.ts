import AsyncStorage from '@react-native-async-storage/async-storage';
import { CACHE_PREFIX } from '../api/horoscopeService';
import { getSupabaseClient } from '../lib/supabase';

const PROFILE_STORAGE_KEY = 'daily_horoscope_user_profile_v1';
const WELCOME_SEEN_KEY = 'daily_horoscope_welcome_seen_v1';
const APP_TOUR_SEEN_KEY = 'daily_horoscope_app_tour_seen_v1';

export interface UserProfile {
  name: string;
  dob: string; // YYYY-MM-DD
  birthTime?: string;
  birthPlace?: string;
  birthLat?: number;
  birthLng?: number;
  birthTimezone?: string;
  updatedAt: string;
}

export interface ProfileExtraFields {
  birthTime?: string;
  birthPlace?: string;
  birthLat?: number;
  birthLng?: number;
  birthTimezone?: string;
}

export async function loadUserProfile(userId?: string | null): Promise<UserProfile | null> {
  if (userId) {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('profiles')
        .select(
          'name, dob, birth_time, birth_place, birth_lat, birth_lng, birth_timezone, updated_at'
        )
        .eq('id', userId)
        .maybeSingle();

      if (data && data.name && data.dob) {
        const cloudProfile: UserProfile = {
          name: data.name,
          dob: data.dob,
          birthTime: data.birth_time ?? undefined,
          birthPlace: data.birth_place ?? undefined,
          birthLat: typeof data.birth_lat === 'number' ? data.birth_lat : undefined,
          birthLng: typeof data.birth_lng === 'number' ? data.birth_lng : undefined,
          birthTimezone: data.birth_timezone ?? undefined,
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
        birthLat: parsed.birthLat,
        birthLng: parsed.birthLng,
        birthTimezone: parsed.birthTimezone,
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
  options?: { userId?: string | null } & ProfileExtraFields
): Promise<UserProfile> {
  const profile: UserProfile = {
    name: name.trim(),
    dob,
    birthTime: options?.birthTime?.trim() || undefined,
    birthPlace: options?.birthPlace?.trim() || undefined,
    birthLat: options?.birthLat,
    birthLng: options?.birthLng,
    birthTimezone: options?.birthTimezone,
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
          birth_lat: profile.birthLat ?? null,
          birth_lng: profile.birthLng ?? null,
          birth_timezone: profile.birthTimezone ?? null,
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
    (k) =>
      k.startsWith(CACHE_PREFIX) ||
      k.startsWith('ai_horoscope_cache_v1:') ||
      k.startsWith('natal_positions_v1:') ||
      k.startsWith('vedic_sidereal_natal_v1:')
  );
  if (cacheKeys.length > 0) {
    await AsyncStorage.multiRemove(cacheKeys);
  }
  return cacheKeys.length;
}

export async function hasSeenWelcome(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(WELCOME_SEEN_KEY);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function markWelcomeSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(WELCOME_SEEN_KEY, 'true');
  } catch {
    // Ignore storage errors on non-critical onboarding flag
  }
}

export async function hasSeenAppTour(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(APP_TOUR_SEEN_KEY);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function markAppTourSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(APP_TOUR_SEEN_KEY, 'true');
  } catch {
    // Ignore storage errors on non-critical tutorial flag
  }
}
