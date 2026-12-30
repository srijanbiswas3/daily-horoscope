import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { fetchDailyAiComic } from '../api/dailyComicClient';
import { trackEvent } from '../services/analyticsService';
import { updateDailyMemeWidget } from '../services/widgetService';
import { COLORS, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { toLocalIsoDate } from '../utils/date';
import { animateLayoutTransition } from '../utils/motion';
import { getOriginalDailyMeme } from '../utils/originalMemes';
import { shareViewAsImage } from '../utils/shareImage';
import { CosmicComicPanel } from './CosmicComicPanel';
import { LiquidGlassSurface } from './LiquidGlassSurface';
import {
  CosmicPressable,
  RotatingChevron,
  SmoothCollapsible,
} from './MotionPrimitives';

const MEME_COLLAPSED_KEY = 'astrodrop_meme_collapsed_v1';

interface AstrologyMemeCardProps {
  signId: string;
  signName: string;
  rulingPlanet?: string;
  userId?: string | null;
}

export function AstrologyMemeCard({
  signId,
  signName,
  rulingPlanet,
  userId,
}: AstrologyMemeCardProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const [collapsed, setCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [aiMeme, setAiMeme] = useState<ReturnType<typeof getOriginalDailyMeme> | null>(null);
  const memeViewRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const todayIso = toLocalIsoDate(new Date());
  const fallbackMeme = useMemo(
    () => getOriginalDailyMeme(signId, todayIso),
    [signId, todayIso]
  );
  const meme = aiMeme ?? fallbackMeme;

  useEffect(() => {
    let active = true;
    setAiMeme(null);
    fetchDailyAiComic({ signId, dateIso: todayIso, userId })
      .then((fresh) => {
        if (active && fresh) {
          setAiMeme(fresh);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [signId, todayIso, userId]);

  useEffect(() => {
    AsyncStorage.getItem(MEME_COLLAPSED_KEY)
      .then((val) => {
        if (val === '1') setCollapsed(true);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    void updateDailyMemeWidget({
      title: `${meme.setup} ${meme.punchline}`,
      signName,
      subreddit: 'AstroDrop Originals',
      author: rulingPlanet || 'AstroDrop',
      imageUrl: '',
    });
  }, [meme.setup, meme.punchline, signName, rulingPlanet]);

  const toggleCollapsed = () => {
    animateLayoutTransition();
    setCollapsed((prev) => {
      const next = !prev;
      AsyncStorage.setItem(MEME_COLLAPSED_KEY, next ? '1' : '0').catch(() => {});
      return next;
    });
  };

  const handleShare = async () => {
    if (sharing) return;
    trackEvent('share_tapped', { sign: signId, period: 'meme' });
    setSharing(true);
    try {
      const ok = await shareViewAsImage(memeViewRef, `AstroDrop · ${signName} Meme`);
      if (ok) return;
    } catch {
      // Fall through to text share
    } finally {
      setSharing(false);
    }

    const message = `${meme.emoji} ${signName} Energy\n\n${meme.setup}\n${meme.punchline}\n\n— AstroDrop Originals\nGet your daily chart & memes: https://astrodrop-app.vercel.app`;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(message);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
        return;
      } catch {
        // Fallback to Share API
      }
    }
    await Share.share({ message }).catch(() => {});
  };

  return (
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
      <CosmicPressable
        accessibilityRole="button"
        accessibilityLabel={collapsed ? 'Show daily meme' : 'Hide daily meme'}
        accessibilityState={{ expanded: !collapsed }}
        activeScale={0.98}
        style={styles.headerRow}
        onPress={toggleCollapsed}
      >
        <View style={styles.headerLeft}>
          <Ionicons name="happy-outline" size={18} color={theme.accent} />
          <Text style={[styles.title, { color: ink.primary }]}>Daily Meme</Text>
          <View
            style={[
              styles.matchPill,
              {
                backgroundColor: theme.accentSoft,
                borderColor: theme.accentBorder,
              },
            ]}
          >
            <Text style={[styles.matchPillText, { color: theme.accent }]}>
              {signName}
            </Text>
          </View>
        </View>
        <View style={[styles.dailyPill, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
          <RotatingChevron expanded={!collapsed} color={ink.secondary} size={13} />
          <Text style={[styles.dailyPillText, { color: ink.muted }]}>
            {collapsed ? 'Show' : 'Hide'}
          </Text>
        </View>
      </CosmicPressable>

      <SmoothCollapsible expanded={!collapsed} estimatedMaxHeight={480}>
        <View ref={memeViewRef} collapsable={false}>
          <CosmicComicPanel meme={meme} />
        </View>

        <View style={styles.footerRow}>
          <Text style={[styles.creditText, { color: ink.muted }]}>
            Daily 1/1 · {signName}{rulingPlanet ? ` · ${rulingPlanet}` : ''}
          </Text>
          <View style={styles.footerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Share daily meme"
              style={[
                styles.iconActionBtn,
                { borderColor: theme.accentBorder, backgroundColor: theme.accentSoft },
              ]}
              disabled={sharing}
              onPress={() => void handleShare()}
            >
              <Ionicons
                name={sharing ? 'hourglass-outline' : copied ? 'checkmark' : 'share-social-outline'}
                size={15}
                color={theme.accent}
              />
            </Pressable>
          </View>
        </View>
      </SmoothCollapsible>
    </LiquidGlassSurface>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  title: {
    fontFamily: FONTS.bodyBold,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  matchPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  matchPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  dailyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  dailyPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  poster: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  posterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tagPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10.5,
    letterSpacing: 0.6,
  },
  emojiHero: {
    fontSize: 24,
  },
  setupText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 15,
    lineHeight: 22,
    color: '#F8FAFC',
  },
  punchlineText: {
    fontFamily: FONTS.display,
    fontSize: 18.5,
    lineHeight: 25,
  },
  posterFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  footerTag: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11.5,
    color: 'rgba(241,245,249,0.72)',
    fontStyle: 'italic',
  },
  watermarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  watermarkText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
    color: 'rgba(248,250,252,0.78)',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 10,
  },
  creditText: {
    fontFamily: FONTS.body,
    fontSize: 11.5,
    flex: 1,
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
