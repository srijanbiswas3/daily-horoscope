import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AllSignsSection } from '../components/AllSignsSection';
import { AskStarsCard } from '../components/AskStarsCard';
import { RetentionBar } from '../components/RetentionBar';
import { SignBadge } from '../components/SignBadge';
import { useAstrologySystem } from '../context/AstrologyContext';
import { useLanguage } from '../context/LanguageContext';
import { trackEvent } from '../services/analyticsService';
import {
  AccuracyVote,
  incrementAiQuestionCount,
  loadTodayFeedback,
  loadUserStats,
  saveReadingFeedback,
  UserStats,
} from '../services/retentionService';
import { UserProfile } from '../storage/profileStorage';
import { COLORS, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { getAstrologyLabels } from '../utils/astrologyI18n';
import { calculateMoonSign, calculateRisingSign, calculateSunSign } from '../utils/astronomy';
import { getZodiacSignById, getZodiacSignFromDob, ZodiacSignId } from '../utils/zodiac';

interface AskScreenProps {
  profile: UserProfile | null;
  userId?: string | null;
  tokensBalance: number;
  liveHoroscopeText?: string;
  onSpendToken: () => Promise<boolean>;
  onOpenBuyTokens: () => void;
  onRequestPersonalize: () => void;
  onRequestAuth?: () => void;
  onQuestionAsked?: () => void;
}

export function AskScreen({
  profile,
  userId,
  tokensBalance,
  liveHoroscopeText = '',
  onSpendToken,
  onOpenBuyTokens,
  onRequestPersonalize,
  onRequestAuth,
  onQuestionAsked,
}: AskScreenProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { system } = useAstrologySystem();
  const { language, t } = useLanguage();
  const labels = getAstrologyLabels(language);
  const [stats, setStats] = useState<UserStats>({
    totalReadingsCount: 0,
    aiQuestionsCount: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastCheckInDate: null,
  });
  const [vote, setVote] = useState<AccuracyVote | null>(null);

  const sign = useMemo(() => {
    if (!profile) return null;
    const westernSign = getZodiacSignFromDob(profile.dob);
    const hasBirthTime = Boolean(profile.birthTime?.trim());
    const fallbackSun = calculateSunSign({
      dobIso: profile.dob,
      birthTime: profile.birthTime,
      system,
    });
    const fallbackMoon = calculateMoonSign({
      dobIso: profile.dob,
      birthTime: profile.birthTime,
      system,
    });
    const rising = hasBirthTime
      ? calculateRisingSign({
          dobIso: profile.dob,
          birthTime: profile.birthTime,
          lat: profile.birthLat,
          lng: profile.birthLng,
          system,
        })
      : null;

    const resolvedName =
      system === 'vedic'
        ? (hasBirthTime ? rising?.sign : null) ?? fallbackMoon?.sign ?? fallbackSun?.sign ?? westernSign.name
        : westernSign.name;

    return getZodiacSignById(resolvedName.toLowerCase() as ZodiacSignId) ?? westernSign;
  }, [profile, system]);

  useEffect(() => {
    if (!profile) return;
    loadUserStats(userId).then(setStats).catch(() => {});
  }, [profile, userId]);

  useEffect(() => {
    if (!sign) return;
    loadTodayFeedback(sign.id, 'daily').then(setVote).catch(() => {});
  }, [sign?.id]);

  const handleQuestionAsked = async () => {
    if (sign) {
      trackEvent('ai_question_asked', { sign: sign.id });
    }
    const next = await incrementAiQuestionCount(userId);
    setStats(next);
    onQuestionAsked?.();
  };

  const handleVote = async (nextVote: AccuracyVote) => {
    if (!sign) return;
    setVote(nextVote);
    trackEvent('reading_feedback', {
      accurate: nextVote,
      sign: sign.id,
      source: 'ask_tab',
    });
    await saveReadingFeedback({
      userId,
      sign: sign.id,
      period: 'daily',
      accurate: nextVote,
    });
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: ink.primary }]}>{t.askStars.title}</Text>
            <Text style={[styles.subtitle, { color: ink.secondary }]}>{t.askStars.subtitle}</Text>
          </View>
          {sign ? <SignBadge sign={sign} compact /> : null}
        </View>
        {profile && sign ? (
          <View style={styles.metaRow}>
            <View
              style={[
                styles.metaChip,
                { borderColor: theme.accentBorder, backgroundColor: theme.accentSoft },
              ]}
            >
              <Ionicons name="sparkles-outline" size={12} color={theme.accent} />
              <Text style={[styles.metaChipText, { color: theme.accent }]}>
                {system === 'vedic' ? labels.systemVedic : labels.systemWestern} · {sign.name}
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      {!profile || !sign ? (
        <View style={styles.guestCard}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
            ]}
          >
            <Ionicons name="chatbubbles-outline" size={28} color={theme.accent} />
          </View>
          <Text style={styles.guestTitle}>{t.today.guestTitle}</Text>
          <Text style={styles.guestBody}>{t.today.guestBody}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.today.guestCta}
            style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
            onPress={onRequestPersonalize}
          >
            <Text style={[styles.primaryBtnText, { color: theme.isLight ? '#FFFFFF' : theme.bg }]}>
              {t.today.guestCta}
            </Text>
          </Pressable>
          {!userId && onRequestAuth ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.profile.signIn}
              style={styles.secondaryBtn}
              onPress={onRequestAuth}
            >
              <Text style={styles.secondaryBtnText}>{t.profile.signIn}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <>
          <AskStarsCard
            name={profile.name}
            dob={profile.dob}
            birthTime={profile.birthTime}
            birthPlace={profile.birthPlace}
            sign={sign}
            period="daily"
            liveHoroscopeText={liveHoroscopeText}
            userId={userId}
            isLoggedIn={Boolean(userId)}
            tokensBalance={tokensBalance}
            onSpendToken={onSpendToken}
            onOpenBuyTokens={onOpenBuyTokens}
            onRequestAuth={onRequestAuth}
            onQuestionAsked={handleQuestionAsked}
          />
          <RetentionBar stats={stats} vote={vote} onVote={handleVote} showStats={false} />
        </>
      )}

      <AllSignsSection />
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
    gap: 8,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: 0.3,
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  metaChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  guestCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: {
    fontFamily: FONTS.display,
    fontSize: 18,
    fontWeight: '700',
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
  primaryBtn: {
    width: '100%',
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    width: '100%',
    minHeight: 46,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
});
