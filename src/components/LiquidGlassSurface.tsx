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

  const isLight = Boolean(theme.isLight);

  if (canUseNativeGlass()) {
    return (
      <GlassView
        accessibilityRole={accessibilityRole}
        glassEffectStyle={{ style: glassStyle, animate: true }}
        tintColor={isLight ? 'rgba(255, 255, 255, 0.22)' : 'rgba(16, 18, 44, 0.28)'}
        colorScheme={isLight ? 'light' : 'dark'}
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
      tint={isLight ? 'systemUltraThinMaterialLight' : 'systemUltraThinMaterialDark'}
      blurMethod="dimezisBlurViewSdk31Plus"
      blurReductionFactor={3}
      style={[
        styles.blurClip,
        styles.glassRim,
        Platform.OS === 'web'
          ? ({
              backgroundColor: isLight
                ? 'rgba(255, 255, 255, 0.26)'
                : 'rgba(16, 18, 44, 0.34)',
              boxShadow: isLight
                ? 'inset 0 1px 0 rgba(255,255,255,0.65), 0 14px 36px rgba(15, 30, 68, 0.14)'
                : 'inset 0 1px 0 rgba(255,255,255,0.16), 0 14px 36px rgba(0, 0, 0, 0.34)',
            } as object)
          : {
              backgroundColor: isLight
                ? 'rgba(255, 255, 255, 0.30)'
                : 'rgba(16, 18, 44, 0.40)',
              // Avoid Android elevation dark halo through semi-transparent glass fills.
              borderWidth: 1,
              borderColor: isLight ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.14)',
              elevation: 0,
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
    borderWidth: 0,
  },
});
