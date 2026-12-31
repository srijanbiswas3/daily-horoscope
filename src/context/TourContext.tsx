import React, { createContext, useCallback, useContext, useRef } from 'react';
import { Dimensions, Platform, ScrollView, View } from 'react-native';

export type TourTargetId =
  | 'daily_meme'
  | 'daily_horoscope'
  | 'ask_stars'
  | 'birth_chart'
  | 'doshas_yogas'
  | 'compatibility'
  | 'profile_btn';

export type TourScrollKey = 'today' | 'ask' | 'vedic' | 'explore';

export interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const TARGET_SCROLL_KEY: Partial<Record<TourTargetId, TourScrollKey>> = {
  daily_meme: 'today',
  daily_horoscope: 'today',
  ask_stars: 'ask',
  birth_chart: 'vedic',
  doshas_yogas: 'vedic',
  compatibility: 'explore',
};

type ViewRefNode = React.ComponentRef<typeof View>;
type ScrollViewRefNode = React.ComponentRef<typeof ScrollView>;

function measureNodeInWindow(
  node: unknown,
  timeoutMs = 350
): Promise<SpotlightRect | null> {
  return new Promise((resolve) => {
    if (!node) {
      resolve(null);
      return;
    }

    if (Platform.OS === 'web') {
      const el = node as {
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

    const host = node as {
      measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void;
      getNativeScrollRef?: () => {
        measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void;
      } | null;
    };

    const measurable =
      typeof host.measureInWindow === 'function'
        ? host
        : typeof host.getNativeScrollRef === 'function'
          ? host.getNativeScrollRef()
          : null;

    if (measurable && typeof measurable.measureInWindow === 'function') {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(null);
        }
      }, timeoutMs);
      try {
        measurable.measureInWindow((x: number, y: number, width: number, height: number) => {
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
}

interface TourContextValue {
  registerTarget: (id: TourTargetId, node: ViewRefNode | null) => void;
  registerScrollView: (key: TourScrollKey, node: ScrollViewRefNode | null) => void;
  reportScrollOffset: (key: TourScrollKey, offsetY: number) => void;
  measureTarget: (id: TourTargetId) => Promise<SpotlightRect | null>;
  scrollTargetIntoView: (id: TourTargetId) => Promise<boolean>;
}

const TourContext = createContext<TourContextValue>({
  registerTarget: () => {},
  registerScrollView: () => {},
  reportScrollOffset: () => {},
  measureTarget: async () => null,
  scrollTargetIntoView: async () => false,
});

export function TourProvider({ children }: { children: React.ReactNode }) {
  const targetsRef = useRef<Partial<Record<TourTargetId, ViewRefNode | null>>>({});
  const scrollViewsRef = useRef<Partial<Record<TourScrollKey, ScrollViewRefNode | null>>>({});
  const scrollOffsetsRef = useRef<Partial<Record<TourScrollKey, number>>>({});

  const registerTarget = useCallback((id: TourTargetId, node: ViewRefNode | null) => {
    targetsRef.current[id] = node;
  }, []);

  const registerScrollView = useCallback(
    (key: TourScrollKey, node: ScrollViewRefNode | null) => {
      scrollViewsRef.current[key] = node;
    },
    []
  );

  const reportScrollOffset = useCallback((key: TourScrollKey, offsetY: number) => {
    scrollOffsetsRef.current[key] = Math.max(0, offsetY);
  }, []);

  const scrollTargetIntoView = useCallback(async (id: TourTargetId): Promise<boolean> => {
    if (id === 'profile_btn') return false;
    const node = targetsRef.current[id];
    if (!node) return false;

    if (Platform.OS === 'web') {
      const el = node as unknown as {
        style?: { scrollMarginTop?: string };
        getBoundingClientRect?: () => { height: number };
        scrollIntoView?: (opts: { behavior: string; block: string }) => void;
      };
      if (typeof el.scrollIntoView === 'function') {
        try {
          if (el.style) {
            el.style.scrollMarginTop = id === 'daily_horoscope' ? '76px' : '24px';
          }
          const h = el.getBoundingClientRect?.().height ?? 0;
          const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
          const block = h > vh * 0.56 ? 'start' : 'center';
          el.scrollIntoView({ behavior: 'auto', block });
          return true;
        } catch {
          return false;
        }
      }
      return false;
    }

    const scrollKey = TARGET_SCROLL_KEY[id];
    if (!scrollKey) return false;
    const scrollNode = scrollViewsRef.current[scrollKey];
    if (!scrollNode || typeof scrollNode.scrollTo !== 'function') return false;

    const [svRect, targetRect] = await Promise.all([
      measureNodeInWindow(scrollNode, 300),
      measureNodeInWindow(node, 300),
    ]);
    if (!svRect || !targetRect) return false;

    const winHeight = Dimensions.get('window').height;
    const svTop = svRect.y;
    const svHeight = svRect.height > 40 ? svRect.height : Math.max(200, winHeight - svTop);
    const currentOffset = scrollOffsetsRef.current[scrollKey] ?? 0;
    const targetYInContent = targetRect.y - svTop + currentOffset;

    const desiredYInViewport =
      id === 'daily_horoscope'
        ? 56
        : targetRect.height > svHeight * 0.52
          ? 12
          : Math.max(12, Math.min(svHeight * 0.16, (svHeight - targetRect.height) * 0.22));

    const nextScrollY = Math.max(0, targetYInContent - desiredYInViewport);
    const delta = Math.abs(nextScrollY - currentOffset);

    if (delta > 6) {
      try {
        scrollNode.scrollTo({ y: nextScrollY, animated: true });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }, []);

  const measureTarget = useCallback(
    (id: TourTargetId): Promise<SpotlightRect | null> => {
      return measureNodeInWindow(targetsRef.current[id], 350);
    },
    []
  );

  return (
    <TourContext.Provider
      value={{
        registerTarget,
        registerScrollView,
        reportScrollOffset,
        measureTarget,
        scrollTargetIntoView,
      }}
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
