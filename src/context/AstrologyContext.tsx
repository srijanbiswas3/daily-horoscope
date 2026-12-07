import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AstrologySystem = 'vedic' | 'western';

const ASTROLOGY_SYSTEM_KEY = 'daily_horoscope_astrology_system_v1';

interface AstrologyContextValue {
  system: AstrologySystem;
  setSystem: (next: AstrologySystem) => void;
  toggleSystem: () => void;
}

const AstrologyContext = createContext<AstrologyContextValue>({
  system: 'vedic',
  setSystem: () => {},
  toggleSystem: () => {},
});

export function AstrologyProvider({ children }: { children: React.ReactNode }) {
  const [system, setSystemState] = useState<AstrologySystem>('vedic');

  useEffect(() => {
    AsyncStorage.getItem(ASTROLOGY_SYSTEM_KEY)
      .then((val) => {
        if (val === 'vedic' || val === 'western') {
          setSystemState(val);
        }
      })
      .catch(() => {});
  }, []);

  const setSystem = useCallback((next: AstrologySystem) => {
    setSystemState(next);
    AsyncStorage.setItem(ASTROLOGY_SYSTEM_KEY, next).catch(() => {});
  }, []);

  const toggleSystem = useCallback(() => {
    setSystemState((prev) => {
      const next: AstrologySystem = prev === 'vedic' ? 'western' : 'vedic';
      AsyncStorage.setItem(ASTROLOGY_SYSTEM_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  return (
    <AstrologyContext.Provider value={{ system, setSystem, toggleSystem }}>
      {children}
    </AstrologyContext.Provider>
  );
}

export function useAstrologySystem(): AstrologyContextValue {
  return useContext(AstrologyContext);
}
