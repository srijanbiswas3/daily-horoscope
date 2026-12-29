import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { COLORS, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { animateLayoutTransition } from '../utils/motion';
import {
  CompatMemeCategory,
  getOriginalCompatMeme,
  OriginalMemeTemplate,
} from '../utils/originalMemes';
import { shareViewAsImage } from '../utils/shareImage';
import { BrandLogo } from './BrandLogo';
import { SmoothCollapsible } from './MotionPrimitives';

interface CompatibilityMemeCardProps {
  category: CompatMemeCategory;
  pairKey: string;
}

const POSTER_COLORS: Record<
  OriginalMemeTemplate['palette'],
  { bg: string; border: string; accent: string }
> = {
  violet: { bg: '#171236', border: 'rgba(167, 139, 250, 0.35)', accent: '#C4B5FD' },
  gold: { bg: '#1B1528', border: 'rgba(251, 191, 36, 0.38)', accent: '#FDE68A' },
  teal: { bg: '#0D1E2E', border: 'rgba(94, 234, 212, 0.35)', accent: '#99F6E4' },
  rose: { bg: '#211126', border: 'rgba(244, 114, 182, 0.35)', accent: '#FBCFE8' },
  indigo: { bg: '#101633', border: 'rgba(129, 140, 248, 0.35)', accent: '#C7D2FE' },
};

const LABELS = {
  en: {
    love: 'Love Meme',
    marriage: 'Marriage Meme',
    work: 'Career & Work Meme',
    friendship: 'Friendship Meme',
    family: 'Family Meme',
    hide: 'Hide',
    show: 'Show',
    newMeme: 'Next meme',
    share: 'Share meme',
  },
  hi: {
    love: 'लव मीम',
    marriage: 'मैरिज मीम',
    work: 'करियर व वर्क मीम',
    friendship: 'दोस्ती मीम',
    family: 'फैमिली मीम',
    hide: 'छुपाएं',
    show: 'दिखाएं',
    newMeme: 'अगला मीम',
    share: 'शेयर करें',
  },
  bn: {
    love: 'লাভ মিম',
    marriage: 'বিয়ের মিম',
    work: 'ক্যারিয়ার মিম',
    friendship: 'বন্ধুত্বের মিম',
    family: 'ফ্যামিলি মিম',
    hide: 'লুকান',
    show: 'দেখান',
    newMeme: 'পরের মিম',
    share: 'শেয়ার',
  },
  mr: {
    love: 'लव्ह मीम',
    marriage: 'मॅरेज मीम',
    work: 'करिअर मीम',
    friendship: 'मैत्री मीम',
    family: 'फॅमिली मीम',
    hide: 'लपवा',
    show: 'दाखवा',
    newMeme: 'पुढचा मीम',
    share: 'शेअर करा',
  },
  ta: {
    love: 'காதல் மீம்',
    marriage: 'திருமண மீம்',
    work: 'வேலை மீம்',
    friendship: 'நட்பு மீம்',
    family: 'குடும்ப மீம்',
    hide: 'மறை',
    show: 'காட்டு',
    newMeme: 'அடுத்த மீம்',
    share: 'பகிர்',
  },
  gu: {
    love: 'લવ મીમ',
    marriage: 'મેરેજ મીમ',
    work: 'કારકિર્દી મીમ',
    friendship: 'દોસ્તી મીમ',
    family: 'ફેમિલી મીમ',
    hide: 'છુપાવો',
    show: 'બતાવો',
    newMeme: 'આગળનો મીમ',
    share: 'શેર કરો',
  },
} as const;

export function CompatibilityMemeCard({
  category,
  pairKey,
}: CompatibilityMemeCardProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { language } = useLanguage();
  const t = LABELS[language] ?? LABELS.en;

  const [collapsed, setCollapsed] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [offset, setOffset] = useState(0);
  const imgWrapRef = useRef<React.ComponentRef<typeof View> | null>(null);

  const meme = useMemo(
    () => getOriginalCompatMeme(category, pairKey, offset),
    [category, pairKey, offset]
  );
  const palette = POSTER_COLORS[meme.palette];

  const handleShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const ok = await shareViewAsImage(imgWrapRef, t[category]);
      if (ok) return;
    } catch {
      // Fallback below
    } finally {
      setSharing(false);
    }
    const message = `${meme.emoji} ${t[category]}\n\n${meme.setup}\n${meme.punchline}\n\n— AstroDrop Originals`;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(message).catch(() => {});
      return;
    }
    await Share.share({ message }).catch(() => {});
  };

  return (
    <View style={[styles.wrap, { borderTopColor: ink.subtleBorder }]}>
      <View style={styles.headerRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Toggle ${t[category]}`}
          style={styles.titleRow}
          onPress={() => {
            animateLayoutTransition();
            setCollapsed((prev) => !prev);
          }}
        >
          <Ionicons name="happy-outline" size={15} color={theme.accent} />
          <Text style={[styles.title, { color: ink.primary }]}>{t[category]}</Text>
        </Pressable>
        <View style={styles.headerActions}>
          {!collapsed ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.newMeme}
              hitSlop={6}
              onPress={() => {
                animateLayoutTransition();
                setOffset((prev) => prev + 1);
              }}
            >
              <Ionicons name="refresh-outline" size={15} color={theme.accent} />
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={collapsed ? t.show : t.hide}
            onPress={() => {
              animateLayoutTransition();
              setCollapsed((prev) => !prev);
            }}
          >
            <Text style={[styles.toggleText, { color: theme.accent }]}>
              {collapsed ? t.show : t.hide}
            </Text>
          </Pressable>
        </View>
      </View>

      <SmoothCollapsible expanded={!collapsed} estimatedMaxHeight={360}>
        <View style={styles.body}>
          <View
            ref={imgWrapRef}
            collapsable={false}
            style={[
              styles.poster,
              { backgroundColor: palette.bg, borderColor: palette.border },
            ]}
          >
            <View style={styles.posterTop}>
              <Text style={[styles.tagText, { color: palette.accent }]}>{meme.tag}</Text>
              <Text style={styles.emojiHero}>{meme.emoji}</Text>
            </View>
            <Text style={styles.setupText}>{meme.setup}</Text>
            <Text style={[styles.punchlineText, { color: palette.accent }]}>
              {meme.punchline}
            </Text>
            <View style={styles.posterFooter}>
              <Text style={styles.footerTag}>{meme.footer}</Text>
              <View style={styles.watermarkRow}>
                <BrandLogo size={13} />
                <Text style={styles.watermarkText}>AstroDrop Originals</Text>
              </View>
            </View>
          </View>

          <View style={styles.footerRow}>
            <Text style={[styles.creditText, { color: ink.muted }]}>
              AstroDrop Originals
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.share}
              style={[
                styles.shareBtn,
                { borderColor: theme.accentBorder, backgroundColor: theme.accentSoft },
              ]}
              onPress={() => void handleShare()}
              disabled={sharing}
            >
              <Ionicons
                name={sharing ? 'hourglass-outline' : 'share-social-outline'}
                size={15}
                color={theme.accent}
              />
            </Pressable>
          </View>
        </View>
      </SmoothCollapsible>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
    marginTop: 4,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '700',
  },
  body: {
    gap: 8,
  },
  poster: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 15,
    gap: 10,
  },
  posterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tagText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  emojiHero: {
    fontSize: 20,
  },
  setupText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13.5,
    lineHeight: 19.5,
    color: '#F8FAFC',
  },
  punchlineText: {
    fontFamily: FONTS.display,
    fontSize: 16,
    lineHeight: 22,
  },
  posterFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  footerTag: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: 'rgba(241,245,249,0.7)',
    fontStyle: 'italic',
  },
  watermarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  watermarkText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 10.5,
    color: 'rgba(248,250,252,0.76)',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  creditText: {
    fontSize: 11,
  },
  shareBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
