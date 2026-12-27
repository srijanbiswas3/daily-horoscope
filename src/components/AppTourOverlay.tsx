import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppLanguage, useLanguage } from '../context/LanguageContext';
import { getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';

export type TourTabKey = 'today' | 'ask' | 'vedic' | 'explore' | 'profile';

export const TOUR_TABS: readonly TourTabKey[] = [
  'today',
  'ask',
  'vedic',
  'explore',
  'profile',
] as const;

interface TourStepContent {
  tab: TourTabKey;
  tabLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  items: string[];
}

const TOUR_STEPS: Record<AppLanguage, TourStepContent[]> = {
  en: [
    {
      tab: 'today',
      tabLabel: 'Today',
      icon: 'sparkles',
      title: 'Today · Daily Vibe & Meme',
      items: [
        'Compact zodiac constellation strip & Sun / Moon / Rising chips',
        'Daily personalized astrology meme (shareable as PNG)',
        'Daily, Weekly & Monthly horoscope + ⚠️ Caution callout',
        'Quick Vedic ↔ Western toggle & Share reading card',
      ],
    },
    {
      tab: 'ask',
      tabLabel: 'Ask',
      icon: 'chatbubbles',
      title: 'Ask · AI Star Q&A',
      items: [
        'Ask any love, career, or life question (5 tokens / question)',
        'Start with 15 free Cosmic Tokens (3 free questions on sign-up)',
        'Share answers as a styled quote card',
        'Browse your past saved Q&A history anytime',
        'Tap any of the 12 zodiac signs below for quick readings',
      ],
    },
    {
      tab: 'vedic',
      tabLabel: 'Chart',
      icon: 'compass',
      title: 'Chart · Kundli, Doshas & Yogas',
      items: [
        'North-Indian Vedic Kundli (D1, D4, D7, D9, D10, D12)',
        'Western Tropical Natal Wheel (counter-clockwise)',
        '10 classical Vedic Doshas (1st free, 2nd unlockable) & 10 Yogas',
        'Love, Career, Health, Wealth, Obstacles & Shani Sade Sati',
      ],
    },
    {
      tab: 'explore',
      tabLabel: 'Compatibility',
      icon: 'heart',
      title: 'Compatibility · Matches & Kundli Milan',
      items: [
        'Love, Marriage, Work, Friendship & Family match modes',
        'Unique scores, Green/Red Flags, conflict tips & meme cards',
        'Classical 36-Guna Ashta-Koota Kundli match from birthdates',
        'Numerology & Mulank (1–9) insights',
      ],
    },
    {
      tab: 'profile',
      tabLabel: 'Profile',
      icon: 'person',
      title: 'Profile · Tokens, Themes & Settings',
      items: [
        'Membership, streak counter, Cosmic Tokens & Tokens Guide',
        'Birth date, optional time/city, Vedic/Western & 6 languages',
        '6 Cosmic Themes (2 free + glittering light themes) & reminders',
        'Invite Friends (+5 each), Replay Tour, Feedback, Legal & Clear Cache',
      ],
    },
  ],
  hi: [
    {
      tab: 'today',
      tabLabel: 'Today',
      icon: 'sparkles',
      title: 'Today · दैनिक राशिफल और मीम',
      items: [
        'नक्षत्र स्ट्रिप और सूर्य / चंद्र / लग्न चिप्स',
        'रोज़ का ज़ोडियक मीम (PNG कार्ड शेयर करें)',
        'दैनिक, साप्ताहिक व मासिक राशिफल + ⚠️ सावधानी टिप',
        'वैदिक ↔ पश्चिमी स्विच और शेयर कार्ड',
      ],
    },
    {
      tab: 'ask',
      tabLabel: 'Ask',
      icon: 'chatbubbles',
      title: 'Ask · सितारों से AI सवाल-जवाब',
      items: [
        'प्यार, करियर या जीवन का कोई भी सवाल पूछें (5 tokens)',
        'साइन-अप पर 15 मुफ़्त Cosmic Tokens (3 मुफ़्त सवाल)',
        'जवाब को सुंदर कोट कार्ड के रूप में शेयर करें',
        'अपने पुराने सवाल-जवाब कभी भी देखें',
      ],
    },
    {
      tab: 'vedic',
      tabLabel: 'Chart',
      icon: 'compass',
      title: 'Chart · कुंडली, दोष और योग',
      items: [
        'उत्तर-भारतीय वैदिक कुंडली (D1, D4, D7, D9, D10, D12)',
        'पश्चिमी जन्म चक्र (Tropical)',
        '10 वैदिक दोष (1ला मुफ़्त) और 10 वैदिक योग',
        'प्रेम, करियर, स्वास्थ्य, धन व शनि साढ़े साती',
      ],
    },
    {
      tab: 'explore',
      tabLabel: 'मिलान',
      icon: 'heart',
      title: 'मिलान · प्रेम, काम और गुण मिलान',
      items: [
        'लव, मैरिज, वर्क, फ्रेंडशिप और फैमिली मिलान',
        'अलग-अलग स्कोर, Green/Red Flags, टिप्स और मीम कार्ड',
        'जन्म तिथि से 36-गुण अष्टकूट कुंडली मिलान',
        'अंकज्योतिष और मूलांक (1–9)',
      ],
    },
    {
      tab: 'profile',
      tabLabel: 'Profile',
      icon: 'person',
      title: 'Profile · Tokens, थीम और सेटिंग्स',
      items: [
        'मेंबरशिप, स्ट्रीक, Cosmic Tokens और गाइड',
        'जन्म विवरण, वैदिक/पश्चिमी मोड और 6 भाषाएं',
        '6 डार्क व ग्लिटर लाइट थीम और डेली रिमाइंडर',
        'रेफरल (+5), टूर दोहराएं, फीडबैक, नियम व कैश साफ़ करें',
      ],
    },
  ],
  bn: [
    {
      tab: 'today',
      tabLabel: 'Today',
      icon: 'sparkles',
      title: 'Today · দৈনিক রাশিফল ও মিম',
      items: [
        'নক্ষত্র স্ট্রিপ ও সূর্য / চন্দ্র / লগ্ন',
        'দৈনিক রাশি মিম (PNG শেয়ার কার্ড)',
        'দৈনিক, সাপ্তাহিক ও মাসিক রাশিফল + ⚠️ সতর্কতা',
        'বৈদিক ↔ পাশ্চাত্য সুইচ ও শেয়ার কার্ড',
      ],
    },
    {
      tab: 'ask',
      tabLabel: 'Ask',
      icon: 'chatbubbles',
      title: 'Ask · তারাদের AI প্রশ্নোত্তর',
      items: [
        'প্রেম, ক্যারিয়ার বা জীবনের প্রশ্ন করুন (5 tokens)',
        'সাইন-আপে 15 ফ্রি tokens (3টি ফ্রি প্রশ্ন)',
        'উত্তর কোট কার্ড হিসেবে শেয়ার করুন',
        'পুরোনো প্রশ্নোত্তরের হিস্ট্রি দেখুন',
      ],
    },
    {
      tab: 'vedic',
      tabLabel: 'Chart',
      icon: 'compass',
      title: 'Chart · কুষ্ঠি, দোষ ও যোগ',
      items: [
        'বৈদিক কুষ্ঠি (D1, D4, D7, D9, D10, D12)',
        'পাশ্চাত্য জন্ম চক্র (Tropical)',
        '১০টি বৈদিক দোষ ও ১০টি বৈদিক যোগ',
        'প্রেম, ক্যারিয়ার, স্বাস্থ্য, ধন ও সাড়ে সাতি',
      ],
    },
    {
      tab: 'explore',
      tabLabel: 'মিলন',
      icon: 'heart',
      title: 'মিলন · প্রেম, কাজ ও গুণ মিলন',
      items: [
        'প্রেম, বিবাহ, কাজ, বন্ধুত্ব ও পরিবার মিলন',
        'আলাদা স্কোর, Green/Red Flags ও মিম কার্ড',
        '৩৬-গুণ অষ্টকূট কুষ্ঠি মিলন',
        'সংখ্যাতত্ত্ব ও মূলাঙ্ক (১–৯)',
      ],
    },
    {
      tab: 'profile',
      tabLabel: 'Profile',
      icon: 'person',
      title: 'Profile · Tokens, থিম ও সেটিংস',
      items: [
        'মেম্বারশিপ, স্ট্রিক, Tokens ও গাইড',
        'জন্মতথ্য, ৬টি ভাষা ও থিম',
        'দৈনিক রিমাইন্ডার ও রেফারেল (+5)',
        'ট্যুর রিপ্লে, ফিডব্যাক, নীতিমালা ও ক্যাশ ক্লিয়ার',
      ],
    },
  ],
  mr: [
    {
      tab: 'today',
      tabLabel: 'Today',
      icon: 'sparkles',
      title: 'Today · दैनिक राशीभविष्य व मीम',
      items: [
        'तारकासमूह स्ट्रिप व सूर्य / चंद्र / लग्न',
        'दैनिक मीम (PNG शेअर कार्ड)',
        'दैनिक, साप्ताहिक, मासिक राशीभविष्य + ⚠️ सूचना',
        'वैदिक ↔ पाश्चात्य स्विच व शेअर कार्ड',
      ],
    },
    {
      tab: 'ask',
      tabLabel: 'Ask',
      icon: 'chatbubbles',
      title: 'Ask · AI प्रश्नोत्तरे',
      items: [
        'प्रेम, करिअर किंवा जीवनाबद्दल विचारा (5 tokens)',
        'साइन-अपवर 15 मोफत tokens (3 प्रश्न)',
        'उत्तर कोट कार्ड म्हणून शेअर करा',
        'जुन्या प्रश्नोत्तरांची यादी पहा',
      ],
    },
    {
      tab: 'vedic',
      tabLabel: 'Chart',
      icon: 'compass',
      title: 'Chart · कुंडली, दोष व योग',
      items: [
        'वैदिक कुंडली (D1, D4, D7, D9, D10, D12)',
        'पाश्चात्य जन्म चक्र (Tropical)',
        '10 वैदिक दोष व 10 वैदिक योग',
        'प्रेम, करिअर, आरोग्य, धन व साडेसाती',
      ],
    },
    {
      tab: 'explore',
      tabLabel: 'जुळवणी',
      icon: 'heart',
      title: 'जुळवणी · प्रेम, काम व गुण मिलन',
      items: [
        'प्रेम, विवाह, काम, मैत्री व कुटुंब जुळवणी',
        'वेगळा स्कोर, Green/Red Flags व मीम कार्ड',
        '36-गुण अष्टकूट कुंडली मिलन',
        'अंकशास्त्र व मूलांक (1–9)',
      ],
    },
    {
      tab: 'profile',
      tabLabel: 'Profile',
      icon: 'person',
      title: 'Profile · Tokens, थीम्स व सेटिंग्ज',
      items: [
        'मेंबरशिप, स्ट्रीक, Tokens व मार्गदर्शक',
        'जन्मतपशील, 6 भाषा व 6 थीम्स',
        'दैनिक रिमाइंडर व रेफरल (+5)',
        'टूर पुन्हा पहा, फीडबॅक, नियम व कॅश क्लिअर',
      ],
    },
  ],
  ta: [
    {
      tab: 'today',
      tabLabel: 'Today',
      icon: 'sparkles',
      title: 'Today · தினசரி ராசிபலன் & மீம்',
      items: [
        'நட்சத்திர பட்டை & சூரியன் / சந்திரன் / லக்னம்',
        'தினசரி மீம் (PNG பகிர்வு அட்டை)',
        'தினசரி, வாராந்திர, மாதாந்திர பலன்கள் + ⚠️ எச்சரிக்கை',
        'வேத ↔ மேற்கத்திய மாற்றம் & பகிர்வு',
      ],
    },
    {
      tab: 'ask',
      tabLabel: 'Ask',
      icon: 'chatbubbles',
      title: 'Ask · AI கேள்வி-பதில்',
      items: [
        'காதல், தொழில் கேள்விகள் கேட்கலாம் (5 tokens)',
        'புதிய கணக்கிற்கு 15 இலவச tokens (3 கேள்விகள்)',
        'பதிலைப் பகிர்வு அட்டையாக மாற்றலாம்',
        'பழைய கேள்வி-பதில் வரலாறு',
      ],
    },
    {
      tab: 'vedic',
      tabLabel: 'Chart',
      icon: 'compass',
      title: 'Chart · ஜாதகம், தோஷம் & யோகம்',
      items: [
        'வேத ஜாதகம் (D1, D4, D7, D9, D10, D12)',
        'மேற்கத்திய சக்கரம் (Tropical)',
        '10 வேத தோஷங்கள் & 10 யோகங்கள்',
        'காதல், தொழில், உடல்நலம், செல்வம் & ஏழரை சனி',
      ],
    },
    {
      tab: 'explore',
      tabLabel: 'பொருத்தம்',
      icon: 'heart',
      title: 'பொருத்தம் · காதல் & குண பொருத்தம்',
      items: [
        'காதல், திருமணம், வேலை, நட்பு & குடும்ப பொருத்தம்',
        'தனி மதிப்பெண், Green/Red Flags & மீம் அட்டை',
        '36-குண அஷ்டகூட குண்டலி பொருத்தம்',
        'எண்கணிதம் & மூலாங்கம் (1–9)',
      ],
    },
    {
      tab: 'profile',
      tabLabel: 'Profile',
      icon: 'person',
      title: 'Profile · Tokens, தீம் & அமைப்புகள்',
      items: [
        'உறுப்பினர், தொடர், Tokens & வழிகாட்டி',
        'பிறப்பு விவரம், 6 மொழிகள் & 6 தீம்கள்',
        'தினசரி நினைவூட்டல் & பரிந்துரை (+5)',
        'வழிகாட்டியை மீண்டும் காண்க, கருத்து, விதிகள் & கேச் அழிக்க',
      ],
    },
  ],
  gu: [
    {
      tab: 'today',
      tabLabel: 'Today',
      icon: 'sparkles',
      title: 'Today · દૈનિક રાશિફળ અને મીમ',
      items: [
        'નક્ષત્ર પટ્ટી અને સૂર્ય / ચંદ્ર / લગ્ન',
        'દૈનિક મીમ (PNG શેર કાર્ડ)',
        'દૈનિક, સાપ્તાહિક, માસિક રાશિફળ + ⚠️ સાવચેતી',
        'વૈદિક ↔ પશ્ચિમી સ્વિચ અને શેર કાર્ડ',
      ],
    },
    {
      tab: 'ask',
      tabLabel: 'Ask',
      icon: 'chatbubbles',
      title: 'Ask · AI પ્રશ્નોત્તરી',
      items: [
        'પ્રેમ, કારકિર્દી કે જીવનના પ્રશ્નો પૂછો (5 tokens)',
        'સાઇન-અપ પર 15 મફત tokens (3 પ્રશ્નો)',
        'જવાબને કોટ કાર્ડ તરીકે શેર કરો',
        'જૂના પ્રશ્નોત્તરનો ઇતિહાસ જુઓ',
      ],
    },
    {
      tab: 'vedic',
      tabLabel: 'Chart',
      icon: 'compass',
      title: 'Chart · કુંડળી, દોષ અને યોગ',
      items: [
        'વૈદિક કુંડળી (D1, D4, D7, D9, D10, D12)',
        'પશ્ચિમી જન્મ ચક્ર (Tropical)',
        '10 વૈદિક દોષ અને 10 વૈદિક યોગ',
        'પ્રેમ, કારકિર્દી, આરોગ્ય, ધન અને સાડાસાતી',
      ],
    },
    {
      tab: 'explore',
      tabLabel: 'મિલન',
      icon: 'heart',
      title: 'મિલન · પ્રેમ, કામ અને ગુણ મિલન',
      items: [
        'પ્રેમ, લગ્ન, કામ, મિત્રતા અને પરિવાર મિલન',
        'અલગ સ્કોર, Green/Red Flags અને મીમ કાર્ડ',
        '36-ગુણ અષ્ટકૂટ કુંડળી મિલન',
        'અંકશાસ્ત્ર અને મૂલાંક (1–9)',
      ],
    },
    {
      tab: 'profile',
      tabLabel: 'Profile',
      icon: 'person',
      title: 'Profile · Tokens, થીમ અને સેટિંગ્સ',
      items: [
        'મેમ્બરશિપ, સ્ટ્રીક, Tokens અને માર્ગદર્શિકા',
        'જન્મ વિગતો, 6 ભાષાઓ અને 6 થીમ્સ',
        'દૈનિક રિમાઇન્ડર અને રેફરલ (+5)',
        'ટૂર ફરી જુઓ, ફીડબેક, નિયમો અને કેશ સાફ કરો',
      ],
    },
  ],
};

// Horizontal offset (%) pointing to each of the 5 bottom tabs
const TAB_POINTER_LEFT = ['10%', '30%', '50%', '70%', '90%'] as const;

interface AppTourOverlayProps {
  visible: boolean;
  step: number;
  onChangeStep: (nextStep: number) => void;
  onClose: () => void;
}

export function AppTourOverlay({
  visible,
  step,
  onChangeStep,
  onClose,
}: AppTourOverlayProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { language } = useLanguage();

  if (!visible) return null;

  const steps = TOUR_STEPS[language] ?? TOUR_STEPS.en;
  const clampedStep = Math.max(0, Math.min(steps.length - 1, step));
  const current = steps[clampedStep];
  const isFirst = clampedStep === 0;
  const isLast = clampedStep === steps.length - 1;
  const cardBg = ink.isLight ? 'rgba(255, 255, 255, 0.97)' : 'rgba(18, 13, 38, 0.96)';

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss app tour"
        style={styles.dimTop}
        onPress={onClose}
      />

      <View style={styles.cardWrap} pointerEvents="box-none">
        <View
          style={[
            styles.card,
            {
              backgroundColor: cardBg,
              borderColor: theme.accentBorder,
            },
          ]}
        >
          <View style={styles.topRow}>
            <View
              style={[
                styles.stepPill,
                { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
              ]}
            >
              <Ionicons name={current.icon} size={13} color={theme.accent} />
              <Text style={[styles.stepPillText, { color: theme.accent }]}>
                {clampedStep + 1} / {steps.length} · {current.tabLabel}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Skip app tour"
              hitSlop={8}
              onPress={onClose}
            >
              <Text style={[styles.skipText, { color: ink.muted }]}>Skip</Text>
            </Pressable>
          </View>

          <Text style={[styles.title, { color: ink.primary }]}>{current.title}</Text>

          <View style={styles.itemsList}>
            {current.items.map((item) => (
              <View key={item} style={styles.itemRow}>
                <Ionicons name="checkmark-circle" size={15} color={theme.accent} />
                <Text style={[styles.itemText, { color: ink.secondary }]}>{item}</Text>
              </View>
            ))}
          </View>

          <View style={styles.footerRow}>
            <View style={styles.dotsRow}>
              {steps.map((s, idx) => (
                <Pressable
                  key={s.tab}
                  accessibilityRole="button"
                  accessibilityLabel={`Jump to tour step ${idx + 1}: ${s.tabLabel}`}
                  onPress={() => onChangeStep(idx)}
                  style={[
                    styles.dot,
                    { backgroundColor: theme.border },
                    idx === clampedStep && [
                      styles.dotActive,
                      { backgroundColor: theme.accent },
                    ],
                  ]}
                />
              ))}
            </View>

            <View style={styles.btnGroup}>
              {!isFirst ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous tour step"
                  style={[
                    styles.navBtnSecondary,
                    { borderColor: theme.border },
                  ]}
                  onPress={() => onChangeStep(clampedStep - 1)}
                >
                  <Text style={[styles.navBtnSecondaryText, { color: ink.primary }]}>
                    Back
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isLast ? 'Finish app tour' : 'Next tour step'}
                style={[styles.navBtnPrimary, { backgroundColor: theme.accent }]}
                onPress={() => {
                  if (isLast) onClose();
                  else onChangeStep(clampedStep + 1);
                }}
              >
                <Text style={[styles.navBtnPrimaryText, { color: ink.btnInk }]}>
                  {isLast ? 'Done' : 'Next'}
                </Text>
                <Ionicons
                  name={isLast ? 'checkmark' : 'arrow-forward'}
                  size={15}
                  color={ink.btnInk}
                />
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.pointerTrack} pointerEvents="none">
          <View
            style={[
              styles.pointerTriangle,
              {
                left: TAB_POINTER_LEFT[clampedStep],
                borderTopColor: theme.accent,
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
    zIndex: 50,
  },
  dimTop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(6, 4, 18, 0.42)',
  },
  cardWrap: {
    paddingHorizontal: 14,
    marginBottom: 59, // sits right above the 56px bottom tab bar
  },
  card: {
    borderWidth: 1.2,
    borderRadius: 20,
    padding: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  stepPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  skipText: {
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.1,
  },
  itemsList: {
    gap: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  itemText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 4,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  dotActive: {
    width: 18,
  },
  btnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navBtnSecondary: {
    minHeight: 38,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnSecondaryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  navBtnPrimary: {
    minHeight: 38,
    borderRadius: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  navBtnPrimaryText: {
    fontSize: 13,
    fontWeight: '800',
  },
  pointerTrack: {
    height: 10,
    position: 'relative',
  },
  pointerTriangle: {
    position: 'absolute',
    top: 0,
    marginLeft: -8,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});
