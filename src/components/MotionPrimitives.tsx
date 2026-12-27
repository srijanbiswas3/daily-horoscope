import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, ViewStyle } from 'react-native';

interface PeacefulTabPaneProps {
  active: boolean;
  /** -1 slides in from left, 1 slides in from right, 0 fades gently in place. */
  direction?: -1 | 0 | 1;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Wraps each persistent bottom-tab pane so switching or swiping tabs glides
 * smoothly horizontally in the movement direction instead of snapping.
 */
export function PeacefulTabPane({
  active,
  direction = 0,
  style,
  children,
}: PeacefulTabPaneProps) {
  const opacity = useRef(new Animated.Value(active ? 1 : 0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (!active) return;
    if (!hasMountedRef.current && direction === 0) {
      hasMountedRef.current = true;
      opacity.setValue(1);
      translateX.setValue(0);
      return;
    }
    hasMountedRef.current = true;
    const startX = direction === 0 ? 0 : direction * 34;
    opacity.setValue(0.12);
    translateX.setValue(startX);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: 0,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [active, direction, opacity, translateX]);

  return (
    <Animated.View
      style={[
        style,
        active ? { opacity, transform: [{ translateX }] } : { display: 'none' },
      ]}
    >
      {children}
    </Animated.View>
  );
}

interface CosmicFadeViewProps {
  triggerKey: string | number;
  distance?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Re-triggers a calm fade + soft settle whenever `triggerKey` changes
 * (e.g. Vedic ↔ Western chart, D1–D12 varga switch, Compatibility reveal).
 */
export function CosmicFadeView({
  triggerKey,
  distance = 6,
  duration = 320,
  style,
  children,
}: CosmicFadeViewProps) {
  const opacity = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    opacity.setValue(0.15);
    translateY.setValue(distance);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [triggerKey, distance, duration, opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

interface BreathingSkeletonProps {
  widthPct: `${number}%`;
  height?: number;
  color: string;
}

/**
 * Gentle breathing loading bar used inside reading cards.
 */
export function BreathingSkeleton({
  widthPct,
  height = 14,
  color,
}: BreathingSkeletonProps) {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.92,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.42,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={{
        width: widthPct,
        height,
        borderRadius: height / 2,
        backgroundColor: color,
        opacity: pulse,
      }}
    />
  );
}
