import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { ZodiacSignInfo } from '../utils/zodiac';
import { ZodiacGlyph } from './ZodiacGlyph';

interface SignBadgeProps {
  sign: ZodiacSignInfo;
  compact?: boolean;
}

export function SignBadge({ sign, compact = false }: SignBadgeProps) {
  const { theme } = useCosmicTheme();
  return (
    <View
      style={[
        styles.badge,
        compact && styles.badgeCompact,
        { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
      ]}
    >
      <ZodiacGlyph signId={sign.id} size={compact ? 14 : 16} color={theme.accent} />
      <Text style={[styles.label, { color: theme.accent }]}>{sign.name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.accentSoft,
    borderColor: 'rgba(245, 196, 81, 0.35)',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  badgeCompact: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  symbol: {
    fontSize: 15,
    color: COLORS.accent,
  },
  label: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.accent,
    letterSpacing: 0.3,
  },
});
