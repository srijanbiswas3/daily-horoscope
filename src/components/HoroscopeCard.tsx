import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { HoroscopeReading } from '../api/types';
import { COLORS } from '../theme/colors';

interface HoroscopeCardProps {
  reading: HoroscopeReading | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function HoroscopeCard({ reading, loading, error, onRetry }: HoroscopeCardProps) {
  if (loading && !reading) {
    return (
      <View style={styles.card}>
        <View style={styles.loadingState}>
          <ActivityIndicator size="small" color={COLORS.accent} />
          <Text style={styles.loadingText}>Fetching live horoscope...</Text>
        </View>
      </View>
    );
  }

  if (error && !reading) {
    return (
      <View style={[styles.card, styles.errorCard]}>
        <Ionicons name="cloud-offline-outline" size={24} color={COLORS.error} />
        <Text style={styles.errorTitle}>Could not load live reading</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <Pressable style={styles.retryBtn} onPress={onRetry}>
          <Ionicons name="refresh" size={16} color={COLORS.bg} />
          <Text style={styles.retryText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  if (!reading) {
    return null;
  }

  return (
    <View style={styles.card}>
      <View style={styles.metaRow}>
        <Text style={styles.dateLabel}>{reading.dateLabel}</Text>
        <View style={styles.sourcePill}>
          <View
            style={[
              styles.dot,
              { backgroundColor: reading.fromCache ? COLORS.accent : COLORS.success },
            ]}
          />
          <Text style={styles.sourceText}>
            {reading.fromCache ? `Cached · ${reading.providerName}` : `Live · ${reading.providerName}`}
          </Text>
        </View>
      </View>

      <Text style={styles.readingText}>{reading.text}</Text>

      {loading && (
        <View style={styles.refreshingRow}>
          <ActivityIndicator size="small" color={COLORS.accent} />
          <Text style={styles.refreshingText}>Refreshing...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 18,
    gap: 14,
  },
  errorCard: {
    alignItems: 'center',
    paddingVertical: 24,
    borderColor: 'rgba(242, 109, 109, 0.35)',
    backgroundColor: COLORS.surface,
  },
  loadingState: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 28,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  dateLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sourceText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  readingText: {
    fontSize: 16,
    lineHeight: 25,
    color: COLORS.textPrimary,
  },
  refreshingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  refreshingText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  errorMessage: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  retryText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.bg,
  },
});
