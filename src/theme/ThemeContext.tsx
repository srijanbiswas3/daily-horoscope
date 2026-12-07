import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  COSMIC_THEME_LIST,
  COSMIC_THEMES,
  CosmicTheme,
  CosmicThemeId,
} from './colors';

const THEME_STORAGE_KEY = 'daily_horoscope_theme_v1';
const UNLOCKED_THEMES_KEY = 'daily_horoscope_unlocked_themes_v1';

interface ThemeContextValue {
  theme: CosmicTheme;
  themeId: CosmicThemeId;
  setThemeId: (nextId: CosmicThemeId) => void;
  unlockedThemes: CosmicThemeId[];
  unlockTheme: (id: CosmicThemeId) => void;
  themes: CosmicTheme[];
}

const DEFAULT_THEME_ID: CosmicThemeId = 'nebula_aurora';

const ThemeContext = createContext<ThemeContextValue>({
  theme: COSMIC_THEMES[DEFAULT_THEME_ID],
  themeId: DEFAULT_THEME_ID,
  setThemeId: () => {},
  unlockedThemes: [DEFAULT_THEME_ID],
  unlockTheme: () => {},
  themes: COSMIC_THEME_LIST,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<CosmicThemeId>(DEFAULT_THEME_ID);
  const [unlockedThemes, setUnlockedThemes] = useState<CosmicThemeId[]>([DEFAULT_THEME_ID]);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved && saved in COSMIC_THEMES) {
          setThemeIdState(saved as CosmicThemeId);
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
            setUnlockedThemes(Array.from(new Set([DEFAULT_THEME_ID, ...valid])));
          }
        }
      })
      .catch(() => {});
  }, []);

  const setThemeId = (nextId: CosmicThemeId) => {
    setThemeIdState(nextId);
    AsyncStorage.setItem(THEME_STORAGE_KEY, nextId).catch(() => {});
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
