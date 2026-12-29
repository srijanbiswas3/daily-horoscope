import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';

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
    // Stronger horizontal travel so the slide feels unmistakable on both phone & desktop web.
    const startX = direction === 0 ? 0 : direction * (Platform.OS === 'web' ? 110 : 68);
    opacity.setValue(0.08);
    translateX.setValue(startX);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: 0,
        duration: 360,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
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

interface CosmicPressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  activeScale?: number;
  children: React.ReactNode;
}

/**
 * Tactile spring-scale button wrapper giving every tap a soft morph feel.
 */
export function CosmicPressable({
  style,
  activeScale = 0.955,
  onPressIn,
  onPressOut,
  children,
  ...rest
}: CosmicPressableProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const animateTo = (nextScale: number, nextOpacity: number, spring: boolean) => {
    Animated.parallel([
      spring
        ? Animated.spring(scale, {
            toValue: nextScale,
            friction: 6,
            tension: 210,
            useNativeDriver: true,
          })
        : Animated.timing(scale, {
            toValue: nextScale,
            duration: 95,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
      Animated.timing(opacity, {
        toValue: nextOpacity,
        duration: spring ? 160 : 90,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        animateTo(activeScale, 0.88, false);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        animateTo(1, 1, true);
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Smoothly rotates a chevron icon 0deg -> 180deg when toggling expand/collapse.
 */
export function RotatingChevron({
  expanded,
  color,
  size = 14,
}: {
  expanded: boolean;
  color: string;
  size?: number;
}) {
  const spin = useRef(new Animated.Value(expanded ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(spin, {
      toValue: expanded ? 1 : 0,
      friction: 8,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [expanded, spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Ionicons name="chevron-down" size={size} color={color} />
    </Animated.View>
  );
}

interface SmoothCollapsibleProps {
  expanded: boolean;
  style?: StyleProp<ViewStyle>;
  /** Estimated max pixel height used on web CSS transitions (auto-overridden after measurement). */
  estimatedMaxHeight?: number;
  children: React.ReactNode;
}

/**
 * Gradually unrolls and fades content open/closed across Web, iOS, and Android
 * instead of abruptly appearing or disappearing.
 */
export function SmoothCollapsible({
  expanded,
  style,
  estimatedMaxHeight = 1400,
  children,
}: SmoothCollapsibleProps) {
  const [measuredHeight, setMeasuredHeight] = useState<number>(0);
  const progress = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  const [shouldRender, setShouldRender] = useState(expanded);

  useEffect(() => {
    if (expanded) {
      setShouldRender(true);
    }
    Animated.timing(progress, {
      toValue: expanded ? 1 : 0,
      duration: expanded ? 360 : 250,
      easing: expanded
        ? Easing.bezier(0.22, 1, 0.36, 1)
        : Easing.inOut(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (finished && !expanded) {
        setShouldRender(false);
      }
    });
  }, [expanded, progress]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 4 && Math.abs(h - measuredHeight) > 2) {
      setMeasuredHeight(h);
    }
  };

  if (Platform.OS === 'web') {
    const maxH = expanded
      ? measuredHeight > 0
        ? measuredHeight + 12
        : estimatedMaxHeight
      : 0;
    return (
      <View
        style={[
          style,
          {
            overflow: 'hidden',
            maxHeight: maxH,
            opacity: expanded ? 1 : 0,
            transform: [{ translateY: expanded ? 0 : -6 }],
            // Smooth cubic-bezier CSS reveal on web
            ...({
              transition:
                'max-height 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease, transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
              willChange: 'max-height, opacity, transform',
            } as object),
          },
        ]}
        pointerEvents={expanded ? 'auto' : 'none'}
      >
        <View onLayout={handleLayout}>{children}</View>
      </View>
    );
  }

  if (!shouldRender && !expanded) return null;

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-8, 0],
  });
  const scaleY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1],
  });

  return (
    <Animated.View
      style={[
        style,
        {
          overflow: 'hidden',
          opacity: progress,
          transform: [{ translateY }, { scaleY }],
        },
      ]}
      pointerEvents={expanded ? 'auto' : 'none'}
    >
      {children}
    </Animated.View>
  );
}

interface SmoothExpandableTextProps {
  expanded: boolean;
  /** Height showing ~2 lines when collapsed (default 44px). */
  collapsedHeight?: number;
  style?: StyleProp<ViewStyle>;
  onOverflowChange?: (overflows: boolean) => void;
  children: React.ReactNode;
}

/**
 * Smoothly expands multi-line text blocks ("See more" / "Show less") by gradually
 * gliding height and subtly revealing full opacity instead of snapping instantaneously.
 */
export function SmoothExpandableText({
  expanded,
  collapsedHeight = 44,
  style,
  onOverflowChange,
  children,
}: SmoothExpandableTextProps) {
  const [fullHeight, setFullHeight] = useState(0);
  const animProgress = useRef(new Animated.Value(expanded ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(animProgress, {
      toValue: expanded ? 1 : 0,
      duration: expanded ? 360 : 250,
      easing: expanded
        ? Easing.bezier(0.22, 1, 0.36, 1)
        : Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [expanded, animProgress]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 4 && Math.abs(h - fullHeight) > 2) {
      setFullHeight(h);
      if (onOverflowChange) {
        onOverflowChange(h > collapsedHeight + 8);
      }
    }
  };

  const targetMaxHeight =
    fullHeight > 0 ? Math.max(collapsedHeight, fullHeight + 4) : 600;

  if (Platform.OS === 'web') {
    const webStyle = {
      overflow: 'hidden' as const,
      maxHeight: expanded ? targetMaxHeight : collapsedHeight,
      opacity: expanded ? 1 : 0.92,
      transition:
        'max-height 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease',
      willChange: 'max-height, opacity',
      maskImage:
        !expanded && fullHeight > collapsedHeight + 8
          ? 'linear-gradient(to bottom, rgba(0,0,0,1) 56%, rgba(0,0,0,0.08) 100%)'
          : 'none',
      WebkitMaskImage:
        !expanded && fullHeight > collapsedHeight + 8
          ? 'linear-gradient(to bottom, rgba(0,0,0,1) 56%, rgba(0,0,0,0.08) 100%)'
          : 'none',
    };
    return (
      <View style={[style, webStyle as unknown as ViewStyle]}>
        <View onLayout={handleLayout}>{children}</View>
      </View>
    );
  }

  const maxHeight =
    fullHeight > 0
      ? animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [Math.min(collapsedHeight, fullHeight), fullHeight + 4],
        })
      : undefined;

  const opacity = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1],
  });

  return (
    <Animated.View
      style={[
        style,
        {
          overflow: 'hidden',
          maxHeight: maxHeight ?? (expanded ? undefined : collapsedHeight),
          opacity,
        },
      ]}
    >
      <View onLayout={handleLayout}>{children}</View>
    </Animated.View>
  );
}
