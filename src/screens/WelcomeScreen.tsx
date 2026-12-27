import { Ionicons } from '@expo/vector-icons';
import React, { useState, useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BrandLogo } from '../components/BrandLogo';
import { LegalModal, LegalTab } from '../components/LegalModal';
import { AppLanguage, SUPPORTED_LANGUAGES, useLanguage } from '../context/LanguageContext';
import { COLORS, CosmicTheme, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';

interface WelcomeScreenProps {
  onContinueToLogin: () => void;
  onSkipToBasic: () => void;
  onStartTour?: () => void;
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
  bn: [
    {
      id: 'daily-insights',
      eyebrow: '01 · দৈনিক কসমিক ব্রিফিং',
      title: 'লাইভ গোচর ও তারাদের AI প্রশ্নোত্তর',
      subtitle: 'প্রতিদিন সকালে চন্দ্রকলা, ব্যক্তিগত রাশিফল ও আপনার কুষ্ঠি অনুযায়ী উত্তর পান।',
      icon: 'sparkles',
      highlights: [
        { icon: 'moon-outline', text: 'লাইভ চন্দ্রকলা ও দৈনিক বিশ্লেষণ' },
        { icon: 'chatbubbles-outline', text: 'Ask the Stars AI — শুরুতে 15 ফ্রি Cosmic Tokens (3টি প্রশ্ন)' },
        { icon: 'compass-outline', text: 'রাশি মিলন ও Mulank সংখ্যাতত্ত্ব' },
      ],
    },
    {
      id: 'vedic-kundli',
      eyebrow: '02 · নিরয়ণ VEDIC KUNDLI',
      title: 'Chandra Kundli, Dosha ও জীবন ক্ষেত্র',
      subtitle: 'নিরয়ণ (Lahiri) Lagna, Dosha সতর্কতা এবং প্রেম, ক্যারিয়ার ও অর্থের দিশা জানুন।',
      icon: 'sunny',
      highlights: [
        { icon: 'grid-outline', text: 'জন্মতথ্য থেকে তৈরি ১২-ভাব Chandra Kundli' },
        { icon: 'flash-outline', text: 'তাত্ক্ষণিক Dosha ও শনি গোচর পরীক্ষা' },
        { icon: 'heart-outline', text: 'প্রেম, ক্যারিয়ার, স্বাস্থ্য, অর্থ ও বাধা' },
      ],
    },
    {
      id: 'streaks-rewards',
      eyebrow: '03 · স্ট্রিক ও পুরস্কার',
      title: 'স্ট্রিক বজায় রেখে Tokens জিতুন',
      subtitle: 'প্রতিদিন চেক-ইন করে Cosmic Tokens জিতুন এবং সব ডিভাইসে কুষ্ঠি সেভ রাখুন।',
      icon: 'flame',
      highlights: [
        { icon: 'sparkles-outline', text: 'ফ্রি সাইন আপ করে 15 Cosmic Tokens বোনাস পান' },
        { icon: 'gift-outline', text: 'প্রতিদিন +1 Cosmic Token ও স্ট্রিক বোনাস' },
        { icon: 'people-outline', text: 'বন্ধুকে আমন্ত্রণ করুন — দুজনেই +5 Cosmic Tokens পাবেন' },
      ],
    },
  ],
  mr: [
    {
      id: 'daily-insights',
      eyebrow: '01 · दैनिक कॉस्मिक सारांश',
      title: 'लाइव्ह गोचर आणि AI प्रश्नोत्तरे',
      subtitle: 'दररोज सकाळी चंद्रकला, वैयक्तिक राशिभविष्य आणि कुंडलीनुसार अचूक उत्तरे मिळवा.',
      icon: 'sparkles',
      highlights: [
        { icon: 'moon-outline', text: 'लाइव्ह चंद्रकला आणि दैनिक विश्लेषण' },
        { icon: 'chatbubbles-outline', text: 'Ask the Stars AI — सुरुवातीला 15 मोफत Cosmic Tokens (3 प्रश्न)' },
        { icon: 'compass-outline', text: 'राशी जुळवणी आणि Mulank अंकशास्त्र' },
      ],
    },
    {
      id: 'vedic-kundli',
      eyebrow: '02 · निरयण VEDIC KUNDLI',
      title: 'Chandra Kundli, Dosha आणि जीवन क्षेत्रे',
      subtitle: 'निरयण (Lahiri) Lagna, Dosha अलर्ट आणि प्रेम, करिअर व संपत्तीचे मार्गदर्शन.',
      icon: 'sunny',
      highlights: [
        { icon: 'grid-outline', text: 'तुमच्या जन्मतपशिलातून बनवलेली १२-भाव Chandra Kundli' },
        { icon: 'flash-outline', text: 'त्वरित Dosha आणि शनि गोचर तपासणी' },
        { icon: 'heart-outline', text: 'प्रेम, करिअर, आरोग्य, पैसा आणि अडथळे' },
      ],
    },
    {
      id: 'streaks-rewards',
      eyebrow: '03 · स्ट्रीक आणि बक्षिसे',
      title: 'स्ट्रीक टिकवा आणि Tokens मिळवा',
      subtitle: 'दैनिक चेक-इनने Cosmic Tokens मिळवा आणि सर्व डिव्हाइसवर कुंडली सिंक ठेवा.',
      icon: 'flame',
      highlights: [
        { icon: 'sparkles-outline', text: 'मोफत साइन अप करा आणि 15 Cosmic Tokens मिळवा' },
        { icon: 'gift-outline', text: 'दररोज +1 Cosmic Token आणि स्ट्रीक बोनस' },
        { icon: 'people-outline', text: 'मित्राला आमंत्रित करा — दोघांनाही +5 Cosmic Tokens' },
      ],
    },
  ],
  ta: [
    {
      id: 'daily-insights',
      eyebrow: '01 · தினசரி காஸ்மிக் சுருக்கம்',
      title: 'நேரடி பெயர்ச்சி & AI கேள்வி-பதில்',
      subtitle: 'தினமும் காலை சந்திர கலை, தனிப்பயன் ராசிபலன் மற்றும் ஜாதக அடிப்படையில் பதில்களைப் பெறுங்கள்.',
      icon: 'sparkles',
      highlights: [
        { icon: 'moon-outline', text: 'நேரடி சந்திர கலை & தினசரி பலன்' },
        { icon: 'chatbubbles-outline', text: 'Ask the Stars AI — 15 இலவச Cosmic Tokens உடன் தொடங்குங்கள்' },
        { icon: 'compass-outline', text: 'ராசி பொருத்தம் & Mulank எண் கணிதம்' },
      ],
    },
    {
      id: 'vedic-kundli',
      eyebrow: '02 · நிரயன VEDIC KUNDLI',
      title: 'Chandra Kundli, Dosha & வாழ்க்கை பகுதிகள்',
      subtitle: 'Lahiri Lagna, Dosha எச்சரிக்கைகள் மற்றும் காதல், தொழில் & செல்வ வழிகாட்டுதல்.',
      icon: 'sunny',
      highlights: [
        { icon: 'grid-outline', text: 'உங்கள் பிறப்பு விவரத்திலிருந்து 12-பாவ Chandra Kundli' },
        { icon: 'flash-outline', text: 'உடனடி Dosha & சனி பெயர்ச்சி ஆய்வு' },
        { icon: 'heart-outline', text: 'காதல், தொழில், நலம், செல்வம் & தடைகள்' },
      ],
    },
    {
      id: 'streaks-rewards',
      eyebrow: '03 · தொடர் & பரிசுகள்',
      title: 'தொடரைக் காத்து Tokens வெல்லுங்கள்',
      subtitle: 'தினசரி வருகையால் Cosmic Tokens பெற்று அனைத்து சாதனங்களிலும் ஜாதகத்தைச் சேமியுங்கள்.',
      icon: 'flame',
      highlights: [
        { icon: 'sparkles-outline', text: 'இலவசமாக இணைந்து 15 Cosmic Tokens பெறுக' },
        { icon: 'gift-outline', text: 'தினமும் +1 Cosmic Token & தொடர் போனஸ்' },
        { icon: 'people-outline', text: 'நண்பரை அழைக்கவும் — இருவருக்கும் +5 Cosmic Tokens' },
      ],
    },
  ],
  gu: [
    {
      id: 'daily-insights',
      eyebrow: '01 · દૈનિક કોસ્મિક સાર',
      title: 'લાઇવ ગોચર અને AI પ્રશ્નોત્તરી',
      subtitle: 'દરરોજ સવારે ચંદ્રકળા, વ્યક્તિગત રાશિફળ અને તમારી કુંડળી મુજબ જવાબો મેળવો.',
      icon: 'sparkles',
      highlights: [
        { icon: 'moon-outline', text: 'લાઇવ ચંદ્રકળા અને દૈનિક વિશ્લેષણ' },
        { icon: 'chatbubbles-outline', text: 'Ask the Stars AI — શરૂઆતમાં 15 ફ્રી Cosmic Tokens (3 પ્રશ્નો)' },
        { icon: 'compass-outline', text: 'રાશિ મિલન અને Mulank અંકશાસ્ત્ર' },
      ],
    },
    {
      id: 'vedic-kundli',
      eyebrow: '02 · નિરયણ VEDIC KUNDLI',
      title: 'Chandra Kundli, Dosha અને જીવન ક્ષેત્રો',
      subtitle: 'Lahiri Lagna, Dosha એલર્ટ અને પ્રેમ, કારકિર્દી તથા નાણાં માટે માર્ગદર્શન.',
      icon: 'sunny',
      highlights: [
        { icon: 'grid-outline', text: 'તમારી જન્મવિગતથી બનેલી ૧૨-ભાવ Chandra Kundli' },
        { icon: 'flash-outline', text: 'ત્વરિત Dosha અને શનિ ગોચર તપાસ' },
        { icon: 'heart-outline', text: 'પ્રેમ, કારકિર્દી, સ્વાસ્થ્ય, નાણાં અને અવરોધો' },
      ],
    },
    {
      id: 'streaks-rewards',
      eyebrow: '03 · સ્ટ્રીક અને ઇનામો',
      title: 'સ્ટ્રીક જાળવો અને Tokens કમાઓ',
      subtitle: 'દૈનિક ચેક-ઇનથી Cosmic Tokens મેળવો અને બધા ડિવાઇસ પર કુંડળી સિંક રાખો.',
      icon: 'flame',
      highlights: [
        { icon: 'sparkles-outline', text: 'ફ્રી સાઇન અપ કરી 15 Cosmic Tokens મેળવો' },
        { icon: 'gift-outline', text: 'દરરોજ +1 Cosmic Token અને સ્ટ્રીક બોનસ' },
        { icon: 'people-outline', text: 'મિત્રને આમંત્રિત કરો — બંનેને +5 Cosmic Tokens' },
      ],
    },
  ],
};

export function WelcomeScreen({
  onContinueToLogin,
  onSkipToBasic,
  onStartTour,
}: WelcomeScreenProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const styles = useMemo(() => makeStyles(theme, ink), [theme, ink]);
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
          <BrandLogo size={18} />
          <Text style={[styles.brandText, { color: theme.accent }]}>ASTRODROP</Text>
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
                  active && { color: ink.btnInk, fontWeight: '800' },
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
              <Text style={[styles.primaryBtnText, { color: ink.btnInk }]}>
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
              <Text style={[styles.primaryBtnText, { color: ink.btnInk }]}>{t.welcome.next}</Text>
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

        {onStartTour ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Start guided app tour"
            onPress={onStartTour}
            style={({ pressed }) => [
              styles.tourBtn,
              { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="map-outline" size={16} color={theme.accent} />
            <Text style={[styles.tourBtnText, { color: theme.accent }]}>
              {language === 'hi'
                ? 'ऐप टूर शुरू करें (क्या कहाँ है देखें)'
                : language === 'bn'
                ? 'অ্যাপ ট্যুর শুরু করুন (কোথায় কী আছে)'
                : language === 'mr'
                ? 'अॅप टूर सुरू करा (काय कुठे आहे पहा)'
                : language === 'ta'
                ? 'ஆப் வழிகாட்டியைத் தொடங்கு'
                : language === 'gu'
                ? 'એપ ટૂર શરૂ કરો (શું ક્યાં છે જુઓ)'
                : "Start App Tour (See what's where)"}
            </Text>
          </Pressable>
        ) : null}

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

function makeStyles(theme: CosmicTheme, ink: ReturnType<typeof getThemeInk>) {
  return StyleSheet.create({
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
    color: ink.secondary,
    textDecorationLine: 'underline',
  },
  legalDot: {
    fontSize: 12,
    color: ink.muted,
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
    color: ink.secondary,
  },
  langRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  langPill: {
    borderWidth: 1,
    borderColor: ink.border,
    backgroundColor: ink.surface,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  langPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: ink.secondary,
  },
  heroCard: {
    backgroundColor: ink.surface,
    borderWidth: 1,
    borderColor: ink.border,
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
    color: ink.primary,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 21,
    color: ink.secondary,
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
    backgroundColor: ink.surface,
    borderWidth: 1,
    borderColor: ink.border,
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
    color: ink.primary,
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
    backgroundColor: ink.border,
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
    borderColor: ink.border,
    backgroundColor: ink.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: ink.primary,
  },
  tourBtn: {
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14,
  },
  tourBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
  });
}
