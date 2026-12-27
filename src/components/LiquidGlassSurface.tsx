import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import React from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useCosmicTheme } from '../theme/ThemeContext';

interface LiquidGlassSurfaceProps {
  style?: StyleProp<ViewStyle>;
  interactive?: boolean;
  intensity?: number;
  glassStyle?: 'clear' | 'regular';
  accessibilityRole?: React.ComponentProps<typeof View>['accessibilityRole'];
  children: React.ReactNode;
}

function canUseNativeGlass(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    return isLiquidGlassAvailable();
  } catch {
    return false;
  }
}

/**
 * Real library-powered glass surface used when the experimental `liquid_glass` theme is active:
 * - iOS 26/27+: native `expo-glass-effect` `<GlassView>` (`UIGlassEffect`).
 * - Android 12+ & Web: `expo-blur` `<BlurView>` (`dimezisBlurViewSdk31Plus` / CSS `backdrop-filter`).
 * - All other themes: plain `<View>` with zero overhead.
 */
export function LiquidGlassSurface({
  style,
  interactive = false,
  intensity = 68,
  glassStyle = 'regular',
  accessibilityRole,
  children,
}: LiquidGlassSurfaceProps) {
  const { theme } = useCosmicTheme();

  if (!theme.isGlass) {
    return (
      <View accessibilityRole={accessibilityRole} style={style}>
        {children}
      </View>
    );
  }

  if (canUseNativeGlass()) {
    return (
      <GlassView
        accessibilityRole={accessibilityRole}
        glassEffectStyle={{ style: glassStyle, animate: true }}
        tintColor="rgba(255, 255, 255, 0.22)"
        colorScheme="light"
        isInteractive={interactive}
        style={[styles.glassRim, style]}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <BlurView
      accessibilityRole={accessibilityRole}
      intensity={intensity}
      tint="systemUltraThinMaterialLight"
      blurMethod="dimezisBlurViewSdk31Plus"
      blurReductionFactor={3}
      style={[
        styles.blurClip,
        styles.glassRim,
        Platform.OS === 'web'
          ? ({
              backgroundColor: 'rgba(255, 255, 255, 0.26)',
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(255,255,255,0.28), 0 14px 36px rgba(15, 30, 68, 0.14)',
            } as object)
          : {
              backgroundColor: 'rgba(255, 255, 255, 0.30)',
              shadowColor: '#0A3B8C',
              shadowOpacity: 0.14,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 8 },
              elevation: 4,
            },
        style,
      ]}
    >
      {children}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  blurClip: {
    overflow: 'hidden',
  },
  glassRim: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.72)',
    borderTopColor: 'rgba(255, 255, 255, 0.96)',
    borderLeftColor: 'rgba(255, 255, 255, 0.88)',
  },
});
