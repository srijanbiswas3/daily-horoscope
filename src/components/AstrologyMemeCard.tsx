import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Image,
  Linking,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AstrologyMeme, getDailyAstrologyMeme } from '../api/memeService';
import { trackEvent } from '../services/analyticsService';
import { updateDailyMemeWidget } from '../services/widgetService';
import { COLORS, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { toLocalIsoDate } from '../utils/date';
import { animateLayoutTransition } from '../utils/motion';
import { shareRemoteImage } from '../utils/shareImage';
import { ConstellationLoader } from './ConstellationLoader';
import { LiquidGlassSurface } from './LiquidGlassSurface';
import {
  CosmicPressable,
  RotatingChevron,
  SmoothCollapsible,
} from './MotionPrimitives';
import { Animated, Easing } from 'react-native';

const MEME_COLLAPSED_KEY = 'astrodrop_meme_collapsed_v1';

interface AstrologyMemeCardProps {
  signId: string;
  signName: string;
  rulingPlanet?: string;
}

export function AstrologyMemeCard({
  signId,
  signName,
  rulingPlanet,
}: AstrologyMemeCardProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const [meme, setMeme] = useState<AstrologyMeme | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [imageRatio, setImageRatio] = useState(1);
  const memeViewRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const lastLoadedDateRef = useRef<string>(toLocalIsoDate(new Date()));
  const imgOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    imgOpacity.setValue(0);
  }, [meme?.url, imgOpacity]);

  useEffect(() => {
    AsyncStorage.getItem(MEME_COLLAPSED_KEY)
      .then((val) => {
        if (val === '1') setCollapsed(true);
      })
      .catch(() => {});
  }, []);

  const toggleCollapsed = () => {
    animateLayoutTransition();
    setCollapsed((prev) => {
      const next = !prev;
      AsyncStorage.setItem(MEME_COLLAPSED_KEY, next ? '1' : '0').catch(() => {});
      return next;
    });
  };

  const loadMeme = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const picked = await getDailyAstrologyMeme({
          signId,
          signName,
          rulingPlanet,
          forceRefresh,
        });
        setMeme(picked);
        if (picked) {
          void updateDailyMemeWidget({
            title: picked.title,
            signName,
            subreddit: picked.subreddit,
            author: picked.author,
            imageUrl: picked.url,
          });
        } else {
          setError('No matching meme found today — check back tomorrow.');
        }
      } catch {
        setError('Couldn’t load today’s meme. Check your connection.');
      } finally {
        setLoading(false);
      }
    },
    [signId, signName, rulingPlanet]
  );

  useEffect(() => {
    lastLoadedDateRef.current = toLocalIsoDate(new Date());
    void loadMeme(false);
  }, [loadMeme]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const currentIso = toLocalIsoDate(new Date());
        if (currentIso !== lastLoadedDateRef.current) {
          lastLoadedDateRef.current = currentIso;
          void loadMeme(false);
        }
      }
    });
    return () => sub.remove();
  }, [loadMeme]);

  useEffect(() => {
    if (!meme?.url) return;
    let active = true;
    Image.getSize(
      meme.url,
      (w, h) => {
        if (active && w > 0 && h > 0) {
          const ratio = w / h;
          setImageRatio(Math.min(1.6, Math.max(0.68, ratio)));
        }
      },
      () => {
        if (active) setImageRatio(1);
      }
    );
    return () => {
      active = false;
    };
  }, [meme?.url]);

  const handleShare = async () => {
    if (!meme || sharingImage) return;
    trackEvent('share_tapped', { sign: signId, period: 'meme' });
    setSharingImage(true);
    try {
      const result = await shareRemoteImage(meme.url, meme.title, memeViewRef);
      if (result.ok) return;

      // On native, surface the real reason instead of silently sending plain text when user tapped "Share image".
      if (Platform.OS !== 'web') {
        Alert.alert(
          'Could not share image',
          result.error || 'Please try again in a moment.'
        );
        return;
      }
    } finally {
      setSharingImage(false);
    }

    const message = `${meme.title}\n\n${meme.postLink}\n\n(Source: r/${meme.subreddit} · u/${meme.author})`;

    if (
      Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      navigator.clipboard
    ) {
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
          {meme?.matchesSign ? (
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
          ) : null}
        </View>
        <View style={[styles.dailyPill, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
          <RotatingChevron expanded={!collapsed} color={ink.secondary} size={13} />
          <Text style={[styles.dailyPillText, { color: ink.muted }]}>
            {collapsed ? 'Show' : 'Hide'}
          </Text>
        </View>
      </CosmicPressable>

      <SmoothCollapsible expanded={!collapsed} estimatedMaxHeight={620}>
        {loading && !meme ? (
          <View style={styles.stateBox}>
          <ConstellationLoader size="small" color={theme.accent} />
          <Text style={[styles.stateText, { color: ink.secondary }]}>Picking today’s meme for you...</Text>
        </View>
      ) : error && !meme ? (
        <View style={styles.stateBox}>
          <Text style={[styles.stateText, { color: ink.secondary }]}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading today's meme"
            style={[styles.retryBtn, { backgroundColor: theme.accent }]}
            onPress={() => void loadMeme(true)}
          >
            <Text style={[styles.retryText, { color: ink.btnInk }]}>Retry</Text>
          </Pressable>
        </View>
      ) : meme ? (
        <>
          <Text style={[styles.memeTitle, { color: ink.primary }]}>{meme.title}</Text>

          <View
            ref={memeViewRef}
            collapsable={false}
            style={[
              styles.imageFrame,
              {
                backgroundColor: ink.isLight ? ink.surfaceAlt : '#0B0820',
                borderColor: ink.subtleBorder,
              },
            ]}
          >
            <Animated.Image
              source={{ uri: meme.url }}
              style={[styles.memeImage, { aspectRatio: imageRatio, opacity: imgOpacity }]}
              resizeMode="contain"
              accessibilityLabel={meme.title}
              onLoad={() => {
                Animated.timing(imgOpacity, {
                  toValue: 1,
                  duration: 380,
                  easing: Easing.out(Easing.cubic),
                  useNativeDriver: true,
                }).start();
              }}
            />
          </View>

          <View style={styles.footerRow}>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Open original Reddit post"
              style={styles.creditWrap}
              onPress={() => void Linking.openURL(meme.postLink).catch(() => {})}
            >
              <Text style={[styles.creditText, { color: ink.muted }]} numberOfLines={1}>
                Source: r/{meme.subreddit} · u/{meme.author}
              </Text>
            </Pressable>

            <View style={styles.footerActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share or save today's astrology meme image"
                style={[
                  styles.shareBtn,
                  {
                    borderColor: theme.accentBorder,
                    backgroundColor: theme.accentSoft,
                  },
                ]}
                disabled={sharingImage}
                onPress={() => void handleShare()}
              >
                <Ionicons
                  name={sharingImage ? 'hourglass-outline' : copied ? 'checkmark' : 'share-social-outline'}
                  size={16}
                  color={theme.accent}
                />
              </Pressable>
            </View>
          </View>
        </>
      ) : null}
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
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    backgroundColor: COLORS.surfaceAlt,
  },
  dailyPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  stateBox: {
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  stateText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  retryBtn: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  retryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  memeTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textPrimary,
  },
  imageFrame: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#0B0820',
  },
  memeImage: {
    width: '100%',
    maxHeight: 420,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  creditWrap: {
    flex: 1,
  },
  creditText: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    textDecorationLine: 'underline',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dailyMetaText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  shareText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
