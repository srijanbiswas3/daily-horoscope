import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { AiHoroscopeInsight } from '../api/aiHoroscopeClient';
import { HoroscopeReading } from '../api/types';
import { getCosmicLoadingPun } from '../utils/loadingPuns';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { formatHumanPeriodLabel } from '../utils/date';

interface HoroscopeCardProps {
  reading: HoroscopeReading | null;
  aiInsight?: AiHoroscopeInsight | null;
  aiLoading?: boolean;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

function SkeletonBar({ widthPct }: { widthPct: `${number}%` }) {
  return <View style={[styles.skeletonBar, { width: widthPct }]} />;
}

export function HoroscopeCard({
  reading,
  aiInsight,
  aiLoading = false,
  loading,
  error,
  onRetry,
}: HoroscopeCardProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    if (!reading) return;
    fadeAnim.setValue(0);
    slideAnim.setValue(8);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [reading?.text, reading?.period, fadeAnim, slideAnim]);

  if (loading && !reading) {
    return (
      <View style={styles.card} accessibilityLabel="Loading horoscope reading">
        <Text style={styles.loadingPunText}>{getCosmicLoadingPun(1)}</Text>
        <SkeletonBar widthPct="42%" />
        <SkeletonBar widthPct="100%" />
        <SkeletonBar widthPct="94%" />
        <SkeletonBar widthPct="88%" />
        <SkeletonBar widthPct="65%" />
      </View>
    );
  }

  if (error && !reading) {
    return (
      <View style={[styles.card, styles.errorCard]}>
        <Ionicons name="cloud-offline-outline" size={26} color={COLORS.error} />
        <Text style={styles.errorTitle}>Couldn’t load your reading</Text>
        <Text style={styles.errorMessage}>
          Check your internet connection and try again.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try loading horoscope again"
          style={styles.retryBtn}
          onPress={onRetry}
        >
          <Ionicons name="refresh" size={16} color={COLORS.bg} />
          <Text style={styles.retryText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  if (!reading) {
    return null;
  }

  const displayDate = formatHumanPeriodLabel(reading.dateLabel, reading.period);
  const freshnessLabel = reading.fromCache ? 'Saved reading' : 'Updated today';

  return (
    <Animated.View
      style={[
        styles.card,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <View style={styles.metaRow}>
        <Text style={styles.dateLabel}>{displayDate}</Text>
        <View style={styles.sourcePill}>
          <View
            style={[
              styles.dot,
              { backgroundColor: reading.fromCache ? COLORS.accent : COLORS.success },
            ]}
          />
          <Text style={styles.sourceText}>{freshnessLabel}</Text>
        </View>
      </View>

      {aiInsight?.aiConfigured && aiInsight.vibeCheck ? (
        <View style={styles.aiSection}>
          <Text style={styles.readingText}>{aiInsight.vibeCheck}</Text>

          {aiInsight.pun ? (
            <View style={styles.punBox}>
              <Text style={styles.punLabel}>Cosmic Pun</Text>
              <Text style={styles.punText}>{aiInsight.pun}</Text>
            </View>
          ) : null}

          {aiInsight.receipts ? (
            <View style={styles.receiptBox}>
              <Text style={styles.receiptLabel}>The Receipts (Why this fits you)</Text>
              <Text style={styles.receiptText}>{aiInsight.receipts}</Text>
            </View>
          ) : null}

          <View style={styles.areasGrid}>
            {aiInsight.love ? <AreaRow icon="heart-outline" title="Love" text={aiInsight.love} /> : null}
            {aiInsight.career ? <AreaRow icon="briefcase-outline" title="Hustle" text={aiInsight.career} /> : null}
            {aiInsight.money ? <AreaRow icon="cash-outline" title="Money" text={aiInsight.money} /> : null}
            {aiInsight.wellness ? <AreaRow icon="leaf-outline" title="Wellness" text={aiInsight.wellness} /> : null}
          </View>

          {aiInsight.nextMove ? (
            <View style={styles.moveBox}>
              <Text style={styles.moveLabel}>Today’s Move</Text>
              <Text style={styles.moveText}>{aiInsight.nextMove}</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.aiSection}>
          <Text style={styles.readingText}>{reading.text}</Text>
          {aiLoading ? (
            <View style={styles.aiPendingRow}>
              <SkeletonBar widthPct="70%" />
            </View>
          ) : null}
        </View>
      )}
    </Animated.View>
  );
}

function AreaRow({
  icon,
  title,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
}) {
  return (
    <View style={styles.areaRow}>
      <View style={styles.areaHeader}>
        <Ionicons name={icon} size={15} color={COLORS.accent} />
        <Text style={styles.areaTitle}>{title}</Text>
      </View>
      <Text style={styles.areaText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 18,
    gap: 14,
  },
  skeletonBar: {
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.surfaceAlt,
  },
  errorCard: {
    alignItems: 'center',
    paddingVertical: 24,
    borderColor: 'rgba(248, 113, 113, 0.35)',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  dateLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accent,
    letterSpacing: 0.4,
  },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sourceText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  readingText: {
    fontSize: 16,
    lineHeight: 25,
    color: COLORS.textPrimary,
  },
  aiSection: {
    gap: 12,
  },
  aiPendingRow: {
    paddingTop: 4,
  },
  punBox: {
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.35)',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  punLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  punText: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  receiptBox: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  receiptLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  receiptText: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  areasGrid: {
    gap: 10,
  },
  areaRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 4,
  },
  areaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  areaTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  areaText: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  moveBox: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 3,
  },
  moveLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accent,
  },
  moveText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textPrimary,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  loadingPunText: {
    fontSize: 12.5,
    fontStyle: 'italic',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  errorMessage: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  retryText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.bg,
  },
});
