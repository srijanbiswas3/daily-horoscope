import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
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
const GLASS_MODE_KEY = 'daily_horoscope_glass_mode_v1';

const DEFAULT_DARK_THEME_ID: CosmicThemeId = 'nebula_aurora';
const DEFAULT_LIGHT_THEME_ID: CosmicThemeId = 'ivory_dawn';
const FREE_THEME_IDS: CosmicThemeId[] = [DEFAULT_DARK_THEME_ID, DEFAULT_LIGHT_THEME_ID];

interface ThemeContextValue {
  theme: CosmicTheme;
  themeId: CosmicThemeId;
  setThemeId: (nextId: CosmicThemeId) => void;
  followSystemTheme: boolean;
  setFollowSystemTheme: (follow: boolean) => void;
  glassMode: boolean;
  setGlassMode: (enabled: boolean) => void;
  unlockedThemes: CosmicThemeId[];
  unlockTheme: (id: CosmicThemeId) => void;
  themes: CosmicTheme[];
  availableThemes: CosmicTheme[];
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: COSMIC_THEMES[DEFAULT_DARK_THEME_ID],
  themeId: DEFAULT_DARK_THEME_ID,
  setThemeId: () => {},
  followSystemTheme: true,
  setFollowSystemTheme: () => {},
  glassMode: true,
  setGlassMode: () => {},
  unlockedThemes: FREE_THEME_IDS,
  unlockTheme: () => {},
  themes: COSMIC_THEME_LIST,
  availableThemes: COSMIC_THEME_LIST.filter((t) => t.isFree),
});

export function ThemeProvider({
  isPremium = false,
  children,
}: {
  isPremium?: boolean;
  children: React.ReactNode;
}) {
  const systemScheme = useColorScheme();
  const [manualThemeId, setManualThemeId] = useState<CosmicThemeId>(DEFAULT_DARK_THEME_ID);
  const [followSystemTheme, setFollowSystemThemeState] = useState<boolean>(true);
  const [glassMode, setGlassModeState] = useState<boolean>(true);
  const [unlockedThemes, setUnlockedThemes] = useState<CosmicThemeId[]>(FREE_THEME_IDS);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved && saved in COSMIC_THEMES) {
          if (saved === 'liquid_glass' && !ENABLE_EXPERIMENTAL_LIQUID_GLASS) {
            setManualThemeId(DEFAULT_LIGHT_THEME_ID);
            setGlassModeState(true);
            return;
          }
          setManualThemeId(saved as CosmicThemeId);
        }
      })
      .catch(() => {});

    AsyncStorage.getItem(FOLLOW_SYSTEM_KEY)
      .then((val) => {
        // Default ON until the user explicitly turns Adapt to System off or picks a theme.
        if (val === '0') {
          setFollowSystemThemeState(false);
        }
      })
      .catch(() => {});

    AsyncStorage.getItem(GLASS_MODE_KEY)
      .then((val) => {
        // Default ON until the user explicitly toggles Liquid Glass off.
        if (val === '0') {
          setGlassModeState(false);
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

  const setGlassMode = (enabled: boolean) => {
    setGlassModeState(enabled);
    AsyncStorage.setItem(GLASS_MODE_KEY, enabled ? '1' : '0').catch(() => {});
  };

  const resolvedTheme = useMemo<CosmicTheme>(() => {
    const base = COSMIC_THEMES[themeId];
    if (!glassMode) return base;
    const isLight = Boolean(base.isLight);
    return {
      ...base,
      isGlass: true,
      surface: isLight ? 'rgba(255, 255, 255, 0.34)' : 'rgba(16, 18, 44, 0.38)',
      surfaceAlt: isLight ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.08)',
      fieldBg: isLight ? 'rgba(255, 255, 255, 0.44)' : 'rgba(255, 255, 255, 0.09)',
      fieldActiveBg: isLight ? 'rgba(255, 255, 255, 0.62)' : 'rgba(255, 255, 255, 0.14)',
    };
  }, [themeId, glassMode]);

  const unlockTheme = (id: CosmicThemeId) => {
    setUnlockedThemes((prev) => {
      const next = prev.includes(id) ? prev : [...prev, id];
      AsyncStorage.setItem(UNLOCKED_THEMES_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const availableThemes = useMemo(
    () =>
      COSMIC_THEME_LIST.filter(
        (item) => isPremium || item.isFree || unlockedThemes.includes(item.id)
      ),
    [isPremium, unlockedThemes]
  );

  return (
    <ThemeContext.Provider
      value={{
        theme: resolvedTheme,
        themeId,
        setThemeId,
        followSystemTheme,
        setFollowSystemTheme,
        glassMode,
        setGlassMode,
        unlockedThemes,
        unlockTheme,
        themes: COSMIC_THEME_LIST,
        availableThemes,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useCosmicTheme() {
  return useContext(ThemeContext);
}
