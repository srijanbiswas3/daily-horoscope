import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, ViewStyle } from 'react-native';

interface PeacefulTabPaneProps {
  active: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Wraps each persistent bottom-tab pane so switching tabs glides smoothly
 * with a gentle fade and soft upward drift instead of a sudden jump.
 */
export function PeacefulTabPane({ active, style, children }: PeacefulTabPaneProps) {
  const opacity = useRef(new Animated.Value(active ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(active ? 0 : 8)).current;

  useEffect(() => {
    if (!active) return;
    opacity.setValue(0);
    translateY.setValue(8);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [active, opacity, translateY]);

  return (
    <Animated.View
      style={[
        style,
        active ? { opacity, transform: [{ translateY }] } : { display: 'none' },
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
