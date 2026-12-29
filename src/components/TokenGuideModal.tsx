import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppLanguage, useLanguage } from '../context/LanguageContext';
import { PlanTier, TOKEN_COST_PER_QUESTION } from '../services/subscriptionService';
import { getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import {
  detectAppCurrency,
  formatMinorPrice,
  getProductMinorAmount,
  PRODUCT_PRICING,
} from '../utils/currency';
import { CosmicBackdrop } from './CosmicBackdrop';
import { CosmicTokenBadge, CosmicTokenIcon } from './CosmicIcons';

interface TokenGuideModalProps {
  visible: boolean;
  currentPlan?: PlanTier;
  tokensBalance?: number;
  currentStreak?: number;
  onClose: () => void;
  onOpenStore?: () => void;
}

interface GuideCopy {
  title: string;
  subtitle: string;
  balanceLabel: string;
  earnTitle: string;
  spendTitle: string;
  compareTitle: string;
  freeLabel: string;
  plusLabel: string;
  packsTitle: string;
  rulesTitle: string;
  storeCta: string;
  earnItems: { badge: string; title: string; desc: string }[];
  spendItems: { badge: string; title: string; desc: string; icon: keyof typeof Ionicons.glyphMap }[];
  freeItems: string[];
  plusItems: string[];
  rules: string[];
}

const GUIDE_COPY: Record<AppLanguage, GuideCopy> = {
  en: {
    title: 'Tokens & Plus Guide',
    subtitle: 'Everything you can earn, unlock, and get with Cosmic Tokens and AstroDrop Plus.',
    balanceLabel: 'Cosmic Tokens',
    earnTitle: 'How to Earn Free Tokens',
    spendTitle: 'How to Spend Tokens',
    compareTitle: 'Free vs Cosmic Plus',
    freeLabel: 'Free Forever',
    plusLabel: 'Cosmic Plus',
    packsTitle: 'Bundles & Token Packs',
    rulesTitle: 'Good to Know',
    storeCta: 'Open Store & Bundles',
    earnItems: [
      {
        badge: '+15',
        title: 'Welcome Sign-Up Bonus',
        desc: 'One-time starter gift when you create an account — enough for 3 free Ask the Stars questions.',
      },
      {
        badge: '+1 / day',
        title: 'Daily Reading Check-In',
        desc: 'Open your daily reading while signed in to collect +1 Cosmic Token every day.',
      },
      {
        badge: '+1 bonus',
        title: 'Streak Milestones',
        desc: 'Extra +1 token on days 3, 5, 7, 10, 15, 20, 30, 50, 75, 100 — and every 10 days after 20.',
      },
      {
        badge: '+5 each',
        title: 'Invite a Friend',
        desc: 'Share your COSMIC-XXXXXX code from You → Invite Friends. Both of you get +5 tokens when they join.',
      },
      {
        badge: '25% OFF',
        title: '20-Day Loyalty Reward',
        desc: 'Keep a 20-day reading streak to unlock 25% off any Cosmic Plus bundle.',
      },
    ],
    spendItems: [
      {
        badge: `${TOKEN_COST_PER_QUESTION}`,
        title: 'Ask the Stars Q&A',
        desc: 'One personalized AI answer tailored to your chart, plus a shareable quote card and saved history.',
        icon: 'sparkles-outline',
      },
      {
        badge: '5 / 24h',
        title: 'Compatibility Match',
        desc: 'Unlock any pair for 24 hours across Love, Marriage, Work, Friendship, or Family — with unique scores, flags, tips & a meme card. Unlimited with Plus.',
        icon: 'heart-outline',
      },
      {
        badge: '5 once',
        title: '2nd Vedic Dosha Reveal',
        desc: 'Your 1st Dosha is always free. Spend 5 tokens once to reveal the 2nd Dosha. All 10 unlock with Plus.',
        icon: 'planet-outline',
      },
      {
        badge: '25 forever',
        title: 'Extra Cosmic Themes',
        desc: 'Unlock Aurora Borealis, Solar Supernova, Starlight Gold, or Sky Opal permanently. All themes are included with Plus.',
        icon: 'color-palette-outline',
      },
    ],
    freeItems: [
      'Daily, weekly & monthly horoscopes (Vedic & Western, 6 languages)',
      'Daily zodiac meme with PNG share card',
      'D1 Rashi + divisional charts (D4, D7, D9, D10, D12) & Western wheel',
      '1st Vedic Dosha check + top 2 Vedic Yogas',
      '36-Guna Kundli match, Love & Career summaries, Numerology / Mulank',
      '2 free themes: Cosmic Nebula (dark) & Ivory Dawn (light)',
    ],
    plusItems: [
      'AI personalized Vibe Check, Cosmic Pun, Receipts & 5 life-area breakdowns',
      'All 10 Vedic Doshas & all 10 Vedic Yogas + Shani Sade Sati analysis',
      'Deep Health, Wealth & Obstacles chart insights with transit timelines',
      'Unlimited compatibility matches across every category (no 24h lock)',
      'All 6 Cosmic Themes (dark & glittering light palettes)',
      'Bonus Cosmic Tokens included with every bundle (+15 to +50)',
    ],
    rules: [
      'Tokens have no cash value and are non-transferable between accounts.',
      'Sign in so your token balance, streaks, and unlocks stay synced across devices.',
      'Compatibility unlocks last 24 hours per pair; theme and 2nd Dosha unlocks stay unlocked.',
      'Top-up token packs never require a subscription.',
      'Plus subscriptions auto-renew until canceled at least 24 hours before renewal in your payment provider.',
    ],
  },
  hi: {
    title: 'Tokens और Plus गाइड',
    subtitle: 'Cosmic Tokens और AstroDrop Plus से क्या मिलता है और कैसे इस्तेमाल करें।',
    balanceLabel: 'Cosmic Tokens',
    earnTitle: 'फ्री Tokens कैसे कमाएं',
    spendTitle: 'Tokens कैसे खर्च करें',
    compareTitle: 'Free बनाम Cosmic Plus',
    freeLabel: 'हमेशा फ्री',
    plusLabel: 'Cosmic Plus',
    packsTitle: 'बंडल और Token पैक',
    rulesTitle: 'ज़रूरी जानकारी',
    storeCta: 'स्टोर और बंडल खोलें',
    earnItems: [
      { badge: '+15', title: 'साइन-अप बोनस', desc: 'नया अकाउंट बनाने पर एक बार +15 tokens (3 Ask the Stars सवालों के लिए)।' },
      { badge: '+1 / दिन', title: 'डेली चेक-इन', desc: 'लॉग-इन रहकर रोज़ अपनी रीडिंग खोलने पर +1 Cosmic Token।' },
      { badge: '+1 बोनस', title: 'स्ट्रीक माइलस्टोन', desc: 'दिन 3, 5, 7, 10, 15, 20, 30, 50, 75, 100 पर अतिरिक्त +1 token।' },
      { badge: '+5 दोनों', title: 'दोस्त को इनवाइट करें', desc: 'अपना COSMIC-XXXXXX कोड शेयर करें — जुड़ने पर दोनों को +5 tokens।' },
      { badge: '25% छूट', title: '20-दिन की लॉयल्टी छूट', desc: '20 दिन की स्ट्रीक पूरी होने पर Plus बंडल पर 25% छूट।' },
    ],
    spendItems: [
      { badge: '5', title: 'Ask the Stars सवाल-जवाब', desc: 'आपकी कुंडली के अनुसार AI जवाब + शेयर करने योग्य कार्ड और हिस्ट्री।', icon: 'sparkles-outline' },
      { badge: '5 / 24घं', title: 'राशि मिलान (Compatibility)', desc: 'किसी भी जोड़ी का मिलान 24 घंटे के लिए अनलॉक करें (Plus में असीमित)।', icon: 'heart-outline' },
      { badge: '5 एक बार', title: 'दूसरा वैदिक दोष', desc: 'पहला दोष फ्री है। 5 tokens से दूसरा दोष एक बार अनलॉक करें। Plus में सभी 10।', icon: 'planet-outline' },
      { badge: '25 स्थायी', title: 'एक्स्ट्रा थीम', desc: 'Aurora, Solar, Starlight Gold या Sky Opal हमेशा के लिए अनलॉक करें।', icon: 'color-palette-outline' },
    ],
    freeItems: [
      'दैनिक, साप्ताहिक और मासिक राशिफल (वैदिक और पश्चिमी, 6 भाषाएं)',
      'रोज़ का ज़ोडियक मीम और PNG शेयर कार्ड',
      'D1 राशि + D4, D7, D9, D10, D12 चार्ट और पश्चिमी चक्र',
      '1ला वैदिक दोष + टॉप 2 वैदिक योग',
      '36-गुण कुंडली मिलान और मूलांक / अंकज्योतिष',
      '2 फ्री थीम: Cosmic Nebula और Ivory Dawn',
    ],
    plusItems: [
      'AI Vibe Check, Receipts और 5 जीवन क्षेत्रों का विश्लेषण',
      'सभी 10 वैदिक दोष और सभी 10 वैदिक योग + शनि साढ़े साती',
      'स्वास्थ्य, धन और बाधाओं की गहरी कुंडली रीडिंग',
      'सभी श्रेणियों में असीमित Compatibility मिलान',
      'सभी 6 डार्क और लाइट थीम',
      'हर बंडल के साथ बोनस Cosmic Tokens (+15 से +50)',
    ],
    rules: [
      'Tokens का कोई नकद मूल्य नहीं है और इन्हें ट्रांसफर नहीं किया जा सकता।',
      'बैलेंस और स्ट्रीक को सिंक रखने के लिए साइन इन करें।',
      'मिलान अनलॉक 24 घंटे रहता है; थीम और दूसरा दोष स्थायी अनलॉक होते हैं।',
      'Token पैक लेने के लिए सब्सक्रिप्शन ज़रूरी नहीं है।',
    ],
  },
  bn: {
    title: 'Tokens ও Plus গাইড',
    subtitle: 'Cosmic Tokens ও AstroDrop Plus-এর সমস্ত সুবিধা ও ব্যবহারের নিয়ম।',
    balanceLabel: 'Cosmic Tokens',
    earnTitle: 'ফ্রি Tokens কীভাবে পাবেন',
    spendTitle: 'Tokens কীভাবে ব্যবহার করবেন',
    compareTitle: 'Free বনাম Cosmic Plus',
    freeLabel: 'চিরকাল ফ্রি',
    plusLabel: 'Cosmic Plus',
    packsTitle: 'বান্ডেল ও Token প্যাক',
    rulesTitle: 'জরুরি তথ্য',
    storeCta: 'স্টোর ও বান্ডেল খুলুন',
    earnItems: [
      { badge: '+15', title: 'সাইন-আপ বোনাস', desc: 'নতুন অ্যাকাউন্টে একবার +15 tokens (৩টি Ask the Stars প্রশ্ন)।' },
      { badge: '+1 / দিন', title: 'দৈনিক চেক-ইন', desc: 'সাইন ইন করে প্রতিদিন রাশিফল দেখলে +1 token।' },
      { badge: '+1 বোনাস', title: 'স্ট্রিক মাইলস্টোন', desc: '৩, ৫, ৭, ১০, ১৫, ২০, ৩০... দিনে অতিরিক্ত +1 token।' },
      { badge: '+5 দুজনই', title: 'বন্ধুকে আমন্ত্রণ জানান', desc: 'COSMIC-XXXXXX কোড শেয়ার করুন — দুজনেই +5 tokens পাবেন।' },
      { badge: '25% ছাড়', title: '২০ দিনের লয়ালটি ছাড়', desc: '২০ দিনের স্ট্রিকে Plus বান্ডেলে ২৫% ছাড়।' },
    ],
    spendItems: [
      { badge: '5', title: 'Ask the Stars প্রশ্নোত্তর', desc: 'ব্যক্তিগত AI উত্তর, শেয়ারযোগ্য কার্ড ও হিস্ট্রি।', icon: 'sparkles-outline' },
      { badge: '5 / ২৪ঘ', title: 'রাশি মিলন', desc: 'যেকোনো জুটির মিলন ২৪ ঘণ্টার জন্য আনলক করুন (Plus-এ সীমাহীন)।', icon: 'heart-outline' },
      { badge: '5 একবার', title: '২য় বৈদিক দোষ', desc: '১ম দোষ ফ্রি; ৫ টোকেনে ২য়টি একবার আনলক করুন। Plus-এ ১০টিই।', icon: 'planet-outline' },
      { badge: '25 স্থায়ী', title: 'অতিরিক্ত থিম', desc: 'যেকোনো প্রিমিয়াম থিম চিরতরে আনলক করুন।', icon: 'color-palette-outline' },
    ],
    freeItems: [
      'দৈনিক, সাপ্তাহিক ও মাসিক রাশিফল (৬টি ভাষা)',
      'দৈনিক রাশি মিম ও PNG শেয়ার কার্ড',
      'D1–D12 কুষ্ঠি ও পাশ্চাত্য জন্ম চক্র',
      '১ম দোষ + শীর্ষ ২টি বৈদিক যোগ ও ৩৬-গুণ মিলন',
      '২টি ফ্রি থিম: Cosmic Nebula ও Ivory Dawn',
    ],
    plusItems: [
      'AI Vibe Check, Receipts ও ৫টি জীবন ক্ষেত্রের বিশ্লেষণ',
      'সব ১০টি বৈদিক দোষ, ১০টি যোগ ও শনি সাড়ে সাতি',
      'স্বাস্থ্য, ধন ও বাধার বিস্তারিত বিশ্লেষণ',
      'সব বিভাগে সীমাহীন রাশি মিলন ও সব ৬টি থিম',
      'প্রতিটি বান্ডেলে বোনাস Tokens (+15 থেকে +50)',
    ],
    rules: [
      'Tokens-এর নগদ মূল্য নেই এবং এটি হস্তান্তরযোগ্য নয়।',
      'ব্যালেন্স ও আনলক সংরক্ষণের জন্য সাইন ইন করুন।',
      'মিলন আনলক ২৪ ঘণ্টা থাকে; থিম ও ২য় দোষ স্থায়ী।',
    ],
  },
  mr: {
    title: 'Tokens आणि Plus मार्गदर्शक',
    subtitle: 'Cosmic Tokens आणि AstroDrop Plus चे सर्व फायदे आणि वापर.',
    balanceLabel: 'Cosmic Tokens',
    earnTitle: 'मोफत Tokens कसे मिळवायचे',
    spendTitle: 'Tokens कसे वापरायचे',
    compareTitle: 'Free विरुद्ध Cosmic Plus',
    freeLabel: 'कायम मोफत',
    plusLabel: 'Cosmic Plus',
    packsTitle: 'बंडल्स आणि Token पॅक',
    rulesTitle: 'महत्त्वाचे नियम',
    storeCta: 'स्टोअर उघडा',
    earnItems: [
      { badge: '+15', title: 'साइन-अप बोनस', desc: 'नवीन खात्यावर एकदाच +15 tokens (3 मोफत प्रश्नांसाठी).' },
      { badge: '+1 / दिवस', title: 'दैनिक चेक-इन', desc: 'साइन इन राहून रोज राशीभविष्य पाहिल्यावर +1 token.' },
      { badge: '+1 बोनस', title: 'स्ट्रीक माइलस्टोन', desc: '3, 5, 7, 10, 15, 20, 30... दिवसांवर अतिरिक्त +1 token.' },
      { badge: '+5 दोघांना', title: 'मित्रांना बोलवा', desc: 'COSMIC-XXXXXX कोड शेअर करा — दोघांना +5 tokens.' },
      { badge: '25% सूट', title: '20 दिवसांची लॉयल्टी सूट', desc: '20 दिवसांच्या स्ट्रीकवर Plus वर 25% सूट.' },
    ],
    spendItems: [
      { badge: '5', title: 'Ask the Stars प्रश्नोत्तरे', desc: 'वैयक्तिक AI उत्तर आणि शेअर करण्यायोग्य कार्ड.', icon: 'sparkles-outline' },
      { badge: '5 / 24ता', title: 'राशी जुळवणी', desc: 'कोणतीही जोडी 24 तासांसाठी अनलॉक करा (Plus मध्ये अमर्याद).', icon: 'heart-outline' },
      { badge: '5 एकदाच', title: '2रा वैदिक दोष', desc: 'पहिला दोष मोफत; 5 tokens ने दुसरा अनलॉक करा.', icon: 'planet-outline' },
      { badge: '25 कायमचे', title: 'अतिरिक्त थीम्स', desc: 'पसंतीची थीम कायमची अनलॉक करा.', icon: 'color-palette-outline' },
    ],
    freeItems: [
      'दैनिक, साप्ताहिक, मासिक राशीभविष्य (6 भाषा)',
      'दैनिक मीम व शेअर कार्ड',
      'D1–D12 कुंडली व पाश्चात्य चक्र, 36-गुण मिलन',
      '1ला दोष + 2 वैदिक योग, 2 मोफत थीम्स',
    ],
    plusItems: [
      'AI Vibe Check, Receipts व 5 जीवन क्षेत्रे',
      'सर्व 10 दोष, सर्व 10 योग व साडेसाती',
      'अमर्याद जुळवणी व सर्व 6 थीम्स',
      'प्रत्येक बंडलमध्ये बोनस Tokens (+15 ते +50)',
    ],
    rules: [
      'Tokens ला रोख मूल्य नाही आणि ते हस्तांतरित करता येत नाहीत.',
      'बॅलन्स सुरक्षित ठेवण्यासाठी साइन इन करा.',
      'जुळवणी अनलॉक 24 तास चालते; थीम व 2रा दोष कायमचे राहतात.',
    ],
  },
  ta: {
    title: 'Tokens & Plus வழிகாட்டி',
    subtitle: 'Cosmic Tokens மற்றும் AstroDrop Plus பலன்களும் பயன்பாட்டு விவரங்களும்.',
    balanceLabel: 'Cosmic Tokens',
    earnTitle: 'இலவச Tokens பெறுவது எப்படி',
    spendTitle: 'Tokens பயன்படுத்துவது எப்படி',
    compareTitle: 'Free vs Cosmic Plus',
    freeLabel: 'எப்போதும் இலவசம்',
    plusLabel: 'Cosmic Plus',
    packsTitle: 'தொகுப்புகள் & Token பேக்கள்',
    rulesTitle: 'முக்கிய குறிப்புகள்',
    storeCta: 'ஸ்டோரைத் திறக்கவும்',
    earnItems: [
      { badge: '+15', title: 'வரவேற்பு போனஸ்', desc: 'புதிய கணக்கிற்கு +15 tokens (3 இலவச கேள்விகள்).' },
      { badge: '+1 / நாள்', title: 'தினசரி செக்-இன்', desc: 'உள்நுழைந்து தினமும் படிக்க +1 token.' },
      { badge: '+1 போனஸ்', title: 'தொடர் மைல்கற்கள்', desc: '3, 5, 7, 10, 15, 20, 30... நாட்களில் கூடுதல் +1 token.' },
      { badge: '+5 இருவருக்கும்', title: 'நண்பரை அழைக்கவும்', desc: 'COSMIC-XXXXXX குறியீட்டைப் பகிருங்கள் — இருவருக்கும் +5 tokens.' },
      { badge: '25% தள்ளுபடி', title: '20-நாள் தொடர் பரிசு', desc: '20 நாள் தொடருக்கு Plus தொகுப்பில் 25% தள்ளுபடி.' },
    ],
    spendItems: [
      { badge: '5', title: 'Ask the Stars கேள்வி-பதில்', desc: 'உங்கள் ஜாதகத்திற்கேற்ற AI பதில் + பகிர்வு அட்டை.', icon: 'sparkles-outline' },
      { badge: '5 / 24மணி', title: 'ராசி பொருத்தம்', desc: '24 மணி நேரம் திறக்கலாம் (Plus-இல் வரம்பற்றது).', icon: 'heart-outline' },
      { badge: '5 ஒருமுறை', title: '2வது வேத தோஷம்', desc: '1வது இலவசம்; 5 tokens கொண்டு 2வது திறக்கலாம்.', icon: 'planet-outline' },
      { badge: '25 நிரந்தரம்', title: 'கூடுதல் தீம்கள்', desc: 'பிற தீம்களை நிரந்தரமாகத் திறக்கலாம்.', icon: 'color-palette-outline' },
    ],
    freeItems: [
      'தினசரி, வாராந்திர, மாதாந்திர ராசிபலன் (6 மொழிகள்)',
      'தினசரி மீம் & PNG பகிர்வு அட்டை',
      'D1–D12 கட்டங்கள், மேற்கத்திய சக்கரம் & 36-குண பொருத்தம்',
      '1வது தோஷம் + 2 யோகங்கள், 2 இலவச தீம்கள்',
    ],
    plusItems: [
      'AI Vibe Check, Receipts & 5 வாழ்க்கை பகுதிகள்',
      'அனைத்து 10 தோஷங்கள், 10 யோகங்கள் & ஏழரை சனி',
      'வரம்பற்ற பொருத்தம் & அனைத்து 6 தீம்கள்',
      'ஒவ்வொரு தொகுப்பிலும் போனஸ் Tokens (+15 முதல் +50)',
    ],
    rules: [
      'Tokens-க்கு பண மதிப்பு இல்லை; மாற்ற முடியாது.',
      'உங்கள் இருப்பு சேமிக்க உள்நுழையுங்கள்.',
      'பொருத்தம் 24 மணி நேரம் செல்லும்; தீம் & 2வது தோஷம் நிரந்தரமானவை.',
    ],
  },
  gu: {
    title: 'Tokens અને Plus માર્ગદર્શિકા',
    subtitle: 'Cosmic Tokens અને AstroDrop Plus ના તમામ લાભ અને ઉપયોગ.',
    balanceLabel: 'Cosmic Tokens',
    earnTitle: 'મફત Tokens કેવી રીતે મેળવવા',
    spendTitle: 'Tokens કેવી રીતે વાપરવા',
    compareTitle: 'Free વિરુદ્ધ Cosmic Plus',
    freeLabel: 'હંમેશા મફત',
    plusLabel: 'Cosmic Plus',
    packsTitle: 'બંડલ્સ અને Token પેક',
    rulesTitle: 'મહત્વપૂર્ણ માહિતી',
    storeCta: 'સ્ટોર ખોલો',
    earnItems: [
      { badge: '+15', title: 'સાઇન-અપ બોનસ', desc: 'નવું ખાતું બનાવવા પર એકવાર +15 tokens (3 મફત પ્રશ્નો).' },
      { badge: '+1 / દિવસ', title: 'ડેલી ચેક-ઇન', desc: 'સાઇન ઇન કરીને રોજ વાંચવા પર +1 token.' },
      { badge: '+1 બોનસ', title: 'સ્ટ્રીક માઇલસ્ટોન', desc: '3, 5, 7, 10, 15, 20, 30... દિવસે વધારાનું +1 token.' },
      { badge: '+5 બંનેને', title: 'મિત્રને આમંત્રિત કરો', desc: 'COSMIC-XXXXXX કોડ શેર કરો — બંનેને +5 tokens.' },
      { badge: '25% છૂટ', title: '20-દિવસની લોયલ્ટી છૂટ', desc: '20 દિવસની સ્ટ્રીક પર Plus બંડલમાં 25% છૂટ.' },
    ],
    spendItems: [
      { badge: '5', title: 'Ask the Stars પ્રશ્નોત્તરી', desc: 'વ્યક્તિગત AI જવાબ અને શેર કરી શકાય તેવું કાર્ડ.', icon: 'sparkles-outline' },
      { badge: '5 / 24ક', title: 'રાશિ મિલન', desc: '24 કલાક માટે અનલોક (Plus માં અમર્યાદિત).', icon: 'heart-outline' },
      { badge: '5 એકવાર', title: '2જો વૈદિક દોષ', desc: '1લો દોષ મફત; 5 tokens થી 2જો અનલોક કરો.', icon: 'planet-outline' },
      { badge: '25 કાયમી', title: 'વધારાની થીમ્સ', desc: 'પસંદગીની થીમ કાયમી અનલોક કરો.', icon: 'color-palette-outline' },
    ],
    freeItems: [
      'દૈનિક, સાપ્તાહિક, માસિક રાશિફળ (6 ભાષાઓ)',
      'દૈનિક મીમ અને શેર કાર્ડ',
      'D1–D12 કુંડળી, પશ્ચિમી ચક્ર અને 36-ગુણ મિલન',
      '1લો દોષ + 2 યોગ, 2 મફત થીમ્સ',
    ],
    plusItems: [
      'AI Vibe Check, Receipts અને 5 જીવન ક્ષેત્રો',
      'બધા 10 દોષ, બધા 10 યોગ અને સાડાસાતી',
      'અમર્યાદિત મિલન અને બધી 6 થીમ્સ',
      'દરેક બંડલમાં બોનસ Tokens (+15 થી +50)',
    ],
    rules: [
      'Tokens નું રોકડ મૂલ્ય નથી અને ટ્રાન્સફર થઈ શકતા નથી.',
      'બેલેન્સ અને સ્ટ્રીક સાચવવા સાઇન ઇન કરો.',
      'મિલન અનલોક 24 કલાક રહે છે; થીમ અને 2જો દોષ કાયમી રહે છે.',
    ],
  },
};

const BUNDLES_LIST = [
  { id: 'combo_annual', name: 'Cosmic Annual Bundle', extra: '+50 Tokens · 3-day trial' },
  { id: 'combo_starter', name: 'Starter Launch Pack', extra: '1 Month Plus + 40 Tokens' },
  { id: 'combo_monthly', name: 'Plus Monthly Pass', extra: '+15 Tokens / month' },
] as const;

const PACKS_LIST = [
  { id: 'pack_10', name: '10 Cosmic Tokens' },
  { id: 'pack_30', name: '30 Cosmic Tokens' },
  { id: 'pack_100', name: '100 Cosmic Tokens' },
] as const;

export function TokenGuideModal({
  visible,
  currentPlan = 'free',
  tokensBalance = 0,
  currentStreak = 0,
  onClose,
  onOpenStore,
}: TokenGuideModalProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { language } = useLanguage();
  const copy = GUIDE_COPY[language] ?? GUIDE_COPY.en;
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight ?? 28 : 16
  );
  const bottomInset = Math.max(insets.bottom, 16);

  const currency = useMemo(() => detectAppCurrency(), []);
  const hasLoyalty = currentStreak >= 20;

  return (
    <Modal visible={visible} animationType="slide" accessibilityLabel="Cosmic Tokens and Plus guide" onRequestClose={onClose}>
      <CosmicBackdrop>
        <View style={[styles.root, { paddingTop: topInset, paddingBottom: bottomInset }]}>
          <View style={styles.shell}>
            <View style={styles.topBar}>
              <View style={styles.titleWrap}>
                <Text style={[styles.topTitle, { color: ink.primary }]}>{copy.title}</Text>
                <Text style={[styles.topSub, { color: ink.muted }]}>{copy.subtitle}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close Tokens and Plus guide"
                onPress={onClose}
                style={[
                  styles.closeBtn,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Ionicons name="close" size={22} color={ink.primary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
            >
              <View
                style={[
                  styles.statusCard,
                  { backgroundColor: theme.surface, borderColor: theme.accentBorder },
                ]}
              >
                <View style={styles.statusLeft}>
                  <CosmicTokenBadge
                    value={String(tokensBalance)}
                    label={copy.balanceLabel}
                    iconSize={20}
                    fontSize={19}
                    color={theme.accent}
                    textColor={ink.primary}
                  />
                  <View>
                    <Text style={[styles.balanceHint, { color: ink.muted }]}>
                      {hasLoyalty
                        ? '20-day streak unlocked · 25% off Plus'
                        : `Streak: ${currentStreak}/20 days`}
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.planPill,
                    { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
                  ]}
                >
                  <Text style={[styles.planPillText, { color: theme.accent }]}>
                    {currentPlan === 'premium' ? 'PLUS' : 'FREE'}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View style={styles.sectionHeader}>
                  <Ionicons name="gift-outline" size={18} color={theme.accent} />
                  <Text style={[styles.sectionTitle, { color: ink.primary }]}>
                    {copy.earnTitle}
                  </Text>
                </View>
                {copy.earnItems.map((item, idx) => (
                  <View
                    key={item.title}
                    style={[
                      styles.rowItem,
                      idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                    ]}
                  >
                    <View style={styles.rowTextWrap}>
                      <Text style={[styles.rowTitle, { color: ink.primary }]}>{item.title}</Text>
                      <Text style={[styles.rowDesc, { color: ink.secondary }]}>{item.desc}</Text>
                    </View>
                    <CosmicTokenBadge
                      pill
                      value={item.badge}
                      label="Cosmic Tokens"
                      iconSize={11}
                      fontSize={11}
                      color={theme.accent}
                      textColor={theme.accent}
                      backgroundColor={theme.accentSoft}
                      borderColor={theme.accentBorder}
                    />
                  </View>
                ))}
              </View>

              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View style={styles.sectionHeader}>
                  <CosmicTokenIcon size={17} color={theme.accent} />
                  <Text style={[styles.sectionTitle, { color: ink.primary }]}>
                    {copy.spendTitle}
                  </Text>
                </View>
                {copy.spendItems.map((item, idx) => (
                  <View
                    key={item.title}
                    style={[
                      styles.rowItem,
                      idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={18}
                      color={theme.accent}
                      style={styles.rowIcon}
                    />
                    <View style={styles.rowTextWrap}>
                      <Text style={[styles.rowTitle, { color: ink.primary }]}>{item.title}</Text>
                      <Text style={[styles.rowDesc, { color: ink.secondary }]}>{item.desc}</Text>
                    </View>
                    <CosmicTokenBadge
                      pill
                      value={item.badge}
                      label="Cosmic Tokens"
                      iconSize={11}
                      fontSize={11}
                      color={theme.accent}
                      textColor={theme.accent}
                      backgroundColor={theme.accentSoft}
                      borderColor={theme.accentBorder}
                    />
                  </View>
                ))}
              </View>

              <Text style={[styles.standaloneHeading, { color: ink.primary }]}>
                {copy.compareTitle}
              </Text>
              <View style={styles.compareStack}>
                <View
                  style={[
                    styles.sectionCard,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}
                >
                  <Text style={[styles.compareTag, { color: ink.muted }]}>{copy.freeLabel}</Text>
                  {copy.freeItems.map((line) => (
                    <View key={line} style={styles.bulletRow}>
                      <Ionicons name="checkmark-circle-outline" size={16} color={ink.muted} />
                      <Text style={[styles.bulletText, { color: ink.secondary }]}>{line}</Text>
                    </View>
                  ))}
                </View>

                <View
                  style={[
                    styles.sectionCard,
                    { backgroundColor: theme.surface, borderColor: theme.accentBorder },
                  ]}
                >
                  <Text style={[styles.compareTag, { color: theme.accent }]}>
                    {copy.plusLabel}
                  </Text>
                  {copy.plusItems.map((line) => (
                    <View key={line} style={styles.bulletRow}>
                      <Ionicons name="checkmark-circle" size={16} color={theme.accent} />
                      <Text style={[styles.bulletText, { color: ink.primary }]}>{line}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View style={styles.sectionHeader}>
                  <Ionicons name="pricetag-outline" size={17} color={theme.accent} />
                  <Text style={[styles.sectionTitle, { color: ink.primary }]}>
                    {copy.packsTitle}
                  </Text>
                </View>
                {BUNDLES_LIST.map((bundle, idx) => {
                  const minor = getProductMinorAmount(bundle.id, currency);
                  const price = formatMinorPrice(
                    hasLoyalty ? Math.round(minor * 0.75) : minor,
                    currency,
                    PRODUCT_PRICING[bundle.id]?.suffix ?? ''
                  );
                  return (
                    <View
                      key={bundle.id}
                      style={[
                        styles.rowItem,
                        idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                      ]}
                    >
                      <View style={styles.rowTextWrap}>
                        <Text style={[styles.rowTitle, { color: ink.primary }]}>{bundle.name}</Text>
                        <Text style={[styles.rowDesc, { color: ink.muted }]}>{bundle.extra}</Text>
                      </View>
                      <Text style={[styles.priceText, { color: theme.accent }]}>{price}</Text>
                    </View>
                  );
                })}
                <View style={[styles.divider, { backgroundColor: theme.border }]} />
                {PACKS_LIST.map((pack, idx) => {
                  const price = formatMinorPrice(getProductMinorAmount(pack.id, currency), currency);
                  return (
                    <View
                      key={pack.id}
                      style={[
                        styles.rowItem,
                        idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                      ]}
                    >
                      <Text style={[styles.rowTitle, { color: ink.primary, flex: 1 }]}>
                        {pack.name}
                      </Text>
                      <Text style={[styles.priceText, { color: theme.accent }]}>{price}</Text>
                    </View>
                  );
                })}
              </View>

              <View
                style={[
                  styles.sectionCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View style={styles.sectionHeader}>
                  <Ionicons name="information-circle-outline" size={18} color={ink.muted} />
                  <Text style={[styles.sectionTitle, { color: ink.primary }]}>
                    {copy.rulesTitle}
                  </Text>
                </View>
                {copy.rules.map((rule) => (
                  <View key={rule} style={styles.bulletRow}>
                    <Text style={[styles.dot, { color: ink.muted }]}>•</Text>
                    <Text style={[styles.ruleText, { color: ink.secondary }]}>{rule}</Text>
                  </View>
                ))}
              </View>

              {onOpenStore ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={copy.storeCta}
                  style={[styles.ctaBtn, { backgroundColor: theme.accent }]}
                  onPress={() => {
                    onClose();
                    onOpenStore();
                  }}
                >
                  <Ionicons name="bag-handle-outline" size={18} color={ink.btnInk} />
                  <Text style={[styles.ctaText, { color: ink.btnInk }]}>{copy.storeCta}</Text>
                </Pressable>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </CosmicBackdrop>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 540,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  titleWrap: {
    flex: 1,
    gap: 3,
  },
  topTitle: {
    fontFamily: FONTS.display,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.1,
  },
  topSub: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 18,
  },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 36,
    gap: 14,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  balanceValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  balanceHint: {
    fontSize: 12,
    marginTop: 1,
  },
  planPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  planPillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  sectionCard: {
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
  },
  rowIcon: {
    marginTop: 1,
  },
  rowTextWrap: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  rowDesc: {
    fontSize: 12.5,
    lineHeight: 17.5,
  },
  badgePill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  standaloneHeading: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: -4,
    paddingHorizontal: 2,
  },
  compareStack: {
    gap: 12,
  },
  compareTag: {
    fontSize: 11.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    marginVertical: 2,
  },
  priceText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  dot: {
    fontSize: 14,
    lineHeight: 18,
    width: 10,
    textAlign: 'center',
  },
  ruleText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17.5,
  },
  ctaBtn: {
    marginTop: 4,
    minHeight: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
  },
  ctaText: {
    fontSize: 15,
    fontWeight: '800',
  },
});
