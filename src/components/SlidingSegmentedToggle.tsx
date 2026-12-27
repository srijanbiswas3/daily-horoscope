import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';

export interface ToggleOption<T extends string> {
  value: T;
  label: string;
  accessibilityLabel?: string;
}

interface SlidingSegmentedToggleProps<T extends string> {
  options: readonly ToggleOption<T>[];
  value: T;
  onChange: (next: T) => void;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

const PAD = 2;

export function SlidingSegmentedToggle<T extends string>({
  options,
  value,
  onChange,
  compact = false,
  style,
}: SlidingSegmentedToggleProps<T>) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const [trackWidth, setTrackWidth] = useState(0);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const slideAnim = useRef(new Animated.Value(selectedIndex)).current;
  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      slideAnim.setValue(selectedIndex);
      return;
    }
    Animated.spring(slideAnim, {
      toValue: selectedIndex,
      damping: 20,
      stiffness: 260,
      mass: 0.75,
      useNativeDriver: true,
    }).start();
  }, [selectedIndex, slideAnim]);

  const count = Math.max(1, options.length);
  const innerWidth = Math.max(0, trackWidth - PAD * 2);
  const segmentWidth = innerWidth / count;

  const translateX = slideAnim.interpolate({
    inputRange: options.map((_, i) => i),
    outputRange: options.map((_, i) => i * segmentWidth),
    extrapolate: 'clamp',
  });

  const handleLayout = (e: LayoutChangeEvent) => {
    const nextW = e.nativeEvent.layout.width;
    if (nextW > 0 && Math.abs(nextW - trackWidth) > 0.5) {
      setTrackWidth(nextW);
    }
  };

  return (
    <View
      accessibilityRole="tablist"
      onLayout={handleLayout}
      style={[
        styles.track,
        compact ? styles.trackCompact : styles.trackRegular,
        {
          backgroundColor: ink.isLight
            ? 'rgba(30, 22, 51, 0.06)'
            : 'rgba(255, 255, 255, 0.07)',
          borderColor: ink.border,
        },
        style,
      ]}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              width: segmentWidth,
              top: PAD,
              bottom: PAD,
              left: PAD,
              backgroundColor: theme.accent,
              transform: [{ translateX }],
            },
          ]}
        />
      ) : null}

      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={opt.accessibilityLabel ?? opt.label}
            hitSlop={compact ? 4 : 0}
            style={[
              styles.option,
              compact ? styles.optionCompact : styles.optionRegular,
            ]}
            onPress={() => {
              if (opt.value !== value) onChange(opt.value);
            }}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={[
                compact ? styles.labelCompact : styles.labelRegular,
                {
                  color: active ? ink.btnInk : ink.secondary,
                  fontFamily: active ? FONTS.bodyBold : FONTS.bodySemiBold,
                },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    padding: PAD,
    position: 'relative',
    overflow: 'hidden',
  },
  trackCompact: {
    minHeight: 30,
  },
  trackRegular: {
    minHeight: 38,
  },
  thumb: {
    position: 'absolute',
    borderRadius: 999,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  optionCompact: {
    minHeight: 26,
    paddingHorizontal: 6,
  },
  optionRegular: {
    minHeight: 34,
    paddingHorizontal: 10,
  },
  labelCompact: {
    fontSize: 11.5,
  },
  labelRegular: {
    fontSize: 12.5,
  },
});
