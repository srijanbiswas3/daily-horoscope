import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AppLanguage = 'en' | 'hi' | 'bn' | 'mr' | 'ta' | 'gu';

const LANGUAGE_STORAGE_KEY = 'daily_horoscope_language_v1';

export const SUPPORTED_LANGUAGES: {
  code: AppLanguage;
  nativeLabel: string;
  englishName: string;
}[] = [
  { code: 'en', nativeLabel: 'English', englishName: 'English' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishName: 'Hindi' },
  { code: 'bn', nativeLabel: 'বাংলা', englishName: 'Bengali' },
  { code: 'mr', nativeLabel: 'मराठी', englishName: 'Marathi' },
  { code: 'ta', nativeLabel: 'தமிழ்', englishName: 'Tamil' },
  { code: 'gu', nativeLabel: 'ગુજરાતી', englishName: 'Gujarati' },
];

export interface TranslationStrings {
  tabs: {
    today: string;
    ask: string;
    chart: string;
    explore: string;
    you: string;
  };
  greetings: {
    morning: string;
    afternoon: string;
    evening: string;
  };
  today: {
    daily: string;
    weekly: string;
    monthly: string;
    forecast: string;
    askStars: string;
    retry: string;
    switchHintVedic: string;
    switchHintWestern: string;
    signupBanner: string;
    birthTimeBothBanner: string;
    birthTimeOnlyBanner: string;
    birthCityOnlyBanner: string;
    guestTitle: string;
    guestBody: string;
    guestCta: string;
    share: string;
    copied: string;
  };
  card: {
    dailyReading: string;
    weeklyReading: string;
    monthlyReading: string;
    vibeCheck: string;
    cosmicPun: string;
    receipts: string;
    love: string;
    career: string;
    money: string;
    wellness: string;
    nextMove: string;
    feedbackPrompt: string;
    voteYes: string;
    voteKinda: string;
    voteNope: string;
    loadErrorTitle: string;
    loadErrorBody: string;
  };
  askStars: {
    title: string;
    subtitle: string;
    costNote: string;
    placeholder: string;
    askBtn: string;
    asking: string;
    errorReach: string;
    chips: readonly string[];
  };
  retention: {
    streak: string;
    readings: string;
    questions: string;
  };
  chart: {
    title: string;
    subtitle: string;
    subtitleVedic: string;
    subtitleWestern: string;
    guestCta: string;
    systemLabel: string;
    planetViewLabel: string;
    symbols: string;
    codes: string;
    doshaTitle: string;
    present: string;
    clear: string;
    hiddenDosha2: string;
    hiddenDosha3: string;
    revealDoshasPrefix: string;
    needTokensPrefix: string;
    unlockAllDoshas: string;
    lifeAreasTitle: string;
    loveConnections: string;
    careerFocus: string;
    healthBattery: string;
    wealthOpps: string;
    obstaclesTwists: string;
    unlockAll5: string;
  };
  explore: {
    title: string;
    subtitle: string;
    lunarPhase: string;
    illuminatedTonight: string;
    compatibility: string;
    signCompat: string;
    mulankCompat: string;
    birthNoCompat: string;
    zodiacTab: string;
    mulankTab: string;
    birthNumberTab: string;
    checkMatch: string;
    matchSuffix: string;
    allSignsTitle: string;
    numerology: string;
    zodiacs: string;
  };
  profile: {
    yourProfile: string;
    subtitle: string;
    birthProfileTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    dobLabel: string;
    birthTimeLabel: string;
    birthCityLabel: string;
    sunSignLabel: string;
    moonSignLabel: string;
    risingSignLabel: string;
    lagnaSignLabel: string;
    saveChanges: string;
    saving: string;
    astrologySystem: string;
    languageTitle: string;
    languageHint: string;
    notifications: string;
    reminderTime: string;
    cosmicStore: string;
    openStore: string;
    buyTokens: string;
    buyPlusTokens: string;
    inviteFriends: string;
    redeemTitle: string;
    redeemBtn: string;
    accountTitle: string;
    signedInAs: string;
    signIn: string;
    signInPlusTokens: string;
    createCloudAccount: string;
    signInSync: string;
    newHereCreate: string;
    alreadyAccountSignIn: string;
    signOut: string;
    deleteAccount: string;
    privacyPolicy: string;
    terms: string;
    disclaimer: string;
    themeTitle: string;
  };
  paywall: {
    title: string;
    checkoutTitle: string;
    currentPlan: string;
    free: string;
    plusActive: string;
    comboBundles: string;
    tokenPacks: string;
    couponTitle: string;
    applyCoupon: string;
    continuePayment: string;
    backToPlans: string;
    renewalNote: string;
  };
  welcome: {
    ctaSignup: string;
    exploreFirst: string;
    next: string;
  };
  auth: {
    title: string;
    subtitle: string;
    continueGoogle: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    createAccount: string;
    signIn: string;
    switchToSignIn: string;
    switchToSignUp: string;
    continueDevice: string;
  };
  onboarding: {
    title: string;
    subtitle: string;
    nameLabel: string;
    submitBtn: string;
  };
}

const TRANSLATIONS: Record<AppLanguage, TranslationStrings> = {
  en: {
    tabs: { today: 'Today', ask: 'Ask', chart: 'Chart', explore: 'Compatibility', you: 'Profile' },
    greetings: {
      morning: '🌅 Good Morning',
      afternoon: '☀️ Good Afternoon',
      evening: '🌙 Good Evening',
    },
    today: {
      daily: '✨ Daily',
      weekly: '📅 Weekly',
      monthly: '🗓️ Monthly',
      forecast: "Today's Horoscope",
      askStars: '🔮 Ask the Stars',
      retry: '🔄 Try Again',
      switchHintVedic: 'Not matching? Try switching to Western ✨',
      switchHintWestern: 'Not matching? Try switching to Vedic 🪔',
      signupBanner: '🎁 Sign up free to claim 15 Cosmic Tokens + 1 daily token',
      birthTimeBothBanner: 'Add birth time & city for your exact Lagna / Rising & houses.',
      birthTimeOnlyBanner: 'Add birth time for exact Lagna / Rising & Moon degree.',
      birthCityOnlyBanner: 'Add birth city for exact Lagna / Rising coordinates.',
      guestTitle: '✨ Unlock Your Personal Chart',
      guestBody: 'Enter your birth details to unlock your Sun, Moon, Lagna/Rising & daily insights. 🌙',
      guestCta: 'Enter Birth Details',
      share: 'Share',
      copied: 'Copied! ✅',
    },
    card: {
      dailyReading: '✨ Daily Reading',
      weeklyReading: '📅 Weekly Reading',
      monthlyReading: '🗓️ Monthly Reading',
      vibeCheck: '🌈 Vibe Check',
      cosmicPun: '😂 Cosmic Pun',
      receipts: '🧾 The Receipts (Why this fits you)',
      love: '💖 Love',
      career: '💼 Hustle',
      money: '💸 Money',
      wellness: '🌿 Wellness',
      nextMove: "🚀 Today's Move",
      feedbackPrompt: '💭 Did this reading hit today?',
      voteYes: '🎯 Spot on',
      voteKinda: '🤔 Kinda',
      voteNope: '🫠 Off today',
      loadErrorTitle: '☁️ Couldn’t load your reading',
      loadErrorBody: 'Check your internet connection and try again.',
    },
    askStars: {
      title: '🔮 Ask the Stars',
      subtitle: 'Get a personalized cosmic answer based on your chart. ✨',
      costNote: '🎁 3 free questions on signup (15 tokens) · 5 tokens per question.',
      placeholder: 'Ask anything (love, work, decisions)... ✨',
      askBtn: '✨ Ask (5 Tokens)',
      asking: '🔮 Reading the stars...',
      errorReach: 'Couldn’t reach the cosmic Q&A right now. Try again in a moment.',
      chips: [
        '🎯 What should I focus on today?',
        '💕 Any love or relationship shift?',
        '💼 Best move for work or money?',
      ],
    },
    retention: {
      streak: '🔥 Daily Streak',
      readings: '📖 Readings',
      questions: '💬 Questions',
    },
    chart: {
      title: '🪐 Vedic & Western Charts',
      subtitle: 'Switch between Sidereal (Lahiri) Vedic and Western Tropical insights, Dosha checks & Love, Career, Health, Wealth & Plot Twists.',
      subtitleVedic: '🪔 Sidereal (Lahiri) Vedic Kundli & Planetary Positions',
      subtitleWestern: '🌌 Tropical Western Natal Chart & Planetary Positions',
      guestCta: 'Enter Birth Details',
      systemLabel: 'System',
      planetViewLabel: 'Planet View',
      symbols: 'Symbols',
      codes: 'Codes',
      doshaTitle: '🪔 Dosha & Transit Check',
      present: 'Present',
      clear: 'Clear',
      hiddenDosha2: '🔒 Hidden Dosha Check #2',
      hiddenDosha3: '🔒 Hidden Dosha Check #3',
      revealDoshasPrefix: 'Reveal Dosha #2',
      needTokensPrefix: 'Need 5 Tokens',
      unlockAllDoshas: '✨ Unlock All 3 with Cosmic Plus',
      lifeAreasTitle: '🌈 Life Areas & Vibe Check',
      loveConnections: '💖 Love & Connections',
      careerFocus: '💼 Career & Focus',
      healthBattery: '🧘 Health & Social Battery',
      wealthOpps: '💰 Wealth & Opportunities',
      obstaclesTwists: '🌪️ Obstacles & Plot Twists',
      unlockAll5: '✨ Unlock All 5 with Cosmic Plus',
    },
    explore: {
      title: '💕 Compatibility',
      subtitle: 'Check Love, Marriage, Work, Friendship, Family & 36-Guna Kundli matches. ✨',
      lunarPhase: 'Lunar Phase',
      illuminatedTonight: 'illuminated tonight',
      compatibility: '💕 Compatibility',
      signCompat: 'Sign Compatibility',
      mulankCompat: 'Mulank Compatibility',
      birthNoCompat: 'Birth Number Compatibility',
      zodiacTab: 'Zodiac',
      mulankTab: 'Mulank',
      birthNumberTab: 'Birth No.',
      checkMatch: '💞 Check Compatibility',
      matchSuffix: '% Match',
      allSignsTitle: 'All 12 Zodiac Signs',
      numerology: 'Numerology',
      zodiacs: 'Zodiac Signs',
    },
    profile: {
      yourProfile: 'Your Cosmic Profile',
      subtitle: 'Manage your birth details, astrology mode, language, and account.',
      birthProfileTitle: 'Birth Profile',
      nameLabel: 'Name',
      namePlaceholder: 'Your name',
      dobLabel: 'Date of Birth',
      birthTimeLabel: 'Birth Time (Optional)',
      birthCityLabel: 'Birth City (Optional)',
      sunSignLabel: 'Sun Sign',
      moonSignLabel: 'Moon Sign',
      risingSignLabel: 'Rising Sign (Ascendant)',
      lagnaSignLabel: 'Lagna (Ascendant)',
      saveChanges: 'Save Changes',
      saving: 'Saving...',
      astrologySystem: 'Astrology System',
      languageTitle: 'App Language',
      languageHint: 'Zodiac names, Mulank, Kundli & Cosmic Tokens stay in English.',
      notifications: 'Daily Notifications',
      reminderTime: 'Reminder Time',
      cosmicStore: 'Cosmic Store & Plus',
      openStore: 'Open Cosmic Store',
      buyTokens: 'Buy More Cosmic Tokens',
      buyPlusTokens: 'Buy Plus Subscription & Tokens',
      inviteFriends: 'Invite Friends',
      redeemTitle: 'Have a friend’s referral code?',
      redeemBtn: 'Redeem Code',
      accountTitle: 'Account & Cloud Sync',
      signedInAs: 'Signed in as',
      signIn: 'Sign In / Register',
      signInPlusTokens: 'Sign In / Create Account (+15 Tokens)',
      createCloudAccount: 'Create Cloud Account',
      signInSync: 'Sign In & Sync',
      newHereCreate: 'New here? Create an account',
      alreadyAccountSignIn: 'Already have an account? Sign in',
      signOut: 'Sign Out',
      deleteAccount: 'Delete Account',
      privacyPolicy: 'Privacy Policy',
      terms: 'Terms',
      disclaimer: 'Disclaimer',
      themeTitle: 'Cosmic Theme',
    },
    paywall: {
      title: 'Cosmic Store & Plans',
      checkoutTitle: 'Checkout',
      currentPlan: 'Current Plan',
      free: 'FREE',
      plusActive: 'PLUS ACTIVE',
      comboBundles: 'Combo Bundles (Plus + Tokens)',
      tokenPacks: 'Cosmic Token Packs',
      couponTitle: 'Have a coupon or promo code?',
      applyCoupon: 'Apply',
      continuePayment: 'Continue to Payment Gateway',
      backToPlans: 'Back to Plans',
      renewalNote: 'Subscriptions auto-renew unless canceled at least 24 hours before renewal. For entertainment & personal reflection only.',
    },
    welcome: {
      ctaSignup: 'Sign Up & Claim 15 Free Tokens',
      exploreFirst: 'Explore First',
      next: 'Next',
    },
    auth: {
      title: 'AstroDrop',
      subtitle: 'Sign in with Google or Email to preserve your birth chart, Vedic doshas, streaks, and reading history across devices.',
      continueGoogle: 'Continue with Google',
      emailPlaceholder: 'Email address',
      passwordPlaceholder: 'Password (6+ chars)',
      createAccount: 'Create Account',
      signIn: 'Sign In',
      switchToSignIn: 'Already have an account? Sign in',
      switchToSignUp: 'New here? Create an account',
      continueDevice: 'Continue on This Device',
    },
    onboarding: {
      title: 'AstroDrop',
      subtitle: 'Enter your name and birth date to unlock your daily cosmic briefing, pun-filled vibe check, and real astrological receipts.',
      nameLabel: 'Your Name',
      submitBtn: 'Reveal My Horoscope',
    },
  },
  hi: {
    tabs: { today: 'आज', ask: 'पूछें', chart: 'कुंडली', explore: 'मिलान', you: 'प्रोफ़ाइल' },
    greetings: {
      morning: '🌅 सुप्रभात',
      afternoon: '☀️ शुभ दोपहर',
      evening: '🌙 शुभ संध्या',
    },
    today: {
      daily: '✨ दैनिक',
      weekly: '📅 साप्ताहिक',
      monthly: '🗓️ मासिक',
      forecast: 'आज का राशिफल',
      askStars: '🔮 सितारों से पूछें',
      retry: '🔄 पुनः प्रयास करें',
      switchHintVedic: 'मेल नहीं खा रहा? Western पर स्विच करें ✨',
      switchHintWestern: 'मेल नहीं खा रहा? Vedic पर स्विच करें 🪔',
      signupBanner: '🎁 15 Cosmic Tokens + 1 दैनिक टोकन पाने के लिए मुफ़्त साइन अप करें',
      birthTimeBothBanner: 'सटीक Lagna / Rising और भावों के लिए जन्म समय और शहर जोड़ें।',
      birthTimeOnlyBanner: 'सटीक Lagna / Rising और Moon अंश के लिए जन्म समय जोड़ें।',
      birthCityOnlyBanner: 'सटीक Lagna / Rising के लिए जन्म शहर जोड़ें।',
      guestTitle: '✨ अपनी जन्म कुंडली अनलॉक करें',
      guestBody: 'Sun, Moon, Lagna/Rising और दैनिक राशिफल देखने के लिए जन्म विवरण दर्ज करें। 🌙',
      guestCta: 'जन्म विवरण दर्ज करें',
      share: 'शेयर',
      copied: 'कॉपी हो गया! ✅',
    },
    card: {
      dailyReading: '✨ दैनिक राशिफल',
      weeklyReading: '📅 साप्ताहिक राशिफल',
      monthlyReading: '🗓️ मासिक राशिफल',
      vibeCheck: '🌈 आज का सार',
      cosmicPun: '😂 कॉस्मिक पंच',
      receipts: '🧾 ज्योतिषीय आधार',
      love: '💖 प्रेम',
      career: '💼 करियर',
      money: '💸 धन',
      wellness: '🌿 स्वास्थ्य',
      nextMove: '🚀 अगला कदम',
      feedbackPrompt: '💭 क्या यह आज आपसे मेल खाता है?',
      voteYes: '🎯 सटीक',
      voteKinda: '🤔 ठीक-ठाक',
      voteNope: '🫠 मेल नहीं',
      loadErrorTitle: '☁️ राशिफल लोड नहीं हो सका',
      loadErrorBody: 'अपना इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें।',
    },
    askStars: {
      title: '🔮 सितारों से पूछें',
      subtitle: 'अपनी कुंडली के आधार पर व्यक्तिगत उत्तर प्राप्त करें। ✨',
      costNote: '🎁 साइन अप पर 3 मुफ़्त प्रश्न (15 tokens) · प्रत्येक प्रश्न 5 tokens।',
      placeholder: 'प्रेम, करियर, समय या आज की ऊर्जा के बारे में पूछें... ✨',
      askBtn: '✨ पूछें (5 Tokens)',
      asking: '🔮 सितारों की गणना हो रही है...',
      errorReach: 'अभी कॉस्मिक प्रश्नोत्तरी से संपर्क नहीं हो सका। कुछ देर में पुनः प्रयास करें।',
      chips: [
        '🎯 आज मुझे किस पर ध्यान देना चाहिए?',
        '💕 क्या प्रेम या रिश्तों में कोई बदलाव है?',
        '💼 करियर या धन के लिए सबसे अच्छा कदम?',
      ],
    },
    retention: {
      streak: '🔥 दिन स्ट्रीक',
      readings: '📖 राशिफल',
      questions: '💬 प्रश्न',
    },
    chart: {
      title: '🪐 Vedic और Western चार्ट',
      subtitle: 'निरयण (Lahiri) Vedic और Western Tropical अंतर्दृष्टि, Dosha जांच और जीवन क्षेत्र देखें।',
      subtitleVedic: '🪔 निरयण (Lahiri) Vedic Kundli और ग्रह स्थिति',
      subtitleWestern: '🌌 Tropical Western Natal Chart और ग्रह स्थिति',
      guestCta: 'जन्म विवरण दर्ज करें',
      systemLabel: 'प्रणाली',
      planetViewLabel: 'ग्रह दृश्य',
      symbols: 'प्रतीक',
      codes: 'कोड',
      doshaTitle: '🪔 Dosha और गोचर जांच',
      present: 'उपस्थित',
      clear: 'स्पष्ट',
      hiddenDosha2: '🔒 छिपा हुआ Dosha जांच #2',
      hiddenDosha3: '🔒 छिपा हुआ Dosha जांच #3',
      revealDoshasPrefix: 'Dosha #2 देखें',
      needTokensPrefix: '5 Tokens चाहिए',
      unlockAllDoshas: '✨ Cosmic Plus के साथ सभी 3 अनलॉक करें',
      lifeAreasTitle: '🌈 जीवन क्षेत्र और आज का हाल',
      loveConnections: '💖 प्रेम और रिश्ते',
      careerFocus: '💼 करियर और फोकस',
      healthBattery: '🧘 स्वास्थ्य और ऊर्जा',
      wealthOpps: '💸 धन और अवसर',
      obstaclesTwists: '🌪️ बाधाएं और बदलाव',
      unlockAll5: '✨ Cosmic Plus के साथ सभी 5 अनलॉक करें',
    },
    explore: {
      title: '💕 मिलान',
      subtitle: 'प्रेम, विवाह, काम, दोस्ती, परिवार और 36-गुण कुंडली मिलान देखें। ✨',
      lunarPhase: 'चंद्र कला',
      illuminatedTonight: 'आज रात प्रकाशित',
      compatibility: '💕 मिलान (Compatibility)',
      signCompat: 'राशि मिलान',
      mulankCompat: 'Mulank मिलान',
      birthNoCompat: 'Birth Number मिलान',
      zodiacTab: 'राशि',
      mulankTab: 'Mulank',
      birthNumberTab: 'Birth No.',
      checkMatch: '💞 मिलान देखें',
      matchSuffix: '% मेल',
      allSignsTitle: 'सभी 12 राशियाँ',
      numerology: 'अंक ज्योतिष',
      zodiacs: 'राशियाँ (Zodiacs)',
    },
    profile: {
      yourProfile: 'आपकी प्रोफ़ाइल',
      subtitle: 'अपना जन्म विवरण, ज्योतिष प्रणाली, भाषा और खाता प्रबंधित करें।',
      birthProfileTitle: 'जन्म विवरण',
      nameLabel: 'नाम',
      namePlaceholder: 'आपका नाम',
      dobLabel: 'जन्म तिथि',
      birthTimeLabel: 'जन्म समय (वैकल्पिक)',
      birthCityLabel: 'जन्म शहर (वैकल्पिक)',
      sunSignLabel: 'Sun Sign',
      moonSignLabel: 'Moon Sign',
      risingSignLabel: 'Rising Sign (लग्न)',
      lagnaSignLabel: 'Lagna (लग्न)',
      saveChanges: 'बदलाव सहेजें',
      saving: 'सहेजा जा रहा है...',
      astrologySystem: 'ज्योतिष प्रणाली',
      languageTitle: 'ऐप भाषा',
      languageHint: 'राशि के नाम, Mulank, Kundli और Cosmic Tokens अंग्रेज़ी में ही रहते हैं।',
      notifications: 'दैनिक सूचनाएं',
      reminderTime: 'रिमाइंडर समय',
      cosmicStore: 'Cosmic Store और Plus',
      openStore: 'Cosmic Store खोलें',
      buyTokens: 'और Cosmic Tokens खरीदें',
      buyPlusTokens: 'Plus प्लान और Tokens खरीदें',
      inviteFriends: 'दोस्तों को आमंत्रित करें',
      redeemTitle: 'क्या आपके पास रेफरल कोड है?',
      redeemBtn: 'कोड लागू करें',
      accountTitle: 'क्लाउड खाता और सिंक',
      signedInAs: 'लॉगिन किया हुआ:',
      signIn: 'साइन इन / रजिस्टर',
      signInPlusTokens: 'साइन इन / खाता बनाएं (+15 Tokens)',
      createCloudAccount: 'क्लाउड खाता बनाएं',
      signInSync: 'साइन इन और सिंक करें',
      newHereCreate: 'नए हैं? खाता बनाएं',
      alreadyAccountSignIn: 'पहले से खाता है? साइन इन करें',
      signOut: 'साइन आउट',
      deleteAccount: 'खाता हटाएं',
      privacyPolicy: 'गोपनीयता नीति',
      terms: 'शर्तें',
      disclaimer: 'अस्वीकरण',
      themeTitle: 'कॉस्मिक थीम',
    },
    paywall: {
      title: 'Cosmic Store और प्लान',
      checkoutTitle: 'चेकआउट',
      currentPlan: 'वर्तमान प्लान',
      free: 'मुफ़्त',
      plusActive: 'PLUS सक्रिय',
      comboBundles: 'कॉम्बो बंडल (Plus + Tokens)',
      tokenPacks: 'Cosmic Token पैक',
      couponTitle: 'कूपन या प्रोमो कोड है?',
      applyCoupon: 'लागू करें',
      continuePayment: 'पेमेंट गेटवे पर जाएं',
      backToPlans: 'प्लान्स पर वापस जाएं',
      renewalNote: 'सदस्यता स्वतः नवीनीकृत होती है जब तक नवीनीकरण से 24 घंटे पहले रद्द न की जाए। केवल मनोरंजन और आत्म-चिंतन के लिए।',
    },
    welcome: {
      ctaSignup: 'साइन अप करें और 15 मुफ़्त Tokens पाएं',
      exploreFirst: 'पहले एक्सप्लोर करें',
      next: 'आगे बढ़ें',
    },
    auth: {
      title: 'AstroDrop',
      subtitle: 'सभी डिवाइस पर अपनी कुंडली, Dosha, स्ट्रीक और इतिहास सुरक्षित रखने के लिए Google या ईमेल से साइन इन करें।',
      continueGoogle: 'Google के साथ जारी रखें',
      emailPlaceholder: 'ईमेल पता',
      passwordPlaceholder: 'पासवर्ड (6+ अक्षर)',
      createAccount: 'खाता बनाएं',
      signIn: 'साइन इन करें',
      switchToSignIn: 'पहले से खाता है? साइन इन करें',
      switchToSignUp: 'नए हैं? खाता बनाएं',
      continueDevice: 'इसी डिवाइस पर जारी रखें',
    },
    onboarding: {
      title: 'AstroDrop',
      subtitle: 'अपना दैनिक राशिफल और व्यक्तिगत ज्योतिषीय विश्लेषण पाने के लिए नाम और जन्म तिथि दर्ज करें।',
      nameLabel: 'आपका नाम',
      submitBtn: 'मेरा राशिफल दिखाएं',
    },
  },
  bn: {
    tabs: { today: 'আজ', ask: 'প্রশ্ন', chart: 'কুষ্ঠি', explore: 'মিলন', you: 'প্রোফাইল' },
    greetings: { morning: '🌅 সুপ্রভাত', afternoon: '☀️ শুভ অপরাহ্ন', evening: '🌙 শুভ সন্ধ্যা' },
    today: {
      daily: '✨ দৈনিক', weekly: '📅 সাপ্তাহিক', monthly: '🗓️ মাসিক', forecast: 'আজকের রাশিফল',
      askStars: '🔮 তারাদের জিজ্ঞাসা করুন', retry: '🔄 আবার চেষ্টা করুন',
      switchHintVedic: 'মিলছে না? Western মোড চেষ্টা করুন ✨', switchHintWestern: 'মিলছে না? Vedic মোড চেষ্টা করুন 🪔',
      signupBanner: '🎁 ফ্রি সাইন আপ করে পান 15 Cosmic Tokens + প্রতিদিন 1 টোকেন',
      birthTimeBothBanner: 'সঠিক Lagna / Rising জানতে জন্মসময় ও শহর যোগ করুন।',
      birthTimeOnlyBanner: 'সঠিক Lagna / Rising জানতে জন্মসময় যোগ করুন।',
      birthCityOnlyBanner: 'সঠিক স্থানাঙ্কের জন্য জন্মশহর যোগ করুন।',
      guestTitle: '✨ আপনার ব্যক্তিগত কুষ্ঠি আনলক করুন',
      guestBody: 'Sun, Moon, Lagna/Rising ও দৈনিক রাশিফল দেখতে জন্মতথ্য দিন। 🌙',
      guestCta: 'জন্মতথ্য দিন', share: 'শেয়ার করুন', copied: 'কপি হয়েছে! ✅',
    },
    card: {
      dailyReading: '✨ দৈনিক রাশিফল', weeklyReading: '📅 সাপ্তাহিক রাশিফল', monthlyReading: '🗓️ মাসিক রাশিফল',
      vibeCheck: '🌈 কসমিক সারসংক্ষেপ', cosmicPun: '😂 কসমিক রসিকতা', receipts: '🧾 জ্যোতিষ ভিত্তি',
      love: '💖 প্রেম', career: '💼 ক্যারিয়ার', money: '💸 অর্থ', wellness: '🌿 স্বাস্থ্য', nextMove: '🚀 পরবর্তী পদক্ষেপ',
      feedbackPrompt: '💭 আজকের রাশিফল কি মিলল?', voteYes: '🎯 একদম', voteKinda: '🤔 মোটামুটি', voteNope: '🫠 আজ না',
      loadErrorTitle: 'রাশিফল লোড করা যায়নি', loadErrorBody: 'ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।',
    },
    askStars: {
      title: '🔮 তারাদের জিজ্ঞাসা করুন', subtitle: 'আপনার কুষ্ঠির ভিত্তিতে ব্যক্তিগত উত্তর পান। ✨',
      costNote: '🎁 সাইন-আপে ৩টি ফ্রি প্রশ্ন (15 tokens) · প্রতিটি প্রশ্নে 5 tokens।', placeholder: 'প্রেম, ক্যারিয়ার বা আজকের দিন নিয়ে প্রশ্ন করুন... ✨',
      askBtn: '✨ জিজ্ঞাসা (5 Tokens)', asking: '🔮 তারাদের পরামর্শ নেওয়া হচ্ছে...',
      errorReach: 'এখন উত্তর পাওয়া যায়নি। কিছুক্ষণ পর চেষ্টা করুন।',
      chips: ['🎯 আজ কিসে মনোযোগ দেব?', '💕 প্রেম বা সম্পর্কে কোনো পরিবর্তন?', '💼 কাজ বা অর্থের জন্য সেরা পদক্ষেপ?'],
    },
    retention: { streak: '🔥 দৈনিক স্ট্রিক', readings: '📖 পাঠ', questions: '💬 প্রশ্ন' },
    chart: {
      title: '🪐 Vedic ও Western কুষ্ঠি', subtitle: 'Vedic (Lahiri) ও Western Tropical, Dosha এবং জীবন ক্ষেত্র দেখুন।',
      subtitleVedic: '🪔 Vedic Kundli (Lahiri) ও গ্রহ অবস্থান', subtitleWestern: '🌌 Western Tropical Natal Chart ও গ্রহ অবস্থান',
      guestCta: 'জন্মতথ্য দিন', systemLabel: 'পদ্ধতি', planetViewLabel: 'প্রদর্শন', symbols: 'চিহ্ন', codes: 'কোড',
      doshaTitle: '🪔 Dosha ও গোচর', present: 'উপস্থিত', clear: 'মুক্ত',
      hiddenDosha2: '🔒 গোপন Dosha #2', hiddenDosha3: '🔒 গোপন Dosha #3',
      revealDoshasPrefix: 'Dosha #2 দেখুন', needTokensPrefix: '5 Tokens প্রয়োজন', unlockAllDoshas: '✨ Cosmic Plus দিয়ে সব 3টি খুলুন',
      lifeAreasTitle: '🌈 জীবন ক্ষেত্র ও ভাইব', loveConnections: '💖 প্রেম ও সম্পর্ক', careerFocus: '💼 ক্যারিয়ার ও লক্ষ্য',
      healthBattery: '🧘 স্বাস্থ্য ও শক্তি', wealthOpps: '💸 অর্থ ও সুযোগ', obstaclesTwists: '🌪️ বাধা ও পরিবর্তন', unlockAll5: '✨ Cosmic Plus দিয়ে সব 5টি খুলুন',
    },
    explore: {
      title: '💕 মিলন', subtitle: 'প্রেম, বিবাহ, কাজ, বন্ধুত্ব, পরিবার ও ৩৬-গুণ কুষ্ঠি মিলন দেখুন। ✨',
      lunarPhase: 'চন্দ্রকলা', illuminatedTonight: 'আজ রাতে আলোকিত', compatibility: '💕 মিলন',
      signCompat: 'রাশি মিলন', mulankCompat: 'Mulank মিলন', birthNoCompat: 'Birth Number মিলন',
      zodiacTab: 'রাশি', mulankTab: 'Mulank', birthNumberTab: 'Birth No.',
      checkMatch: '💞 মিলন দেখুন', matchSuffix: '% মিল', allSignsTitle: 'সব ১২টি রাশি', numerology: 'সংখ্যাতত্ত্ব', zodiacs: 'রাশিচক্র',
    },
    profile: {
      yourProfile: 'আপনার প্রোফাইল', subtitle: 'জন্মতথ্য, পদ্ধতি, ভাষা ও অ্যাকাউন্ট পরিচালনা করুন।',
      birthProfileTitle: 'জন্ম প্রোফাইল', nameLabel: 'নাম', namePlaceholder: 'আপনার নাম',
      dobLabel: 'জন্মতারিখ', birthTimeLabel: 'জন্মসময় (ঐচ্ছিক)', birthCityLabel: 'জন্মশহর (ঐচ্ছিক)',
      sunSignLabel: 'Sun Sign', moonSignLabel: 'Moon Sign', risingSignLabel: 'Rising Sign', lagnaSignLabel: 'Lagna',
      saveChanges: 'সংরক্ষণ করুন', saving: 'সংরক্ষণ হচ্ছে...', astrologySystem: 'জ্যোতিষ পদ্ধতি',
      languageTitle: 'অ্যাপের ভাষা', languageHint: 'রাশির নাম, Mulank, Kundli ও Cosmic Tokens ইংরেজিতে থাকে।',
      notifications: 'দৈনিক বিজ্ঞপ্তি', reminderTime: 'রিমাইন্ডার সময়', cosmicStore: 'Cosmic Store ও Plus',
      openStore: 'Cosmic Store খুলুন', buyTokens: 'আরও Cosmic Tokens কিনুন', buyPlusTokens: 'Plus ও Tokens নিন',
      inviteFriends: 'বন্ধুদের আমন্ত্রণ জানান', redeemTitle: 'রেফারেল কোড আছে?', redeemBtn: 'কোড ব্যবহার করুন',
      accountTitle: 'অ্যাকাউন্ট ও সিঙ্ক', signedInAs: 'লগইন আছেন', signIn: 'সাইন ইন / সাইন আপ',
      signInPlusTokens: 'সাইন ইন / অ্যাকাউন্ট (+15 Tokens)', createCloudAccount: 'ক্লাউড অ্যাকাউন্ট তৈরি করুন',
      signInSync: 'সাইন ইন ও সিঙ্ক', newHereCreate: 'নতুন? অ্যাকাউন্ট তৈরি করুন', alreadyAccountSignIn: 'আগে থেকেই অ্যাকাউন্ট আছে? সাইন ইন',
      signOut: 'সাইন আউট', deleteAccount: 'অ্যাকাউন্ট মুছুন', privacyPolicy: 'গোপনীয়তা', terms: 'শর্তাবলী', disclaimer: 'সতর্কতা', themeTitle: 'কসমিক থিম',
    },
    paywall: {
      title: 'Cosmic Store ও প্ল্যান', checkoutTitle: 'পেমেন্ট', currentPlan: 'বর্তমান প্ল্যান',
      free: 'ফ্রি', plusActive: 'PLUS সক্রিয়', comboBundles: 'কম্বো বান্ডেল (Plus + Tokens)',
      tokenPacks: 'Cosmic Token প্যাক', couponTitle: 'কুপন কোড আছে?', applyCoupon: 'প্রয়োগ করুন',
      continuePayment: 'পেমেন্টে এগিয়ে যান', backToPlans: 'প্ল্যানে ফিরে যান',
      renewalNote: 'নবায়নের ২৪ ঘণ্টা আগে বাতিল না করলে সাবস্ক্রিপশন স্বয়ংক্রিয়ভাবে নবায়ন হবে। শুধুমাত্র বিনোদনের জন্য।',
    },
    welcome: { ctaSignup: 'সাইন আপ করে 15 ফ্রি Tokens পান', exploreFirst: 'আগে ঘুরে দেখুন', next: 'পরবর্তী' },
    auth: {
      title: 'AstroDrop', subtitle: 'কুষ্ঠি, Dosha, স্ট্রিক ও ইতিহাস সেভ রাখতে Google বা ইমেইল দিয়ে লগইন করুন।',
      continueGoogle: 'Google দিয়ে চালিয়ে যান', emailPlaceholder: 'ইমেইল ঠিকানা', passwordPlaceholder: 'পাসওয়ার্ড (8+ অক্ষর)',
      createAccount: 'অ্যাকাউন্ট তৈরি করুন', signIn: 'সাইন ইন', switchToSignIn: 'অ্যাকাউন্ট আছে? সাইন ইন করুন',
      switchToSignUp: 'নতুন? অ্যাকাউন্ট তৈরি করুন', continueDevice: 'এই ডিভাইসে চালিয়ে যান',
    },
    onboarding: {
      title: 'AstroDrop', subtitle: 'দৈনিক রাশিফল ও ব্যক্তিগত বিশ্লেষণ পেতে নাম ও জন্মতারিখ দিন।',
      nameLabel: 'আপনার নাম', submitBtn: 'আমার রাশিফল দেখান',
    },
  },
  mr: {
    tabs: { today: 'आज', ask: 'विचारा', chart: 'कुंडली', explore: 'जुळवणी', you: 'प्रोफाइल' },
    greetings: { morning: '🌅 शुभ सकाळ', afternoon: '☀️ शुभ दुपार', evening: '🌙 शुभ संध्याकाळ' },
    today: {
      daily: '✨ दैनिक', weekly: '📅 साप्ताहिक', monthly: '🗓️ मासिक', forecast: 'आजचे राशिभविष्य',
      askStars: '🔮 ताऱ्यांना विचारा', retry: '🔄 पुन्हा प्रयत्न करा',
      switchHintVedic: 'जुळत नाही? Western वापरून पहा ✨', switchHintWestern: 'जुळत नाही? Vedic वापरून पहा 🪔',
      signupBanner: '🎁 मोफत साइन अप करा आणि मिळवा 15 Cosmic Tokens + दररोज 1 टोकन',
      birthTimeBothBanner: 'अचूक Lagna / Rising साठी जन्मवेळ आणि शहर जोडा.',
      birthTimeOnlyBanner: 'अचूक Lagna / Rising साठी जन्मवेळ जोडा.',
      birthCityOnlyBanner: 'अचूक निर्देशांकासाठी जन्मशहर जोडा.',
      guestTitle: '✨ तुमची वैयक्तिक कुंडली अनलॉक करा',
      guestBody: 'Sun, Moon, Lagna/Rising आणि दैनिक भविष्य पाहण्यासाठी जन्मतपशील भरा. 🌙',
      guestCta: 'जन्मतपशील भरा', share: 'शेअर करा', copied: 'कॉपी झाले! ✅',
    },
    card: {
      dailyReading: '✨ दैनिक भविष्य', weeklyReading: '📅 साप्ताहिक भविष्य', monthlyReading: '🗓️ मासिक भविष्य',
      vibeCheck: '🌈 कॉस्मिक सारांश', cosmicPun: '😂 कॉस्मिक विनोद', receipts: '🧾 ज्योतिषीय आधार',
      love: '💖 प्रेम', career: '💼 करिअर', money: '💸 पैसा', wellness: '🌿 आरोग्य', nextMove: '🚀 पुढील पाऊल',
      feedbackPrompt: '💭 आजचे भविष्य कितपत जुळले?', voteYes: '🎯 अचूक', voteKinda: '🤔 काहीसे', voteNope: '🫠 आज नाही',
      loadErrorTitle: 'राशिभविष्य लोड होऊ शकले नाही', loadErrorBody: 'इंटरनेट कनेक्शन तपासा आणि पुन्हा प्रयत्न करा.',
    },
    askStars: {
      title: '🔮 ताऱ्यांना विचारा', subtitle: 'तुमच्या कुंडलीनुसार वैयक्तिक उत्तर मिळवा. ✨',
      costNote: '🎁 साइन अपवर ३ मोफत प्रश्न (15 tokens) · प्रत्येक प्रश्नासाठी 5 tokens।', placeholder: 'प्रेम, करिअर किंवा आजच्या उर्जेबद्दल विचारा... ✨',
      askBtn: '✨ विचारा (5 Tokens)', asking: '🔮 ग्रहस्थिती पाहत आहोत...',
      errorReach: 'सध्या उत्तर मिळू शकले नाही. थोड्या वेळाने प्रयत्न करा.',
      chips: ['🎯 आज कशावर लक्ष केंद्रित करू?', '💕 प्रेम किंवा नातेसंबंधात बदल?', '💼 काम किंवा पैशासाठी सर्वोत्तम पाऊल?'],
    },
    retention: { streak: '🔥 दैनिक स्ट्रीक', readings: '📖 वाचन', questions: '💬 प्रश्न' },
    chart: {
      title: '🪐 Vedic आणि Western कुंडली', subtitle: 'Vedic (Lahiri), Western Tropical, Dosha आणि जीवन क्षेत्रे पहा.',
      subtitleVedic: '🪔 Vedic Kundli (Lahiri) आणि ग्रह स्थिती', subtitleWestern: '🌌 Western Tropical Natal Chart आणि ग्रह स्थिती',
      guestCta: 'जन्मतपशील भरा', systemLabel: 'पद्धत', planetViewLabel: 'दृश्य', symbols: 'चिन्हे', codes: 'कोड',
      doshaTitle: '🪔 Dosha आणि गोचर', present: 'आहे', clear: 'नाही',
      hiddenDosha2: '🔒 लपलेला Dosha #2', hiddenDosha3: '🔒 लपलेला Dosha #3',
      revealDoshasPrefix: 'Dosha #2 पहा', needTokensPrefix: '5 Tokens आवश्यक', unlockAllDoshas: '✨ Cosmic Plus सह तिन्ही अनलॉक करा',
      lifeAreasTitle: '🌈 जीवन क्षेत्रे आणि व्हाइब', loveConnections: '💖 प्रेम आणि नाती', careerFocus: '💼 करिअर आणि ध्येय',
      healthBattery: '🧘 आरोग्य आणि ऊर्जा', wealthOpps: '💸 संपत्ती आणि संधी', obstaclesTwists: '🌪️ अडथळे आणि वळणे', unlockAll5: '✨ Cosmic Plus सह सर्व 5 अनलॉक करा',
    },
    explore: {
      title: '💕 जुळवणी', subtitle: 'प्रेम, विवाह, काम, मैत्री, कुटुंब आणि ३६-गुण कुंडली मिलन पहा. ✨',
      lunarPhase: 'चंद्रकला', illuminatedTonight: 'आज रात्री प्रकाशित', compatibility: '💕 जुळवणी',
      signCompat: 'राशी जुळवणी', mulankCompat: 'Mulank जुळवणी', birthNoCompat: 'Birth Number जुळवणी',
      zodiacTab: 'राशी', mulankTab: 'Mulank', birthNumberTab: 'Birth No.',
      checkMatch: '💞 जुळवणी पहा', matchSuffix: '% जुळणी', allSignsTitle: 'सर्व १२ राशी', numerology: 'अंकशास्त्र', zodiacs: 'राशीचक्र',
    },
    profile: {
      yourProfile: 'तुमचे प्रोफाइल', subtitle: 'जन्मतपशील, पद्धत, भाषा आणि खाते व्यवस्थापित करा.',
      birthProfileTitle: 'जन्म प्रोफाइल', nameLabel: 'नाव', namePlaceholder: 'तुमचे नाव',
      dobLabel: 'जन्मतारीख', birthTimeLabel: 'जन्मवेळ (ऐच्छिक)', birthCityLabel: 'जन्मशहर (ऐच्छिक)',
      sunSignLabel: 'Sun Sign', moonSignLabel: 'Moon Sign', risingSignLabel: 'Rising Sign', lagnaSignLabel: 'Lagna',
      saveChanges: 'जतन करा', saving: 'जतन होत आहे...', astrologySystem: 'ज्योतिष पद्धत',
      languageTitle: 'ॲपची भाषा', languageHint: 'राशींची नावे, Mulank, Kundli आणि Cosmic Tokens इंग्रजीत राहतात.',
      notifications: 'दैनिक सूचना', reminderTime: 'रिमाइंडर वेळ', cosmicStore: 'Cosmic Store आणि Plus',
      openStore: 'Cosmic Store उघडा', buyTokens: 'अधिक Cosmic Tokens घ्या', buyPlusTokens: 'Plus आणि Tokens घ्या',
      inviteFriends: 'मित्रांना आमंत्रित करा', redeemTitle: 'रेफरल कोड आहे का?', redeemBtn: 'कोड वापरा',
      accountTitle: 'खाते आणि सिंक', signedInAs: 'लॉगिन', signIn: 'साइन इन / साइन अप',
      signInPlusTokens: 'साइन इन / खाते (+15 Tokens)', createCloudAccount: 'क्लाउड खाते तयार करा',
      signInSync: 'साइन इन आणि सिंक', newHereCreate: 'नवीन आहात? खाते तयार करा', alreadyAccountSignIn: 'आधीच खाते आहे? साइन इन करा',
      signOut: 'साइन आऊट', deleteAccount: 'खाते हटवा', privacyPolicy: 'गोपनीयता', terms: 'अटी', disclaimer: 'सूचना', themeTitle: 'कॉस्मिक थीम',
    },
    paywall: {
      title: 'Cosmic Store आणि प्लॅन', checkoutTitle: 'पेमेंट', currentPlan: 'सध्याचा प्लॅन',
      free: 'मोफत', plusActive: 'PLUS सुरू', comboBundles: 'कॉम्बो पॅक (Plus + Tokens)',
      tokenPacks: 'Cosmic Token पॅक', couponTitle: 'कूपन कोड आहे का?', applyCoupon: 'लागू करा',
      continuePayment: 'पेमेंटकडे जा', backToPlans: 'प्लॅनवर परत जा',
      renewalNote: 'नूतनीकरणाच्या २४ तास आधी रद्द न केल्यास सदस्यत्व आपोआप सुरू राहील. केवळ मनोरंजनासाठी.',
    },
    welcome: { ctaSignup: 'साइन अप करा आणि 15 मोफत Tokens मिळवा', exploreFirst: 'आधी पहा', next: 'पुढे' },
    auth: {
      title: 'AstroDrop', subtitle: 'तुमची कुंडली, Dosha, स्ट्रीक आणि इतिहास जतन करण्यासाठी Google किंवा ईमेलने साइन इन करा.',
      continueGoogle: 'Google सह सुरू ठेवा', emailPlaceholder: 'ईमेल पत्ता', passwordPlaceholder: 'पासवर्ड (8+ अक्षरे)',
      createAccount: 'खाते तयार करा', signIn: 'साइन इन', switchToSignIn: 'खाते आहे का? साइन इन करा',
      switchToSignUp: 'नवीन आहात? खाते तयार करा', continueDevice: 'या डिव्हाइसवर सुरू ठेवा',
    },
    onboarding: {
      title: 'AstroDrop', subtitle: 'तुमचे दैनिक राशिभविष्य मिळवण्यासाठी नाव आणि जन्मतारीख भरा.',
      nameLabel: 'तुमचे नाव', submitBtn: 'माझे राशिभविष्य दाखवा',
    },
  },
  ta: {
    tabs: { today: 'இன்று', ask: 'கேள்', chart: 'ஜாதகம்', explore: 'பொருத்தம்', you: 'சுயவிவரம்' },
    greetings: { morning: '🌅 காலை வணக்கம்', afternoon: '☀️ மதிய வணக்கம்', evening: '🌙 மாலை வணக்கம்' },
    today: {
      daily: '✨ தினசரி', weekly: '📅 வாராந்திரம்', monthly: '🗓️ மாதாந்திரம்', forecast: 'இன்றைய ராசிபலன்',
      askStars: '🔮 நட்சத்திரங்களிடம் கேளுங்கள்', retry: '🔄 மீண்டும் முயற்சிக்கவும்',
      switchHintVedic: 'பொருந்தவில்லையா? Western முயற்சிக்கவும் ✨', switchHintWestern: 'பொருந்தவில்லையா? Vedic முயற்சிக்கவும் 🪔',
      signupBanner: '🎁 இலவசமாக இணைந்து 15 Cosmic Tokens + தினமும் 1 டோக்கன் பெறுங்கள்',
      birthTimeBothBanner: 'துல்லியமான Lagna / Rising அறிய பிறந்த நேரம் மற்றும் ஊரைச் சேர்க்கவும்.',
      birthTimeOnlyBanner: 'துல்லியமான Lagna / Rising அறிய பிறந்த நேரத்தைச் சேர்க்கவும்.',
      birthCityOnlyBanner: 'துல்லியமான இருப்பிடத்திற்கு பிறந்த ஊரைச் சேர்க்கவும்.',
      guestTitle: '✨ உங்கள் தனிப்பயன் ஜாதகத்தைத் திறக்கவும்',
      guestBody: 'Sun, Moon, Lagna/Rising மற்றும் தினசரி பலன்களைக் காண பிறப்பு விவரங்களை உள்ளிடவும். 🌙',
      guestCta: 'விவரங்களை உள்ளிடவும்', share: 'பகிரவும்', copied: 'நகலெடுக்கப்பட்டது! ✅',
    },
    card: {
      dailyReading: '✨ தினசரி பலன்', weeklyReading: '📅 வாராந்திர பலன்', monthlyReading: '🗓️ மாதாந்திர பலன்',
      vibeCheck: '🌈 காஸ்மிக் சுருக்கம்', cosmicPun: '😂 காஸ்மிக் நகைச்சுவை', receipts: '🧾 ஜோதிட ஆதாரம்',
      love: '💖 காதல்', career: '💼 தொழில்', money: '💸 பணம்', wellness: '🌿 நலம்', nextMove: '🚀 அடுத்த படி',
      feedbackPrompt: '💭 இன்றைய பலன் பொருந்தியதா?', voteYes: '🎯 துல்லியம்', voteKinda: '🤔 ஓரளவு', voteNope: '🫠 இல்லை',
      loadErrorTitle: 'பலன்களை ஏற்ற முடியவில்லை', loadErrorBody: 'இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
    },
    askStars: {
      title: '🔮 நட்சத்திரங்களிடம் கேளுங்கள்', subtitle: 'உங்கள் ஜாதக அடிப்படையில் தனிப்பயன் பதில் பெறுங்கள். ✨',
      costNote: '🎁 பதிவில் 3 இலவச கேள்விகள் (15 tokens) · ஒரு கேள்விக்கு 5 tokens.', placeholder: 'காதல், தொழில் அல்லது இன்றைய ஆற்றல் பற்றிக் கேளுங்கள்... ✨',
      askBtn: '✨ கேள் (5 Tokens)', asking: '🔮 கிரக நிலைகளைப் பார்க்கிறோம்...',
      errorReach: 'தற்போது பதில் பெற முடியவில்லை. சிறிது நேரம் கழித்து முயற்சிக்கவும்.',
      chips: ['🎯 இன்று எதில் கவனம் செலுத்த வேண்டும்?', '💕 காதல் அல்லது உறவில் மாற்றம் உண்டா?', '💼 வேலை அல்லது பணத்தில் சிறந்த முடிவு?'],
    },
    retention: { streak: '🔥 தினசரி தொடர்', readings: '📖 பலன்கள்', questions: '💬 கேள்விகள்' },
    chart: {
      title: '🪐 Vedic & Western ஜாதகம்', subtitle: 'Vedic (Lahiri), Western Tropical, Dosha மற்றும் வாழ்க்கை பகுதிகளைக் காண்க.',
      subtitleVedic: '🪔 Vedic Kundli (Lahiri) & கிரக நிலைகள்', subtitleWestern: '🌌 Western Tropical Natal Chart & கிரக நிலைகள்',
      guestCta: 'விவரங்களை உள்ளிடவும்', systemLabel: 'முறை', planetViewLabel: 'காட்சி', symbols: 'சின்னங்கள்', codes: 'குறியீடுகள்',
      doshaTitle: '🪔 Dosha & பெயர்ச்சி', present: 'உள்ளது', clear: 'இல்லை',
      hiddenDosha2: '🔒 மறைக்கப்பட்ட Dosha #2', hiddenDosha3: '🔒 மறைக்கப்பட்ட Dosha #3',
      revealDoshasPrefix: 'Dosha #2 காண்க', needTokensPrefix: '5 Tokens தேவை', unlockAllDoshas: '✨ Cosmic Plus மூலம் 3-ஐயும் திறக்கவும்',
      lifeAreasTitle: '🌈 வாழ்க்கை பகுதிகள் & வைப்', loveConnections: '💖 காதல் & உறவுகள்', careerFocus: '💼 தொழில் & கவனம்',
      healthBattery: '🧘 உடல்நலம் & ஆற்றல்', wealthOpps: '💸 செல்வம் & வாய்ப்புகள்', obstaclesTwists: '🌪️ தடைகள் & திருப்பங்கள்', unlockAll5: '✨ Cosmic Plus மூலம் 5-ஐயும் திறக்கவும்',
    },
    explore: {
      title: '💕 பொருத்தம்', subtitle: 'காதல், திருமணம், வேலை, நட்பு, குடும்பம் & 36-குண குண்டலி பொருத்தம். ✨',
      lunarPhase: 'சந்திர கலை', illuminatedTonight: 'இன்று இரவு ஒளிரும்', compatibility: '💕 பொருத்தம்',
      signCompat: 'ராசி பொருத்தம்', mulankCompat: 'Mulank பொருத்தம்', birthNoCompat: 'Birth Number பொருத்தம்',
      zodiacTab: 'ராசி', mulankTab: 'Mulank', birthNumberTab: 'Birth No.',
      checkMatch: '💞 பொருத்தம் காண்க', matchSuffix: '% பொருத்தம்', allSignsTitle: '12 ராசிகள்', numerology: 'எண் கணிதம்', zodiacs: 'ராசிச்சக்கரம்',
    },
    profile: {
      yourProfile: 'உங்கள் சுயவிவரம்', subtitle: 'பிறப்பு விவரம், முறை, மொழி மற்றும் கணக்கை நிர்வகிக்கவும்.',
      birthProfileTitle: 'பிறப்பு சுயவிவரம்', nameLabel: 'பெயர்', namePlaceholder: 'உங்கள் பெயர்',
      dobLabel: 'பிறந்த தேதி', birthTimeLabel: 'பிறந்த நேரம் (விருப்பம்)', birthCityLabel: 'பிறந்த ஊர் (விருப்பம்)',
      sunSignLabel: 'Sun Sign', moonSignLabel: 'Moon Sign', risingSignLabel: 'Rising Sign', lagnaSignLabel: 'Lagna',
      saveChanges: 'சேமிக்கவும்', saving: 'சேமிக்கிறது...', astrologySystem: 'ஜோதிட முறை',
      languageTitle: 'பயன்பாட்டு மொழி', languageHint: 'ராசி பெயர்கள், Mulank, Kundli மற்றும் Cosmic Tokens ஆங்கிலத்தில் இருக்கும்.',
      notifications: 'தினசரி அறிவிப்புகள்', reminderTime: 'நினைவூட்டல் நேரம்', cosmicStore: 'Cosmic Store & Plus',
      openStore: 'Cosmic Store திற', buyTokens: 'மேலும் Cosmic Tokens வாங்க', buyPlusTokens: 'Plus & Tokens பெறுக',
      inviteFriends: 'நண்பர்களை அழைக்கவும்', redeemTitle: 'பரிந்துரை குறியீடு உள்ளதா?', redeemBtn: 'குறியீட்டைப் பயன்படுத்துக',
      accountTitle: 'கணக்கு & ஒத்திசைவு', signedInAs: 'உள்நுழைந்த கணக்கு', signIn: 'உள்நுழை / பதிவு',
      signInPlusTokens: 'உள்நுழை / கணக்கு (+15 Tokens)', createCloudAccount: 'கணக்கு உருவாக்குக',
      signInSync: 'உள்நுழைந்து ஒத்திசை', newHereCreate: 'புதியவரா? கணக்கு உருவாக்கவும்', alreadyAccountSignIn: 'கணக்கு உள்ளதா? உள்நுழையவும்',
      signOut: 'வெளியேறு', deleteAccount: 'கணக்கை நீக்கு', privacyPolicy: 'தனியுரிமை', terms: 'விதிமுறைகள்', disclaimer: 'பொறுப்புத்துறப்பு', themeTitle: 'காஸ்மிக் தீம்',
    },
    paywall: {
      title: 'Cosmic Store & திட்டங்கள்', checkoutTitle: 'கட்டணம்', currentPlan: 'தற்போதைய திட்டம்',
      free: 'இலவசம்', plusActive: 'PLUS செயலில்', comboBundles: 'காம்போ தொகுப்புகள் (Plus + Tokens)',
      tokenPacks: 'Cosmic Token தொகுப்புகள்', couponTitle: 'கூப்பன் குறியீடு உள்ளதா?', applyCoupon: 'பயன்படுத்துக',
      continuePayment: 'கட்டணம் செலுத்த தொடரவும்', backToPlans: 'திட்டங்களுக்குத் திரும்பு',
      renewalNote: 'புதுப்பித்தலுக்கு 24 மணி நேரத்திற்கு முன் ரத்து செய்யாவிட்டால் சந்தா தானாக புதுப்பிக்கப்படும். பொழுதுபோக்குக்காக மட்டுமே.',
    },
    welcome: { ctaSignup: 'பதிவு செய்து 15 இலவச Tokens பெறுக', exploreFirst: 'முதலில் பார்க்கவும்', next: 'அடுத்து' },
    auth: {
      title: 'AstroDrop', subtitle: 'ஜாதகம், Dosha, தொடர் மற்றும் வரலாற்றைச் சேமிக்க Google அல்லது மின்னஞ்சல் மூலம் உள்நுழையவும்.',
      continueGoogle: 'Google மூலம் தொடரவும்', emailPlaceholder: 'மின்னஞ்சல் முகவரி', passwordPlaceholder: 'கடவுச்சொல் (8+ எழுத்துக்கள்)',
      createAccount: 'கணக்கு உருவாக்குக', signIn: 'உள்நுழை', switchToSignIn: 'கணக்கு உள்ளதா? உள்நுழையவும்',
      switchToSignUp: 'புதியவரா? கணக்கு உருவாக்கவும்', continueDevice: 'இந்தச் சாதனத்தில் தொடரவும்',
    },
    onboarding: {
      title: 'AstroDrop', subtitle: 'தினசரி ராசிபலன் பெற பெயர் மற்றும் பிறந்த தேதியை உள்ளிடவும்.',
      nameLabel: 'உங்கள் பெயர்', submitBtn: 'என் ராசிபலனைக் காட்டு',
    },
  },
  gu: {
    tabs: { today: 'આજ', ask: 'પૂછો', chart: 'કુંડળી', explore: 'મિલન', you: 'પ્રોફાઇલ' },
    greetings: { morning: '🌅 શુભ સવાર', afternoon: '☀️ શુભ બપોર', evening: '🌙 શુભ સાંજ' },
    today: {
      daily: '✨ દૈનિક', weekly: '📅 સાપ્તાહિક', monthly: '🗓️ માસિક', forecast: 'આજનું રાશિફળ',
      askStars: '🔮 તારાઓને પૂછો', retry: '🔄 ફરી પ્રયાસ કરો',
      switchHintVedic: 'મેળ નથી ખાતું? Western અજમાવો ✨', switchHintWestern: 'મેળ નથી ખાતું? Vedic અજમાવો 🪔',
      signupBanner: '🎁 ફ્રી સાઇન અપ કરીને મેળવો 15 Cosmic Tokens + દરરોજ 1 ટોકન',
      birthTimeBothBanner: 'સચોટ Lagna / Rising માટે જન્મસમય અને શહેર ઉમેરો.',
      birthTimeOnlyBanner: 'સચોટ Lagna / Rising માટે જન્મસમય ઉમેરો.',
      birthCityOnlyBanner: 'સચોટ સ્થાન માટે જન્મશહેર ઉમેરો.',
      guestTitle: '✨ તમારી વ્યક્તિગત કુંડળી અનલોક કરો',
      guestBody: 'Sun, Moon, Lagna/Rising અને દૈનિક રાશિફળ જોવા જન્મવિગત દાખલ કરો. 🌙',
      guestCta: 'જન્મવિગત દાખલ કરો', share: 'શેર કરો', copied: 'કોપી થયું! ✅',
    },
    card: {
      dailyReading: '✨ દૈનિક રાશિફળ', weeklyReading: '📅 સાપ્તાહિક રાશિફળ', monthlyReading: '🗓️ માસિક રાશિફળ',
      vibeCheck: '🌈 કોસ્મિક સાર', cosmicPun: '😂 કોસ્મિક રમૂજ', receipts: '🧾 જ્યોતિષીય આધાર',
      love: '💖 પ્રેમ', career: '💼 કારકિર્દી', money: '💸 નાણાં', wellness: '🌿 સ્વાસ્થ્ય', nextMove: '🚀 આગલું પગલું',
      feedbackPrompt: '💭 આજનું રાશિફળ કેવું લાગ્યું?', voteYes: '🎯 સચોટ', voteKinda: '🤔 થોડું', voteNope: '🫠 આજે નહીં',
      loadErrorTitle: 'રાશિફળ લોડ થઈ શક્યું નથી', loadErrorBody: 'ઇન્ટરનેટ કનેક્શન તપાસી ફરી પ્રયાસ કરો.',
    },
    askStars: {
      title: '🔮 તારાઓને પૂછો', subtitle: 'તમારી કુંડળી આધારે વ્યક્તિગત જવાબ મેળવો. ✨',
      costNote: '🎁 સાઇન અપ પર 3 મફત પ્રશ્નો (15 tokens) · દરેક પ્રશ્ન 5 tokens.', placeholder: 'પ્રેમ, કારકિર્દી અથવા આજની ઊર્જા વિશે પૂછો... ✨',
      askBtn: '✨ પૂછો (5 Tokens)', asking: '🔮 ગ્રહસ્થિતિ જોઈ રહ્યા છીએ...',
      errorReach: 'હાલ જવાબ મળી શક્યો નથી. થોડી વારમાં પ્રયાસ કરો.',
      chips: ['🎯 આજે શેના પર ધ્યાન આપવું?', '💕 પ્રેમ કે સંબંધમાં કોઈ બદલાવ?', '💼 કામ કે નાણાં માટે શ્રેષ્ઠ પગલું?'],
    },
    retention: { streak: '🔥 દૈનિક સ્ટ્રીક', readings: '📖 વાંચન', questions: '💬 પ્રશ્નો' },
    chart: {
      title: '🪐 Vedic અને Western કુંડળી', subtitle: 'Vedic (Lahiri), Western Tropical, Dosha અને જીવન ક્ષેત્રો જુઓ.',
      subtitleVedic: '🪔 Vedic Kundli (Lahiri) અને ગ્રહ સ્થિતિ', subtitleWestern: '🌌 Western Tropical Natal Chart અને ગ્રહ સ્થિતિ',
      guestCta: 'જન્મવિગત દાખલ કરો', systemLabel: 'પદ્ધતિ', planetViewLabel: 'દૃશ્ય', symbols: 'ચિહ્નો', codes: 'કોડ',
      doshaTitle: '🪔 Dosha અને ગોચર', present: 'હાજર', clear: 'મુક્ત',
      hiddenDosha2: '🔒 છુપાયેલ Dosha #2', hiddenDosha3: '🔒 છુપાયેલ Dosha #3',
      revealDoshasPrefix: 'Dosha #2 જુઓ', needTokensPrefix: '5 Tokens જરૂરી', unlockAllDoshas: '✨ Cosmic Plus થી ત્રણેય અનલોક કરો',
      lifeAreasTitle: '🌈 જીવન ક્ષેત્રો અને વાઇબ', loveConnections: '💖 પ્રેમ અને સંબંધો', careerFocus: '💼 કારકિર્દી અને લક્ષ્ય',
      healthBattery: '🧘 સ્વાસ્થ્ય અને ઊર્જા', wealthOpps: '💸 સંપત્તિ અને તકો', obstaclesTwists: '🌪️ અવરોધો અને વળાંકો', unlockAll5: '✨ Cosmic Plus થી બધા 5 અનલોક કરો',
    },
    explore: {
      title: '💕 મિલન', subtitle: 'પ્રેમ, લગ્ન, કામ, મિત્રતા, પરિવાર અને 36-ગુણ કુંડળી મિલન જુઓ. ✨',
      lunarPhase: 'ચંદ્રકળા', illuminatedTonight: 'આજે રાત્રે પ્રકાશિત', compatibility: '💕 મિલન',
      signCompat: 'રાશિ મિલન', mulankCompat: 'Mulank મિલન', birthNoCompat: 'Birth Number મિલન',
      zodiacTab: 'રાશિ', mulankTab: 'Mulank', birthNumberTab: 'Birth No.',
      checkMatch: '💞 મિલન જુઓ', matchSuffix: '% મેળ', allSignsTitle: 'બધી ૧૨ રાશિઓ', numerology: 'અંકશાસ્ત્ર', zodiacs: 'રાશિચક્ર',
    },
    profile: {
      yourProfile: 'તમારી પ્રોફાઇલ', subtitle: 'જન્મવિગત, પદ્ધતિ, ભાષા અને ખાતું સંચાલિત કરો.',
      birthProfileTitle: 'જન્મ પ્રોફાઇલ', nameLabel: 'નામ', namePlaceholder: 'તમારું નામ',
      dobLabel: 'જન્મતારીખ', birthTimeLabel: 'જન્મસમય (વૈકલ્પિક)', birthCityLabel: 'જન્મશહેર (વૈકલ્પિક)',
      sunSignLabel: 'Sun Sign', moonSignLabel: 'Moon Sign', risingSignLabel: 'Rising Sign', lagnaSignLabel: 'Lagna',
      saveChanges: 'સાચવો', saving: 'સાચવી રહ્યું છે...', astrologySystem: 'જ્યોતિષ પદ્ધતિ',
      languageTitle: 'એપની ભાષા', languageHint: 'રાશિ નામો, Mulank, Kundli અને Cosmic Tokens અંગ્રેજીમાં રહે છે.',
      notifications: 'દૈનિક સૂચનાઓ', reminderTime: 'રિમાઇન્ડર સમય', cosmicStore: 'Cosmic Store અને Plus',
      openStore: 'Cosmic Store ખોલો', buyTokens: 'વધુ Cosmic Tokens ખરીદો', buyPlusTokens: 'Plus અને Tokens મેળવો',
      inviteFriends: 'મિત્રોને આમંત્રિત કરો', redeemTitle: 'રેફરલ કોડ છે?', redeemBtn: 'કોડ વાપરો',
      accountTitle: 'ખાતું અને સિંક', signedInAs: 'લોગિન', signIn: 'સાઇન ઇન / સાઇન અપ',
      signInPlusTokens: 'સાઇન ઇન / ખાતું (+15 Tokens)', createCloudAccount: 'ક્લાઉડ ખાતું બનાવો',
      signInSync: 'સાઇન ઇન અને સિંક', newHereCreate: 'નવા છો? ખાતું બનાવો', alreadyAccountSignIn: 'ખાતું છે? સાઇન ઇન કરો',
      signOut: 'સાઇન આઉટ', deleteAccount: 'ખાતું કાઢી નાખો', privacyPolicy: 'ગોપનીયતા', terms: 'શરતો', disclaimer: 'સૂચના', themeTitle: 'કોસ્મિક થીમ',
    },
    paywall: {
      title: 'Cosmic Store અને પ્લાન', checkoutTitle: 'ચુકવણી', currentPlan: 'હાલનો પ્લાન',
      free: 'ફ્રી', plusActive: 'PLUS સક્રિય', comboBundles: 'કોમ્બો પેક (Plus + Tokens)',
      tokenPacks: 'Cosmic Token પેક', couponTitle: 'કૂપન કોડ છે?', applyCoupon: 'લાગુ કરો',
      continuePayment: 'ચુકવણી માટે આગળ વધો', backToPlans: 'પ્લાન પર પાછા જાઓ',
      renewalNote: 'રિન્યુઅલના ૨૪ કલાક પહેલાં રદ ન થાય તો સબ્સ્ક્રિપ્શન આપમેળે રિન્યુ થશે. ફક્ત મનોરંજન માટે.',
    },
    welcome: { ctaSignup: 'સાઇન અપ કરી 15 ફ્રી Tokens મેળવો', exploreFirst: 'પહેલાં જુઓ', next: 'આગળ' },
    auth: {
      title: 'AstroDrop', subtitle: 'કુંડળી, Dosha, સ્ટ્રીક અને ઇતિહાસ સાચવવા Google અથવા ઇમેઇલથી સાઇન ઇન કરો.',
      continueGoogle: 'Google સાથે ચાલુ રાખો', emailPlaceholder: 'ઇમેઇલ સરનામું', passwordPlaceholder: 'પાસવર્ડ (8+ અક્ષરો)',
      createAccount: 'ખાતું બનાવો', signIn: 'સાઇન ઇન', switchToSignIn: 'ખાતું છે? સાઇન ઇન કરો',
      switchToSignUp: 'નવા છો? ખાતું બનાવો', continueDevice: 'આ ડિવાઇસ પર ચાલુ રાખો',
    },
    onboarding: {
      title: 'AstroDrop', subtitle: 'દૈનિક રાશિફળ મેળવવા નામ અને જન્મતારીખ દાખલ કરો.',
      nameLabel: 'તમારું નામ', submitBtn: 'મારું રાશિફળ બતાવો',
    },
  },
};

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (next: AppLanguage) => void;
  t: TranslationStrings;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  t: TRANSLATIONS.en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('en');

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      .then((val) => {
        if (val === 'en' || val === 'hi' || val === 'bn' || val === 'mr' || val === 'ta' || val === 'gu') {
          setLanguageState(val);
        } else if (val === 'es' || val === 'fr') {
          setLanguageState('en');
          AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, 'en').catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  const setLanguage = useCallback((next: AppLanguage) => {
    setLanguageState(next);
    AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next).catch(() => {});
  }, []);

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, t: TRANSLATIONS[language] }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
