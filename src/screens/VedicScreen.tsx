import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getVedicChartInsights, VedicInsights } from '../api/vedicChartService';
import { VedicKundliCard } from '../components/VedicKundliCard';
import { UserProfile } from '../storage/profileStorage';
import { COLORS } from '../theme/colors';

interface VedicScreenProps {
  profile: UserProfile;
}

export function VedicScreen({ profile }: VedicScreenProps) {
  const [insights, setInsights] = useState<VedicInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadVedic = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const data = await getVedicChartInsights(profile.dob, profile.birthTime);
        setInsights(data);
      } catch {
        setError('Couldn’t load your Vedic chart right now. Check your connection and try again.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [profile.dob, profile.birthTime]
  );

  useEffect(() => {
    loadVedic(false);
  }, [loadVedic]);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadVedic(true)}
          tintColor={COLORS.accent}
          colors={[COLORS.accent]}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Vedic Chart & Doshas</Text>
        <Text style={styles.subtitle}>
          Sidereal (Lahiri) placements, dosha checks, and life-area guidance for {profile.name.split(' ')[0]}.
        </Text>
      </View>

      {loading && !insights ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          <Text style={styles.loadingText}>Calculating Sidereal Kundli...</Text>
        </View>
      ) : error && !insights ? (
        <View style={styles.errorCard}>
          <Ionicons name="cloud-offline-outline" size={26} color={COLORS.error} />
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading Vedic chart"
            style={styles.retryBtn}
            onPress={() => loadVedic(true)}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </Pressable>
        </View>
      ) : insights ? (
        <VedicKundliCard insights={insights} />
      ) : null}

      <Text style={styles.disclaimer}>
        For cultural reflection and personal insight only — not medical or financial advice.
      </Text>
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
    gap: 4,
  },
  title: {
    fontSize: 23,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  centerBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.35)',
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
  disclaimer: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
});
