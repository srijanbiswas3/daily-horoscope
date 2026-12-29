import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { trackEvent } from '../services/analyticsService';
import {
  COLORS,
  CosmicThemeId,
} from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { extractFirstName } from '../utils/personalizeReading';
import { shareViewAsImage } from '../utils/shareImage';
import { ZodiacSignId } from '../utils/zodiac';
import { ZodiacGlyph } from './ZodiacGlyph';

export interface ShareQuoteData {
  question: string;
  answer: string;
  pun?: string | null;
  signId: string;
  signName: string;
  signSymbol: string;
  userName?: string | null;
  dateLabel?: string;
}

interface ShareQuoteModalProps {
  visible: boolean;
  quote: ShareQuoteData | null;
  onClose: () => void;
}

const CARD_STARS = [
  { cx: 14, cy: 11, r: 1.5, o: 0.7 },
  { cx: 88, cy: 14, r: 1.9, o: 0.85 },
  { cx: 74, cy: 22, r: 1.1, o: 0.55 },
  { cx: 24, cy: 31, r: 1.0, o: 0.45 },
  { cx: 92, cy: 48, r: 1.3, o: 0.5 },
  { cx: 10, cy: 62, r: 1.6, o: 0.6 },
  { cx: 82, cy: 76, r: 1.1, o: 0.45 },
  { cx: 18, cy: 86, r: 1.4, o: 0.55 },
  { cx: 64, cy: 88, r: 1.0, o: 0.4 },
  { cx: 46, cy: 8, r: 1.2, o: 0.5 },
] as const;

const THEME_SHORT_LABEL: Record<CosmicThemeId, string> = {
  nebula_aurora: 'Nebula',
  aurora_borealis: 'Aurora',
  solar_supernova: 'Supernova',
  midnight_gold: 'Gold',
  ivory_dawn: 'Ivory',
  sky_opal: 'Opal',
  liquid_glass: 'Glass',
};

export function ShareQuoteModal({
  visible,
  quote,
  onClose,
}: ShareQuoteModalProps) {
  const { themeId: appThemeId, availableThemes } = useCosmicTheme();
  const [selectedThemeId, setSelectedThemeId] = useState<CosmicThemeId>(appThemeId);
  useEffect(() => {
    if (visible) {
      const allowed = availableThemes.some((t) => t.id === appThemeId)
        ? appThemeId
        : availableThemes[0]?.id ?? 'nebula_aurora';
      setSelectedThemeId(allowed);
    }
  }, [visible, appThemeId, availableThemes]);
  const [showQuestion, setShowQuestion] = useState(true);
  const [showName, setShowName] = useState(true);
  const [cleanMode, setCleanMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);
  const cardRef = useRef<React.ComponentRef<typeof View> | null>(null);

  const activeTheme = useMemo(
    () =>
      availableThemes.find((t) => t.id === selectedThemeId) ??
      availableThemes[0],
    [availableThemes, selectedThemeId]
  );

  if (!quote) return null;

  const firstName = extractFirstName(quote.userName);
  const isLightCard = Boolean(activeTheme.isLight);
  const cardInk = isLightCard ? '#140E26' : '#FFFFFF';
  const cardInkSecondary = isLightCard ? '#2F254A' : '#E6E0F8';
  const cardInkMuted = isLightCard ? '#4A3F68' : '#C9C0E8';
  const cardAccentText = isLightCard
    ? activeTheme.id === 'ivory_dawn'
      ? '#92400E'
      : '#312E81'
    : activeTheme.accent;
  const cardScrim = isLightCard ? 'rgba(255,255,255,0.44)' : 'rgba(6,4,18,0.34)';
  const cardPillBg = isLightCard ? 'rgba(255,255,255,0.82)' : 'rgba(9,7,26,0.55)';
  const cardDivider = isLightCard ? 'rgba(20,14,38,0.2)' : 'rgba(255,255,255,0.22)';
  const btnInk = isLightCard ? '#FFFFFF' : '#09071A';
  const dateText =
    quote.dateLabel ||
    new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  const handleClose = () => {
    setCleanMode(false);
    setCopied(false);
    onClose();
  };

  const handleShareImage = async () => {
    if (sharingImage) return;
    trackEvent('share_tapped', { sign: quote.signId, period: 'qa_quote_image' });
    setSharingImage(true);
    try {
      const ok = await shareViewAsImage(cardRef, 'Share AstroDrop Quote Card');
      if (!ok) {
        await handleShareText();
      }
    } finally {
      setSharingImage(false);
    }
  };

  const handleShareText = async () => {
    trackEvent('share_tapped', { sign: quote.signId, period: 'qa_quote' });
    const lines: string[] = [
      `${quote.signSymbol} ${quote.signName} · Ask the Stars`,
      '',
    ];
    if (showQuestion && quote.question.trim()) {
      lines.push(`“${quote.question.trim()}”`);
      lines.push('');
    }
    lines.push(quote.answer.trim());
    if (quote.pun?.trim()) {
      lines.push('');
      lines.push(`✨ ${quote.pun.trim()}`);
    }
    lines.push('');
    lines.push(
      showName && firstName
        ? `— ${firstName} via AstroDrop (astrodrop-app.vercel.app)`
        : '— AstroDrop (astrodrop-app.vercel.app)'
    );
    const shareMessage = lines.join('\n');

    if (
      Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      navigator.clipboard
    ) {
      try {
        await navigator.clipboard.writeText(shareMessage);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
        return;
      } catch {
        // Fallback to Share API
      }
    }

    await Share.share({ message: shareMessage }).catch(() => {});
  };

  const fontSizeForAnswer =
    quote.answer.length > 260 ? 14 : quote.answer.length > 170 ? 15.5 : 17;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      accessibilityLabel="Share quote card"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        {!cleanMode ? (
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close share card"
              style={styles.iconBtn}
              onPress={handleClose}
            >
              <Ionicons name="close" size={22} color={COLORS.textPrimary} />
            </Pressable>
            <Text style={styles.topTitle}>Share Quote Card</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Enter clean screenshot view"
              style={styles.cleanTogglePill}
              onPress={() => setCleanMode(true)}
            >
              <Ionicons name="expand-outline" size={14} color={activeTheme.accent} />
              <Text style={[styles.cleanToggleText, { color: activeTheme.accent }]}>
                Clean
              </Text>
            </Pressable>
          </View>
        ) : null}

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            cleanMode && styles.scrollContentClean,
          ]}
        >
          <Pressable
            accessibilityRole={cleanMode ? 'button' : 'none'}
            accessibilityLabel={cleanMode ? 'Tap to exit clean view' : undefined}
            disabled={!cleanMode}
            onPress={() => setCleanMode(false)}
            style={styles.cardShadowWrap}
          >
            <View ref={cardRef} collapsable={false}>
              <LinearGradient
              colors={activeTheme.gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.socialCard,
                { borderColor: activeTheme.accentBorder },
              ]}
            >
              <Svg
                pointerEvents="none"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                style={StyleSheet.absoluteFill}
              >
                <Circle
                  cx="82"
                  cy="18"
                  r="34"
                  fill={activeTheme.nebulaGlows[0]}
                  opacity={isLightCard ? 0.08 : 0.1}
                />
                <Circle
                  cx="18"
                  cy="82"
                  r="36"
                  fill={activeTheme.nebulaGlows[1]}
                  opacity={isLightCard ? 0.07 : 0.09}
                />
                <Circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke={activeTheme.accent}
                  strokeWidth={0.35}
                  opacity={isLightCard ? 0.16 : 0.18}
                  fill="none"
                />
                {CARD_STARS.map((star, idx) => (
                  <Circle
                    key={idx}
                    cx={star.cx}
                    cy={star.cy}
                    r={star.r}
                    fill={activeTheme.starColors[idx % activeTheme.starColors.length]}
                    opacity={star.o * (isLightCard ? 0.55 : 0.6)}
                  />
                ))}
              </Svg>
              <View
                pointerEvents="none"
                style={[styles.cardScrim, { backgroundColor: cardScrim }]}
              />

              <View style={styles.cardHeader}>
                <View style={styles.brandRow}>
                  <Image
                    source={require('../../assets/brand-wheel.png')}
                    style={[
                      styles.brandLogo,
                      {
                        borderRadius: 999,
                        borderColor: activeTheme.isLight
                          ? 'rgba(180, 130, 30, 0.55)'
                          : activeTheme.accentBorder,
                        backgroundColor: activeTheme.isLight ? '#181136' : 'transparent',
                      },
                    ]}
                    resizeMode="contain"
                  />
                  <Text style={[styles.brandText, { color: cardAccentText }]}>
                    ASTRODROP
                  </Text>
                </View>
                <View
                  style={[
                    styles.signPill,
                    {
                      backgroundColor: cardPillBg,
                      borderColor: activeTheme.accentBorder,
                    },
                  ]}
                >
                  <ZodiacGlyph
                    signId={quote.signId as ZodiacSignId}
                    size={13}
                    color={cardAccentText}
                  />
                  <Text style={[styles.signPillText, { color: cardInk }]}>
                    {quote.signName}
                  </Text>
                </View>
              </View>

              <View style={styles.cardBody}>
                {showQuestion && quote.question.trim() ? (
                  <View
                    style={[
                      styles.questionBlock,
                      { borderLeftColor: cardAccentText },
                    ]}
                  >
                    <Text style={[styles.questionEyebrow, { color: cardInkMuted }]}>
                      {showName && firstName
                        ? `${firstName.toUpperCase()} ASKED`
                        : 'ASK THE STARS'}
                    </Text>
                    <Text style={[styles.questionText, { color: cardInkSecondary }]} numberOfLines={3}>
                      “{quote.question.trim()}”
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.soloLabel, { color: cardAccentText }]}>
                    {showName && firstName
                      ? `FOR ${firstName.toUpperCase()} · ASK THE STARS`
                      : 'ASK THE STARS'}
                  </Text>
                )}

                <Text
                  style={[
                    styles.answerText,
                    {
                      color: cardInk,
                      fontSize: fontSizeForAnswer,
                      lineHeight: fontSizeForAnswer * 1.48,
                    },
                  ]}
                >
                  {quote.answer.trim()}
                </Text>

                {quote.pun?.trim() ? (
                  <View
                    style={[
                      styles.punCard,
                      {
                        backgroundColor: cardPillBg,
                        borderColor: activeTheme.accentBorder,
                      },
                    ]}
                  >
                    <Text style={[styles.punText, { color: cardAccentText }]}>
                      ✨ {quote.pun.trim()}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.cardFooter}>
                <View style={[styles.footerDivider, { backgroundColor: cardDivider }]} />
                <View style={styles.footerRow}>
                  <Text style={[styles.footerDate, { color: cardInkMuted }]}>{dateText}</Text>
                  <Text style={[styles.footerHandle, { color: cardInkSecondary }]}>astrodrop-app.vercel.app</Text>
                </View>
              </View>
              </LinearGradient>
            </View>
          </Pressable>

          {cleanMode ? (
            <Text style={styles.cleanHint}>
              Screenshot & post to Stories · Tap card to show controls
            </Text>
          ) : (
            <View style={styles.controls}>
              <View style={styles.styleRow}>
                {availableThemes.map((item) => {
                  const active = item.id === selectedThemeId;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Card style ${THEME_SHORT_LABEL[item.id]}`}
                      style={[
                        styles.stylePill,
                        active && {
                          borderColor: item.accent,
                          backgroundColor: item.accentSoft,
                        },
                      ]}
                      onPress={() => setSelectedThemeId(item.id)}
                    >
                      <View
                        style={[styles.styleDot, { backgroundColor: item.accent }]}
                      />
                      <Text
                        style={[
                          styles.styleLabel,
                          active && { color: COLORS.textPrimary },
                        ]}
                      >
                        {THEME_SHORT_LABEL[item.id]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.toggleRow}>
                <Pressable
                  accessibilityRole="switch"
                  accessibilityState={{ checked: showQuestion }}
                  style={[
                    styles.toggleChip,
                    showQuestion && {
                      borderColor: activeTheme.accentBorder,
                      backgroundColor: activeTheme.accentSoft,
                    },
                  ]}
                  onPress={() => setShowQuestion((prev) => !prev)}
                >
                  <Ionicons
                    name={showQuestion ? 'checkmark-circle' : 'ellipse-outline'}
                    size={15}
                    color={showQuestion ? activeTheme.accent : COLORS.textMuted}
                  />
                  <Text style={styles.toggleText}>Show question</Text>
                </Pressable>

                {firstName ? (
                  <Pressable
                    accessibilityRole="switch"
                    accessibilityState={{ checked: showName }}
                    style={[
                      styles.toggleChip,
                      showName && {
                        borderColor: activeTheme.accentBorder,
                        backgroundColor: activeTheme.accentSoft,
                      },
                    ]}
                    onPress={() => setShowName((prev) => !prev)}
                  >
                    <Ionicons
                      name={showName ? 'checkmark-circle' : 'ellipse-outline'}
                      size={15}
                      color={showName ? activeTheme.accent : COLORS.textMuted}
                    />
                    <Text style={styles.toggleText}>Show name</Text>
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Share quote as text"
                  style={styles.secondaryBtn}
                  onPress={() => void handleShareText()}
                >
                  <Ionicons name="copy-outline" size={18} color={COLORS.textPrimary} />
                  <Text style={styles.secondaryBtnText}>
                    {copied ? 'Copied!' : 'Copy text'}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Share or save quote card as image"
                  style={[styles.primaryBtn, { backgroundColor: activeTheme.accent }]}
                  disabled={sharingImage}
                  onPress={() => void handleShareImage()}
                >
                  <Ionicons
                    name={sharingImage ? 'hourglass-outline' : 'share-social-outline'}
                    size={20}
                    color={btnInk}
                  />
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#05040E',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  topTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  cleanTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  cleanToggleText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12.5,
  },
  scrollContent: {
    padding: 20,
    alignItems: 'center',
    gap: 20,
    flexGrow: 1,
    justifyContent: 'center',
  },
  scrollContentClean: {
    paddingVertical: 28,
  },
  cardShadowWrap: {
    width: '100%',
    maxWidth: 360,
  },
  socialCard: {
    width: '100%',
    aspectRatio: 4 / 5,
    borderRadius: 26,
    borderWidth: 1.2,
    padding: 22,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  cardScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandLogo: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 0.8,
  },
  brandText: {
    fontFamily: FONTS.display,
    fontSize: 13,
    letterSpacing: 1.8,
    },
  signPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  signPillText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11.5,
    color: COLORS.textPrimary,
  },
  cardBody: {
    gap: 14,
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 12,
  },
  questionBlock: {
    borderLeftWidth: 2.5,
    paddingLeft: 12,
    gap: 4,
  },
  questionEyebrow: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1.3,
    color: COLORS.textMuted,
  },
  questionText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  soloLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10.5,
    letterSpacing: 1.5,
  },
  answerText: {
    fontFamily: FONTS.bodyMedium,
    color: COLORS.textPrimary,
  },
  punCard: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  punText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12.5,
    lineHeight: 18,
  },
  cardFooter: {
    gap: 10,
  },
  footerDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  footerDate: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  footerHandle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
    color: COLORS.textSecondary,
    letterSpacing: 0.2,
  },
  cleanHint: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  controls: {
    width: '100%',
    maxWidth: 360,
    gap: 14,
  },
  styleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  stylePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  styleDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  styleLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  toggleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  toggleText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.06)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
  },
  secondaryBtnText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
  },
  primaryBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13.5,
    color: '#09071A',
  },
});
