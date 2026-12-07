import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';

interface PremiumGateCardProps {
  title: string;
  description: string;
  fomoQuote?: string;
  onUnlockPress?: () => void;
  tokenCtaLabel?: string;
  onTokenUnlockPress?: () => void;
}

export function PremiumGateCard({
  title,
  description,
  fomoQuote,
  onUnlockPress,
  tokenCtaLabel,
  onTokenUnlockPress,
}: PremiumGateCardProps) {
  const { theme } = useCosmicTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.accentBorder }]}>
      <View style={styles.headerRow}>
        <View style={[styles.iconCircle, { backgroundColor: theme.accentSoft }]}>
          <Ionicons name="lock-closed" size={16} color={theme.accent} />
          {onTokenUnlockPress && tokenCtaLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tokenCtaLabel}
          style={({ pressed }) => [
            styles.tokenCtaBtn,
            { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
            pressed && styles.ctaPressed,
          ]}
          onPress={onTokenUnlockPress}
        >
          <Text style={[styles.tokenCtaText, { color: theme.accent }]}>
            🪙 {tokenCtaLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{title}</Text>
          <Text style={[styles.badge, { backgroundColor: theme.accent, color: theme.bg }]}>
            PLUS
          </Text>
          {onTokenUnlockPress && tokenCtaLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tokenCtaLabel}
          style={({ pressed }) => [
            styles.tokenCtaBtn,
            { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
            pressed && styles.ctaPressed,
          ]}
          onPress={onTokenUnlockPress}
        >
          <Text style={[styles.tokenCtaText, { color: theme.accent }]}>
            🪙 {tokenCtaLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
        {onTokenUnlockPress && tokenCtaLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tokenCtaLabel}
          style={({ pressed }) => [
            styles.tokenCtaBtn,
            { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
            pressed && styles.ctaPressed,
          ]}
          onPress={onTokenUnlockPress}
        >
          <Text style={[styles.tokenCtaText, { color: theme.accent }]}>
            🪙 {tokenCtaLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>

      {fomoQuote ? (
        <View
          style={[
            styles.fomoBanner,
            { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
          ]}
        >
          <Ionicons name="flash" size={14} color={theme.accent} />
          <Text style={[styles.fomoText, { color: theme.accent }]}>{fomoQuote}</Text>
          {onTokenUnlockPress && tokenCtaLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tokenCtaLabel}
          style={({ pressed }) => [
            styles.tokenCtaBtn,
            { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
            pressed && styles.ctaPressed,
          ]}
          onPress={onTokenUnlockPress}
        >
          <Text style={[styles.tokenCtaText, { color: theme.accent }]}>
            🪙 {tokenCtaLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
      ) : null}

      <Text style={styles.description}>{description}</Text>

      {onUnlockPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Unlock ${title}`}
          style={({ pressed }) => [
            styles.ctaBtn,
            { backgroundColor: theme.accent },
            pressed && styles.ctaPressed,
          ]}
          onPress={onUnlockPress}
        >
          <Ionicons name="sparkles" size={15} color={theme.bg} />
          <Text style={[styles.ctaText, { color: theme.bg }]}>Unlock with Plus</Text>
        </Pressable>
      ) : null}
      {onTokenUnlockPress && tokenCtaLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tokenCtaLabel}
          style={({ pressed }) => [
            styles.tokenCtaBtn,
            { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
            pressed && styles.ctaPressed,
          ]}
          onPress={onTokenUnlockPress}
        >
          <Text style={[styles.tokenCtaText, { color: theme.accent }]}>
            🪙 {tokenCtaLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.28)',
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
  },
  badge: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.bg,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    letterSpacing: 0.6,
  },
  description: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  fomoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(245, 196, 81, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.4)',
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  fomoText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 17,
    color: COLORS.accent,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    marginTop: 2,
  },
  ctaPressed: {
    opacity: 0.88,
  },
  ctaText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.bg,
  },
  tokenCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
  },
  tokenCtaText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13.5,
    fontWeight: '700',
  },
});
