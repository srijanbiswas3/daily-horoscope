import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppLanguage, useLanguage } from '../context/LanguageContext';
import { SpotlightRect, TourTargetId, useTour } from '../context/TourContext';
import { getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { CosmicPressable } from './MotionPrimitives';

export type TourTabKey = 'today' | 'ask' | 'vedic' | 'explore' | 'profile';

interface SpotlightStepDef {
  id: TourTargetId;
  tab: TourTabKey;
  emoji: string;
  title: string;
  body: string;
}

export const TOUR_STEPS_DEF: readonly SpotlightStepDef[] = [
  {
    id: 'daily_meme',
    tab: 'today',
    emoji: '😄',
    title: 'Daily Meme',
    body: 'This area shows your daily astrology meme. Tap the header to fold or share it anytime.',
  },
  {
    id: 'daily_horoscope',
    tab: 'today',
    emoji: '✨',
    title: 'Daily Horoscope',
    body: 'Switch between Today, Weekly & Monthly readings here — plus your BPHS lucky color, number & day lord.',
  },
  {
    id: 'ask_stars',
    tab: 'ask',
    emoji: '💬',
    title: 'Ask the Stars',
    body: 'Ask love, career, or life questions grounded in your birth chart, with follow-up replies.',
  },
  {
    id: 'birth_chart',
    tab: 'vedic',
    emoji: '🧭',
    title: 'Interactive Birth Chart',
    body: 'Toggle Vedic (D1–D12) or Western wheel. Tap any house block to zoom into its planets & meaning.',
  },
  {
    id: 'doshas_yogas',
    tab: 'vedic',
    emoji: '🔮',
    title: 'Doshas & Yogas',
    body: 'This section checks classical Vedic Doshas & active Yogas. Tap any ● or ✦ icon to check Free vs Plus.',
  },
  {
    id: 'compatibility',
    tab: 'explore',
    emoji: '💖',
    title: 'Compatibility & Kundli',
    body: 'Compare Zodiac signs, Mulank / Birth Numbers, or full 36-Guna Kundli right from here.',
  },
  {
    id: 'profile_btn',
    tab: 'today',
    emoji: '🎨',
    title: 'Profile, Themes & Settings',
    body: 'Tap this corner button anytime to change your birth details, themes, Glass Skin, languages & tokens.',
  },
];

export const TOUR_TABS: readonly TourTabKey[] = TOUR_STEPS_DEF.map((s) => s.tab);

const LABELS: Record<
  AppLanguage,
  { skip: string; back: string; next: string; done: string }
> = {
  en: { skip: 'Skip', back: 'Back', next: 'Next', done: 'Done ✨' },
  hi: { skip: 'छोड़ें', back: 'पीछे', next: 'आगे', done: 'हो गया ✨' },
  bn: { skip: 'এড়ান', back: 'পিছনে', next: 'পরবর্তী', done: 'সম্পন্ন ✨' },
  mr: { skip: 'वगळा', back: 'मागे', next: 'पुढे', done: 'पूर्ण ✨' },
  ta: { skip: 'தவிர்', back: 'பின்', next: 'அடுத்து', done: 'முடிந்தது ✨' },
  gu: { skip: 'છોડો', back: 'પાછળ', next: 'આગળ', done: 'પૂર્ણ ✨' },
};

interface AppTourOverlayProps {
  visible: boolean;
  step: number;
  onChangeStep: (nextStep: number) => void;
  onClose: () => void;
}

const PAD = 8;

export function AppTourOverlay({
  visible,
  step,
  onChangeStep,
  onClose,
}: AppTourOverlayProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { language } = useLanguage();
  const { measureTarget, scrollTargetIntoView } = useTour();
  const labels = LABELS[language] ?? LABELS.en;

  const clampedStep = Math.max(0, Math.min(TOUR_STEPS_DEF.length - 1, step));
  const current = TOUR_STEPS_DEF[clampedStep];
  const isFirst = clampedStep === 0;
  const isLast = clampedStep === TOUR_STEPS_DEF.length - 1;

  const [spot, setSpot] = useState<SpotlightRect | null>(null);
  const [spotIsCircle, setSpotIsCircle] = useState(false);
  const cardFade = useRef(new Animated.Value(0)).current;
  const cardShift = useRef(new Animated.Value(12)).current;
  const ringPulse = useRef(new Animated.Value(0)).current;
  const modalRootRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const modalBoundsRef = useRef<SpotlightRect | null>(null);
  const prevTabRef = useRef<TourTabKey | null>(null);
  const prevIdRef = useRef<TourTargetId | null>(null);

  // Animated spotlight frame position for smooth target-to-target gliding
  const animX = useRef(new Animated.Value(20)).current;
  const animY = useRef(new Animated.Value(120)).current;
  const animW = useRef(new Animated.Value(280)).current;
  const animH = useRef(new Animated.Value(140)).current;
  const hadSpotRef = useRef(false);

  const measureModalBounds = useCallback((): Promise<SpotlightRect> => {
    const fallbackWin =
      Platform.OS === 'web' && typeof window !== 'undefined'
        ? { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight }
        : {
            x: 0,
            y: 0,
            width: Dimensions.get('window').width,
            height: Dimensions.get('window').height,
          };

    if (Platform.OS === 'web') {
      modalBoundsRef.current = fallbackWin;
      return Promise.resolve(fallbackWin);
    }

    const node = modalRootRef.current;
    if (!node || typeof node.measureInWindow !== 'function') {
      return Promise.resolve(modalBoundsRef.current ?? fallbackWin);
    }

    return new Promise((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(modalBoundsRef.current ?? fallbackWin);
        }
      }, 200);
      try {
        node.measureInWindow((x: number, y: number, width: number, height: number) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (width > 100 && height > 100) {
            const rect = { x, y, width, height };
            modalBoundsRef.current = rect;
            resolve(rect);
          } else {
            resolve(modalBoundsRef.current ?? fallbackWin);
          }
        });
      } catch {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(modalBoundsRef.current ?? fallbackWin);
        }
      }
    });
  }, []);

  useEffect(() => {
    if (!visible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(ringPulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(ringPulse, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [visible, ringPulse]);

  const applyMeasuredSpot = useCallback(
    (
      measured: SpotlightRect,
      bounds: SpotlightRect,
      targetId: TourTargetId,
      animate: boolean
    ): boolean => {
      const localX = measured.x - bounds.x;
      const localY = measured.y - bounds.y;
      const isCircle = targetId === 'profile_btn';

      let rawX1: number;
      let rawY1: number;
      let rawX2: number;
      let rawY2: number;

      if (isCircle) {
        // Keep the profile corner spotlight strictly circular & tight around the button
        const size = Math.min(72, Math.max(measured.width, measured.height) + 12);
        const cx = localX + measured.width / 2;
        const cy = localY + measured.height / 2;
        rawX1 = cx - size / 2;
        rawY1 = cy - size / 2;
        rawX2 = cx + size / 2;
        rawY2 = cy + size / 2;
      } else {
        rawX1 = localX - PAD;
        rawY1 = localY - PAD;
        rawX2 = localX + measured.width + PAD;
        rawY2 = localY + measured.height + PAD;
      }

      // Reject targets still completely outside the visible viewport
      if (
        rawY1 >= bounds.height - 48 ||
        rawY2 <= 40 ||
        rawX1 >= bounds.width - 20 ||
        rawX2 <= 20
      ) {
        setSpot(null);
        return false;
      }

      const sx = Math.max(6, rawX1);
      const sy = Math.max(6, rawY1);
      const ex = Math.min(bounds.width - 6, rawX2);
      const ey = Math.min(bounds.height - 12, rawY2);
      const sw = isCircle ? Math.min(72, Math.max(40, ex - sx)) : Math.max(36, ex - sx);
      const sh = isCircle ? sw : Math.max(36, ey - sy);
      const nextRect = { x: sx, y: sy, width: sw, height: sh };

      setSpotIsCircle(isCircle);
      setSpot(nextRect);

      // Never morph a large rectangular card into the small profile circle!
      if (isCircle || !animate || !hadSpotRef.current) {
        hadSpotRef.current = !isCircle;
        animX.stopAnimation();
        animY.stopAnimation();
        animW.stopAnimation();
        animH.stopAnimation();
        animX.setValue(nextRect.x);
        animY.setValue(nextRect.y);
        animW.setValue(nextRect.width);
        animH.setValue(nextRect.height);
      } else {
        Animated.parallel([
          Animated.timing(animX, {
            toValue: nextRect.x,
            duration: 280,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            useNativeDriver: false,
          }),
          Animated.timing(animY, {
            toValue: nextRect.y,
            duration: 280,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            useNativeDriver: false,
          }),
          Animated.timing(animW, {
            toValue: nextRect.width,
            duration: 280,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            useNativeDriver: false,
          }),
          Animated.timing(animH, {
            toValue: nextRect.height,
            duration: 280,
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            useNativeDriver: false,
          }),
        ]).start();
      }
      return true;
    },
    [animX, animY, animW, animH]
  );

  useEffect(() => {
    if (!visible) {
      hadSpotRef.current = false;
      prevTabRef.current = null;
      prevIdRef.current = null;
      modalBoundsRef.current = null;
      setSpot(null);
      setSpotIsCircle(false);
      return;
    }

    const tabChanged = prevTabRef.current !== null && prevTabRef.current !== current.tab;
    const enteringOrLeavingProfile =
      prevIdRef.current === 'profile_btn' || current.id === 'profile_btn';
    prevTabRef.current = current.tab;
    prevIdRef.current = current.id;

    // Immediately clear previous cutout on every step transition so an old box
    // never floats over scrolling content or morphs into the small profile circle.
    hadSpotRef.current = false;
    setSpot(null);
    setSpotIsCircle(current.id === 'profile_btn');

    let cancelled = false;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;
    cardFade.setValue(0.35);
    cardShift.setValue(8);

    let revealed = false;
    const revealCard = () => {
      if (revealed || cancelled) return;
      revealed = true;
      Animated.parallel([
        Animated.timing(cardFade, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cardShift, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    };

    // Safety guarantee: tooltip ALWAYS becomes visible & clickable quickly.
    const tFallbackReveal = setTimeout(revealCard, 340);

    let prevRect: SpotlightRect | null = null;
    let attempts = 0;
    let retriedScroll = false;
    const maxAttempts = 14;

    const tryMeasure = async () => {
      if (cancelled) return;
      attempts += 1;
      const [bounds, measured] = await Promise.all([
        measureModalBounds(),
        measureTarget(current.id),
      ]);
      if (cancelled) return;

      if (measured) {
        const localY = measured.y - bounds.y;
        const offScreen =
          localY + measured.height <= 40 || localY >= bounds.height - 48;

        if (offScreen && !retriedScroll && current.id !== 'profile_btn') {
          retriedScroll = true;
          const scrolled = await scrollTargetIntoView(current.id);
          if (cancelled) return;
          if (scrolled) {
            prevRect = null;
            pollTimer = setTimeout(() => void tryMeasure(), 320);
            return;
          }
        }

        const settled =
          Boolean(prevRect) &&
          Math.abs(measured.x - prevRect!.x) <= 2 &&
          Math.abs(measured.y - prevRect!.y) <= 2 &&
          Math.abs(measured.width - prevRect!.width) <= 2 &&
          Math.abs(measured.height - prevRect!.height) <= 2;

        if (settled || attempts >= maxAttempts) {
          applyMeasuredSpot(
            measured,
            bounds,
            current.id,
            !tabChanged && !enteringOrLeavingProfile && hadSpotRef.current
          );
          revealCard();
          return;
        }
        prevRect = measured;
      }

      if (attempts < maxAttempts) {
        pollTimer = setTimeout(() => void tryMeasure(), 100);
      } else {
        setSpot(null);
        revealCard();
      }
    };

    // Give tab mount + PeacefulTabPane slide (360ms) time to settle, then scroll target into view
    // and wait for native smooth scroll before measuring final pixel coordinates.
    const startDelay = current.id === 'profile_btn' ? 180 : tabChanged ? 410 : 120;
    const tStart = setTimeout(() => {
      void (async () => {
        if (cancelled) return;
        const didScroll = await scrollTargetIntoView(current.id);
        if (cancelled) return;
        if (didScroll) {
          pollTimer = setTimeout(() => void tryMeasure(), 320);
        } else {
          void tryMeasure();
        }
      })();
    }, startDelay);

    // Keep box glued to actual content during window resize or manual scroll on web.
    let rafId: number | null = null;
    const remeasureNow = () => {
      if (cancelled || rafId !== null) return;
      rafId = requestAnimationFrame(async () => {
        rafId = null;
        const [bounds, measured] = await Promise.all([
          measureModalBounds(),
          measureTarget(current.id),
        ]);
        if (!cancelled && measured) {
          applyMeasuredSpot(measured, bounds, current.id, false);
        }
      });
    };

    const dimSub = Dimensions.addEventListener('change', remeasureNow);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('resize', remeasureNow);
      window.addEventListener('scroll', remeasureNow, true);
    }

    return () => {
      cancelled = true;
      clearTimeout(tStart);
      clearTimeout(tFallbackReveal);
      if (pollTimer) clearTimeout(pollTimer);
      if (rafId !== null) cancelAnimationFrame(rafId);
      dimSub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('resize', remeasureNow);
        window.removeEventListener('scroll', remeasureNow, true);
      }
    };
  }, [
    visible,
    clampedStep,
    current.id,
    current.tab,
    measureModalBounds,
    measureTarget,
    scrollTargetIntoView,
    applyMeasuredSpot,
    cardFade,
    cardShift,
  ]);

  if (!visible) return null;

  const bounds =
    modalBoundsRef.current ??
    (Platform.OS === 'web' && typeof window !== 'undefined'
      ? { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight }
      : {
          x: 0,
          y: 0,
          width: Dimensions.get('window').width,
          height: Dimensions.get('window').height,
        });
  const scrimColor = ink.isLight ? 'rgba(15, 12, 34, 0.56)' : 'rgba(4, 3, 14, 0.72)';

  // Smart tooltip card placement: always strictly clamped inside the visible viewport.
  const spaceBelow = spot ? bounds.height - (spot.y + spot.height) : 0;
  const spaceAbove = spot ? spot.y : 0;
  const cardPositionStyle = !spot
    ? { top: Math.max(88, Math.min(bounds.height - 260, bounds.height * 0.32)) }
    : spaceBelow >= 216
      ? { top: Math.min(bounds.height - 232, spot.y + spot.height + 14) }
      : spaceAbove >= 216
        ? { bottom: Math.min(bounds.height - 180, bounds.height - spot.y + 14) }
        : { bottom: 32 };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      accessibilityLabel="AstroDrop guided tour"
      onRequestClose={onClose}
    >
      <View
        ref={modalRootRef}
        collapsable={false}
        style={styles.root}
        pointerEvents="box-none"
      >
        {spot ? (
          <>
            {/* 4-panel scrim forming a clean transparent cutout around the exact target */}
            <View
              style={[
                styles.scrimPiece,
                { top: 0, left: 0, right: 0, height: Math.max(0, spot.y), backgroundColor: scrimColor },
              ]}
            />
            <View
              style={[
                styles.scrimPiece,
                {
                  top: spot.y,
                  left: 0,
                  width: Math.max(0, spot.x),
                  height: spot.height,
                  backgroundColor: scrimColor,
                },
              ]}
            />
            <View
              style={[
                styles.scrimPiece,
                {
                  top: spot.y,
                  left: spot.x + spot.width,
                  right: 0,
                  height: spot.height,
                  backgroundColor: scrimColor,
                },
              ]}
            />
            <View
              style={[
                styles.scrimPiece,
                {
                  top: spot.y + spot.height,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: scrimColor,
                },
              ]}
            />

            {/* Animated glowing highlight ring */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.spotlightRing,
                {
                  left: animX,
                  top: animY,
                  width: animW,
                  height: animH,
                  borderRadius: spotIsCircle ? Math.round(spot.width / 2) : 20,
                  borderColor: theme.accent,
                  opacity: ringPulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.85, 1],
                  }),
                },
              ]}
            />
          </>
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: scrimColor }]} />
        )}

        {/* Tap scrim backdrop? Keep safe explicit Skip/Next buttons so accidental taps don't dismiss */}
        <Animated.View
          style={[
            styles.tooltipCard,
            cardPositionStyle,
            {
              zIndex: 20,
              elevation: 20,
              backgroundColor: ink.isLight ? '#FFFDF9' : '#141736',
              borderColor: theme.accentBorder,
              opacity: cardFade,
              transform: [{ translateY: cardShift }],
            },
          ]}
        >
          <View style={styles.tooltipTop}>
            <View style={[styles.stepPill, { backgroundColor: theme.accentSoft }]}>
              <Text style={[styles.stepPillText, { color: theme.accent }]}>
                {`${clampedStep + 1} / ${TOUR_STEPS_DEF.length}`}
              </Text>
            </View>
            <View style={styles.dotsRow}>
              {TOUR_STEPS_DEF.map((item, idx) => {
                const active = idx === clampedStep;
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.dot,
                      {
                        backgroundColor: active
                          ? theme.accent
                          : ink.isLight
                            ? 'rgba(30, 22, 51, 0.16)'
                            : 'rgba(255, 255, 255, 0.18)',
                        width: active ? 16 : 6,
                      },
                    ]}
                  />
                );
              })}
            </View>
            <Pressable hitSlop={8} onPress={onClose}>
              <Text style={[styles.skipText, { color: ink.muted }]}>{labels.skip}</Text>
            </Pressable>
          </View>

          <Text style={[styles.title, { color: ink.primary }]}>
            {`${current.emoji}  ${current.title}`}
          </Text>
          <Text style={[styles.body, { color: ink.secondary }]}>{current.body}</Text>

          <View style={styles.btnRow}>
            {!isFirst ? (
              <CosmicPressable
                accessibilityRole="button"
                accessibilityLabel="Previous tour step"
                activeScale={0.94}
                style={[styles.backBtn, { backgroundColor: ink.surfaceAlt }]}
                onPress={() => onChangeStep(clampedStep - 1)}
              >
                <Ionicons name="chevron-back" size={15} color={ink.primary} />
                <Text style={[styles.backText, { color: ink.primary }]}>
                  {labels.back}
                </Text>
              </CosmicPressable>
            ) : (
              <View />
            )}

            <CosmicPressable
              accessibilityRole="button"
              accessibilityLabel={isLast ? 'Finish tour' : 'Next tour step'}
              activeScale={0.95}
              style={[styles.nextBtn, { backgroundColor: theme.accent }]}
              onPress={() => {
                if (isLast) {
                  onClose();
                } else {
                  onChangeStep(clampedStep + 1);
                }
              }}
            >
              <Text style={[styles.nextText, { color: ink.btnInk }]}>
                {isLast ? labels.done : labels.next}
              </Text>
              {!isLast ? (
                <Ionicons name="arrow-forward" size={15} color={ink.btnInk} />
              ) : null}
            </CosmicPressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrimPiece: {
    position: 'absolute',
  },
  spotlightRing: {
    position: 'absolute',
    borderWidth: 2.5,
  },
  tooltipCard: {
    position: 'absolute',
    left: 18,
    right: 18,
    maxWidth: 420,
    alignSelf: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 9,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  tooltipTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  stepPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  stepPillText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    justifyContent: 'center',
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  skipText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12.5,
  },
  title: {
    fontFamily: FONTS.bodyBold,
    fontSize: 17,
    lineHeight: 22,
  },
  body: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 10,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  backText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13.5,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  nextText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13.5,
  },
});
