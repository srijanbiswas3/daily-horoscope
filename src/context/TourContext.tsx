import React, { createContext, useCallback, useContext, useRef } from 'react';
import { Platform, View } from 'react-native';

export type TourTargetId =
  | 'daily_meme'
  | 'daily_horoscope'
  | 'ask_stars'
  | 'birth_chart'
  | 'doshas_yogas'
  | 'compatibility'
  | 'profile_btn';

export interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type ViewRefNode = React.ComponentRef<typeof View>;

interface TourContextValue {
  registerTarget: (id: TourTargetId, node: ViewRefNode | null) => void;
  measureTarget: (id: TourTargetId) => Promise<SpotlightRect | null>;
  scrollTargetIntoView: (id: TourTargetId) => void;
}

const TourContext = createContext<TourContextValue>({
  registerTarget: () => {},
  measureTarget: async () => null,
  scrollTargetIntoView: () => {},
});

export function TourProvider({ children }: { children: React.ReactNode }) {
  const targetsRef = useRef<Partial<Record<TourTargetId, ViewRefNode | null>>>({});

  const registerTarget = useCallback((id: TourTargetId, node: ViewRefNode | null) => {
    targetsRef.current[id] = node;
  }, []);

  const scrollTargetIntoView = useCallback((id: TourTargetId) => {
    if (id === 'profile_btn') return;
    const node = targetsRef.current[id];
    if (!node) return;
    if (Platform.OS === 'web') {
      const el = node as unknown as {
        style?: { scrollMarginTop?: string };
        getBoundingClientRect?: () => { height: number };
        scrollIntoView?: (opts: { behavior: string; block: string }) => void;
      };
      if (typeof el.scrollIntoView === 'function') {
        try {
          if (el.style) {
            el.style.scrollMarginTop = '76px';
          }
          const h = el.getBoundingClientRect?.().height ?? 0;
          const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
          const block = h > vh * 0.56 ? 'start' : 'center';
          el.scrollIntoView({ behavior: 'auto', block });
        } catch {
          // Ignore scroll failures gracefully
        }
      }
    }
  }, []);

  const measureTarget = useCallback(
    (id: TourTargetId): Promise<SpotlightRect | null> => {
      return new Promise((resolve) => {
        const node = targetsRef.current[id];
        if (!node) {
          resolve(null);
          return;
        }
        if (Platform.OS === 'web') {
          const el = node as unknown as {
            getBoundingClientRect?: () => {
              left: number;
              top: number;
              width: number;
              height: number;
            };
          };
          if (typeof el.getBoundingClientRect === 'function') {
            const r = el.getBoundingClientRect();
            if (r.width > 4 && r.height > 4) {
              resolve({ x: r.left, y: r.top, width: r.width, height: r.height });
              return;
            }
          }
        }
        if (typeof node.measureInWindow === 'function') {
          let settled = false;
          const timer = setTimeout(() => {
            if (!settled) {
              settled = true;
              resolve(null);
            }
          }, 350);
          try {
            node.measureInWindow((x: number, y: number, width: number, height: number) => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              if (width > 4 && height > 4) {
                resolve({ x, y, width, height });
              } else {
                resolve(null);
              }
            });
          } catch {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              resolve(null);
            }
          }
          return;
        }
        resolve(null);
      });
    },
    []
  );

  return (
    <TourContext.Provider
      value={{ registerTarget, measureTarget, scrollTargetIntoView }}
    >
      {children}
    </TourContext.Provider>
  );
}

export function useTour() {
  return useContext(TourContext);
}

/**
 * Drop-in wrapper around any card or button to register it as a spotlight tour target.
 */
export function TourTarget({
  id,
  children,
  style,
}: {
  id: TourTargetId;
  children: React.ReactNode;
  style?: object;
}) {
  const { registerTarget } = useTour();
  return (
    <View
      ref={(node) => registerTarget(id, node)}
      collapsable={false}
      style={style}
    >
      {children}
    </View>
  );
}
