import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import {
  COSMIC_THEME_LIST,
  COSMIC_THEMES,
  CosmicTheme,
  CosmicThemeId,
  ENABLE_EXPERIMENTAL_LIQUID_GLASS,
} from './colors';

const THEME_STORAGE_KEY = 'daily_horoscope_theme_v1';
const UNLOCKED_THEMES_KEY = 'daily_horoscope_unlocked_themes_v1';
const FOLLOW_SYSTEM_KEY = 'daily_horoscope_follow_system_theme_v1';

const DEFAULT_DARK_THEME_ID: CosmicThemeId = 'nebula_aurora';
const DEFAULT_LIGHT_THEME_ID: CosmicThemeId = 'ivory_dawn';
const FREE_THEME_IDS: CosmicThemeId[] = [DEFAULT_DARK_THEME_ID, DEFAULT_LIGHT_THEME_ID];

interface ThemeContextValue {
  theme: CosmicTheme;
  themeId: CosmicThemeId;
  setThemeId: (nextId: CosmicThemeId) => void;
  followSystemTheme: boolean;
  setFollowSystemTheme: (follow: boolean) => void;
  unlockedThemes: CosmicThemeId[];
  unlockTheme: (id: CosmicThemeId) => void;
  themes: CosmicTheme[];
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: COSMIC_THEMES[DEFAULT_DARK_THEME_ID],
  themeId: DEFAULT_DARK_THEME_ID,
  setThemeId: () => {},
  followSystemTheme: false,
  setFollowSystemTheme: () => {},
  unlockedThemes: FREE_THEME_IDS,
  unlockTheme: () => {},
  themes: COSMIC_THEME_LIST,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [manualThemeId, setManualThemeId] = useState<CosmicThemeId>(DEFAULT_DARK_THEME_ID);
  const [followSystemTheme, setFollowSystemThemeState] = useState<boolean>(false);
  const [unlockedThemes, setUnlockedThemes] = useState<CosmicThemeId[]>(FREE_THEME_IDS);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved && saved in COSMIC_THEMES) {
          if (saved === 'liquid_glass' && !ENABLE_EXPERIMENTAL_LIQUID_GLASS) {
            setManualThemeId(DEFAULT_DARK_THEME_ID);
            return;
          }
          setManualThemeId(saved as CosmicThemeId);
        }
      })
      .catch(() => {});

    AsyncStorage.getItem(FOLLOW_SYSTEM_KEY)
      .then((val) => {
        if (val === '1') {
          setFollowSystemThemeState(true);
        }
      })
      .catch(() => {});

    AsyncStorage.getItem(UNLOCKED_THEMES_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (id): id is CosmicThemeId => typeof id === 'string' && id in COSMIC_THEMES
          );
          if (valid.length > 0) {
            setUnlockedThemes(Array.from(new Set([...FREE_THEME_IDS, ...valid])));
          }
        }
      })
      .catch(() => {});
  }, []);

  const themeId: CosmicThemeId = followSystemTheme
    ? systemScheme === 'light'
      ? DEFAULT_LIGHT_THEME_ID
      : DEFAULT_DARK_THEME_ID
    : manualThemeId;

  const setThemeId = (nextId: CosmicThemeId) => {
    setFollowSystemThemeState(false);
    setManualThemeId(nextId);
    AsyncStorage.setItem(FOLLOW_SYSTEM_KEY, '0').catch(() => {});
    AsyncStorage.setItem(THEME_STORAGE_KEY, nextId).catch(() => {});
  };

  const setFollowSystemTheme = (follow: boolean) => {
    setFollowSystemThemeState(follow);
    AsyncStorage.setItem(FOLLOW_SYSTEM_KEY, follow ? '1' : '0').catch(() => {});
  };

  const unlockTheme = (id: CosmicThemeId) => {
    setUnlockedThemes((prev) => {
      const next = prev.includes(id) ? prev : [...prev, id];
      AsyncStorage.setItem(UNLOCKED_THEMES_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  return (
    <ThemeContext.Provider
      value={{
        theme: COSMIC_THEMES[themeId],
        themeId,
        setThemeId,
        followSystemTheme,
        setFollowSystemTheme,
        unlockedThemes,
        unlockTheme,
        themes: COSMIC_THEME_LIST,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useCosmicTheme() {
  return useContext(ThemeContext);
}
