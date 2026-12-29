import React from 'react';
import { Image, ImageStyle, StyleProp, View, ViewStyle } from 'react-native';
import { useCosmicTheme } from '../theme/ThemeContext';

interface BrandLogoProps {
  size?: number;
  style?: StyleProp<ImageStyle>;
}

/**
 * Renders the circular AstroDrop Golden Zodiac Wheel logo (`assets/brand-wheel.png`)
 * with theme-aware backing & subtle shadow so it pops cleanly on every dark, light,
 * and Glass Skin theme with zero dark square edges.
 */
export function BrandLogo({ size = 24, style }: BrandLogoProps) {
  const { theme } = useCosmicTheme();
  const isLight = Boolean(theme.isLight);
  const ringBorder = isLight ? 'rgba(180, 130, 30, 0.55)' : theme.accentBorder;
  const wrapStyle: ViewStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: isLight ? '#181136' : 'transparent',
    borderWidth: size >= 40 ? 1.2 : 0.7,
    borderColor: ringBorder,
    ...(isLight && {
      shadowColor: '#1E1633',
      shadowOpacity: 0.22,
      shadowRadius: size >= 40 ? 8 : 3,
      shadowOffset: { width: 0, height: 2 },
      elevation: 3,
    }),
  };

  return (
    <View style={[wrapStyle, style as StyleProp<ViewStyle>]}>
      <Image
        source={require('../../assets/brand-wheel.png')}
        accessibilityLabel="AstroDrop logo"
        resizeMode="contain"
        style={{
          width: size,
          height: size,
        }}
      />
    </View>
  );
}
