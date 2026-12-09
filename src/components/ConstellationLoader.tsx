import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useCosmicTheme } from '../theme/ThemeContext';

interface ConstellationLoaderProps {
  size?: 'small' | 'large';
  color?: string;
}

export const ConstellationLoader = React.memo(function ConstellationLoader({
  size = 'large',
  color,
}: ConstellationLoaderProps) {
  const { theme } = useCosmicTheme();
  const tint = color ?? theme.accent;
  const dim = size === 'small' ? 20 : 64;

  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const useNative = Platform.OS !== 'web';
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      spin.setValue(0);
      Animated.timing(spin, {
        toValue: 1,
        duration: size === 'small' ? 2200 : 4200,
        easing: Easing.linear,
        useNativeDriver: useNative,
      }).start(({ finished }) => {
        if (finished && !cancelled) {
          run();
        }
      });
    };
    run();
    return () => {
      cancelled = true;
      spin.stopAnimation();
    };
  }, [spin, size]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={[styles.wrap, { width: dim, height: dim }]} accessibilityRole="progressbar">
      <Animated.View style={{ width: dim, height: dim, transform: [{ rotate }] }}>
        <Svg width={dim} height={dim} viewBox="0 0 64 64">
          <Circle
            cx="32"
            cy="32"
            r="24"
            stroke={tint}
            strokeOpacity={0.22}
            strokeWidth={1.2}
            strokeDasharray="4 4"
            fill="none"
          />
          <Line x1="32" y1="8" x2="53" y2="21" stroke={tint} strokeOpacity={0.65} strokeWidth={1.5} />
          <Line x1="53" y1="21" x2="49" y2="47" stroke={tint} strokeOpacity={0.65} strokeWidth={1.5} />
          <Line x1="49" y1="47" x2="18" y2="51" stroke={tint} strokeOpacity={0.65} strokeWidth={1.5} />
          <Line x1="18" y1="51" x2="11" y2="24" stroke={tint} strokeOpacity={0.65} strokeWidth={1.5} />
          <Line x1="11" y1="24" x2="32" y2="8" stroke={tint} strokeOpacity={0.65} strokeWidth={1.5} />

          <Circle cx="32" cy="8" r="2.8" fill={tint} />
          <Circle cx="53" cy="21" r="2.3" fill={tint} />
          <Circle cx="49" cy="47" r="2.8" fill={tint} />
          <Circle cx="18" cy="51" r="2.2" fill={tint} />
          <Circle cx="11" cy="24" r="2.5" fill={tint} />

          <Path
            d="M32 23 L33.8 30.2 L41 32 L33.8 33.8 L32 41 L30.2 33.8 L23 32 L30.2 30.2 Z"
            fill={tint}
            fillOpacity={0.92}
          />
        </Svg>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
