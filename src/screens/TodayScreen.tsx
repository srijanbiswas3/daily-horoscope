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
import { AiHoroscopeInsight, fetchAiHoroscope } from '../api/aiHoroscopeClient';
import { getHoroscopeReading } from '../api/horoscopeService';
import { getPersonalizedChartData, PersonalizedChartData } from '../api/natalChartService';
import { HoroscopePeriod, HoroscopeReading } from '../api/types';
import { AstrologyMemeCard } from '../components/AstrologyMemeCard';
import { PlanetIcon } from '../components/CosmicIcons';
import { HoroscopeCard } from '../components/HoroscopeCard';
import { ShareReadingData, ShareReadingModal } from '../components/ShareReadingModal';
import { SignBadge } from '../components/SignBadge';
import { ZodiacConstellation } from '../components/ZodiacConstellation';
import { trackEvent } from '../services/analyticsService';
import {
  loadUserStats,
  recordDailyReadingCheckIn,
  UserStats,
} from '../services/retentionService';
import { updateWidgetTeaser } from '../services/widgetService';
import { UserProfile } from '../storage/profileStorage';
import { COLORS, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { useAstrologySystem } from '../context/AstrologyContext';
import { useLanguage } from '../context/LanguageContext';
import { getAstrologyLabels } from '../utils/astrologyI18n';
import {
  calculateMoonSign,
  calculateRisingSign,
  calculateSunSign,
} from '../utils/astronomy';
import { formatDisplayDate, formatHumanPeriodLabel, getTimeGreeting, toLocalIsoDate } from '../utils/date';
import { personalizeReadingText } from '../utils/personalizeReading';
import { getDestinyNumber, getLifePathNumber } from '../utils/numerology';
import {
  getZodiacDateRange,
  getZodiacSignById,
  getZodiacSignFromDob,
  ZodiacSignId,
} from '../utils/zodiac';

interface TodayScreenProps {
  profile: UserProfile | null;
  userId?: string | null;
  isPremium?: boolean;
  statsRefreshNonce?: number;
  onTokensChanged: () => void;
  onReadingTextChanged?: (text: string) => void;
  onOpenUpgrade: () => void;
  onRequestPersonalize: () => void;
  onRequestAuth?: () => void;
  onOpenExplore: () => void;
}

interface TimeframeOption {
  key: string;
  label: string;
  period: HoroscopePeriod;
}

const TIMEFRAMES: readonly TimeframeOption[] = [
  { key: 'today', label: 'Today', period: 'daily' },
  { key: 'weekly', label: 'Weekly', period: 'weekly' },
  { key: 'monthly', label: 'Monthly', period: 'monthly' },
];

export function TodayScreen({
  profile,
  userId,
  isPremium = false,
  statsRefreshNonce = 0,
  onTokensChanged,
  onReadingTextChanged,
  onRequestPersonalize,
  onRequestAuth,
  onOpenExplore,
}: TodayScreenProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { system, setSystem, toggleSystem } = useAstrologySystem();
  const { language, t } = useLanguage();
  const labels = getAstrologyLabels(language);
  const greetingText = (() => {
    const h = new Date().getHours();
    if (h < 12) return t.greetings.morning;
    if (h < 17) return t.greetings.afternoon;
    return t.greetings.evening;
  })();
  const [selectedKey, setSelectedKey] = useState<string>('today');
  const [reading, setReading] = useState<HoroscopeReading | null>(null);
  const [chartData, setChartData] = useState<PersonalizedChartData | null>(null);
  const [aiInsight, setAiInsight] = useState<AiHoroscopeInsight | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(Boolean(profile));
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [rewardBanner, setRewardBanner] = useState<string | null>(null);
  const [shareReading, setShareReading] = useState<ShareReadingData | null>(null);
  const [stats, setStats] = useState<UserStats>({
    totalReadingsCount: 0,
    aiQuestionsCount: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastCheckInDate: null,
  });

  const westernSign = profile ? getZodiacSignFromDob(profile.dob) : null;
  const fallbackSun = profile
    ? calculateSunSign({
      dobIso: profile.dob,
      birthTime: profile.birthTime,
      system,
    })
    : null;
  const rising = profile
    ? calculateRisingSign({
      dobIso: profile.dob,
      birthTime: profile.birthTime,
      lat: profile.birthLat,
      lng: profile.birthLng,
      timezone: profile.birthTimezone,
      system,
    })
    : null;
  const fallbackMoon = profile
    ? calculateMoonSign({ dobIso: profile.dob, birthTime: profile.birthTime, system })
    : null;
  const natalMoonSign = chartData?.natal.moon.sign ?? fallbackMoon?.sign ?? null;
  const hasBirthTime = Boolean(profile?.birthTime?.trim());
  const hasBirthCity =
    typeof profile?.birthLat === 'number' && typeof profile?.birthLng === 'number';
  const risingIsExact = hasBirthTime && hasBirthCity;
  const vedicSunName = chartData?.natal.sun.sign ?? fallbackSun?.sign ?? westernSign?.name;
  // In Vedic astrology, use Lagna (Ascendant) ONLY when exact birth time is provided; otherwise use Chandra Rashi (Moon Sign).
  const resolvedPrimaryName =
    system === 'vedic'
      ? (hasBirthTime ? rising?.sign : null) ?? natalMoonSign ?? vedicSunName
      : westernSign?.name;
  const sign = resolvedPrimaryName
    ? getZodiacSignById(resolvedPrimaryName.toLowerCase() as ZodiacSignId)
    : westernSign;
  const activeTimeframe = TIMEFRAMES.find((t) => t.key === selectedKey) ?? TIMEFRAMES[0];

  const loadReading = useCallback(
    async (forceRefresh = false) => {
      if (!profile || !sign) {
        setLoading(false);
        return;
      }

      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setReading(null);
      }
      setError(null);
      setAiInsight(null);

      try {
        const chartPromise = getPersonalizedChartData(
          profile.dob,
          profile.birthTime,
          system
        ).catch(() => null);

        const result = await getHoroscopeReading(
          {
            sign: sign.id,
            period: activeTimeframe.period,
            day: activeTimeframe.period === 'daily' ? 'today' : undefined,
            system,
            language,
          },
          { forceRefresh }
        );
        setReading(result);
        if (activeTimeframe.period === 'daily') {
          onReadingTextChanged?.(result.text);
        }
        setLoading(false);
        setRefreshing(false);
        if (activeTimeframe.period === 'daily') {
          updateWidgetTeaser({
            signName: sign.name,
            sunSign: system === 'vedic' ? vedicSunName ?? sign.name : sign.name,
            userName: profile.name,
            streak: stats.currentStreak,
            readingText: result.text,
            moonSign: natalMoonSign,
            risingSign: rising?.sign ?? null,
            systemLabel: system === 'vedic' ? 'Vedic' : 'Western',
          }).catch(() => { });
        }
        trackEvent('reading_viewed', { period: activeTimeframe.period, sign: sign.id });

        const checkIn = await recordDailyReadingCheckIn(userId);
        setStats(checkIn.stats);
        if (activeTimeframe.period === 'daily') {
          updateWidgetTeaser({
            signName: sign.name,
            sunSign: system === 'vedic' ? vedicSunName ?? sign.name : sign.name,
            userName: profile.name,
            streak: checkIn.stats.currentStreak,
            readingText: result.text,
            moonSign: natalMoonSign,
            risingSign: rising?.sign ?? null,
            systemLabel: system === 'vedic' ? 'Vedic' : 'Western',
          }).catch(() => { });
        }
        if (checkIn.tokensEarned > 0) {
          trackEvent('streak_checkin', {
            streak: checkIn.stats.currentStreak,
            tokensEarned: checkIn.tokensEarned,
            milestone: checkIn.milestoneBonus,
          });
          onTokensChanged();
          setRewardBanner(
            checkIn.milestoneBonus
              ? `🔥 ${checkIn.stats.currentStreak}-Day Streak Milestone! +1 daily token + 1 bonus token!`
              : `☀️ Daily check-in complete: +1 Cosmic Token earned!`
          );
        }

        const chart = await chartPromise;
        setChartData(chart);

        if (isPremium) {
          setAiLoading(true);
          try {
            const lifePath = getLifePathNumber(profile.dob);
            const destiny = getDestinyNumber(profile.name);
            const natalSummary = chart
              ? `Sun ${chart.natal.sun.sign}, Moon ${chart.natal.moon.sign}, Mercury ${chart.natal.mercury.sign}, Venus ${chart.natal.venus.sign}, Mars ${chart.natal.mars.sign}${rising ? `, Rising ${rising.sign}` : ''
              }`
              : undefined;
            const activeTransits = chart
              ? chart.activeTransits.map((t) => t.summary)
              : undefined;

            const aiData = await fetchAiHoroscope({
              sign: sign.name,
              language,
              element: sign.element,
              rulingPlanet: sign.rulingPlanet,
              quality: sign.quality,
              period: activeTimeframe.period,
              name: profile.name,
              bday: profile.dob,
              time: profile.birthTime,
              birthPlace: profile.birthPlace,
              lifePath: lifePath.number,
              destinyNumber: destiny.number,
              liveHoroscopeText: result.text,
              natalSummary,
              activeTransits,
            });
            setAiInsight(aiData);
          } catch {
            // Keep standard reading if AI proxy is unreachable
          } finally {
            setAiLoading(false);
          }
        }
      } catch (err) {
        setReading(null);
        const msg = err instanceof Error ? err.message : '';
        const isOffline =
          /network|timed out|failed to fetch|enotfound|offline/i.test(msg);
        setError(
          isOffline
            ? 'You appear to be offline. Your Sun, Moon, Rising, and Numerology still work offline—connect to the internet to fetch today’s reading.'
            : msg || 'Unable to load horoscope.'
        );
        // Still populate chartData from local cache if available offline
        getPersonalizedChartData(profile.dob, profile.birthTime, system)
          .then(setChartData)
          .catch(() => {});
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      profile,
      sign?.id,
      sign?.name,
      sign?.element,
      sign?.rulingPlanet,
      sign?.quality,
      activeTimeframe.period,
      rising?.sign,
      userId,
      isPremium,
      system,
      language,
    ]
  );

  useEffect(() => {
    if (profile) {
      loadUserStats(userId).then(setStats);
    }
  }, [profile, userId, statsRefreshNonce]);

  useEffect(() => {
    loadReading(false);
  }, [loadReading]);

  const lastLoadedDateRef = useRef<string>(toLocalIsoDate(new Date()));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const currentIso = toLocalIsoDate(new Date());
        if (currentIso !== lastLoadedDateRef.current) {
          lastLoadedDateRef.current = currentIso;
          loadReading(false);
        }
      }
    });
    return () => sub.remove();
  }, [loadReading]);

  const handleShare = () => {
    if (!reading || !sign) return;
    trackEvent('share_tapped', { sign: sign.id, period: activeTimeframe.period });

    const rawBody =
      aiInsight?.aiConfigured && aiInsight.vibeCheck
        ? aiInsight.vibeCheck
        : reading.text;

    const personalizedBody = personalizeReadingText(rawBody, {
      userName: profile?.name,
      signName: sign.name,
      period: activeTimeframe.period,
    });

    setShareReading({
      signId: sign.id,
      signName: sign.name,
      signSymbol: sign.symbol,
      periodLabel: activeTimeframe.label,
      dateLabel: formatHumanPeriodLabel(reading.dateLabel, reading.period),
      readingText: personalizedBody,
      pun: aiInsight?.aiConfigured ? aiInsight.pun ?? null : null,
      userName: profile?.name,
    });
  };

  if (!profile || !sign) {
    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.greeting, { color: ink.primary }]}>{greetingText}</Text>
          <Text style={[styles.todayDate, { color: ink.muted }]}>{formatDisplayDate(new Date())}</Text>
        </View>

        <View style={[styles.guestCard, { backgroundColor: ink.surface, borderColor: ink.border }]}>
          <Ionicons name="sparkles-outline" size={28} color={theme.accent} />
          <Text style={[styles.guestTitle, { color: ink.primary }]}>{t.today.guestTitle}</Text>
          <Text style={[styles.guestBody, { color: ink.secondary }]}>
            {t.today.guestBody}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Personalize your horoscope"
            style={[styles.guestPrimaryBtn, { backgroundColor: theme.accent }]}
            onPress={onRequestPersonalize}
          >
            <Text style={[styles.guestPrimaryText, { color: ink.btnInk }]}>
              {t.today.guestCta}
            </Text>
          </Pressable>

          {onRequestAuth ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign in or register"
              style={[styles.guestSecondaryBtn, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}
              onPress={onRequestAuth}
            >
              <Text style={[styles.guestSecondaryText, { color: ink.primary }]}>{t.profile.signIn}</Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open Compatibility and Kundli Match"
          style={[styles.exploreLinkCard, { backgroundColor: ink.surface, borderColor: ink.border }]}
          onPress={onOpenExplore}
        >
          <View style={styles.exploreLinkText}>
            <Text style={[styles.exploreLinkTitle, { color: ink.primary }]}>💕 Check Compatibility & Kundli Match</Text>
            <Text style={[styles.exploreLinkSub, { color: ink.secondary }]}>
              Compare Love, Marriage, Work, Friendship, Family & 36-Guna Kundli matches.
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={theme.accent} />
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadReading(true)}
          tintColor={theme.accent}
          colors={[theme.accent]}
        />
      }
    >
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.greetingBlock}>
            <Text style={[styles.greeting, { color: ink.primary }]}>
              {greetingText}, {profile.name.split(' ')[0]}
            </Text>
            <Text style={[styles.todayDate, { color: ink.muted }]}>{formatDisplayDate(new Date())}</Text>
          </View>
          <SignBadge sign={sign} />
        </View>

        <View style={styles.triadRow}>
          {system === 'vedic' && rising && hasBirthTime ? (
            <View style={[styles.triadChip, { backgroundColor: ink.chipBg, borderColor: ink.chipBorder }]}>
              <Text style={[styles.triadText, { color: ink.secondary }]}>
                ↑ {labels.risingLabel} · {rising.sign}
                {risingIsExact ? '' : ` ${labels.approxLabel}`}
              </Text>
            </View>
          ) : null}
          <View style={[styles.triadChip, { backgroundColor: ink.chipBg, borderColor: ink.chipBorder }]}>
            <PlanetIcon planet="sun" size={14} />
            <Text style={[styles.triadText, { color: ink.secondary }]}>
              {labels.sunLabel} · {system === 'vedic' ? vedicSunName ?? sign.name : sign.name}
            </Text>
          </View>
          {natalMoonSign ? (
            <View style={[styles.triadChip, { backgroundColor: ink.chipBg, borderColor: ink.chipBorder }]}>
              <PlanetIcon planet="moon" size={14} />
              <Text style={[styles.triadText, { color: ink.secondary }]}>{labels.moonLabel} · {natalMoonSign}</Text>
            </View>
          ) : null}
          {system === 'western' && rising && hasBirthTime ? (
            <View style={[styles.triadChip, { backgroundColor: ink.chipBg, borderColor: ink.chipBorder }]}>
              <Text style={[styles.triadText, { color: ink.secondary }]}>
                ↑ {labels.risingLabel} · {rising.sign}
                {risingIsExact ? '' : ` ${labels.approxLabel}`}
              </Text>
            </View>
          ) : null}
        </View>

        <View
          style={[
            styles.systemSwitchRow,
            {
              backgroundColor: ink.isLight ? 'rgba(30,22,51,0.06)' : 'rgba(255,255,255,0.05)',
              borderColor: ink.chipBorder,
            },
          ]}
        >
          <Text style={[styles.systemSwitchLabel, { color: ink.muted }]}>
            {t.chart.systemLabel}
          </Text>
          <View
            style={[
              styles.systemSwitchTrack,
              {
                backgroundColor: ink.isLight ? 'rgba(255,255,255,0.9)' : 'rgba(9,7,26,0.6)',
                borderColor: ink.chipBorder,
              },
            ]}
          >
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: system === 'vedic' }}
              accessibilityLabel="Switch to Vedic Sidereal astrology"
              style={[
                styles.systemSwitchBtn,
                system === 'vedic' && { backgroundColor: theme.accent },
              ]}
              onPress={() => setSystem('vedic')}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
                style={[
                  styles.systemSwitchText,
                  { color: system === 'vedic' ? ink.btnInk : ink.secondary },
                  system === 'vedic' && { fontFamily: FONTS.bodyBold },
                ]}
              >
                🪔 {labels.systemVedic}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: system === 'western' }}
              accessibilityLabel="Switch to Western Tropical astrology"
              style={[
                styles.systemSwitchBtn,
                system === 'western' && { backgroundColor: theme.accent },
              ]}
              onPress={() => setSystem('western')}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
                style={[
                  styles.systemSwitchText,
                  { color: system === 'western' ? ink.btnInk : ink.secondary },
                  system === 'western' && { fontFamily: FONTS.bodyBold },
                ]}
              >
                🌌 {labels.systemWestern}
              </Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Not matching? Try changing to ${system === 'vedic' ? 'Western' : 'Vedic'}`}
          onPress={toggleSystem}
        >
          <Text style={[styles.systemHintText, { color: ink.muted }]}>
            {system === 'vedic' ? t.today.switchHintVedic : t.today.switchHintWestern}
          </Text>
        </Pressable>

        {!userId && onRequestAuth ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign up to claim 15 Cosmic Tokens and 1 daily token"
            style={[styles.accuracyNoteBtn, { borderColor: theme.accentBorder, backgroundColor: theme.accentSoft }]}
            onPress={onRequestAuth}
          >
            <Ionicons name="sparkles-outline" size={14} color={theme.accent} />
            <Text style={[styles.accuracyNoteText, { color: theme.accent }]}>
              {t.today.signupBanner}
            </Text>
          </Pressable>
        ) : null}

        {!profile.birthTime || typeof profile.birthLat !== 'number' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add birth time and city for exact Rising sign"
            style={[styles.accuracyNoteBtn, { borderColor: ink.chipBorder, backgroundColor: ink.chipBg }]}
            onPress={onRequestPersonalize}
          >
            <Ionicons name="information-circle-outline" size={14} color={ink.muted} />
            <Text style={[styles.accuracyNoteText, { color: ink.secondary }]}>
              {!profile.birthTime && typeof profile.birthLat !== 'number'
                ? t.today.birthTimeBothBanner
                : !profile.birthTime
                  ? t.today.birthTimeOnlyBanner
                  : t.today.birthCityOnlyBanner}
            </Text>
            <Ionicons name="chevron-forward" size={14} color={ink.muted} />
          </Pressable>
        ) : null}
      </View>

      <ZodiacConstellation
        signId={sign.id}
        signName={sign.name}
        dateRange={
          system === 'vedic'
            ? hasBirthTime && rising?.sign
              ? 'Lagna (Ascendant)'
              : natalMoonSign
              ? `Chandra Rashi (${labels.moonLabel})`
              : getZodiacDateRange(sign.id, 'vedic')
            : getZodiacDateRange(sign.id, 'western')
        }
      />

      <AstrologyMemeCard
        signId={sign.id}
        signName={sign.name}
        rulingPlanet={sign.rulingPlanet}
      />

      <View style={styles.timeframeRow}>
        {TIMEFRAMES.map((item) => {
          const isActive = item.key === selectedKey;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={`Show ${item.label} horoscope`}
              accessibilityState={{ selected: isActive }}
              style={[
                styles.tabPill,
                !isActive && ink.isLight && { backgroundColor: ink.chipBg, borderColor: ink.chipBorder },
                isActive && { backgroundColor: theme.accent, borderColor: theme.accent },
              ]}
              onPress={() => setSelectedKey(item.key)}
            >
              <Text
                style={[
                  styles.tabPillText,
                  !isActive && { color: ink.secondary },
                  isActive && { color: ink.btnInk, fontFamily: FONTS.bodyBold },
                ]}
              >
                {item.period === 'daily'
                  ? t.today.daily
                  : item.period === 'weekly'
                  ? t.today.weekly
                  : t.today.monthly}
              </Text>
            </Pressable>
          );
        })}

        {reading ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share reading"
            style={[
              styles.shareBtn,
              { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
            ]}
            onPress={handleShare}
          >
            <Ionicons name="share-social-outline" size={17} color={theme.accent} />
          </Pressable>
        ) : null}
      </View>

      <HoroscopeCard
        reading={reading}
        aiInsight={aiInsight}
        aiLoading={aiLoading}
        loading={loading}
        error={error}
        onRetry={() => loadReading(true)}
        userName={profile.name}
        signName={sign.name}
      />

      {rewardBanner ? (
        <View style={[styles.rewardBanner, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
          <Text style={[styles.rewardText, { color: theme.accent }]}>{rewardBanner}</Text>
        </View>
      ) : null}

      <ShareReadingModal
        visible={Boolean(shareReading)}
        data={shareReading}
        onClose={() => setShareReading(null)}
      />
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
    paddingBottom: 36,
    gap: 18,
  },
  header: {
    gap: 10,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  greetingBlock: {
    flex: 1,
    gap: 2,
  },
  greeting: {
    fontFamily: FONTS.display,
    fontSize: 25,
    lineHeight: 32,
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
  },
  todayDate: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  triadRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  triadChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  triadText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  accuracyNoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  accuracyNoteText: {
    flex: 1,
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
  },
  systemHintText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  systemSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 6,
    paddingLeft: 12,
    paddingRight: 6,
    marginTop: 2,
  },
  systemSwitchLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  systemSwitchTrack: {
    flex: 1,
    flexDirection: 'row',
    maxWidth: 230,
    borderWidth: 1,
    borderRadius: 999,
    padding: 3,
    gap: 3,
  },
  systemSwitchBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  systemSwitchText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12.5,
  },
  timeframeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  tabPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabPillActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  tabPillText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  tabPillTextActive: {
    color: COLORS.bg,
  },
  shareBtn: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.35)',
  },
  shareText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.accent,
  },
  guestCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  guestTitle: {
    fontFamily: FONTS.display,
    fontSize: 20,
    lineHeight: 27,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  guestBody: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  guestPrimaryBtn: {
    width: '100%',
    minHeight: 48,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  guestPrimaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.bg,
  },
  guestSecondaryBtn: {
    width: '100%',
    minHeight: 46,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestSecondaryText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  exploreLinkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
  },
  exploreLinkText: {
    flex: 1,
    gap: 2,
  },
  exploreLinkTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  exploreLinkSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  rewardBanner: {
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.45)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  rewardText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accent,
    textAlign: 'center',
  },
});
