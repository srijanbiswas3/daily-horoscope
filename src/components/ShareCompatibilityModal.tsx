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
import { shareViewAsImage } from '../utils/shareImage';
import { ZodiacSignId } from '../utils/zodiac';
import { ZodiacGlyph } from './ZodiacGlyph';

import type { BondScore } from '../utils/compatibility';

export interface ShareCompatibilityData {
  pairKey: string;
  labelA: string;
  labelB: string;
  signIdA?: ZodiacSignId;
  signIdB?: ZodiacSignId;
  score: number;
  headline: string;
  strengths: string;
  greenFlags: string[];
  redFlags: string[];
  bestDateIdea: string;
  bondScores?: BondScore[];
  modeLabel?: string;
  dimensions?: { label: string; score: number }[];
  kootas?: { name: string; score: number; max: number }[];
  doshaSummary?: string;
  tipLabel?: string;
  clashLabel?: string;
  clashText?: string;
  watchOut?: string;
}

interface ShareCompatibilityModalProps {
  visible: boolean;
  data: ShareCompatibilityData | null;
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

export function ShareCompatibilityModal({
  visible,
  data,
  onClose,
}: ShareCompatibilityModalProps) {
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

  if (!data) return null;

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
  const cardChipBg = isLightCard ? 'rgba(255,255,255,0.78)' : 'rgba(9,7,26,0.5)';
  const greenBoxBg = isLightCard ? 'rgba(236,253,245,0.9)' : 'rgba(16,185,129,0.18)';
  const greenBoxBorder = isLightCard ? 'rgba(5,150,105,0.38)' : 'rgba(52,211,153,0.42)';
  const greenTitleInk = isLightCard ? '#065F46' : '#6EE7B7';
  const redBoxBg = isLightCard ? 'rgba(254,242,242,0.9)' : 'rgba(239,68,68,0.18)';
  const redBoxBorder = isLightCard ? 'rgba(220,38,38,0.35)' : 'rgba(248,113,113,0.42)';
  const redTitleInk = isLightCard ? '#991B1B' : '#FCA5A5';
  const cardDivider = isLightCard ? 'rgba(20,14,38,0.2)' : 'rgba(255,255,255,0.22)';
  const btnInk = isLightCard ? '#FFFFFF' : '#09071A';

  const handleClose = () => {
    setCleanMode(false);
    setCopied(false);
    onClose();
  };

  const handleShareImage = async () => {
    if (sharingImage) return;
    trackEvent('share_tapped', { sign: data.pairKey, period: 'compatibility_image' });
    setSharingImage(true);
    try {
      const ok = await shareViewAsImage(cardRef, 'Share AstroDrop Match Card');
      if (!ok) {
        await handleShareText();
      }
    } finally {
      setSharingImage(false);
    }
  };

  const tipHeading = (data.tipLabel || '✨ Best date').replace(/\s*:$/, '');

  const handleShareText = async () => {
    trackEvent('share_tapped', { sign: data.pairKey, period: 'compatibility' });
    const lines = [
      `${data.labelA} × ${data.labelB} — ${data.score}% Match`,
      data.headline,
      ...(data.strengths ? ['', data.strengths] : []),
      ...(data.dimensions?.length
        ? ['', data.dimensions.map((d) => `${d.label} ${d.score}%`).join(' · ')]
        : []),
      ...(data.kootas?.length
        ? ['', `36-Guna Kootas: ${data.kootas.map((k) => `${k.name} ${k.score}/${k.max}`).join(' · ')}`]
        : []),
      ...(data.doshaSummary ? ['', data.doshaSummary] : []),
      ...(data.bondScores?.length
        ? ['', data.bondScores.map((b) => `${b.emoji} ${b.label} ${b.score}%`).join(' · ')]
        : []),
      '',
      `✅ Green Flags:`,
      ...data.greenFlags.map((f) => `• ${f}`),
      '',
      `🚩 Red Flags:`,
      ...data.redFlags.map((f) => `• ${f}`),
      ...(data.bestDateIdea ? ['', `${tipHeading}: ${data.bestDateIdea}`] : []),
      ...(data.clashText ? ['', `${data.clashLabel || 'Watch for clash'}: ${data.clashText}`] : []),
      ...(data.watchOut ? ['', `Tip: ${data.watchOut}`] : []),
      '',
      '— AstroDrop (astrodrop-app.vercel.app)',
    ];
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

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      accessibilityLabel="Share compatibility card"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        {!cleanMode ? (
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close compatibility share card"
              style={styles.iconBtn}
              onPress={handleClose}
            >
              <Ionicons name="close" size={22} color={COLORS.textPrimary} />
            </Pressable>
            <Text style={styles.topTitle}>Share Match Card</Text>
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
            style={styles.cardWrap}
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
                <Text style={[styles.matchTag, { color: cardInkMuted }]} numberOfLines={1}>
                  {data.modeLabel || 'COMPATIBILITY'}
                </Text>
              </View>

              <View style={styles.scoreBlock}>
                <View style={styles.pairRow}>
                  <View style={styles.pairSide}>
                    {data.signIdA ? (
                      <ZodiacGlyph signId={data.signIdA} size={18} color={cardAccentText} />
                    ) : null}
                    <Text style={[styles.pairTitle, { color: cardInk }]}>{data.labelA}</Text>
                  </View>
                  <Text style={[styles.pairTitle, { color: cardAccentText }]}>×</Text>
                  <View style={styles.pairSide}>
                    {data.signIdB ? (
                      <ZodiacGlyph signId={data.signIdB} size={18} color={cardAccentText} />
                    ) : null}
                    <Text style={[styles.pairTitle, { color: cardInk }]}>{data.labelB}</Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.scorePill,
                    {
                      backgroundColor: cardPillBg,
                      borderColor: activeTheme.accentBorder,
                    },
                  ]}
                >
                  <Text style={[styles.scoreNumber, { color: cardAccentText }]}>
                    {data.score}%
                  </Text>
                  <Text style={[styles.scoreSub, { color: cardInkSecondary }]}>Match</Text>
                </View>
                <Text style={[styles.headlineText, { color: cardInkSecondary }]}>{data.headline}</Text>
                {data.strengths ? (
                  <Text
                    style={[styles.verdictText, { color: cardInkMuted }]}
                    numberOfLines={3}
                  >
                    {data.strengths}
                  </Text>
                ) : null}
                {data.dimensions?.length ? (
                  <View style={styles.dimGrid}>
                    {data.dimensions.slice(0, 4).map((dim) => (
                      <View
                        key={dim.label}
                        style={[
                          styles.dimMiniTile,
                          { backgroundColor: cardChipBg, borderColor: cardDivider },
                        ]}
                      >
                        <Text style={[styles.dimMiniLabel, { color: cardInkMuted }]} numberOfLines={1}>
                          {dim.label}
                        </Text>
                        <Text style={[styles.dimMiniScore, { color: cardAccentText }]}>
                          {dim.score}%
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}
                {data.kootas?.length ? (
                  <View style={styles.dimGrid}>
                    {data.kootas.map((k) => (
                      <View
                        key={k.name}
                        style={[
                          styles.dimMiniTile,
                          { backgroundColor: cardChipBg, borderColor: cardDivider },
                        ]}
                      >
                        <Text style={[styles.dimMiniLabel, { color: cardInkMuted }]} numberOfLines={1}>
                          {k.name}
                        </Text>
                        <Text style={[styles.dimMiniScore, { color: cardAccentText }]}>
                          {k.score}/{k.max}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}
                {data.doshaSummary ? (
                  <Text style={[styles.doshaNoteText, { color: redTitleInk }]} numberOfLines={2}>
                    {data.doshaSummary}
                  </Text>
                ) : null}
                {data.bondScores?.length ? (
                  <View style={styles.bondChipRow}>
                    {data.bondScores.map((bond) => (
                      <View
                        key={bond.key}
                        style={[
                          styles.bondChip,
                          { backgroundColor: cardChipBg, borderWidth: 0.8, borderColor: cardDivider },
                        ]}
                      >
                        <Text style={[styles.bondChipText, { color: cardInk }]}>
                          {bond.emoji} {bond.label} {bond.score}%
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>

              <View style={styles.flagsWrap}>
                <View
                  style={[
                    styles.greenBox,
                    { backgroundColor: greenBoxBg, borderColor: greenBoxBorder },
                  ]}
                >
                  <View style={styles.flagTitleRow}>
                    <Ionicons name="checkmark-circle" size={13} color={greenTitleInk} />
                    <Text style={[styles.greenTitle, { color: greenTitleInk }]}>Green Flags</Text>
                  </View>
                  {data.greenFlags.map((flag) => (
                    <Text key={flag} style={[styles.flagText, { color: cardInk }]}>
                      • {flag}
                    </Text>
                  ))}
                </View>

                <View
                  style={[
                    styles.redBox,
                    { backgroundColor: redBoxBg, borderColor: redBoxBorder },
                  ]}
                >
                  <View style={styles.flagTitleRow}>
                    <Ionicons name="warning" size={13} color={redTitleInk} />
                    <Text style={[styles.redTitle, { color: redTitleInk }]}>Red Flags</Text>
                  </View>
                  {data.redFlags.map((flag) => (
                    <Text key={flag} style={[styles.flagText, { color: cardInk }]}>
                      • {flag}
                    </Text>
                  ))}
                </View>

                {data.bestDateIdea ? (
                  <View style={[styles.insightBox, { backgroundColor: cardChipBg }]}>
                    <Text style={[styles.insightLabel, { color: cardAccentText }]}>
                      {tipHeading}
                    </Text>
                    <Text style={[styles.insightBody, { color: cardInk }]} numberOfLines={3}>
                      {data.bestDateIdea}
                    </Text>
                  </View>
                ) : null}
                {data.clashText ? (
                  <View style={[styles.insightBox, { backgroundColor: cardChipBg }]}>
                    <Text style={[styles.insightLabel, { color: redTitleInk }]}>
                      {data.clashLabel || 'Watch for clash'}
                    </Text>
                    <Text style={[styles.insightBody, { color: cardInk }]} numberOfLines={2}>
                      {data.clashText}
                    </Text>
                  </View>
                ) : null}
                {data.watchOut ? (
                  <Text style={[styles.dateIdeaText, { color: cardInkSecondary }]} numberOfLines={2}>
                    💡 {data.watchOut}
                  </Text>
                ) : null}
              </View>

              <View style={styles.cardFooter}>
                <View style={[styles.footerDivider, { backgroundColor: cardDivider }]} />
                <Text style={[styles.footerHandle, { color: cardInkSecondary }]}>astrodrop-app.vercel.app</Text>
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

              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Share match as text"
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
                  accessibilityLabel="Share or save match card as image"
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
  cardWrap: {
    width: '100%',
    maxWidth: 360,
  },
  socialCard: {
    width: '100%',
    aspectRatio: 4 / 5,
    borderRadius: 26,
    borderWidth: 1.2,
    padding: 20,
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
    fontSize: 12.5,
    letterSpacing: 1.7,
    },
  matchTag: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: COLORS.textMuted,
  },
  scoreBlock: {
    alignItems: 'center',
    gap: 8,
    marginVertical: 4,
  },
  pairRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pairSide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pairTitle: {
    fontFamily: FONTS.display,
    fontSize: 18,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  scorePill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
  scoreNumber: {
    fontFamily: FONTS.display,
    fontSize: 28,
    },
  scoreSub: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  headlineText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  verdictText: {
    fontSize: 10.5,
    lineHeight: 14,
    textAlign: 'center',
    marginTop: 2,
  },
  dimGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 6,
    width: '100%',
    justifyContent: 'center',
  },
  dimMiniTile: {
    width: '23%',
    flexGrow: 1,
    minWidth: 58,
    borderRadius: 8,
    borderWidth: 0.7,
    paddingHorizontal: 5,
    paddingVertical: 4,
    alignItems: 'center',
  },
  dimMiniLabel: {
    fontSize: 9,
    fontWeight: '600',
  },
  dimMiniScore: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  doshaNoteText: {
    fontSize: 9.5,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 3,
  },
  insightBox: {
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 6,
    gap: 2,
  },
  insightLabel: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  insightBody: {
    fontSize: 10,
    lineHeight: 13.5,
  },
  bondChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 5,
    marginTop: 2,
  },
  bondChip: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  bondChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  flagsWrap: {
    gap: 8,
  },
  greenBox: {
    backgroundColor: 'rgba(52, 211, 153, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.3)',
    borderRadius: 12,
    padding: 9,
    gap: 3,
  },
  redBox: {
    backgroundColor: 'rgba(248, 113, 113, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.3)',
    borderRadius: 12,
    padding: 9,
    gap: 3,
  },
  flagTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 1,
  },
  greenTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#065F46',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  redTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#991B1B',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  flagText: {
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.textPrimary,
  },
  dateIdeaText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  cardFooter: {
    gap: 8,
    alignItems: 'center',
  },
  footerDivider: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  footerHandle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
    color: COLORS.textSecondary,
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
