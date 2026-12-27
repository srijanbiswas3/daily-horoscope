import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { AccuracyVote, UserStats } from '../services/retentionService';
import { COLORS, getThemeInk } from '../theme/colors';
import { useCosmicTheme } from '../theme/ThemeContext';

interface RetentionBarProps {
  stats: UserStats;
  vote?: AccuracyVote | null;
  onVote?: (vote: AccuracyVote) => void;
  showStats?: boolean;
  showFeedback?: boolean;
}

const VOTE_OPTIONS: readonly { key: AccuracyVote; label: string }[] = [
  { key: 'yes', label: 'Spot on' },
  { key: 'kinda', label: 'Kinda' },
  { key: 'nope', label: 'Off today' },
];

export function RetentionBar({
  stats,
  vote = null,
  onVote,
  showStats = true,
  showFeedback = true,
}: RetentionBarProps) {
  const { t } = useLanguage();
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  return (
    <View style={styles.container}>
      {showStats ? (
        <View style={styles.statsRow}>
          <View style={[styles.statPill, { backgroundColor: ink.surface, borderColor: ink.border }]}>
            <Text style={[styles.statNumber, { color: theme.accent }]}>🔥 {stats.currentStreak}d</Text>
            <Text style={[styles.statLabel, { color: ink.muted }]}>{t.retention.streak}</Text>
          </View>
          <View style={[styles.statPill, { backgroundColor: ink.surface, borderColor: ink.border }]}>
            <Text style={[styles.statNumber, { color: theme.accent }]}>{stats.totalReadingsCount}</Text>
            <Text style={[styles.statLabel, { color: ink.muted }]}>{t.retention.readings}</Text>
          </View>
          <View style={[styles.statPill, { backgroundColor: ink.surface, borderColor: ink.border }]}>
            <Text style={[styles.statNumber, { color: theme.accent }]}>{stats.aiQuestionsCount}</Text>
            <Text style={[styles.statLabel, { color: ink.muted }]}>{t.retention.questions}</Text>
          </View>
        </View>
      ) : null}

      {showFeedback && onVote ? (
        <View style={[styles.feedbackCard, { backgroundColor: ink.surface, borderColor: ink.border }]}>
          <Text style={[styles.feedbackPrompt, { color: ink.secondary }]}>{t.card.feedbackPrompt}</Text>
          <View style={styles.voteRow}>
            {VOTE_OPTIONS.map((opt) => {
              const active = vote === opt.key;
              const localizedLabel =
                opt.key === 'yes'
                  ? t.card.voteYes
                  : opt.key === 'kinda'
                  ? t.card.voteKinda
                  : t.card.voteNope;
              return (
                <Pressable
                  key={opt.key}
                  accessibilityRole="button"
                  accessibilityLabel={`Rate reading as ${localizedLabel}`}
                  style={[
                    styles.voteBtn,
                    { backgroundColor: ink.surfaceAlt, borderColor: ink.border },
                    active && { backgroundColor: theme.accentSoft, borderColor: theme.accent },
                  ]}
                  onPress={() => onVote(opt.key)}
                >
                  <Text style={[styles.voteText, { color: ink.secondary }, active && { color: theme.accent }]}>
                    {localizedLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statPill: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 2,
  },
  statNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.accent,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  feedbackCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  feedbackPrompt: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  voteRow: {
    flexDirection: 'row',
    gap: 8,
  },
  voteBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  voteBtnActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  voteText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  voteTextActive: {
    color: COLORS.accent,
  },
});
