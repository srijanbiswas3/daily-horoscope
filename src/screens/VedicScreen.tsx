import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getVedicChartInsights, VedicInsights } from '../api/vedicChartService';
import { ConstellationLoader } from '../components/ConstellationLoader';
import { VedicKundliCard } from '../components/VedicKundliCard';
import {
  loadUnlockedTargets,
  TokenUnlockFeature,
} from '../services/subscriptionService';
import { UserProfile } from '../storage/profileStorage';
import { useAstrologySystem } from '../context/AstrologyContext';
import { useLanguage } from '../context/LanguageContext';
import { useTour } from '../context/TourContext';
import { getCosmicLoadingPun } from '../utils/loadingPuns';
import { COLORS, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { toLocalIsoDate } from '../utils/date';

interface VedicScreenProps {
  profile: UserProfile | null;
  userId?: string | null;
  isPremium?: boolean;
  tokensBalance?: number;
  onSpendToken?: (
    cost?: number,
    feature?: TokenUnlockFeature,
    targetKey?: string
  ) => Promise<boolean>;
  onOpenUpgrade: () => void;
  onRequestPersonalize: () => void;
}

export function VedicScreen({
  profile,
  userId,
  isPremium = false,
  tokensBalance = 0,
  onSpendToken,
  onOpenUpgrade,
  onRequestPersonalize,
}: VedicScreenProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { system } = useAstrologySystem();
  const { language, t } = useLanguage();
  const { registerScrollView, reportScrollOffset } = useTour();
  const [insights, setInsights] = useState<VedicInsights | null>(null);
  const [previewInsights, setPreviewInsights] = useState<VedicInsights | null>(null);
  const [doshaPeekUnlocked, setDoshaPeekUnlocked] = useState(false);

  // Load a local sample chart preview for guests so they can see what the chart looks like
  // before entering birth details (zero API/LLM tokens — computed locally).
  useEffect(() => {
    if (profile) {
      setPreviewInsights(null);
      return;
    }
    let active = true;
    getVedicChartInsights('1998-05-15', '10:30', {
      includePremiumInsights: false,
      includeSecondDosha: false,
      language,
    })
      .then((data) => {
        if (active) setPreviewInsights(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [profile, language]);

  useEffect(() => {
    if (isPremium) return;
    loadUnlockedTargets('dosha_reveal', userId)
      .then((list) => {
        // Any prior dosha_reveal row honors the one-time 2nd-dosha unlock.
        if (list.length > 0) {
          setDoshaPeekUnlocked(true);
        }
      })
      .catch(() => { });
  }, [userId, isPremium]);
  const [loading, setLoading] = useState(Boolean(profile));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadVedic = useCallback(
    async (isRefresh = false) => {
      if (!profile) {
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const data = await getVedicChartInsights(profile.dob, profile.birthTime, {
          includePremiumInsights: isPremium,
          includeSecondDosha: doshaPeekUnlocked,
          language,
          lat: profile.birthLat,
          lng: profile.birthLng,
          timezone: profile.birthTimezone,
        });
        setInsights(data);
      } catch {
        setError('Couldn’t load your chart right now. Check your connection and try again.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      profile?.dob,
      profile?.birthTime,
      profile?.birthLat,
      profile?.birthLng,
      profile?.birthTimezone,
      isPremium,
      doshaPeekUnlocked,
      language,
    ]
  );

  const handlePeekDoshaWithTokens = async () => {
    if (doshaPeekUnlocked) {
      onOpenUpgrade();
      return;
    }
    if (!onSpendToken || tokensBalance < 5) {
      onOpenUpgrade();
      return;
    }
    const ok = await onSpendToken(5, 'dosha_reveal', 'dosha_2');
    if (ok) {
      setDoshaPeekUnlocked(true);
    } else {
      onOpenUpgrade();
    }
  };

  useEffect(() => {
    loadVedic(false);
  }, [loadVedic]);

  const lastLoadedDateRef = useRef<string>(toLocalIsoDate(new Date()));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const currentIso = toLocalIsoDate(new Date());
        if (currentIso !== lastLoadedDateRef.current) {
          lastLoadedDateRef.current = currentIso;
          loadVedic(false);
        }
      }
    });
    return () => sub.remove();
  }, [loadVedic]);

  if (!profile) {
    return (
      <ScrollView
        ref={(node) => registerScrollView('vedic', node)}
        onScroll={(e) => reportScrollOffset('vedic', e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        style={styles.scroll}
        contentContainerStyle={styles.container}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: ink.primary }]}>{t.chart.title}</Text>
          <Text style={[styles.subtitle, { color: ink.secondary }]}>
            {t.chart.subtitle}
          </Text>
        </View>

        <View
          style={[
            styles.lockBanner,
            {
              backgroundColor: ink.isLight ? 'rgba(255,253,249,0.96)' : 'rgba(20,23,54,0.96)',
              borderColor: theme.accentBorder,
            },
          ]}
        >
          <View style={styles.lockRow}>
            <View
              style={[
                styles.lockIconBadge,
                { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
              ]}
            >
              <Ionicons name="lock-closed" size={16} color={theme.accent} />
            </View>
            <View style={styles.lockTextCol}>
              <Text style={[styles.lockTitle, { color: ink.primary }]}>
                Sample Birth Chart Preview
              </Text>
              <Text style={[styles.lockSub, { color: ink.secondary }]}>
                Enter your birth details to unlock your real interactive chart, Doshas & Yogas.
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enter birth details for Vedic chart"
            style={[styles.retryBtn, { backgroundColor: theme.accent }]}
            onPress={onRequestPersonalize}
          >
            <Text style={[styles.retryText, { color: ink.btnInk }]}>{t.chart.guestCta}</Text>
          </Pressable>
        </View>

        {previewInsights ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add birth details to unlock your chart"
            onPress={onRequestPersonalize}
            style={styles.previewWrap}
          >
            <View pointerEvents="none" style={styles.previewDimmed}>
              <VedicKundliCard
                insights={previewInsights}
                isPremium={false}
                missingPlace={false}
                doshaPeekUnlocked={false}
                tokensBalance={0}
                onPeekDoshaWithTokens={async () => {}}
                onUnlockPress={onRequestPersonalize}
              />
            </View>
          </Pressable>
        ) : (
          <View style={[styles.centerBox, { backgroundColor: ink.surface, borderColor: ink.border }]}>
            <ConstellationLoader size="large" />
            <Text style={[styles.loadingText, { color: ink.secondary }]}>{getCosmicLoadingPun(3)}</Text>
          </View>
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      ref={(node) => registerScrollView('vedic', node)}
      onScroll={(e) => reportScrollOffset('vedic', e.nativeEvent.contentOffset.y)}
      scrollEventThrottle={16}
      style={styles.scroll}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadVedic(true)}
          tintColor={theme.accent}
          colors={[theme.accent]}
        />
      }
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: ink.primary }]}>{t.chart.title}</Text>
        <Text style={[styles.subtitle, { color: ink.secondary }]}>
          {system === 'western'
            ? t.chart.subtitleWestern
            : t.chart.subtitleVedic}
        </Text>
      </View>

      {loading && !insights ? (
        <View style={[styles.centerBox, { backgroundColor: ink.surface, borderColor: ink.border }]}>
          <ConstellationLoader size="large" />
          <Text style={[styles.loadingText, { color: ink.secondary }]}>{getCosmicLoadingPun(3)}</Text>
        </View>
      ) : error && !insights ? (
        <View style={[styles.errorCard, { backgroundColor: ink.surface }]}>
          <Ionicons name="cloud-offline-outline" size={26} color={COLORS.error} />
          <Text style={[styles.errorText, { color: ink.secondary }]}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading Vedic chart"
            style={[styles.retryBtn, { backgroundColor: theme.accent }]}
            onPress={() => loadVedic(true)}
          >
            <Text style={[styles.retryText, { color: ink.btnInk }]}>{t.today.retry}</Text>
          </Pressable>
        </View>
      ) : insights ? (
        <VedicKundliCard
          insights={insights}
          isPremium={isPremium}
          missingPlace={typeof profile.birthLat !== 'number'}
          doshaPeekUnlocked={doshaPeekUnlocked}
          tokensBalance={tokensBalance}
          onPeekDoshaWithTokens={handlePeekDoshaWithTokens}
          onUnlockPress={onOpenUpgrade}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  container: {
    padding: 20,
    paddingBottom: 104,
    gap: 18,
  },
  header: {
    gap: 4,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 25,
    lineHeight: 32,
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  lockBanner: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  lockIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockTextCol: {
    flex: 1,
    gap: 2,
  },
  lockTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
  },
  lockSub: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    lineHeight: 17.5,
  },
  previewWrap: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  previewDimmed: {
    opacity: 0.66,
  },
  guestCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 20,
    gap: 12,
    alignItems: 'center',
  },
  moonText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.accent,
  },
  guestBody: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  centerBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 32,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  errorText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    minHeight: 44,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    justifyContent: 'center',
  },
  retryText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.bg,
  },
});
