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
import { AppLanguage, SUPPORTED_LANGUAGES, useLanguage } from '../context/LanguageContext';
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

const SLIDES_BY_LANG: Record<AppLanguage, WelcomeSlide[]> = {
  en: [
    {
      id: 'daily-insights',
      eyebrow: '01 · DAILY COSMIC BRIEFING',
      title: 'Real-Time Transits & AI Star Q&A',
      subtitle:
        'Start every morning with live Moon phases, personalized horoscope guidance, and answers tailored to your exact birth chart.',
      icon: 'sparkles',
      highlights: [
        { icon: 'moon-outline', text: 'Live lunar phase, energy window & daily cosmic snapshot' },
        { icon: 'chatbubbles-outline', text: 'Ask the Stars AI Q&A — start with 15 free Cosmic Tokens (3 questions)' },
        { icon: 'compass-outline', text: 'Explore zodiac compatibility & Mulank numerology anytime' },
      ],
    },
    {
      id: 'vedic-kundli',
      eyebrow: '02 · SIDEREAL VEDIC KUNDLI',
      title: 'Chandra Kundli, Doshas & Life Areas',
      subtitle:
        'Go beyond sun-sign fluff with Sidereal (Lahiri) Lagna & Kundli placements, Dosha alerts, and life-area insights.',
      icon: 'sunny',
      highlights: [
        { icon: 'grid-outline', text: '12-house North-Indian Chandra Kundli built from your birth details' },
        { icon: 'flash-outline', text: 'Instant Dosha & Shani transit activity checks' },
        { icon: 'heart-outline', text: 'Love, Career, Health, Wealth & Obstacles guidance' },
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
        { icon: 'sparkles-outline', text: 'Sign up free to claim 15 Cosmic Tokens as a welcome bonus' },
        { icon: 'gift-outline', text: '+1 Cosmic Token daily plus bonus tokens on streak milestones' },
        { icon: 'people-outline', text: 'Refer a friend and both earn +5 Cosmic Tokens on sign-up' },
      ],
    },
  ],
  hi: [
    {
      id: 'daily-insights',
      eyebrow: '01 · दैनिक कॉस्मिक ब्रीफिंग',
      title: 'लाइव गोचर और सितारों से AI प्रश्नोत्तरी',
      subtitle:
        'हर सुबह चंद्र कला, व्यक्तिगत राशिफल और अपनी सटीक जन्म कुंडली के अनुसार उत्तर प्राप्त करें।',
      icon: 'sparkles',
      highlights: [
        { icon: 'moon-outline', text: 'लाइव चंद्र कला, ऊर्जा समय और दैनिक विश्लेषण' },
        { icon: 'chatbubbles-outline', text: 'Ask the Stars AI Q&A — शुरुआत में 15 मुफ़्त Cosmic Tokens (3 प्रश्न)' },
        { icon: 'compass-outline', text: 'राशि मिलान और Mulank अंक ज्योतिष कभी भी देखें' },
      ],
    },
    {
      id: 'vedic-kundli',
      eyebrow: '02 · निरयण VEDIC KUNDLI',
      title: 'Chandra Kundli, Dosha और जीवन क्षेत्र',
      subtitle:
        'निरयण (Lahiri) Lagna और Kundli, Dosha अलर्ट और प्रेम, करियर व धन के गहरे संकेतों को समझें।',
      icon: 'sunny',
      highlights: [
        { icon: 'grid-outline', text: 'आपके जन्म विवरण से बनी 12-भाव उत्तर-भारतीय Chandra Kundli' },
        { icon: 'flash-outline', text: 'तुरंत Dosha और शनि गोचर की स्थिति जांचें' },
        { icon: 'heart-outline', text: 'प्रेम, करियर, स्वास्थ्य, धन और बाधाओं पर मार्गदर्शन' },
      ],
    },
    {
      id: 'streaks-rewards',
      eyebrow: '03 · स्ट्रीक और रिवॉर्ड्स',
      title: 'स्ट्रीक बनाए रखें और Tokens कमाएं',
      subtitle:
        'दैनिक चेक-इन से Cosmic Tokens जीतें और सभी डिवाइस पर अपनी कुंडली सुरक्षित रखें।',
      icon: 'flame',
      highlights: [
        { icon: 'sparkles-outline', text: 'मुफ़्त साइन अप करें और स्वागत बोनस के 15 Cosmic Tokens पाएं' },
        { icon: 'gift-outline', text: 'रोज़ +1 Cosmic Token और स्ट्रीक माइलस्टोन पर बोनस' },
        { icon: 'people-outline', text: 'दोस्त को आमंत्रित करें — दोनों को +5 Cosmic Tokens मिलेंगे' },
      ],
    },
  ],
  es: [
    {
      id: 'daily-insights',
      eyebrow: '01 · RESUMEN CÓSMICO DIARIO',
      title: 'Tránsitos en Vivo y Preguntas AI',
      subtitle:
        'Empieza cada mañana con fases lunares reales, horóscopo personalizado y respuestas basadas en tu carta natal.',
      icon: 'sparkles',
      highlights: [
        { icon: 'moon-outline', text: 'Fase lunar en vivo y lectura cósmica diaria' },
        { icon: 'chatbubbles-outline', text: 'Ask the Stars AI — empieza con 15 Cosmic Tokens gratis (3 preguntas)' },
        { icon: 'compass-outline', text: 'Explora compatibilidad del zodiaco y numerología Mulank' },
      ],
    },
    {
      id: 'vedic-kundli',
      eyebrow: '02 · VEDIC KUNDLI SIDERAL',
      title: 'Chandra Kundli, Doshas y Áreas de Vida',
      subtitle:
        'Ve más allá del signo solar con Lagna Sideral (Lahiri), alertas de Dosha y consejos prácticos.',
      icon: 'sunny',
      highlights: [
        { icon: 'grid-outline', text: 'Chandra Kundli de 12 casas creada con tus datos de nacimiento' },
        { icon: 'flash-outline', text: 'Revisión instantánea de Dosha y tránsitos de Saturno' },
        { icon: 'heart-outline', text: 'Amor, Carrera, Salud, Dinero y Obstáculos' },
      ],
    },
    {
      id: 'streaks-rewards',
      eyebrow: '03 · RACHAS Y RECOMPENSAS',
      title: 'Mantén tu Racha y Gana Tokens',
      subtitle:
        'Regístrate gratis, gana tokens diarios y sincroniza tu carta natal entre dispositivos.',
      icon: 'flame',
      highlights: [
        { icon: 'sparkles-outline', text: 'Regístrate gratis y recibe 15 Cosmic Tokens de bienvenida' },
        { icon: 'gift-outline', text: '+1 Cosmic Token diario y bonos por racha' },
        { icon: 'people-outline', text: 'Invita a un amigo y ambos ganan +5 Cosmic Tokens' },
      ],
    },
  ],
  fr: [
    {
      id: 'daily-insights',
      eyebrow: '01 · BRIEFING COSMIQUE QUOTIDIEN',
      title: 'Transits en Direct & Questions AI',
      subtitle:
        'Commencez chaque matin avec les phases lunaires réelles et des réponses adaptées à votre thème natal.',
      icon: 'sparkles',
      highlights: [
        { icon: 'moon-outline', text: 'Phase lunaire en direct et météo cosmique du jour' },
        { icon: 'chatbubbles-outline', text: 'Ask the Stars AI — démarrez avec 15 Cosmic Tokens gratuits (3 questions)' },
        { icon: 'compass-outline', text: 'Compatibilité du zodiaque et numérologie Mulank' },
      ],
    },
    {
      id: 'vedic-kundli',
      eyebrow: '02 · VEDIC KUNDLI SIDÉRAL',
      title: 'Chandra Kundli, Doshas & Domaines de Vie',
      subtitle:
        'Allez plus loin avec le Lagna Sidéral (Lahiri), les vérifications Dosha et nos conseils détaillés.',
      icon: 'sunny',
      highlights: [
        { icon: 'grid-outline', text: 'Chandra Kundli à 12 maisons générée selon votre naissance' },
        { icon: 'flash-outline', text: 'Analyse instantanée des Doshas et transits de Saturne' },
        { icon: 'heart-outline', text: 'Amour, Carrière, Santé, Finances & Imprévus' },
      ],
    },
    {
      id: 'streaks-rewards',
      eyebrow: '03 · SÉRIES & RÉCOMPENSES',
      title: 'Gardez Votre Série & Gagnez des Tokens',
      subtitle:
        'Connectez-vous chaque jour pour cumuler des tokens et sauvegarder votre thème.',
      icon: 'flame',
      highlights: [
        { icon: 'sparkles-outline', text: 'Inscrivez-vous gratuitement : 15 Cosmic Tokens offerts' },
        { icon: 'gift-outline', text: '+1 Cosmic Token par jour et bonus de série' },
        { icon: 'people-outline', text: 'Parrainez un ami et gagnez +5 Cosmic Tokens chacun' },
      ],
    },
  ],
};

export function WelcomeScreen({
  onContinueToLogin,
  onSkipToBasic,
}: WelcomeScreenProps) {
  const { theme } = useCosmicTheme();
  const { language, setLanguage, t } = useLanguage();
  const [step, setStep] = useState(0);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const slides = SLIDES_BY_LANG[language] ?? SLIDES_BY_LANG.en;
  const slide = slides[step] ?? slides[0];
  const isLast = step === slides.length - 1;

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
          <Text style={styles.skipText}>{t.welcome.exploreFirst}</Text>
        </Pressable>
      </View>

      <View style={styles.langRow}>
        {SUPPORTED_LANGUAGES.map((item) => {
          const active = language === item.code;
          return (
            <Pressable
              key={item.code}
              accessibilityRole="button"
              accessibilityLabel={`Choose language ${item.englishName}`}
              accessibilityState={{ selected: active }}
              onPress={() => setLanguage(item.code)}
              style={[
                styles.langPill,
                active && { backgroundColor: theme.accent, borderColor: theme.accent },
              ]}
            >
              <Text
                style={[
                  styles.langPillText,
                  active && { color: theme.bg, fontWeight: '800' },
                ]}
              >
                {item.nativeLabel}
              </Text>
            </Pressable>
          );
        })}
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
        {slides.map((item, idx) => {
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
            <Text style={styles.legalLink}>{t.profile.privacyPolicy}</Text>
          </Pressable>
          <Text style={styles.legalDot}>·</Text>
          <Pressable onPress={() => setLegalTab('terms')}>
            <Text style={styles.legalLink}>{t.profile.terms}</Text>
          </Pressable>
          <Text style={styles.legalDot}>·</Text>
          <Pressable onPress={() => setLegalTab('disclaimer')}>
            <Text style={styles.legalLink}>{t.profile.disclaimer}</Text>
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
    gap: 16,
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
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  brandText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  skipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  langRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  langPill: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  langPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 24,
    padding: 22,
    gap: 14,
    alignItems: 'center',
  },
  heroIconRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    textAlign: 'center',
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 23,
    lineHeight: 30,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  highlightsList: {
    width: '100%',
    gap: 10,
    marginTop: 6,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(13, 10, 32, 0.55)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  highlightIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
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
  },
  actions: {
    gap: 10,
  },
  primaryBtn: {
    minHeight: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pressed: {
    opacity: 0.85,
  },
});
