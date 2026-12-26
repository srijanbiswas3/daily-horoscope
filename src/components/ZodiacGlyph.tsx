import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { useCosmicTheme } from '../theme/ThemeContext';
import { ZodiacSignId } from '../utils/zodiac';

interface ZodiacGlyphProps {
  signId: ZodiacSignId;
  size?: number;
  color?: string;
}

export function ZodiacGlyph({
  signId,
  size = 16,
  color,
}: ZodiacGlyphProps) {
  const { theme } = useCosmicTheme();
  const resolvedColor = color ?? theme.accent;
  const strokeProps = {
    stroke: resolvedColor,
    strokeWidth: 1.85,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {signId === 'aries' && (
        <>
          <Path d="M12 19.5V10.5" {...strokeProps} />
          <Path d="M12 10.5C12 6.2 8.2 4 5.8 5.8C4.2 7 4.8 9.2 6.6 9.2" {...strokeProps} />
          <Path d="M12 10.5C12 6.2 15.8 4 18.2 5.8C19.8 7 19.2 9.2 17.4 9.2" {...strokeProps} />
        </>
      )}

      {signId === 'taurus' && (
        <>
          <Circle cx={12} cy={15} r={4.3} {...strokeProps} />
          <Path d="M6.5 5.5C6.8 8.8 9.2 10.7 12 10.7C14.8 10.7 17.2 8.8 17.5 5.5" {...strokeProps} />
        </>
      )}

      {signId === 'gemini' && (
        <>
          <Path d="M5.5 5.5C8.5 7.2 15.5 7.2 18.5 5.5" {...strokeProps} />
          <Path d="M5.5 18.5C8.5 16.8 15.5 16.8 18.5 18.5" {...strokeProps} />
          <Path d="M9.5 6.6V17.4" {...strokeProps} />
          <Path d="M14.5 6.6V17.4" {...strokeProps} />
        </>
      )}

      {signId === 'cancer' && (
        <>
          <Circle cx={7.5} cy={9.5} r={2.6} {...strokeProps} />
          <Path d="M7.5 6.9C11.5 6.2 15.5 7.2 18.5 9.5" {...strokeProps} />
          <Circle cx={16.5} cy={14.5} r={2.6} {...strokeProps} />
          <Path d="M16.5 17.1C12.5 17.8 8.5 16.8 5.5 14.5" {...strokeProps} />
        </>
      )}

      {signId === 'leo' && (
        <>
          <Circle cx={8} cy={14.5} r={2.8} {...strokeProps} />
          <Path
            d="M10.4 12.6C11 7.6 15.4 5.6 17.4 8.4C18.8 10.5 16 15.2 16.5 17.8C16.8 19.3 18.5 19.6 19.5 18.3"
            {...strokeProps}
          />
        </>
      )}

      {signId === 'virgo' && (
        <>
          <Path d="M5 7V17" {...strokeProps} />
          <Path d="M5 10C5 7.5 8.5 7.5 8.5 10V17" {...strokeProps} />
          <Path d="M8.5 10C8.5 7.5 12 7.5 12 10V17" {...strokeProps} />
          <Path d="M12 10C12 7.5 15.8 7.5 15.8 11C15.8 14.4 13.5 17.5 11.5 19" {...strokeProps} />
          <Path d="M14 14.5C16.5 14.5 18.5 16 18.5 18.5" {...strokeProps} />
        </>
      )}

      {signId === 'libra' && (
        <>
          <Path d="M4.5 18H19.5" {...strokeProps} />
          <Path d="M4.5 14.2H8.5C8.5 11.4 10 9.6 12 9.6C14 9.6 15.5 11.4 15.5 14.2H19.5" {...strokeProps} />
        </>
      )}

      {signId === 'scorpio' && (
        <>
          <Path d="M5 7V17" {...strokeProps} />
          <Path d="M5 10C5 7.5 8.5 7.5 8.5 10V17" {...strokeProps} />
          <Path d="M8.5 10C8.5 7.5 12 7.5 12 10V17" {...strokeProps} />
          <Path d="M12 10C12 7.5 15.5 7.5 15.5 10V16.2C15.5 17.8 17 18.4 19 16.4" {...strokeProps} />
          <Path d="M17 15.8H19.4V18.2" {...strokeProps} />
        </>
      )}

      {signId === 'sagittarius' && (
        <>
          <Path d="M5.5 18.5L18.5 5.5" {...strokeProps} />
          <Path d="M12.5 5.5H18.5V11.5" {...strokeProps} />
          <Path d="M8 11.5L12.5 16" {...strokeProps} />
        </>
      )}

      {signId === 'capricorn' && (
        <>
          <Path
            d="M5 8L9 17L13 8.5C14.5 6.5 18 7.5 17.5 10.5C17 13 14.5 14.5 14.5 16.5C14.5 18.5 16.8 19.2 18.5 17.8C19.8 16.7 19.5 14.5 17.8 14.2"
            {...strokeProps}
          />
        </>
      )}

      {signId === 'aquarius' && (
        <>
          <Path d="M4.5 9.5L7.5 7L10.5 9.5L13.5 7L16.5 9.5L19.5 7" {...strokeProps} />
          <Path d="M4.5 15.5L7.5 13L10.5 15.5L13.5 13L16.5 15.5L19.5 13" {...strokeProps} />
        </>
      )}

      {signId === 'pisces' && (
        <>
          <Path d="M7.5 5.5C10.5 9 10.5 15 7.5 18.5" {...strokeProps} />
          <Path d="M16.5 5.5C13.5 9 13.5 15 16.5 18.5" {...strokeProps} />
          <Path d="M5.5 12H18.5" {...strokeProps} />
        </>
      )}
    </Svg>
  );
}
