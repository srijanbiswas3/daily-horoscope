import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getHoroscopeReading } from '../api/horoscopeService';
import { HoroscopeDayOffset, HoroscopePeriod, HoroscopeReading } from '../api/types';
import { CosmicSnapshot } from '../components/CosmicSnapshot';
import { HoroscopeCard } from '../components/HoroscopeCard';
import { SignBadge } from '../components/SignBadge';
import { UserProfile } from '../storage/profileStorage';
import { COLORS } from '../theme/colors';
import { formatDisplayDate, getTimeGreeting } from '../utils/date';
import { getZodiacSignFromDob } from '../utils/zodiac';

interface TodayScreenProps {
  profile: UserProfile;
}

interface TimeframeOption {
  key: string;
  label: string;
  period: HoroscopePeriod;
  day?: HoroscopeDayOffset;
}

const TIMEFRAMES: readonly TimeframeOption[] = [
  { key: 'today', label: 'Today', period: 'daily', day: 'today' },
  { key: 'weekly', label: 'Weekly', period: 'weekly' },
  { key: 'monthly', label: 'Monthly', period: 'monthly' },
];

export function TodayScreen({ profile }: TodayScreenProps) {
  const [selectedKey, setSelectedKey] = useState<string>('today');
  const [reading, setReading] = useState<HoroscopeReading | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const sign = getZodiacSignFromDob(profile.dob);
  const activeTimeframe = TIMEFRAMES.find((t) => t.key === selectedKey) ?? TIMEFRAMES[0];

  const loadReading = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const result = await getHoroscopeReading(
          {
            sign: sign.id,
            period: activeTimeframe.period,
            day: activeTimeframe.day,
          },
          { forceRefresh }
        );
        setReading(result);
      } catch (err) {
        setReading(null);
        setError(err instanceof Error ? err.message : 'Unable to load horoscope.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [sign.id, activeTimeframe.period, activeTimeframe.day]
  );

  useEffect(() => {
    loadReading(false);
  }, [loadReading]);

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
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.timeframeRow}
      >
        {TIMEFRAMES.map((item) => {
          const isActive = item.key === selectedKey;
          return (
            <Pressable
              key={item.key}
              style={[styles.tabPill, isActive && styles.tabPillActive]}
              onPress={() => setSelectedKey(item.key)}
            >
              <Text style={[styles.tabPillText, isActive && styles.tabPillTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <HoroscopeCard
        reading={reading}
        loading={loading}
        error={error}
        onRetry={() => loadReading(true)}
      />

      <CosmicSnapshot name={profile.name} dob={profile.dob} sign={sign} />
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
    paddingBottom: 32,
    gap: 18,
  },
  header: {
    gap: 6,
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
  timeframeRow: {
    gap: 8,
    paddingVertical: 2,
  },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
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
});
