import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Image,
  Linking,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AstrologyMeme,
  CompatibilityMemeCategory,
  getCompatibilityMeme,
} from '../api/memeService';
import { useLanguage } from '../context/LanguageContext';
import { COLORS, getThemeInk } from '../theme/colors';
import { useCosmicTheme } from '../theme/ThemeContext';
import { animateLayoutTransition } from '../utils/motion';
import { shareRemoteImage } from '../utils/shareImage';
import { ConstellationLoader } from './ConstellationLoader';
import { CosmicPressable, SmoothCollapsible } from './MotionPrimitives';

interface CompatibilityMemeCardProps {
  category: CompatibilityMemeCategory;
  pairKey: string;
}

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

  const [meme, setMeme] = useState<AstrologyMeme | null>(null);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [imageRatio, setImageRatio] = useState(1.1);
  const imgWrapRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const imgOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    imgOpacity.setValue(0);
  }, [meme?.url, imgOpacity]);

  const load = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      try {
        const picked = await getCompatibilityMeme({
          category,
          pairKey,
          forceRefresh,
        });
        setMeme(picked);
      } catch {
        setMeme(null);
      } finally {
        setLoading(false);
      }
    },
    [category, pairKey]
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  useEffect(() => {
    if (!meme?.url) return;
    let active = true;
    Image.getSize(
      meme.url,
      (w, h) => {
        if (active && w > 0 && h > 0) {
          setImageRatio(Math.min(1.6, Math.max(0.7, w / h)));
        }
      },
      () => {}
    );
    return () => {
      active = false;
    };
  }, [meme?.url]);

  const handleShare = async () => {
    if (!meme || sharing) return;
    setSharing(true);
    try {
      const result = await shareRemoteImage(meme.url, t[category], imgWrapRef);
      if (!result.ok && Platform.OS !== 'web') {
        Alert.alert('Couldn’t share meme image', result.error || 'Try again in a moment.');
      } else if (!result.ok && Platform.OS === 'web') {
        await Share.share({ message: `${meme.title}\n${meme.url}` }).catch(() => {});
      }
    } finally {
      setSharing(false);
    }
  };

  if (!loading && !meme) return null;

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
          {!collapsed && meme ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.newMeme}
              hitSlop={6}
              onPress={() => void load(true)}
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

      <SmoothCollapsible expanded={!collapsed} estimatedMaxHeight={580}>
      {loading ? (
        <View style={styles.loadingRow}>
          <ConstellationLoader size="small" color={theme.accent} />
        </View>
      ) : meme ? (
        <View style={styles.body}>
          <Text style={[styles.caption, { color: ink.secondary }]} numberOfLines={2}>
            {meme.title}
          </Text>
          <View
            ref={imgWrapRef}
            collapsable={false}
            style={[
              styles.imageFrame,
              { backgroundColor: ink.isLight ? ink.surfaceAlt : '#0B0820' },
            ]}
          >
            <Animated.Image
              source={{ uri: meme.url }}
              style={[styles.image, { aspectRatio: imageRatio, opacity: imgOpacity }]}
              resizeMode="contain"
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
              accessibilityLabel={`View source post on r/${meme.subreddit}`}
              onPress={() => Linking.openURL(meme.postLink).catch(() => {})}
            >
              <Text style={[styles.creditText, { color: ink.muted }]}>{`Source: r/${meme.subreddit} · u/${meme.author}`}</Text>
            </Pressable>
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
      ) : null}
      </SmoothCollapsible>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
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
  loadingRow: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  body: {
    gap: 8,
  },
  caption: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  imageFrame: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#0B0820',
  },
  image: {
    width: '100%',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  creditText: {
    fontSize: 11,
    color: COLORS.textMuted,
    textDecorationLine: 'underline',
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  shareText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});
