import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AppLanguage = 'en' | 'hi' | 'es' | 'fr';

const LANGUAGE_STORAGE_KEY = 'daily_horoscope_language_v1';

export const SUPPORTED_LANGUAGES: {
  code: AppLanguage;
  nativeLabel: string;
  englishName: string;
}[] = [
  { code: 'en', nativeLabel: 'English', englishName: 'English' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishName: 'Hindi' },
  { code: 'es', nativeLabel: 'Español', englishName: 'Spanish' },
  { code: 'fr', nativeLabel: 'Français', englishName: 'French' },
];

export interface TranslationStrings {
  tabs: {
    today: string;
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
    tabs: { today: 'Today', chart: 'Chart', explore: 'Explore', you: 'You' },
    greetings: {
      morning: 'Good Morning',
      afternoon: 'Good Afternoon',
      evening: 'Good Evening',
    },
    today: {
      daily: 'Daily',
      weekly: 'Weekly',
      monthly: 'Monthly',
      forecast: "Today's Horoscope",
      askStars: 'Ask the Stars',
      retry: 'Try Again',
      switchHintVedic: 'Not matching? Try switching to Western',
      switchHintWestern: 'Not matching? Try switching to Vedic',
      signupBanner: 'Sign up free to claim 15 Cosmic Tokens + 1 daily token',
      birthTimeBothBanner: 'Add birth time & city for your exact Lagna / Rising & houses.',
      birthTimeOnlyBanner: 'Add birth time for exact Lagna / Rising & Moon degree.',
      birthCityOnlyBanner: 'Add birth city for exact Lagna / Rising coordinates.',
      guestTitle: 'Unlock Your Personal Chart',
      guestBody: 'Enter your birth details to unlock your Sun, Moon, Lagna/Rising & daily insights.',
      guestCta: 'Enter Birth Details',
      share: 'Share',
      copied: 'Copied!',
    },
    card: {
      dailyReading: 'Daily Reading',
      weeklyReading: 'Weekly Reading',
      monthlyReading: 'Monthly Reading',
      vibeCheck: 'Vibe Check',
      cosmicPun: 'Cosmic Pun',
      receipts: 'The Receipts (Why this fits you)',
      love: 'Love',
      career: 'Hustle',
      money: 'Money',
      wellness: 'Wellness',
      nextMove: "Today's Move",
      feedbackPrompt: 'Did this reading hit today?',
      voteYes: 'Spot on',
      voteKinda: 'Kinda',
      voteNope: 'Off today',
      loadErrorTitle: 'Couldn’t load your reading',
      loadErrorBody: 'Check your internet connection and try again.',
    },
    askStars: {
      title: 'Ask the Stars',
      subtitle: 'Get a personalized cosmic answer based on your chart.',
      costNote: 'Each question uses 5 Cosmic Tokens.',
      placeholder: 'Ask anything (love, work, decisions)...',
      askBtn: 'Ask (5 Tokens)',
      asking: 'Reading the stars...',
      errorReach: 'Couldn’t reach the cosmic Q&A right now. Try again in a moment.',
      chips: [
        'What should I focus on today?',
        'Any love or relationship shift?',
        'Best move for work or money?',
      ],
    },
    retention: {
      streak: 'Daily Streak',
      readings: 'Readings',
      questions: 'Questions',
    },
    chart: {
      title: 'Vedic & Western Charts',
      subtitle: 'Switch between Sidereal (Lahiri) Vedic and Western Tropical insights, Dosha checks & Love, Career, Health, Wealth & Plot Twists.',
      subtitleVedic: 'Sidereal (Lahiri) Vedic Kundli & Planetary Positions',
      subtitleWestern: 'Tropical Western Natal Chart & Planetary Positions',
      guestCta: 'Enter Birth Details',
      systemLabel: 'System',
      planetViewLabel: 'Planet View',
      symbols: 'Symbols',
      codes: 'Codes',
      doshaTitle: 'Dosha & Transit Check',
      present: 'Present',
      clear: 'Clear',
      hiddenDosha2: 'Hidden Dosha Check #2',
      hiddenDosha3: 'Hidden Dosha Check #3',
      revealDoshasPrefix: 'Reveal Doshas',
      needTokensPrefix: 'Need 5 Tokens',
      unlockAllDoshas: 'Unlock All 3 with Cosmic Plus',
      lifeAreasTitle: 'Life Areas & Vibe Check',
      loveConnections: 'Love & Connections',
      careerFocus: 'Career & Focus',
      healthBattery: 'Health & Social Battery',
      wealthOpps: 'Wealth & Opportunities',
      obstaclesTwists: 'Obstacles & Plot Twists',
      unlockAll5: 'Unlock All 5 with Cosmic Plus',
    },
    explore: {
      title: 'Explore',
      subtitle: 'Moon phase, sign compatibility, and today’s readings for all 12 signs.',
      lunarPhase: 'Lunar Phase',
      illuminatedTonight: 'illuminated tonight',
      compatibility: 'Compatibility',
      signCompat: 'Sign Compatibility',
      mulankCompat: 'Mulank Compatibility',
      birthNoCompat: 'Birth Number Compatibility',
      zodiacTab: 'Zodiac',
      mulankTab: 'Mulank',
      birthNumberTab: 'Birth No.',
      checkMatch: 'Check Compatibility',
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
      title: 'Daily Horoscope',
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
      title: 'Daily Horoscope',
      subtitle: 'Enter your name and birth date to unlock your daily cosmic briefing, pun-filled vibe check, and real astrological receipts.',
      nameLabel: 'Your Name',
      submitBtn: 'Reveal My Horoscope',
    },
  },
  hi: {
    tabs: { today: 'आज', chart: 'कुंडली', explore: 'खोजें', you: 'आप' },
    greetings: {
      morning: 'सुप्रभात',
      afternoon: 'शुभ दोपहर',
      evening: 'शुभ संध्या',
    },
    today: {
      daily: 'दैनिक',
      weekly: 'साप्ताहिक',
      monthly: 'मासिक',
      forecast: 'आज का राशिफल',
      askStars: 'सितारों से पूछें',
      retry: 'पुनः प्रयास करें',
      switchHintVedic: 'मेल नहीं खा रहा? Western पर स्विच करें',
      switchHintWestern: 'मेल नहीं खा रहा? Vedic पर स्विच करें',
      signupBanner: '15 Cosmic Tokens + 1 दैनिक टोकन पाने के लिए मुफ़्त साइन अप करें',
      birthTimeBothBanner: 'सटीक Lagna / Rising और भावों के लिए जन्म समय और शहर जोड़ें।',
      birthTimeOnlyBanner: 'सटीक Lagna / Rising और Moon अंश के लिए जन्म समय जोड़ें।',
      birthCityOnlyBanner: 'सटीक Lagna / Rising के लिए जन्म शहर जोड़ें।',
      guestTitle: 'अपनी जन्म कुंडली अनलॉक करें',
      guestBody: 'Sun, Moon, Lagna/Rising और दैनिक राशिफल देखने के लिए जन्म विवरण दर्ज करें।',
      guestCta: 'जन्म विवरण दर्ज करें',
      share: 'शेयर',
      copied: 'कॉपी हो गया!',
    },
    card: {
      dailyReading: 'दैनिक राशिफल',
      weeklyReading: 'साप्ताहिक राशिफल',
      monthlyReading: 'मासिक राशिफल',
      vibeCheck: 'आज का सार',
      cosmicPun: 'कॉस्मिक पंच',
      receipts: 'ज्योतिषीय आधार',
      love: 'प्रेम',
      career: 'करियर',
      money: 'धन',
      wellness: 'स्वास्थ्य',
      nextMove: 'अगला कदम',
      feedbackPrompt: 'क्या यह आज आपसे मेल खाता है?',
      voteYes: 'सटीक',
      voteKinda: 'ठीक-ठाक',
      voteNope: 'मेल नहीं',
      loadErrorTitle: 'राशिफल लोड नहीं हो सका',
      loadErrorBody: 'अपना इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें।',
    },
    askStars: {
      title: 'सितारों से पूछें',
      subtitle: 'अपनी कुंडली के आधार पर व्यक्तिगत उत्तर प्राप्त करें।',
      costNote: 'प्रत्येक प्रश्न में 5 Cosmic Tokens लगते हैं।',
      placeholder: 'प्रेम, करियर, समय या आज की ऊर्जा के बारे में पूछें...',
      askBtn: 'पूछें (5 Tokens)',
      asking: 'सितारों की गणना हो रही है...',
      errorReach: 'अभी कॉस्मिक प्रश्नोत्तरी से संपर्क नहीं हो सका। कुछ देर में पुनः प्रयास करें।',
      chips: [
        'आज मुझे किस पर ध्यान देना चाहिए?',
        'क्या प्रेम या रिश्तों में कोई बदलाव है?',
        'करियर या धन के लिए सबसे अच्छा कदम?',
      ],
    },
    retention: {
      streak: 'दिन स्ट्रीक',
      readings: 'राशिफल',
      questions: 'प्रश्न',
    },
    chart: {
      title: 'Vedic और Western चार्ट',
      subtitle: 'निरयण (Lahiri) Vedic और Western Tropical अंतर्दृष्टि, Dosha जांच और जीवन क्षेत्र देखें।',
      subtitleVedic: 'निरयण (Lahiri) Vedic Kundli और ग्रह स्थिति',
      subtitleWestern: 'Tropical Western Natal Chart और ग्रह स्थिति',
      guestCta: 'जन्म विवरण दर्ज करें',
      systemLabel: 'प्रणाली',
      planetViewLabel: 'ग्रह दृश्य',
      symbols: 'प्रतीक',
      codes: 'कोड',
      doshaTitle: 'Dosha और गोचर जांच',
      present: 'उपस्थित',
      clear: 'स्पष्ट',
      hiddenDosha2: 'छिपा हुआ Dosha जांच #2',
      hiddenDosha3: 'छिपा हुआ Dosha जांच #3',
      revealDoshasPrefix: 'Dosha देखें',
      needTokensPrefix: '5 Tokens चाहिए',
      unlockAllDoshas: 'Cosmic Plus के साथ सभी 3 अनलॉक करें',
      lifeAreasTitle: 'जीवन क्षेत्र और आज का हाल',
      loveConnections: 'प्रेम और रिश्ते',
      careerFocus: 'करियर और फोकस',
      healthBattery: 'स्वास्थ्य और ऊर्जा',
      wealthOpps: 'धन और अवसर',
      obstaclesTwists: 'बाधाएं और बदलाव',
      unlockAll5: 'Cosmic Plus के साथ सभी 5 अनलॉक करें',
    },
    explore: {
      title: 'खोजें',
      subtitle: 'चंद्र कला, राशि मिलान और सभी 12 राशियों का आज का राशिफल।',
      lunarPhase: 'चंद्र कला',
      illuminatedTonight: 'आज रात प्रकाशित',
      compatibility: 'मिलान (Compatibility)',
      signCompat: 'राशि मिलान',
      mulankCompat: 'Mulank मिलान',
      birthNoCompat: 'Birth Number मिलान',
      zodiacTab: 'राशि',
      mulankTab: 'Mulank',
      birthNumberTab: 'Birth No.',
      checkMatch: 'मिलान देखें',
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
      title: 'Daily Horoscope',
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
      title: 'Daily Horoscope',
      subtitle: 'अपना दैनिक राशिफल और व्यक्तिगत ज्योतिषीय विश्लेषण पाने के लिए नाम और जन्म तिथि दर्ज करें।',
      nameLabel: 'आपका नाम',
      submitBtn: 'मेरा राशिफल दिखाएं',
    },
  },
  es: {
    tabs: { today: 'Hoy', chart: 'Carta', explore: 'Explorar', you: 'Tú' },
    greetings: {
      morning: 'Buenos días',
      afternoon: 'Buenas tardes',
      evening: 'Buenas noches',
    },
    today: {
      daily: 'Diario',
      weekly: 'Semanal',
      monthly: 'Mensual',
      forecast: 'Horóscopo de Hoy',
      askStars: 'Pregunta a las Estrellas',
      retry: 'Intentar de nuevo',
      switchHintVedic: '¿No coincide? Prueba cambiar a Western',
      switchHintWestern: '¿No coincide? Prueba cambiar a Vedic',
      signupBanner: 'Regístrate gratis para obtener 15 Cosmic Tokens + 1 token diario',
      birthTimeBothBanner: 'Añade hora y ciudad de nacimiento para tu Lagna / Rising exacto.',
      birthTimeOnlyBanner: 'Añade hora de nacimiento para tu Lagna / Rising y grado lunar.',
      birthCityOnlyBanner: 'Añade ciudad de nacimiento para coordenadas exactas.',
      guestTitle: 'Desbloquea tu Carta Personal',
      guestBody: 'Ingresa tus datos de nacimiento para ver tu Sun, Moon, Lagna/Rising y lectura diaria.',
      guestCta: 'Ingresar Datos',
      share: 'Compartir',
      copied: '¡Copiado!',
    },
    card: {
      dailyReading: 'Lectura Diaria',
      weeklyReading: 'Lectura Semanal',
      monthlyReading: 'Lectura Mensual',
      vibeCheck: 'Resumen Cósmico',
      cosmicPun: 'Juego Cósmico',
      receipts: 'Evidencia Astrológica',
      love: 'Amor',
      career: 'Carrera',
      money: 'Dinero',
      wellness: 'Bienestar',
      nextMove: 'Siguiente Paso',
      feedbackPrompt: '¿Te resonó hoy?',
      voteYes: 'Exacto',
      voteKinda: 'Más o menos',
      voteNope: 'Hoy no',
      loadErrorTitle: 'No pudimos cargar tu lectura',
      loadErrorBody: 'Revisa tu conexión a internet e intenta de nuevo.',
    },
    askStars: {
      title: 'Pregunta a las Estrellas',
      subtitle: 'Obtén una respuesta personalizada según tu carta natal.',
      costNote: 'Cada pregunta usa 5 Cosmic Tokens.',
      placeholder: 'Pregunta sobre amor, carrera o la energía de hoy...',
      askBtn: 'Preguntar (5 Tokens)',
      asking: 'Consultando las estrellas...',
      errorReach: 'No pudimos conectar con las estrellas ahora. Intenta en un momento.',
      chips: [
        '¿En qué debo enfocarme hoy?',
        '¿Algún cambio en amor o relaciones?',
        '¿Mejor paso para trabajo o dinero?',
      ],
    },
    retention: {
      streak: 'Racha Diaria',
      readings: 'Lecturas',
      questions: 'Consultas',
    },
    chart: {
      title: 'Cartas Vedic y Western',
      subtitle: 'Alterna entre Vedic Sideral (Lahiri) y Western Tropical, Doshas y áreas de vida.',
      subtitleVedic: 'Vedic Kundli Sideral (Lahiri) y Posiciones Planetarias',
      subtitleWestern: 'Carta Natal Western Tropical y Posiciones Planetarias',
      guestCta: 'Ingresar Datos',
      systemLabel: 'Sistema',
      planetViewLabel: 'Vista',
      symbols: 'Símbolos',
      codes: 'Códigos',
      doshaTitle: 'Dosha y Tránsitos',
      present: 'Presente',
      clear: 'Libre',
      hiddenDosha2: 'Dosha Oculto #2',
      hiddenDosha3: 'Dosha Oculto #3',
      revealDoshasPrefix: 'Revelar Doshas',
      needTokensPrefix: 'Necesitas 5 Tokens',
      unlockAllDoshas: 'Desbloquear los 3 con Cosmic Plus',
      lifeAreasTitle: 'Áreas de Vida y Vibras',
      loveConnections: 'Amor y Conexiones',
      careerFocus: 'Carrera y Enfoque',
      healthBattery: 'Salud y Energía',
      wealthOpps: 'Dinero y Oportunidades',
      obstaclesTwists: 'Obstáculos y Giros',
      unlockAll5: 'Desbloquear los 5 con Cosmic Plus',
    },
    explore: {
      title: 'Explorar',
      subtitle: 'Fase lunar, compatibilidad y lecturas de hoy para los 12 signos.',
      lunarPhase: 'Fase Lunar',
      illuminatedTonight: 'iluminada esta noche',
      compatibility: 'Compatibilidad',
      signCompat: 'Compatibilidad de Signos',
      mulankCompat: 'Compatibilidad Mulank',
      birthNoCompat: 'Compatibilidad Birth Number',
      zodiacTab: 'Zodiaco',
      mulankTab: 'Mulank',
      birthNumberTab: 'Birth No.',
      checkMatch: 'Ver Compatibilidad',
      matchSuffix: '% Afinidad',
      allSignsTitle: 'Los 12 Signos del Zodiaco',
      numerology: 'Numerología',
      zodiacs: 'Signos del Zodiaco',
    },
    profile: {
      yourProfile: 'Tu Perfil Cósmico',
      subtitle: 'Gestiona tus datos de nacimiento, sistema astrológico, idioma y cuenta.',
      birthProfileTitle: 'Perfil de Nacimiento',
      nameLabel: 'Nombre',
      namePlaceholder: 'Tu nombre',
      dobLabel: 'Fecha de Nacimiento',
      birthTimeLabel: 'Hora de Nacimiento (Opcional)',
      birthCityLabel: 'Ciudad de Nacimiento (Opcional)',
      sunSignLabel: 'Sun Sign',
      moonSignLabel: 'Moon Sign',
      risingSignLabel: 'Rising Sign (Ascendente)',
      lagnaSignLabel: 'Lagna (Ascendente)',
      saveChanges: 'Guardar Cambios',
      saving: 'Guardando...',
      astrologySystem: 'Sistema Astrológico',
      languageTitle: 'Idioma de la App',
      languageHint: 'Los nombres del zodiaco, Mulank, Kundli y Cosmic Tokens se mantienen en inglés.',
      notifications: 'Notificaciones Diarias',
      reminderTime: 'Hora del Recordatorio',
      cosmicStore: 'Cosmic Store & Plus',
      openStore: 'Abrir Cosmic Store',
      buyTokens: 'Comprar Más Cosmic Tokens',
      buyPlusTokens: 'Obtener Plus y Tokens',
      inviteFriends: 'Invitar Amigos',
      redeemTitle: '¿Tienes un código de referido?',
      redeemBtn: 'Canjear Código',
      accountTitle: 'Cuenta y Sincronización',
      signedInAs: 'Conectado como',
      signIn: 'Iniciar Sesión / Registro',
      signInPlusTokens: 'Iniciar Sesión / Crear Cuenta (+15 Tokens)',
      createCloudAccount: 'Crear Cuenta en la Nube',
      signInSync: 'Iniciar Sesión y Sincronizar',
      newHereCreate: '¿Nuevo aquí? Crea una cuenta',
      alreadyAccountSignIn: '¿Ya tienes cuenta? Inicia sesión',
      signOut: 'Cerrar Sesión',
      deleteAccount: 'Eliminar Cuenta',
      privacyPolicy: 'Privacidad',
      terms: 'Términos',
      disclaimer: 'Aviso',
      themeTitle: 'Tema Cósmico',
    },
    paywall: {
      title: 'Cosmic Store y Planes',
      checkoutTitle: 'Pago',
      currentPlan: 'Plan Actual',
      free: 'GRATIS',
      plusActive: 'PLUS ACTIVO',
      comboBundles: 'Paquetes Combo (Plus + Tokens)',
      tokenPacks: 'Paquetes de Cosmic Tokens',
      couponTitle: '¿Tienes un código promocional?',
      applyCoupon: 'Aplicar',
      continuePayment: 'Continuar al Pago',
      backToPlans: 'Volver a Planes',
      renewalNote: 'Las suscripciones se renuevan automáticamente salvo cancelación 24h antes. Solo para entretenimiento.',
    },
    welcome: {
      ctaSignup: 'Regístrate y Reclama 15 Tokens Gratis',
      exploreFirst: 'Explorar Primero',
      next: 'Siguiente',
    },
    auth: {
      title: 'Daily Horoscope',
      subtitle: 'Inicia sesión con Google o Correo para guardar tu carta natal, doshas, rachas e historial.',
      continueGoogle: 'Continuar con Google',
      emailPlaceholder: 'Correo electrónico',
      passwordPlaceholder: 'Contraseña (6+ caracteres)',
      createAccount: 'Crear Cuenta',
      signIn: 'Iniciar Sesión',
      switchToSignIn: '¿Ya tienes cuenta? Inicia sesión',
      switchToSignUp: '¿Nuevo aquí? Crea una cuenta',
      continueDevice: 'Continuar en Este Dispositivo',
    },
    onboarding: {
      title: 'Daily Horoscope',
      subtitle: 'Ingresa tu nombre y fecha de nacimiento para desbloquear tu horóscopo diario y análisis cósmico.',
      nameLabel: 'Tu Nombre',
      submitBtn: 'Ver Mi Horóscopo',
    },
  },
  fr: {
    tabs: { today: "Aujourd'hui", chart: 'Thème', explore: 'Explorer', you: 'Vous' },
    greetings: {
      morning: 'Bonjour',
      afternoon: 'Bon après-midi',
      evening: 'Bonsoir',
    },
    today: {
      daily: 'Jour',
      weekly: 'Semaine',
      monthly: 'Mois',
      forecast: 'Horoscope du Jour',
      askStars: 'Demander aux Étoiles',
      retry: 'Réessayer',
      switchHintVedic: 'Pas exact ? Essayez le mode Western',
      switchHintWestern: 'Pas exact ? Essayez le mode Vedic',
      signupBanner: 'Inscrivez-vous gratuitement : 15 Cosmic Tokens + 1 token quotidien',
      birthTimeBothBanner: 'Ajoutez heure et ville de naissance pour votre Lagna / Rising exact.',
      birthTimeOnlyBanner: 'Ajoutez votre heure de naissance pour le Lagna / Rising exact.',
      birthCityOnlyBanner: 'Ajoutez votre ville de naissance pour les coordonnées exactes.',
      guestTitle: 'Débloquez Votre Thème Personnel',
      guestBody: 'Entrez vos infos de naissance pour voir vos Sun, Moon, Lagna/Rising et prévisions.',
      guestCta: 'Entrer Mes Infos',
      share: 'Partager',
      copied: 'Copié !',
    },
    card: {
      dailyReading: 'Horoscope du Jour',
      weeklyReading: 'Horoscope Hebdo',
      monthlyReading: 'Horoscope du Mois',
      vibeCheck: 'Synthèse Cosmique',
      cosmicPun: 'Clin d’œil Cosmique',
      receipts: 'Preuves Astrologiques',
      love: 'Amour',
      career: 'Carrière',
      money: 'Finances',
      wellness: 'Bien-être',
      nextMove: 'Prochaine Action',
      feedbackPrompt: 'Cela résonne-t-il aujourd’hui ?',
      voteYes: 'Exact',
      voteKinda: 'Un peu',
      voteNope: 'Pas trop',
      loadErrorTitle: 'Impossible de charger la lecture',
      loadErrorBody: 'Vérifiez votre connexion internet et réessayez.',
    },
    askStars: {
      title: 'Demander aux Étoiles',
      subtitle: 'Obtenez une réponse personnalisée basée sur votre thème.',
      costNote: 'Chaque question utilise 5 Cosmic Tokens.',
      placeholder: 'Posez une question sur l’amour, le travail ou aujourd’hui...',
      askBtn: 'Demander (5 Tokens)',
      asking: 'Lecture des astres...',
      errorReach: 'Impossible de joindre les étoiles pour le moment. Réessayez bientôt.',
      chips: [
        'Sur quoi dois-je me concentrer ?',
        'Un changement côté cœur ?',
        'Meilleur choix travail ou finances ?',
      ],
    },
    retention: {
      streak: 'Série Quotidienne',
      readings: 'Lectures',
      questions: 'Questions',
    },
    chart: {
      title: 'Thèmes Vedic & Western',
      subtitle: 'Basculez entre Vedic Sidéral (Lahiri) et Western Tropical, Doshas et domaines de vie.',
      subtitleVedic: 'Vedic Kundli Sidéral (Lahiri) et Positions Planétaires',
      subtitleWestern: 'Thème Natal Western Tropical et Positions Planétaires',
      guestCta: 'Entrer Mes Infos',
      systemLabel: 'Système',
      planetViewLabel: 'Affichage',
      symbols: 'Symboles',
      codes: 'Codes',
      doshaTitle: 'Dosha & Transits',
      present: 'Présent',
      clear: 'Libre',
      hiddenDosha2: 'Dosha Masqué #2',
      hiddenDosha3: 'Dosha Masqué #3',
      revealDoshasPrefix: 'Révéler Doshas',
      needTokensPrefix: '5 Tokens requis',
      unlockAllDoshas: 'Débloquer les 3 avec Cosmic Plus',
      lifeAreasTitle: 'Domaines de Vie & Ambiance',
      loveConnections: 'Amour & Connexions',
      careerFocus: 'Carrière & Focus',
      healthBattery: 'Santé & Énergie',
      wealthOpps: 'Finances & Opportunités',
      obstaclesTwists: 'Obstacles & Imprévus',
      unlockAll5: 'Débloquer les 5 avec Cosmic Plus',
    },
    explore: {
      title: 'Explorer',
      subtitle: 'Phase lunaire, compatibilité et lectures du jour pour les 12 signes.',
      lunarPhase: 'Phase Lunaire',
      illuminatedTonight: 'illuminée ce soir',
      compatibility: 'Compatibilité',
      signCompat: 'Compatibilité des Signes',
      mulankCompat: 'Compatibilité Mulank',
      birthNoCompat: 'Compatibilité Birth Number',
      zodiacTab: 'Zodiaque',
      mulankTab: 'Mulank',
      birthNumberTab: 'Birth No.',
      checkMatch: 'Voir la Compatibilité',
      matchSuffix: '% Affinité',
      allSignsTitle: 'Les 12 Signes du Zodiaque',
      numerology: 'Numérologie',
      zodiacs: 'Signes du Zodiaque',
    },
    profile: {
      yourProfile: 'Votre Profil Cosmique',
      subtitle: 'Gérez vos infos de naissance, système astrologique, langue et compte.',
      birthProfileTitle: 'Profil de Naissance',
      nameLabel: 'Nom',
      namePlaceholder: 'Votre nom',
      dobLabel: 'Date de Naissance',
      birthTimeLabel: 'Heure de Naissance (Optionnel)',
      birthCityLabel: 'Ville de Naissance (Optionnel)',
      sunSignLabel: 'Sun Sign',
      moonSignLabel: 'Moon Sign',
      risingSignLabel: 'Rising Sign (Ascendant)',
      lagnaSignLabel: 'Lagna (Ascendant)',
      saveChanges: 'Enregistrer',
      saving: 'Enregistrement...',
      astrologySystem: 'Système Astrologique',
      languageTitle: "Langue de l'app",
      languageHint: 'Les noms du zodiaque, Mulank, Kundli et Cosmic Tokens restent en anglais.',
      notifications: 'Notifications Quotidiennes',
      reminderTime: 'Heure du Rappel',
      cosmicStore: 'Cosmic Store & Plus',
      openStore: 'Ouvrir Cosmic Store',
      buyTokens: 'Acheter Plus de Cosmic Tokens',
      buyPlusTokens: 'Passer à Plus & Tokens',
      inviteFriends: 'Inviter des Amis',
      redeemTitle: 'Un code de parrainage ?',
      redeemBtn: 'Valider le Code',
      accountTitle: 'Compte Cloud & Synchro',
      signedInAs: 'Connecté en tant que',
      signIn: 'Connexion / Inscription',
      signInPlusTokens: 'Connexion / Créer un Compte (+15 Tokens)',
      createCloudAccount: 'Créer un Compte Cloud',
      signInSync: 'Connexion & Synchro',
      newHereCreate: 'Nouveau ici ? Créer un compte',
      alreadyAccountSignIn: 'Déjà un compte ? Se connecter',
      signOut: 'Se Déconnecter',
      deleteAccount: 'Supprimer le Compte',
      privacyPolicy: 'Confidentialité',
      terms: 'Conditions',
      disclaimer: 'Avertissement',
      themeTitle: 'Thème Cosmique',
    },
    paywall: {
      title: 'Cosmic Store & Offres',
      checkoutTitle: 'Paiement',
      currentPlan: 'Offre Actuelle',
      free: 'GRATUIT',
      plusActive: 'PLUS ACTIF',
      comboBundles: 'Packs Combo (Plus + Tokens)',
      tokenPacks: 'Packs de Cosmic Tokens',
      couponTitle: 'Un code promo ?',
      applyCoupon: 'Appliquer',
      continuePayment: 'Continuer vers le Paiement',
      backToPlans: 'Retour aux Offres',
      renewalNote: 'Les abonnements se renouvellent automatiquement sauf annulation 24h avant. À des fins de divertissement uniquement.',
    },
    welcome: {
      ctaSignup: 'S’inscrire & Recevoir 15 Tokens Gratuits',
      exploreFirst: 'Explorer d’abord',
      next: 'Suivant',
    },
    auth: {
      title: 'Daily Horoscope',
      subtitle: 'Connectez-vous avec Google ou Email pour sauvegarder votre thème, vos doshas et vos séries.',
      continueGoogle: 'Continuer avec Google',
      emailPlaceholder: 'Adresse e-mail',
      passwordPlaceholder: 'Mot de passe (6+ caractères)',
      createAccount: 'Créer un Compte',
      signIn: 'Se Connecter',
      switchToSignIn: 'Déjà un compte ? Se connecter',
      switchToSignUp: 'Nouveau ici ? Créer un compte',
      continueDevice: 'Continuer sur Cet Appareil',
    },
    onboarding: {
      title: 'Daily Horoscope',
      subtitle: 'Entrez votre nom et date de naissance pour débloquer votre horoscope quotidien et vos prévisions.',
      nameLabel: 'Votre Nom',
      submitBtn: 'Voir Mon Horoscope',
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
        if (val === 'en' || val === 'hi' || val === 'es' || val === 'fr') {
          setLanguageState(val);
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
