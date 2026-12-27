import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';
import { useCosmicTheme } from '../theme/ThemeContext';

interface BrandLogoProps {
  size?: number;
  style?: StyleProp<ImageStyle>;
}

/**
 * Renders the AstroDrop brand logo (`assets/icon.png`) with rounded corners
 * and a subtle theme-aware border so it sits cleanly on both dark and light themes.
 */
export function BrandLogo({ size = 24, style }: BrandLogoProps) {
  const { theme } = useCosmicTheme();
  return (
    <Image
      source={require('../../assets/icon.png')}
      accessibilityLabel="AstroDrop logo"
      resizeMode="cover"
      style={[
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
          borderWidth: size >= 40 ? 1.5 : 0.8,
          borderColor: theme.accentBorder,
        },
        style,
      ]}
    />
  );
}
