import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { AiHoroscopeInsight } from '../api/aiHoroscopeClient';
import { HoroscopeReading } from '../api/types';
import { useLanguage } from '../context/LanguageContext';
import {
  getPersonalReadingLeadIn,
  personalizeReadingText,
} from '../utils/personalizeReading';
import { ConstellationLoader } from './ConstellationLoader';
import { LiquidGlassSurface } from './LiquidGlassSurface';
import {
  BreathingSkeleton,
  CosmicFadeView,
  CosmicPressable,
  RotatingChevron,
  SmoothExpandableText,
} from './MotionPrimitives';
import { getCosmicLoadingPun } from '../utils/loadingPuns';
import { COLORS, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { formatHumanPeriodLabel } from '../utils/date';
import { animateLayoutTransition } from '../utils/motion';
import {
  classifyReadingBullet,
  getDailyLuckyInfo,
  getReadingMoodBadge,
  getSentenceMoodStyle,
  parseDailyPoints,
  splitReadingIntoBullets,
  withInlineEmojis,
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
  whyThisBasis?: string | null;
}

function SkeletonBar({ widthPct, color }: { widthPct: `${number}%`; color: string }) {
  return <BreathingSkeleton widthPct={widthPct} color={color} />;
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
  whyThisBasis,
}: HoroscopeCardProps) {
  const { language, t } = useLanguage();
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(8)).current;
  const [vibeExpanded, setVibeExpanded] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);

  useEffect(() => {
    setVibeExpanded(false);
  }, [reading?.period, aiInsight?.vibeCheck]);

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
      <View
        style={[styles.card, { backgroundColor: ink.surface, borderColor: ink.border }]}
        accessibilityLabel="Loading horoscope reading"
      >
        <View style={styles.loadingHeader}>
          <ConstellationLoader size="small" />
          <Text style={[styles.loadingPunText, { color: ink.secondary }]}>{getCosmicLoadingPun(1)}</Text>
        </View>
        <SkeletonBar widthPct="42%" color={ink.surfaceAlt} />
        <SkeletonBar widthPct="100%" color={ink.surfaceAlt} />
        <SkeletonBar widthPct="94%" color={ink.surfaceAlt} />
        <SkeletonBar widthPct="88%" color={ink.surfaceAlt} />
        <SkeletonBar widthPct="65%" color={ink.surfaceAlt} />
      </View>
    );
  }

  if (error && !reading) {
    return (
      <View style={[styles.card, styles.errorCard, { backgroundColor: ink.surface }]}>
        <Ionicons name="cloud-offline-outline" size={26} color={COLORS.error} />
        <Text style={[styles.errorTitle, { color: ink.primary }]}>{t.card.loadErrorTitle}</Text>
        <Text style={[styles.errorMessage, { color: ink.secondary }]}>
          {t.card.loadErrorBody}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try loading horoscope again"
          style={[styles.retryBtn, { backgroundColor: theme.accent }]}
          onPress={onRetry}
        >
          <Ionicons name="refresh" size={16} color={ink.btnInk} />
          <Text style={[styles.retryText, { color: ink.btnInk }]}>{t.today.retry}</Text>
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
  const rawMainBody =
    splitIdx >= 0 ? displayReadingText.slice(0, splitIdx).trim() : displayReadingText;
  let cautionCallout =
    splitIdx >= 0
      ? displayReadingText.slice(splitIdx).replace(/^⚠️\s*/, '').trim()
      : '';
  const allMainSentences = splitReadingIntoBullets(rawMainBody);
  let readingSentences = allMainSentences;
  if (!cautionCallout && allMainSentences.length >= 3) {
    const cautionIdx = allMainSentences.findIndex((line) => {
      const m = getSentenceMoodStyle(line, ink.isLight).mood;
      return m === 'tricky' || m === 'caution';
    });
    if (cautionIdx >= 0) {
      cautionCallout = allMainSentences[cautionIdx];
      readingSentences = allMainSentences.filter((_, i) => i !== cautionIdx);
    }
  }
  const mainReadingBody = rawMainBody;
  const vibeSentences = displayVibeCheck ? splitReadingIntoBullets(displayVibeCheck) : [];
  const dailyPoints =
    reading.period === 'daily'
      ? parseDailyPoints(displayReadingText, language, ink.isLight)
      : [];
  const luckySeedDate =
    reading.period === 'daily'
      ? reading.dateLabel || displayDate
      : `${reading.period}:${reading.dateLabel || displayDate}`;
  const luckyInfo = getDailyLuckyInfo(
    reading.sign || signName || 'aries',
    luckySeedDate
  );
  const moodBadge = getReadingMoodBadge(
    aiInsight?.aiConfigured && displayVibeCheck ? displayVibeCheck : mainReadingBody,
    Boolean(cautionCallout),
    ink.isLight
  );

  const renderMoodParagraph = (
    sentences: string[],
    fallbackText: string,
    maxLines?: number
  ) => {
    if (sentences.length === 0) {
      return (
        <Text
          numberOfLines={maxLines}
          ellipsizeMode="tail"
          style={[styles.readingText, { color: ink.primary }]}
        >
          {withInlineEmojis(fallbackText)}
        </Text>
      );
    }
    return (
      <Text
        numberOfLines={maxLines}
        ellipsizeMode="tail"
        style={[styles.readingText, { color: ink.primary }]}
      >
        {sentences.map((line, idx) => {
          const moodStyle = getSentenceMoodStyle(line, ink.isLight);
          const decorated = withInlineEmojis(line, 3);
          const suffix = idx < sentences.length - 1 ? ' ' : '';
          if (moodStyle.mood === 'neutral') {
            return (
              <React.Fragment key={idx}>
                {decorated}
                {suffix}
              </React.Fragment>
            );
          }
          return (
            <React.Fragment key={idx}>
              <Text
                style={{
                  color: moodStyle.color,
                  backgroundColor: moodStyle.bg,
                }}
              >
                {decorated}
              </Text>
              {suffix}
            </React.Fragment>
          );
        })}
      </Text>
    );
  };

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
      }}
    >
      <LiquidGlassSurface
        style={[
          styles.card,
          {
            backgroundColor: ink.isGlass
              ? ink.isLight
                ? 'rgba(255,255,255,0.22)'
                : 'rgba(16,18,44,0.34)'
              : ink.surface,
            borderColor: ink.border,
          },
          !ink.isGlass &&
            ink.isLight && {
              shadowColor: '#1E1633',
              shadowOpacity: 0.06,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 2,
            },
        ]}
      >
      <View style={styles.metaRow}>
        <Text style={[styles.dateLabel, { color: theme.accent }]}>{displayDate}</Text>
        <View style={styles.metaBadges}>
          <View style={[styles.personalPill, { backgroundColor: moodBadge.bg, borderColor: 'transparent' }]}>
            <Text style={[styles.personalPillText, { color: moodBadge.color }]}>
              {moodBadge.emoji} {moodBadge.label}
            </Text>
          </View>
          {personalLeadIn ? (
            <View style={[styles.personalPill, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
              <Text style={[styles.personalPillText, { color: theme.accent }]}>{personalLeadIn}</Text>
            </View>
          ) : null}
        </View>
      </View>

      {aiInsight?.aiConfigured && displayVibeCheck ? (
        <View style={styles.aiSection}>
          {(() => {
            const canExpandVibe = displayVibeCheck.trim().length > 72;
            return (
              <View style={styles.expandableBlock}>
                <SmoothExpandableText expanded={vibeExpanded || !canExpandVibe} collapsedHeight={46}>
                  {renderMoodParagraph(vibeSentences, displayVibeCheck)}
                </SmoothExpandableText>
                {canExpandVibe ? (
                  <CosmicPressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: vibeExpanded }}
                    accessibilityLabel={vibeExpanded ? 'Show less Vibe Check' : 'See more Vibe Check'}
                    style={styles.seeMoreBtn}
                    hitSlop={6}
                    onPress={() => {
                      animateLayoutTransition();
                      setVibeExpanded((prev) => !prev);
                    }}
                  >
                    <Text style={[styles.seeMoreText, { color: theme.accent }]}>
                      {vibeExpanded ? 'Show less' : 'See more'}
                    </Text>
                    <RotatingChevron expanded={vibeExpanded} color={theme.accent} size={13} />
                  </CosmicPressable>
                ) : null}
              </View>
            );
          })()}

          {aiInsight.pun ? (
            <View style={[styles.punBox, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
              <Text style={[styles.punLabel, { color: theme.accent }]}>{t.card.cosmicPun}</Text>
              <Text style={[styles.punText, { color: ink.primary }]}>{aiInsight.pun}</Text>
            </View>
          ) : null}

          {aiInsight.receipts ? (
            <View style={[styles.receiptBox, { backgroundColor: ink.surfaceAlt }]}>
              <Text style={[styles.receiptLabel, { color: ink.secondary }]}>{t.card.receipts}</Text>
              <Text style={[styles.receiptText, { color: ink.secondary }]}>{aiInsight.receipts}</Text>
            </View>
          ) : null}

          <View style={styles.areasGrid}>
            {aiInsight.love ? <AreaRow icon="heart-outline" title={t.card.love} text={aiInsight.love} /> : null}
            {aiInsight.career ? <AreaRow icon="briefcase-outline" title={t.card.career} text={aiInsight.career} /> : null}
            {aiInsight.money ? <AreaRow icon="cash-outline" title={t.card.money} text={aiInsight.money} /> : null}
            {aiInsight.wellness ? <AreaRow icon="leaf-outline" title={t.card.wellness} text={aiInsight.wellness} /> : null}
          </View>

          {aiInsight.nextMove ? (
            <View style={[styles.moveBox, { borderTopColor: ink.border }]}>
              <Text style={[styles.moveLabel, { color: theme.accent }]}>{t.card.nextMove}</Text>
              <Text style={[styles.moveText, { color: ink.primary }]}>
                {withInlineEmojis(aiInsight.nextMove, 3)}
              </Text>
            </View>
          ) : null}
        </View>
      ) : (
        <CosmicFadeView triggerKey={`${reading.period}:${reading.dateLabel ?? ''}`} distance={8} duration={300}>
          <View style={styles.aiSection}>
          {reading.period === 'daily' && dailyPoints.length >= 2 ? (
            <View style={styles.dailyPointsList}>
              {dailyPoints.map((pt) => (
                <View
                  key={pt.key}
                  style={[
                    styles.dailyPointRow,
                    {
                      backgroundColor: pt.bg,
                      borderLeftColor: pt.color,
                    },
                  ]}
                >
                  <View style={styles.dailyPointHeader}>
                    <Text style={styles.dailyPointEmoji}>{pt.emoji}</Text>
                    <Text style={[styles.dailyPointLabel, { color: pt.color }]}>
                      {pt.label}
                    </Text>
                  </View>
                  <Text style={[styles.dailyPointText, { color: pt.color }]}>
                    {withInlineEmojis(pt.text, 3)}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <>
              <View style={styles.plainBulletList}>
                {(readingSentences.length > 0 ? readingSentences : [mainReadingBody]).map(
                  (line, idx) => {
                    const moodStyle = getSentenceMoodStyle(line, ink.isLight);
                    const bulletMeta = classifyReadingBullet(line, idx);
                    const decorated = withInlineEmojis(line, 3);
                    return (
                      <View key={idx} style={styles.plainBulletRow}>
                        <Text style={styles.bulletEmoji}>{bulletMeta.emoji}</Text>
                        <Text style={[styles.plainBulletText, { color: ink.primary }]}>
                          {moodStyle.mood === 'neutral' ? (
                            decorated
                          ) : (
                            <Text
                              style={{
                                color: moodStyle.color,
                                backgroundColor: moodStyle.bg,
                              }}
                            >
                              {decorated}
                            </Text>
                          )}
                        </Text>
                      </View>
                    );
                  }
                )}
              </View>
              {cautionCallout ? (
                <View style={[styles.cautionBox, { backgroundColor: ink.cautionBg }]}>
                  <Text style={styles.bulletEmoji}>⚠️</Text>
                  <Text style={[styles.cautionText, { color: ink.cautionInk }]}>
                    {withInlineEmojis(cautionCallout, 2)}
                  </Text>
                </View>
              ) : null}
            </>
          )}

          {aiLoading ? (
            <View style={styles.aiPendingRow}>
              <SkeletonBar widthPct="70%" color={ink.surfaceAlt} />
            </View>
          ) : null}
          </View>
        </CosmicFadeView>
      )}

      {luckyInfo ? (
        <View style={styles.luckySection}>
          <View style={styles.luckyGrid}>
            <View style={[styles.luckyTile, { flex: 1, backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
              <Text style={[styles.luckyTileLabel, { color: ink.muted }]}>Lucky Color</Text>
              <View style={styles.luckyChip}>
                <View
                  style={[
                    styles.luckySwatch,
                    { backgroundColor: luckyInfo.colorSwatch, borderColor: ink.border },
                  ]}
                />
                <Text style={[styles.luckyTileValue, { color: ink.primary }]}>
                  {luckyInfo.colorName}
                </Text>
              </View>
            </View>
            <View style={[styles.luckyTile, { flex: 0.78, backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
              <Text style={[styles.luckyTileLabel, { color: ink.muted }]}>Lucky No.</Text>
              <Text style={[styles.luckyTileValue, { color: theme.accent }]}>
                {luckyInfo.number}
              </Text>
            </View>
            <View style={[styles.luckyTile, { flex: 1.32, backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
              <Text style={[styles.luckyTileLabel, { color: ink.muted }]}>{luckyInfo.dayLabel}</Text>
              <Text style={[styles.luckyTileValue, { color: ink.primary }]}>
                {luckyInfo.contextValue}
              </Text>
            </View>
          </View>
          <Text style={[styles.luckySourceNote, { color: ink.muted }]}>
            {luckyInfo.sourceNote}
          </Text>
        </View>
      ) : null}

      {whyThisBasis ? (
        <View style={[styles.whyWrap, { borderTopColor: ink.subtleBorder }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: whyOpen }}
            accessibilityLabel="Why this reading for you"
            style={styles.whyToggle}
            onPress={() => {
              animateLayoutTransition();
              setWhyOpen((prev) => !prev);
            }}
          >
            <View style={styles.whyToggleLeft}>
              <Ionicons name="analytics-outline" size={13} color={theme.accent} />
              <Text style={[styles.whyTitle, { color: theme.accent }]}>
                Why this for you
              </Text>
            </View>
            <RotatingChevron expanded={whyOpen} color={theme.accent} size={13} />
          </Pressable>
          {whyOpen ? (
            <Text style={[styles.whyText, { color: ink.secondary }]}>
              {whyThisBasis}
            </Text>
          ) : null}
        </View>
      ) : null}
      </LiquidGlassSurface>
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
  const ink = getThemeInk(theme);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(text.trim().length > 72);

  return (
    <View style={[styles.areaRow, { borderTopColor: ink.subtleBorder }]}>
      <View style={styles.areaHeader}>
        <Ionicons name={icon} size={15} color={theme.accent} />
        <Text style={[styles.areaTitle, { color: ink.primary }]}>{title}</Text>
      </View>
      <SmoothExpandableText
        expanded={expanded}
        collapsedHeight={42}
        onOverflowChange={setOverflows}
      >
        <Text style={[styles.areaText, { color: ink.secondary }]}>
          {withInlineEmojis(text, 5)}
        </Text>
      </SmoothExpandableText>
      {overflows ? (
        <CosmicPressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={expanded ? `Show less ${title}` : `See more ${title}`}
          style={styles.seeMoreBtn}
          hitSlop={6}
          onPress={() => {
            animateLayoutTransition();
            setExpanded((prev) => !prev);
          }}
        >
          <Text style={[styles.seeMoreText, { color: theme.accent }]}>
            {expanded ? 'Show less' : 'See more'}
          </Text>
          <RotatingChevron expanded={expanded} color={theme.accent} size={13} />
        </CosmicPressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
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
  metaBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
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
  expandableBlock: {
    gap: 4,
  },
  seeMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 3,
    paddingVertical: 2,
  },
  seeMoreText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12.5,
    fontWeight: '700',
  },
  bulletList: {
    gap: 9,
  },
  dailyPointsList: {
    gap: 9,
  },
  dailyPointRow: {
    borderLeftWidth: 3,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    gap: 3,
  },
  dailyPointHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dailyPointEmoji: {
    fontSize: 14,
  },
  dailyPointLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  dailyPointText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 14.5,
    lineHeight: 21,
  },
  plainBulletList: {
    gap: 10,
  },
  plainBulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  plainBulletDot: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  plainBulletText: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 15,
    lineHeight: 23,
  },
  luckySection: {
    gap: 6,
    marginTop: 4,
  },
  luckyGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  luckySourceNote: {
    fontFamily: FONTS.body,
    fontSize: 10.5,
    lineHeight: 14,
    textAlign: 'center',
    opacity: 0.85,
  },
  luckyTile: {
    flex: 1,
    borderRadius: 12,
    paddingHorizontal: 7,
    paddingVertical: 10,
    gap: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  luckyTileLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 10.5,
    textAlign: 'center',
  },
  luckyTileValue: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12.5,
    textAlign: 'center',
  },
  luckyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  luckySwatch: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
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
  whyWrap: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  whyToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  whyToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  whyTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
  },
  whyText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 17.5,
  },
});
