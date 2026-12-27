import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { AiHoroscopeInsight } from '../api/aiHoroscopeClient';
import { HoroscopeReading } from '../api/types';
import { useLanguage } from '../context/LanguageContext';
import {
  getPersonalReadingLeadIn,
  personalizeReadingText,
} from '../utils/personalizeReading';
import { ConstellationLoader } from './ConstellationLoader';
import { getCosmicLoadingPun } from '../utils/loadingPuns';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { formatHumanPeriodLabel } from '../utils/date';
import {
  classifyReadingBullet,
  splitReadingIntoBullets,
} from '../utils/readingFormat';

interface HoroscopeCardProps {
  reading: HoroscopeReading | null;
  aiInsight?: AiHoroscopeInsight | null;
  aiLoading?: boolean;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  userName?: string | null;
  signName?: string | null;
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
  userName,
  signName,
}: HoroscopeCardProps) {
  const { language, t } = useLanguage();
  const { theme } = useCosmicTheme();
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
        <View style={styles.loadingHeader}>
          <ConstellationLoader size="small" />
          <Text style={styles.loadingPunText}>{getCosmicLoadingPun(1)}</Text>
        </View>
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
        <Text style={styles.errorTitle}>{t.card.loadErrorTitle}</Text>
        <Text style={styles.errorMessage}>
          {t.card.loadErrorBody}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try loading horoscope again"
          style={[styles.retryBtn, { backgroundColor: theme.accent }]}
          onPress={onRetry}
        >
          <Ionicons name="refresh" size={16} color={theme.isLight ? '#FFFFFF' : theme.bg} />
          <Text style={[styles.retryText, { color: theme.isLight ? '#FFFFFF' : theme.bg }]}>{t.today.retry}</Text>
        </Pressable>
      </View>
    );
  }

  if (!reading) {
    return null;
  }

  const displayDate = formatHumanPeriodLabel(reading.dateLabel, reading.period);
  const personalLeadIn = getPersonalReadingLeadIn(userName, reading.period, language);
  const displayReadingText = personalizeReadingText(reading.text, {
    userName,
    signName,
    period: reading.period,
  });
  const displayVibeCheck = aiInsight?.vibeCheck
    ? personalizeReadingText(aiInsight.vibeCheck, {
        userName,
        signName,
        period: reading.period,
      })
    : undefined;

  const splitIdx = displayReadingText.indexOf('⚠️');
  const mainReadingBody =
    splitIdx >= 0 ? displayReadingText.slice(0, splitIdx).trim() : displayReadingText;
  const cautionCallout =
    splitIdx >= 0
      ? displayReadingText.slice(splitIdx).replace(/^⚠️\s*/, '').trim()
      : '';
  const readingBullets = splitReadingIntoBullets(mainReadingBody);
  const vibeBullets = displayVibeCheck ? splitReadingIntoBullets(displayVibeCheck) : [];

  return (
    <Animated.View
      style={[
        styles.card,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <View style={styles.metaRow}>
        <Text style={[styles.dateLabel, { color: theme.accent }]}>{displayDate}</Text>
        {personalLeadIn ? (
          <View style={[styles.personalPill, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
            <Text style={[styles.personalPillText, { color: theme.accent }]}>{personalLeadIn}</Text>
          </View>
        ) : null}
      </View>

      {aiInsight?.aiConfigured && displayVibeCheck ? (
        <View style={styles.aiSection}>
          {vibeBullets.length > 0 ? (
            <View style={styles.bulletList}>
              {vibeBullets.map((line, idx) => {
                const bulletStyle = classifyReadingBullet(
                  line,
                  idx,
                  theme.accent,
                  theme.accentSoft
                );
                return (
                  <View
                    key={idx}
                    style={[
                      styles.bulletRow,
                      {
                        backgroundColor: bulletStyle.bg,
                        borderLeftColor: bulletStyle.color,
                      },
                    ]}
                  >
                    <Text style={styles.bulletEmoji}>{bulletStyle.emoji}</Text>
                    <Text style={[styles.readingText, styles.bulletText]}>{line}</Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={styles.readingText}>{displayVibeCheck}</Text>
          )}

          {aiInsight.pun ? (
            <View style={[styles.punBox, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
              <Text style={[styles.punLabel, { color: theme.accent }]}>{t.card.cosmicPun}</Text>
              <Text style={styles.punText}>{aiInsight.pun}</Text>
            </View>
          ) : null}

          {aiInsight.receipts ? (
            <View style={styles.receiptBox}>
              <Text style={styles.receiptLabel}>{t.card.receipts}</Text>
              <Text style={styles.receiptText}>{aiInsight.receipts}</Text>
            </View>
          ) : null}

          <View style={styles.areasGrid}>
            {aiInsight.love ? <AreaRow icon="heart-outline" title={t.card.love} text={aiInsight.love} /> : null}
            {aiInsight.career ? <AreaRow icon="briefcase-outline" title={t.card.career} text={aiInsight.career} /> : null}
            {aiInsight.money ? <AreaRow icon="cash-outline" title={t.card.money} text={aiInsight.money} /> : null}
            {aiInsight.wellness ? <AreaRow icon="leaf-outline" title={t.card.wellness} text={aiInsight.wellness} /> : null}
          </View>

          {aiInsight.nextMove ? (
            <View style={styles.moveBox}>
              <Text style={[styles.moveLabel, { color: theme.accent }]}>{t.card.nextMove}</Text>
              <Text style={styles.moveText}>{aiInsight.nextMove}</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.aiSection}>
          {readingBullets.length > 0 ? (
            <View style={styles.bulletList}>
              {readingBullets.map((line, idx) => {
                const bulletStyle = classifyReadingBullet(
                  line,
                  idx,
                  theme.accent,
                  theme.accentSoft
                );
                return (
                  <View
                    key={idx}
                    style={[
                      styles.bulletRow,
                      {
                        backgroundColor: bulletStyle.bg,
                        borderLeftColor: bulletStyle.color,
                      },
                    ]}
                  >
                    <Text style={styles.bulletEmoji}>{bulletStyle.emoji}</Text>
                    <Text style={[styles.readingText, styles.bulletText]}>{line}</Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={styles.readingText}>{mainReadingBody}</Text>
          )}
          {cautionCallout ? (
            <View style={styles.cautionBox}>
              <Text style={styles.bulletEmoji}>⚠️</Text>
              <Text style={styles.cautionText}>{cautionCallout}</Text>
            </View>
          ) : null}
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
  const { theme } = useCosmicTheme();
  return (
    <View style={styles.areaRow}>
      <View style={styles.areaHeader}>
        <Ionicons name={icon} size={15} color={theme.accent} />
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
    borderRadius: 20,
    padding: 20,
    gap: 16,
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
  personalPill: {
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.3)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  personalPillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.accent,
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
    lineHeight: 26,
    color: COLORS.textPrimary,
  },
  cautionBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(251, 191, 36, 0.14)',
    borderLeftWidth: 3,
    borderLeftColor: '#FBBF24',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 2,
  },
  cautionIcon: {
    marginTop: 2,
  },
  cautionText: {
    flex: 1,
    fontFamily: FONTS.bodyMedium,
    fontSize: 14,
    lineHeight: 21,
    color: '#FDE68A',
    fontWeight: '600',
  },
  aiSection: {
    gap: 12,
  },
  bulletList: {
    gap: 9,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderLeftWidth: 3,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  bulletEmoji: {
    fontSize: 15,
    lineHeight: 23,
  },
  bulletText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 23,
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
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
    paddingTop: 12,
    gap: 5,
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
  loadingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  loadingPunText: {
    flex: 1,
    fontSize: 12.5,
    fontStyle: 'italic',
    color: COLORS.textSecondary,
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
