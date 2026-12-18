import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LegalModal, LegalTab } from '../components/LegalModal';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';

interface WelcomeScreenProps {
  onContinueToLogin: () => void;
  onSkipToBasic: () => void;
}

interface WelcomeSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  highlights: { icon: keyof typeof Ionicons.glyphMap; text: string }[];
}

const SLIDES: WelcomeSlide[] = [
  {
    id: 'daily-insights',
    eyebrow: '01 · DAILY COSMIC BRIEFING',
    title: 'Real-Time Transits & AI Star Q&A',
    subtitle:
      'Start every morning with live Moon phases, personalized horoscope guidance, and answers tailored to your exact birth chart.',
    icon: 'sparkles',
    highlights: [
      {
        icon: 'moon-outline',
        text: 'Live lunar phase, energy window & daily cosmic snapshot',
      },
      {
        icon: 'chatbubbles-outline',
        text: 'Ask the Stars AI Q&A — start with 15 free Cosmic Tokens (3 questions)',
      },
      {
        icon: 'compass-outline',
        text: 'Explore zodiac compatibility & numerology anytime',
      },
    ],
  },
  {
    id: 'vedic-kundli',
    eyebrow: '02 · SIDEREAL VEDIC KUNDLI',
    title: 'Chandra Kundli, Doshas & Life Areas',
    subtitle:
      'Go beyond sun-sign fluff with Sidereal (Lahiri) placements, dosha alerts, and real-talk life-area insights.',
    icon: 'sunny',
    highlights: [
      {
        icon: 'grid-outline',
        text: '12-house North-Indian Chandra Kundli built from your birth details',
      },
      {
        icon: 'flash-outline',
        text: 'Instant Mangal, Kaal Sarp & Shani Sade Sati activity checks',
      },
      {
        icon: 'heart-outline',
        text: 'Love, Career, Health & Social Battery, Wealth & Plot Twists',
      },
    ],
  },
  {
    id: 'streaks-rewards',
    eyebrow: '03 · STREAKS & REWARDS',
    title: 'Keep Your Streak, Earn Tokens & Perks',
    subtitle:
      'Check in daily to build cosmic momentum, unlock bonus tokens, and save your chart securely across devices.',
    icon: 'flame',
    highlights: [
      {
        icon: 'sparkles-outline',
        text: 'Sign up free to claim 15 Cosmic Tokens as an instant welcome bonus',
      },
      {
        icon: 'gift-outline',
        text: '+1 Cosmic Token daily plus bonus tokens on streak milestones',
      },
      {
        icon: 'people-outline',
        text: 'Refer a friend and both of you get +5 Cosmic Tokens on sign-up',
      },
    ],
  },
];

export function WelcomeScreen({
  onContinueToLogin,
  onSkipToBasic,
}: WelcomeScreenProps) {
  const { theme } = useCosmicTheme();
  const { t } = useLanguage();
  const [step, setStep] = useState(0);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const slide = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  const handleNext = () => {
    if (!isLast) {
      setStep((prev) => prev + 1);
    }
  };

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBar}>
        <View
          style={[
            styles.brandPill,
            { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
          ]}
        >
          <Ionicons name="planet" size={14} color={theme.accent} />
          <Text style={[styles.brandText, { color: theme.accent }]}>COSMIC DAILY</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Explore First"
          onPress={onSkipToBasic}
          style={({ pressed }) => [styles.skipBtn, pressed && styles.pressed]}
        >
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.heroCard}>
        <View
          style={[
            styles.heroIconRing,
            { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
          ]}
        >
          <Ionicons name={slide.icon} size={36} color={theme.accent} />
        </View>

        <Text style={[styles.eyebrow, { color: theme.accent }]}>{slide.eyebrow}</Text>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.subtitle}>{slide.subtitle}</Text>

        <View style={styles.highlightsList}>
          {slide.highlights.map((item) => (
            <View key={item.text} style={styles.highlightRow}>
              <View style={[styles.highlightIcon, { backgroundColor: theme.accentSoft }]}>
                <Ionicons name={item.icon} size={16} color={theme.accent} />
              </View>
              <Text style={styles.highlightText}>{item.text}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.dotsRow}>
        {SLIDES.map((item, idx) => {
          const active = idx === step;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`Go to slide ${idx + 1}`}
              onPress={() => setStep(idx)}
              style={[
                styles.dot,
                active && [styles.dotActive, { backgroundColor: theme.accent }],
              ]}
            />
          );
        })}
      </View>

      <View style={styles.actions}>
        {isLast ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue to Sign In"
              onPress={onContinueToLogin}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: theme.accent },
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="log-in-outline" size={18} color={theme.bg} />
              <Text style={[styles.primaryBtnText, { color: theme.bg }]}>
                {t.welcome.ctaSignup}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Explore First"
              onPress={onSkipToBasic}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryBtnText}>{t.welcome.exploreFirst}</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next welcome insight"
              onPress={handleNext}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: theme.accent },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.primaryBtnText, { color: theme.bg }]}>{t.welcome.next}</Text>
              <Ionicons name="arrow-forward" size={18} color={theme.bg} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Explore First"
              onPress={onSkipToBasic}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryBtnText}>{t.welcome.exploreFirst}</Text>
            </Pressable>
          </>
        )}

        <View style={styles.legalRow}>
          <Pressable onPress={() => setLegalTab('privacy')}>
            <Text style={styles.legalLink}>Privacy Policy</Text>
          </Pressable>
          <Text style={styles.legalDot}>·</Text>
          <Pressable onPress={() => setLegalTab('terms')}>
            <Text style={styles.legalLink}>Terms</Text>
          </Pressable>
          <Text style={styles.legalDot}>·</Text>
          <Pressable onPress={() => setLegalTab('disclaimer')}>
            <Text style={styles.legalLink}>13+ & Disclaimer</Text>
          </Pressable>
        </View>
      </View>
      <LegalModal
        visible={legalTab !== null}
        initialTab={legalTab ?? 'privacy'}
        onClose={() => setLegalTab(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  legalLink: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textDecorationLine: 'underline',
  },
  legalDot: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.28)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  brandText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.accent,
    letterSpacing: 1,
  },
  skipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 24,
    padding: 22,
    gap: 12,
  },
  heroIconRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.accent,
    letterSpacing: 1,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.textPrimary,
    lineHeight: 30,
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
  },
  highlightsList: {
    marginTop: 6,
    gap: 12,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
  },
  highlightIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightText: {
    fontFamily: FONTS.bodyMedium,
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.border,
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.accent,
  },
  actions: {
    gap: 10,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    backgroundColor: COLORS.accent,
    borderRadius: 14,
  },
  primaryBtnText: {
    fontFamily: FONTS.bodyExtraBold,
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.bg,
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  pressed: {
    opacity: 0.85,
  },
});
