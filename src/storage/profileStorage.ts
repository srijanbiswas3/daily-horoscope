import AsyncStorage from '@react-native-async-storage/async-storage';
import { CACHE_PREFIX } from '../api/horoscopeService';

const PROFILE_STORAGE_KEY = 'daily_horoscope_user_profile_v1';

export interface UserProfile {
  name: string;
  dob: string; // YYYY-MM-DD
  updatedAt: string;
}

export async function loadUserProfile(): Promise<UserProfile | null> {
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
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveUserProfile(name: string, dob: string): Promise<UserProfile> {
  const profile: UserProfile = {
    name: name.trim(),
    dob,
    updatedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  return profile;
}

export async function clearHoroscopeCache(): Promise<number> {
  const allKeys = await AsyncStorage.getAllKeys();
  const cacheKeys = allKeys.filter((k) => k.startsWith(CACHE_PREFIX));
  if (cacheKeys.length > 0) {
    await AsyncStorage.multiRemove(cacheKeys);
  }
  return cacheKeys.length;
}
