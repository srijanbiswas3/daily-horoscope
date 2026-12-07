import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  COSMIC_THEME_LIST,
  COSMIC_THEMES,
  CosmicTheme,
  CosmicThemeId,
} from './colors';

const THEME_STORAGE_KEY = 'daily_horoscope_theme_v1';

interface ThemeContextValue {
  theme: CosmicTheme;
  themeId: CosmicThemeId;
  setThemeId: (nextId: CosmicThemeId) => void;
  themes: CosmicTheme[];
}

const DEFAULT_THEME_ID: CosmicThemeId = 'nebula_aurora';

const ThemeContext = createContext<ThemeContextValue>({
  theme: COSMIC_THEMES[DEFAULT_THEME_ID],
  themeId: DEFAULT_THEME_ID,
  setThemeId: () => {},
  themes: COSMIC_THEME_LIST,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<CosmicThemeId>(DEFAULT_THEME_ID);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved && saved in COSMIC_THEMES) {
          setThemeIdState(saved as CosmicThemeId);
        }
      })
      .catch(() => {});
  }, []);

  const setThemeId = (nextId: CosmicThemeId) => {
    setThemeIdState(nextId);
    AsyncStorage.setItem(THEME_STORAGE_KEY, nextId).catch(() => {});
  };

  return (
    <ThemeContext.Provider
      value={{
        theme: COSMIC_THEMES[themeId],
        themeId,
        setThemeId,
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
