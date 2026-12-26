import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useRef, useState } from 'react';
import {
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
  COSMIC_THEME_LIST,
  CosmicThemeId,
} from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { extractFirstName } from '../utils/personalizeReading';
import { shareViewAsImage } from '../utils/shareImage';

export interface ShareReadingData {
  signId: string;
  signName: string;
  signSymbol: string;
  periodLabel: string;
  dateLabel: string;
  readingText: string;
  pun?: string | null;
  userName?: string | null;
}

interface ShareReadingModalProps {
  visible: boolean;
  data: ShareReadingData | null;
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
};

export function ShareReadingModal({
  visible,
  data,
  onClose,
}: ShareReadingModalProps) {
  const { themeId: appThemeId } = useCosmicTheme();
  const [selectedThemeId, setSelectedThemeId] = useState<CosmicThemeId>(appThemeId);
  const [showName, setShowName] = useState(true);
  const [cleanMode, setCleanMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);
  const cardRef = useRef<React.ComponentRef<typeof View> | null>(null);

  const activeTheme = useMemo(
    () =>
      COSMIC_THEME_LIST.find((t) => t.id === selectedThemeId) ??
      COSMIC_THEME_LIST[0],
    [selectedThemeId]
  );

  if (!data) return null;

  const firstName = extractFirstName(data.userName);
  const isLightCard = Boolean(activeTheme.isLight);
  const cardInk = isLightCard ? '#1E1633' : COLORS.textPrimary;
  const cardInkSecondary = isLightCard ? '#493E66' : COLORS.textSecondary;
  const cardInkMuted = isLightCard ? '#6E638C' : COLORS.textMuted;
  const cardDivider = isLightCard ? 'rgba(30,22,51,0.14)' : 'rgba(255,255,255,0.14)';
  const btnInk = isLightCard ? '#FFFFFF' : '#09071A';

  const handleClose = () => {
    setCleanMode(false);
    setCopied(false);
    onClose();
  };

  const handleShareText = async () => {
    trackEvent('share_tapped', { sign: data.signId, period: data.periodLabel.toLowerCase() });
    const lines = [
      `${data.signSymbol} ${data.signName} (${data.periodLabel} · ${data.dateLabel})`,
      '',
      data.readingText.trim(),
    ];
    if (data.pun?.trim()) {
      lines.push('', `✨ ${data.pun.trim()}`);
    }
    lines.push(
      '',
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

  const handleShareImage = async () => {
    if (sharingImage) return;
    trackEvent('share_tapped', {
      sign: data.signId,
      period: `${data.periodLabel.toLowerCase()}_image`,
    });
    setSharingImage(true);
    try {
      const ok = await shareViewAsImage(cardRef, 'Share AstroDrop Reading Card');
      if (!ok) {
        await handleShareText();
      }
    } finally {
      setSharingImage(false);
    }
  };

  const fontSizeForBody =
    data.readingText.length > 340
      ? 13
      : data.readingText.length > 240
      ? 14
      : data.readingText.length > 160
      ? 15
      : 16.5;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        {!cleanMode ? (
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close share reading card"
              style={styles.iconBtn}
              onPress={handleClose}
            >
              <Ionicons name="close" size={22} color={COLORS.textPrimary} />
            </Pressable>
            <Text style={styles.topTitle}>Share Reading Card</Text>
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
                    opacity={0.14}
                  />
                  <Circle
                    cx="18"
                    cy="82"
                    r="36"
                    fill={activeTheme.nebulaGlows[1]}
                    opacity={0.12}
                  />
                  <Circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke={activeTheme.accent}
                    strokeWidth={0.35}
                    opacity={0.22}
                    fill="none"
                  />
                  {CARD_STARS.map((star, idx) => (
                    <Circle
                      key={idx}
                      cx={star.cx}
                      cy={star.cy}
                      r={star.r}
                      fill={activeTheme.starColors[idx % activeTheme.starColors.length]}
                      opacity={star.o}
                    />
                  ))}
                </Svg>

                <View style={styles.cardHeader}>
                  <View style={styles.brandRow}>
                    <Ionicons name="sparkles" size={14} color={activeTheme.accent} />
                    <Text style={[styles.brandText, { color: activeTheme.accent }]}>
                      ASTRODROP
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.signPill,
                      {
                        backgroundColor: activeTheme.accentSoft,
                        borderColor: activeTheme.accentBorder,
                      },
                    ]}
                  >
                    <Text style={[styles.signPillText, { color: cardInk }]}>
                      {data.signSymbol} {data.signName}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <Text style={[styles.periodEyebrow, { color: activeTheme.accent }]}>
                    {showName && firstName
                      ? `${data.periodLabel.toUpperCase()} FOR ${firstName.toUpperCase()}`
                      : `${data.periodLabel.toUpperCase()} HOROSCOPE`}
                  </Text>

                  <Text
                    style={[
                      styles.readingText,
                      {
                        color: cardInk,
                        fontSize: fontSizeForBody,
                        lineHeight: fontSizeForBody * 1.48,
                      },
                    ]}
                  >
                    {data.readingText.trim()}
                  </Text>

                  {data.pun?.trim() ? (
                    <View
                      style={[
                        styles.punCard,
                        {
                          backgroundColor: activeTheme.accentSoft,
                          borderColor: activeTheme.accentBorder,
                        },
                      ]}
                    >
                      <Text style={[styles.punText, { color: activeTheme.accent }]}>
                        ✨ {data.pun.trim()}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.cardFooter}>
                  <View style={[styles.footerDivider, { backgroundColor: cardDivider }]} />
                  <View style={styles.footerRow}>
                    <Text style={[styles.footerDate, { color: cardInkMuted }]}>{data.dateLabel}</Text>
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
                {COSMIC_THEME_LIST.map((item) => {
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

              {firstName ? (
                <View style={styles.toggleRow}>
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
                </View>
              ) : null}

              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Share reading as text"
                  style={styles.secondaryBtn}
                  onPress={() => void handleShareText()}
                >
                  <Ionicons name="text-outline" size={18} color={COLORS.textPrimary} />
                  <Text style={styles.secondaryBtnText}>
                    {copied ? 'Copied!' : 'Copy text'}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Share or save reading card as image"
                  style={[styles.primaryBtn, { backgroundColor: activeTheme.accent }]}
                  disabled={sharingImage}
                  onPress={() => void handleShareImage()}
                >
                  <Ionicons name="image-outline" size={18} color={btnInk} />
                  <Text style={[styles.primaryBtnText, { color: btnInk }]}>
                    {sharingImage ? 'Saving...' : 'Share image'}
                  </Text>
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
    padding: 22,
    justifyContent: 'space-between',
    overflow: 'hidden',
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
    gap: 6,
  },
  brandText: {
    fontFamily: FONTS.display,
    fontSize: 13,
    letterSpacing: 1.8,
    fontWeight: '700',
  },
  signPill: {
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
  periodEyebrow: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10.5,
    letterSpacing: 1.5,
  },
  readingText: {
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
