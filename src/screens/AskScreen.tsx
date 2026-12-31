import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AllSignsSection } from '../components/AllSignsSection';
import { AskStarsCard } from '../components/AskStarsCard';
import { SignBadge } from '../components/SignBadge';
import { useAstrologySystem } from '../context/AstrologyContext';
import { useLanguage } from '../context/LanguageContext';
import { TourTarget, useTour } from '../context/TourContext';
import { trackEvent } from '../services/analyticsService';
import {
  incrementAiQuestionCount,
  loadUserStats,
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
  const { registerScrollView, reportScrollOffset } = useTour();
  const labels = getAstrologyLabels(language);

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
          timezone: profile.birthTimezone,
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
    loadUserStats(userId).catch(() => {});
  }, [profile, userId]);

  const handleQuestionAsked = async () => {
    if (sign) {
      trackEvent('ai_question_asked', { sign: sign.id });
    }
    await incrementAiQuestionCount(userId);
    onQuestionAsked?.();
  };

  return (
    <ScrollView
      ref={(node) => registerScrollView('ask', node)}
      onScroll={(e) => reportScrollOffset('ask', e.nativeEvent.contentOffset.y)}
      scrollEventThrottle={16}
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
        <View style={styles.previewWrap}>
          {/* Real Ask the Stars interaction shown in preview — locked until birth details are added */}
          <TourTarget id="ask_stars">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add birth details to unlock Ask the Stars"
            onPress={onRequestPersonalize}
            style={styles.previewCardTouch}
          >
            <View pointerEvents="none" style={styles.previewDimmed}>
              <AskStarsCard
                name=""
                dob="1998-05-15"
                sign={getZodiacSignById('taurus')!}
                period="daily"
                liveHoroscopeText=""
                userId={null}
                isLoggedIn={false}
                tokensBalance={tokensBalance}
                onSpendToken={async () => false}
                onOpenBuyTokens={onRequestPersonalize}
                onQuestionAsked={() => {}}
              />
            </View>
          </Pressable>
          </TourTarget>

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
                  Add birth details to ask the stars
                </Text>
                <Text style={[styles.lockSub, { color: ink.secondary }]}>
                  Questions are answered using your real birth chart — enter your DOB to activate.
                </Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.today.guestCta}
              style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
              onPress={onRequestPersonalize}
            >
              <Text style={[styles.primaryBtnText, { color: ink.btnInk }]}>
                {t.today.guestCta}
              </Text>
            </Pressable>
            {!userId && onRequestAuth ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.profile.signIn}
                style={[styles.secondaryBtn, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}
                onPress={onRequestAuth}
              >
                <Text style={[styles.secondaryBtnText, { color: ink.primary }]}>{t.profile.signIn}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : (
        <>
        <TourTarget id="ask_stars">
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
        </TourTarget>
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
    paddingBottom: 104,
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
  previewWrap: {
    gap: 12,
  },
  previewCardTouch: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  previewDimmed: {
    opacity: 0.72,
  },
  lockBanner: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 10,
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
  guestCard: {
    backgroundColor: COLORS.surface,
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
