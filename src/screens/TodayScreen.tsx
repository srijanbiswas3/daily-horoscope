import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AiHoroscopeInsight, fetchAiHoroscope } from '../api/aiHoroscopeClient';
import { getHoroscopeReading } from '../api/horoscopeService';
import { getPersonalizedChartData, PersonalizedChartData } from '../api/natalChartService';
import { HoroscopePeriod, HoroscopeReading } from '../api/types';
import { AskStarsCard } from '../components/AskStarsCard';
import { CosmicSnapshot } from '../components/CosmicSnapshot';
import { HoroscopeCard } from '../components/HoroscopeCard';
import { RetentionBar } from '../components/RetentionBar';
import { SignBadge } from '../components/SignBadge';
import { trackEvent } from '../services/analyticsService';
import {
  AccuracyVote,
  incrementAiQuestionCount,
  loadTodayFeedback,
  loadUserStats,
  recordDailyReadingCheckIn,
  saveReadingFeedback,
  UserStats,
} from '../services/retentionService';
import { UserProfile } from '../storage/profileStorage';
import { COLORS } from '../theme/colors';
import { calculateRisingSign, getMoonPhase } from '../utils/astronomy';
import { formatDisplayDate, getTimeGreeting } from '../utils/date';
import { getDestinyNumber, getLifePathNumber } from '../utils/numerology';
import { getZodiacSignFromDob } from '../utils/zodiac';

interface TodayScreenProps {
  profile: UserProfile;
  userId?: string | null;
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

export function TodayScreen({ profile, userId }: TodayScreenProps) {
  const [selectedKey, setSelectedKey] = useState<string>('today');
  const [reading, setReading] = useState<HoroscopeReading | null>(null);
  const [chartData, setChartData] = useState<PersonalizedChartData | null>(null);
  const [aiInsight, setAiInsight] = useState<AiHoroscopeInsight | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [stats, setStats] = useState<UserStats>({
    totalReadingsCount: 0,
    aiQuestionsCount: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastCheckInDate: null,
  });
  const [vote, setVote] = useState<AccuracyVote | null>(null);

  const sign = getZodiacSignFromDob(profile.dob);
  const rising = calculateRisingSign({
    dobIso: profile.dob,
    birthTime: profile.birthTime,
    lat: profile.birthLat,
    lng: profile.birthLng,
  });
  const moonPhase = getMoonPhase();
  const activeTimeframe = TIMEFRAMES.find((t) => t.key === selectedKey) ?? TIMEFRAMES[0];

  const loadReading = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      setAiInsight(null);

      try {
        const [result, chart] = await Promise.all([
          getHoroscopeReading(
            {
              sign: sign.id,
              period: activeTimeframe.period,
              day: activeTimeframe.period === 'daily' ? 'today' : undefined,
            },
            { forceRefresh }
          ),
          getPersonalizedChartData(profile.dob, profile.birthTime).catch(() => null),
        ]);
        setReading(result);
        setChartData(chart);
        trackEvent('reading_viewed', { period: activeTimeframe.period, sign: sign.id });

        const nextStats = await recordDailyReadingCheckIn(userId);
        setStats(nextStats);

        const existingVote = await loadTodayFeedback(sign.id, activeTimeframe.period);
        setVote(existingVote);

        setAiLoading(true);
        try {
          const lifePath = getLifePathNumber(profile.dob);
          const destiny = getDestinyNumber(profile.name);
          const natalSummary = chart
            ? `Sun ${chart.natal.sun.sign}, Moon ${chart.natal.moon.sign}, Mercury ${chart.natal.mercury.sign}, Venus ${chart.natal.venus.sign}, Mars ${chart.natal.mars.sign}${
                rising ? `, Rising ${rising.sign}` : ''
              }`
            : undefined;
          const activeTransits = chart
            ? chart.activeTransits.map((t) => t.summary)
            : undefined;

          const aiData = await fetchAiHoroscope({
            sign: sign.name,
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
      } catch (err) {
        setReading(null);
        setError(err instanceof Error ? err.message : 'Unable to load horoscope.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      sign.id,
      sign.name,
      sign.element,
      sign.rulingPlanet,
      sign.quality,
      activeTimeframe.period,
      profile.dob,
      profile.birthTime,
      profile.birthPlace,
      profile.name,
      rising?.sign,
      userId,
    ]
  );

  useEffect(() => {
    loadUserStats(userId).then(setStats);
  }, [userId]);

  useEffect(() => {
    loadReading(false);
  }, [loadReading]);

  const handleVote = async (nextVote: AccuracyVote) => {
    setVote(nextVote);
    trackEvent('reading_feedback', { accurate: nextVote, sign: sign.id });
    await saveReadingFeedback({
      userId,
      sign: sign.id,
      period: activeTimeframe.period,
      accurate: nextVote,
    });
  };

  const handleQuestionAsked = async () => {
    trackEvent('ai_question_asked', { sign: sign.id });
    const next = await incrementAiQuestionCount(userId);
    setStats(next);
  };

  const handleShare = async () => {
    if (!reading) return;
    trackEvent('share_tapped', { sign: sign.id, period: activeTimeframe.period });

    const bodyText =
      aiInsight?.aiConfigured && aiInsight.vibeCheck
        ? `${aiInsight.vibeCheck}${aiInsight.pun ? `\n\n✨ ${aiInsight.pun}` : ''}`
        : reading.text;

    const shareMessage = `${sign.symbol} ${sign.name} (${activeTimeframe.label})\n\n${bodyText}\n\n— Daily Horoscope`;

    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareMessage);
        setCopiedNotice(true);
        setTimeout(() => setCopiedNotice(false), 2500);
        return;
      } catch {
        // fallback to Share API
      }
    }

    await Share.share({ message: shareMessage }).catch(() => {});
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadReading(true)}
          tintColor={COLORS.accent}
          colors={[COLORS.accent]}
        />
      }
    >
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.greetingBlock}>
            <Text style={styles.greeting}>
              {getTimeGreeting()}, {profile.name.split(' ')[0]}
            </Text>
            <Text style={styles.todayDate}>{formatDisplayDate(new Date())}</Text>
          </View>
          <SignBadge sign={sign} />
        </View>

        <View style={styles.triadRow}>
          <View style={styles.triadChip}>
            <Text style={styles.triadText}>☉ {sign.name}</Text>
          </View>
          {chartData ? (
            <View style={styles.triadChip}>
              <Text style={styles.triadText}>☾ {chartData.natal.moon.sign}</Text>
            </View>
          ) : null}
          {rising ? (
            <View style={styles.triadChip}>
              <Text style={styles.triadText}>↑ {rising.sign} Rising</Text>
            </View>
          ) : null}
          <View style={styles.triadChip}>
            <Text style={styles.triadText}>
              {moonPhase.emoji} {moonPhase.name} ({moonPhase.illuminationPct}%)
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.timeframeRow}>
        {TIMEFRAMES.map((item) => {
          const isActive = item.key === selectedKey;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={`Show ${item.label} horoscope`}
              accessibilityState={{ selected: isActive }}
              style={[styles.tabPill, isActive && styles.tabPillActive]}
              onPress={() => setSelectedKey(item.key)}
            >
              <Text style={[styles.tabPillText, isActive && styles.tabPillTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}

        {reading ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share reading"
            style={styles.shareBtn}
            onPress={handleShare}
          >
            <Ionicons name="share-outline" size={16} color={COLORS.accent} />
            <Text style={styles.shareText}>{copiedNotice ? 'Copied!' : 'Share'}</Text>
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
      />

      {reading ? (
        <RetentionBar stats={stats} vote={vote} onVote={handleVote} />
      ) : null}

      {reading ? (
        <AskStarsCard
          name={profile.name}
          dob={profile.dob}
          birthTime={profile.birthTime}
          birthPlace={profile.birthPlace}
          sign={sign}
          period={activeTimeframe.period}
          liveHoroscopeText={reading.text}
          onQuestionAsked={handleQuestionAsked}
        />
      ) : null}

      <CosmicSnapshot
        name={profile.name}
        dob={profile.dob}
        sign={sign}
        chartData={chartData}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: COLORS.bg,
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
    fontSize: 23,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  todayDate: {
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
});
