import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandLogo } from '../components/BrandLogo';
import { LegalModal, LegalTab } from '../components/LegalModal';
import { CosmicPressable } from '../components/MotionPrimitives';
import { AppLanguage, SUPPORTED_LANGUAGES, useLanguage } from '../context/LanguageContext';
import { CosmicTheme, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';

interface WelcomeScreenProps {
  onContinueToLogin: () => void;
  onSkipToBasic: () => void;
  onStartTour?: () => void;
}

const TAGLINE: Record<AppLanguage, string> = {
  en: 'Your daily stars, charts & clarity.',
  hi: 'आपका दैनिक राशिफल, कुंडली और मार्गदर्शन।',
  bn: 'আপনার দৈনিক রাশিফল, কুষ্ঠি ও দিশা।',
  mr: 'तुमचे दैनिक राशिभविष्य, कुंडली आणि दिशा.',
  ta: 'உங்கள் தினசரி ராசிபலன், ஜாதகம் மற்றும் தெளிவு.',
  gu: 'તમારું દૈનિક રાશિફળ, કુંડળી અને માર્ગદર્શન.',
};

const GET_STARTED: Record<AppLanguage, string> = {
  en: 'Get Started',
  hi: 'शुरू करें',
  bn: 'শুরু করুন',
  mr: 'सुरू करा',
  ta: 'தொடங்கவும்',
  gu: 'શરૂ કરો',
};

const SIGN_IN_LABEL: Record<AppLanguage, string> = {
  en: 'Sign In',
  hi: 'साइन इन',
  bn: 'সাইন ইন',
  mr: 'साइन इन',
  ta: 'உள்நுழைக',
  gu: 'સાઇન ઇન',
};

export function WelcomeScreen({
  onContinueToLogin,
  onSkipToBasic,
  onStartTour,
}: WelcomeScreenProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { language, setLanguage } = useLanguage();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  return (
    <View style={styles.root}>
      <View style={styles.heroWrap}>
        <View
          style={[
            styles.logoHalo,
            { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
          ]}
        >
          <BrandLogo size={88} />
        </View>

        <Text style={styles.brandTitle}>AstroDrop</Text>
        <Text style={styles.tagline}>{TAGLINE[language] ?? TAGLINE.en}</Text>

        <View style={styles.langRow}>
          {SUPPORTED_LANGUAGES.map((item) => {
            const active = language === item.code;
            return (
              <CosmicPressable
                key={item.code}
                accessibilityRole="button"
                accessibilityLabel={`Choose language ${item.englishName}`}
                accessibilityState={{ selected: active }}
                activeScale={0.92}
                onPress={() => setLanguage(item.code)}
                style={[
                  styles.langPill,
                  active && { backgroundColor: theme.accent, borderColor: theme.accent },
                ]}
              >
                <Text
                  style={[
                    styles.langPillText,
                    active && { color: ink.btnInk, fontWeight: '800' },
                  ]}
                >
                  {item.nativeLabel}
                </Text>
              </CosmicPressable>
            );
          })}
        </View>
      </View>

      <View style={styles.actionsWrap}>
        <CosmicPressable
          accessibilityRole="button"
          accessibilityLabel="Get started with AstroDrop"
          activeScale={0.96}
          style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
          onPress={() => {
            if (onStartTour) {
              onStartTour();
            } else {
              onSkipToBasic();
            }
          }}
        >
          <Text style={[styles.primaryBtnText, { color: ink.btnInk }]}>
            {GET_STARTED[language] ?? GET_STARTED.en}
          </Text>
          <Ionicons name="arrow-forward" size={18} color={ink.btnInk} />
        </CosmicPressable>

        <CosmicPressable
          accessibilityRole="button"
          accessibilityLabel="Sign in to existing account"
          activeScale={0.96}
          style={styles.secondaryBtn}
          onPress={onContinueToLogin}
        >
          <Text style={styles.secondaryBtnText}>
            {SIGN_IN_LABEL[language] ?? SIGN_IN_LABEL.en}
          </Text>
        </CosmicPressable>

        <View style={styles.legalRow}>
          <Text style={styles.metaText}>Vedic & Western · 6 Languages</Text>
          <View style={styles.legalLinks}>
            <Pressable hitSlop={6} onPress={() => setLegalTab('terms')}>
              <Text style={styles.legalLink}>Terms</Text>
            </Pressable>
            <Text style={styles.legalDot}>·</Text>
            <Pressable hitSlop={6} onPress={() => setLegalTab('privacy')}>
              <Text style={styles.legalLink}>Privacy</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <LegalModal
        visible={legalTab !== null}
        initialTab={legalTab ?? 'terms'}
        onClose={() => setLegalTab(null)}
      />
    </View>
  );
}

function createStyles(theme: CosmicTheme) {
  const ink = getThemeInk(theme);
  return StyleSheet.create({
    root: {
      flex: 1,
      justifyContent: 'space-between',
      paddingHorizontal: 26,
      paddingTop: 64,
      paddingBottom: 34,
    },
    heroWrap: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 14,
    },
    logoHalo: {
      width: 112,
      height: 112,
      borderRadius: 56,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    brandTitle: {
      fontFamily: FONTS.display,
      fontSize: 34,
      lineHeight: 40,
      color: ink.primary,
      letterSpacing: -0.4,
      textAlign: 'center',
    },
    tagline: {
      fontFamily: FONTS.bodyMedium,
      fontSize: 15.5,
      lineHeight: 22,
      color: ink.secondary,
      textAlign: 'center',
      maxWidth: 300,
    },
    langRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: 7,
      marginTop: 10,
      maxWidth: 360,
    },
    langPill: {
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: ink.chipBg,
      borderWidth: 1,
      borderColor: ink.chipBorder,
    },
    langPillText: {
      fontFamily: FONTS.bodySemiBold,
      fontSize: 12,
      color: ink.secondary,
    },
    actionsWrap: {
      gap: 10,
      width: '100%',
    },
    primaryBtn: {
      minHeight: 52,
      borderRadius: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    primaryBtnText: {
      fontFamily: FONTS.bodyBold,
      fontSize: 16,
    },
    secondaryBtn: {
      minHeight: 48,
      borderRadius: 16,
      backgroundColor: ink.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryBtnText: {
      fontFamily: FONTS.bodyBold,
      fontSize: 15,
      color: ink.primary,
    },
    legalRow: {
      alignItems: 'center',
      gap: 4,
      marginTop: 6,
    },
    metaText: {
      fontFamily: FONTS.body,
      fontSize: 11.5,
      color: ink.muted,
    },
    legalLinks: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    legalLink: {
      fontFamily: FONTS.bodyMedium,
      fontSize: 11.5,
      color: ink.muted,
      textDecorationLine: 'underline',
    },
    legalDot: {
      fontSize: 11.5,
      color: ink.muted,
    },
  });
}
