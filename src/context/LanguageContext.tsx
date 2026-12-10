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
    receipts: string;
    love: string;
    career: string;
    money: string;
    wellness: string;
    nextMove: string;
    feedbackPrompt: string;
  };
  askStars: {
    title: string;
    subtitle: string;
    placeholder: string;
    askBtn: string;
    asking: string;
  };
  retention: {
    streak: string;
    readings: string;
    questions: string;
  };
  chart: {
    title: string;
    subtitleVedic: string;
    subtitleWestern: string;
  };
  explore: {
    title: string;
    subtitle: string;
    lunarPhase: string;
    illuminatedTonight: string;
    compatibility: string;
    zodiacTab: string;
    mulankTab: string;
    birthNumberTab: string;
    checkMatch: string;
    allSignsTitle: string;
    numerology: string;
    zodiacs: string;
  };
  profile: {
    yourProfile: string;
    subtitle: string;
    nameLabel: string;
    dobLabel: string;
    birthTimeLabel: string;
    birthCityLabel: string;
    sunSignLabel: string;
    moonSignLabel: string;
    risingSignLabel: string;
    saveChanges: string;
    astrologySystem: string;
    languageTitle: string;
    languageHint: string;
    notifications: string;
    reminderTime: string;
    cosmicStore: string;
    openStore: string;
    inviteFriends: string;
    redeemTitle: string;
    redeemBtn: string;
    accountTitle: string;
    signIn: string;
    signOut: string;
    deleteAccount: string;
    privacyPolicy: string;
    terms: string;
    disclaimer: string;
    themeTitle: string;
  };
  paywall: {
    title: string;
    currentPlan: string;
    free: string;
    plusActive: string;
    comboBundles: string;
    tokenPacks: string;
    couponTitle: string;
    applyCoupon: string;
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
      birthTimeBothBanner: 'Add birth time & city for your exact Rising sign & houses.',
      birthTimeOnlyBanner: 'Add birth time for exact Rising sign & Moon degree.',
      birthCityOnlyBanner: 'Add birth city for exact Rising sign coordinates.',
      guestTitle: 'Unlock Your Personal Chart',
      guestBody: 'Enter your birth details to unlock your Sun, Moon, Rising & daily insights.',
      guestCta: 'Enter Birth Details',
      share: 'Share',
      copied: 'Copied!',
    },
    card: {
      dailyReading: 'Daily Reading',
      weeklyReading: 'Weekly Reading',
      monthlyReading: 'Monthly Reading',
      vibeCheck: 'Vibe Check',
      receipts: 'Cosmic Receipts',
      love: 'Love',
      career: 'Career',
      money: 'Money',
      wellness: 'Wellness',
      nextMove: 'Next Move',
      feedbackPrompt: 'Did this resonate today?',
    },
    askStars: {
      title: 'Ask the Stars',
      subtitle: 'Get a personalized cosmic answer based on your chart.',
      placeholder: 'Ask about love, career, timing, or today’s energy...',
      askBtn: 'Ask (5 Tokens)',
      asking: 'Reading the stars...',
    },
    retention: {
      streak: 'Day Streak',
      readings: 'Readings',
      questions: 'Asked',
    },
    chart: {
      title: 'Birth Chart',
      subtitleVedic: 'Sidereal (Lahiri) Vedic Kundli & Planetary Positions',
      subtitleWestern: 'Tropical Western Natal Chart & Planetary Positions',
    },
    explore: {
      title: 'Explore',
      subtitle: 'Moon phase, sign compatibility, and today’s readings for all 12 signs.',
      lunarPhase: 'Lunar Phase',
      illuminatedTonight: 'illuminated tonight',
      compatibility: 'Compatibility',
      zodiacTab: 'Zodiac',
      mulankTab: 'Mulank',
      birthNumberTab: 'Birth No.',
      checkMatch: 'Check Compatibility',
      allSignsTitle: 'All 12 Zodiac Signs',
      numerology: 'Numerology',
      zodiacs: 'Zodiac Signs',
    },
    profile: {
      yourProfile: 'Your Cosmic Profile',
      subtitle: 'Manage your birth details, astrology mode, language, and account.',
      nameLabel: 'Your Name',
      dobLabel: 'Date of Birth',
      birthTimeLabel: 'Birth Time (Optional)',
      birthCityLabel: 'Birth City (Optional)',
      sunSignLabel: 'Sun Sign',
      moonSignLabel: 'Moon Sign',
      risingSignLabel: 'Rising Sign (Ascendant)',
      saveChanges: 'Save Changes',
      astrologySystem: 'Astrology System',
      languageTitle: 'App Language',
      languageHint: 'Zodiac names, Mulank, Kundli & Cosmic Tokens stay in English.',
      notifications: 'Daily Notifications',
      reminderTime: 'Reminder Time',
      cosmicStore: 'Cosmic Store & Plus',
      openStore: 'Open Cosmic Store',
      inviteFriends: 'Invite Friends',
      redeemTitle: 'Have a friend’s referral code?',
      redeemBtn: 'Redeem Code',
      accountTitle: 'Cloud Account & Sync',
      signIn: 'Sign In / Sign Up',
      signOut: 'Sign Out',
      deleteAccount: 'Delete Account',
      privacyPolicy: 'Privacy Policy',
      terms: 'Terms',
      disclaimer: 'Disclaimer',
      themeTitle: 'Cosmic Theme',
    },
    paywall: {
      title: 'Cosmic Store & Plans',
      currentPlan: 'Current Plan',
      free: 'FREE',
      plusActive: 'PLUS ACTIVE',
      comboBundles: 'Combo Bundles (Plus + Tokens)',
      tokenPacks: 'Cosmic Token Packs',
      couponTitle: 'Have a coupon or promo code?',
      applyCoupon: 'Apply',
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
      birthTimeBothBanner: 'सटीक Rising sign और भावों के लिए जन्म समय और शहर जोड़ें।',
      birthTimeOnlyBanner: 'सटीक Rising sign और Moon अंश के लिए जन्म समय जोड़ें।',
      birthCityOnlyBanner: 'सटीक Rising sign के लिए जन्म शहर जोड़ें।',
      guestTitle: 'अपनी जन्म कुंडली अनलॉक करें',
      guestBody: 'Sun, Moon, Rising और दैनिक राशिफल देखने के लिए जन्म विवरण दर्ज करें।',
      guestCta: 'जन्म विवरण दर्ज करें',
      share: 'शेयर',
      copied: 'कॉपी हो गया!',
    },
    card: {
      dailyReading: 'दैनिक राशिफल',
      weeklyReading: 'साप्ताहिक राशिफल',
      monthlyReading: 'मासिक राशिफल',
      vibeCheck: 'आज का सार',
      receipts: 'ज्योतिषीय आधार',
      love: 'प्रेम',
      career: 'करियर',
      money: 'धन',
      wellness: 'स्वास्थ्य',
      nextMove: 'अगला कदम',
      feedbackPrompt: 'क्या यह आज आपसे मेल खाता है?',
    },
    askStars: {
      title: 'सितारों से पूछें',
      subtitle: 'अपनी कुंडली के आधार पर व्यक्तिगत उत्तर प्राप्त करें।',
      placeholder: 'प्रेम, करियर, समय या आज की ऊर्जा के बारे में पूछें...',
      askBtn: 'पूछें (5 Tokens)',
      asking: 'सितारों की गणना हो रही है...',
    },
    retention: {
      streak: 'दिन स्ट्रीक',
      readings: 'राशिफल',
      questions: 'प्रश्न',
    },
    chart: {
      title: 'जन्म कुंडली',
      subtitleVedic: 'निरयण (Lahiri) Vedic Kundli और ग्रह स्थिति',
      subtitleWestern: 'Tropical Western Natal Chart और ग्रह स्थिति',
    },
    explore: {
      title: 'खोजें',
      subtitle: 'चंद्र कला, राशि मिलान और सभी 12 राशियों का आज का राशिफल।',
      lunarPhase: 'चंद्र कला',
      illuminatedTonight: 'आज रात प्रकाशित',
      compatibility: 'मिलान (Compatibility)',
      zodiacTab: 'राशि',
      mulankTab: 'Mulank',
      birthNumberTab: 'Birth No.',
      checkMatch: 'मिलान देखें',
      allSignsTitle: 'सभी 12 राशियाँ',
      numerology: 'अंक ज्योतिष',
      zodiacs: 'राशियाँ (Zodiacs)',
    },
    profile: {
      yourProfile: 'आपकी प्रोफ़ाइल',
      subtitle: 'अपना जन्म विवरण, ज्योतिष प्रणाली, भाषा और खाता प्रबंधित करें।',
      nameLabel: 'आपका नाम',
      dobLabel: 'जन्म तिथि',
      birthTimeLabel: 'जन्म समय (वैकल्पिक)',
      birthCityLabel: 'जन्म शहर (वैकल्पिक)',
      sunSignLabel: 'Sun Sign',
      moonSignLabel: 'Moon Sign',
      risingSignLabel: 'Rising Sign (लग्न)',
      saveChanges: 'बदलाव सहेजें',
      astrologySystem: 'ज्योतिष प्रणाली',
      languageTitle: 'ऐप भाषा',
      languageHint: 'राशि के नाम, Mulank, Kundli और Cosmic Tokens अंग्रेज़ी में ही रहते हैं।',
      notifications: 'दैनिक सूचनाएं',
      reminderTime: 'रिमाइंडर समय',
      cosmicStore: 'Cosmic Store और Plus',
      openStore: 'Cosmic Store खोलें',
      inviteFriends: 'दोस्तों को आमंत्रित करें',
      redeemTitle: 'क्या आपके पास रेफरल कोड है?',
      redeemBtn: 'कोड लागू करें',
      accountTitle: 'क्लाउड खाता और सिंक',
      signIn: 'साइन इन / साइन अप',
      signOut: 'साइन आउट',
      deleteAccount: 'खाता हटाएं',
      privacyPolicy: 'गोपनीयता नीति',
      terms: 'शर्तें',
      disclaimer: 'अस्वीकरण',
      themeTitle: 'कॉस्मिक थीम',
    },
    paywall: {
      title: 'Cosmic Store और प्लान',
      currentPlan: 'वर्तमान प्लान',
      free: 'मुफ़्त',
      plusActive: 'PLUS सक्रिय',
      comboBundles: 'कॉम्बो बंडल (Plus + Tokens)',
      tokenPacks: 'Cosmic Token पैक',
      couponTitle: 'कूपन या प्रोमो कोड है?',
      applyCoupon: 'लागू करें',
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
      birthTimeBothBanner: 'Añade hora y ciudad de nacimiento para tu Rising sign exacto.',
      birthTimeOnlyBanner: 'Añade hora de nacimiento para tu Rising sign y grado lunar.',
      birthCityOnlyBanner: 'Añade ciudad de nacimiento para coordenadas exactas.',
      guestTitle: 'Desbloquea tu Carta Personal',
      guestBody: 'Ingresa tus datos de nacimiento para ver tu Sun, Moon, Rising y lectura diaria.',
      guestCta: 'Ingresar Datos',
      share: 'Compartir',
      copied: '¡Copiado!',
    },
    card: {
      dailyReading: 'Lectura Diaria',
      weeklyReading: 'Lectura Semanal',
      monthlyReading: 'Lectura Mensual',
      vibeCheck: 'Resumen Cósmico',
      receipts: 'Evidencia Astrológica',
      love: 'Amor',
      career: 'Carrera',
      money: 'Dinero',
      wellness: 'Bienestar',
      nextMove: 'Siguiente Paso',
      feedbackPrompt: '¿Te resonó hoy?',
    },
    askStars: {
      title: 'Pregunta a las Estrellas',
      subtitle: 'Obtén una respuesta personalizada según tu carta natal.',
      placeholder: 'Pregunta sobre amor, carrera o la energía de hoy...',
      askBtn: 'Preguntar (5 Tokens)',
      asking: 'Consultando las estrellas...',
    },
    retention: {
      streak: 'Días Racha',
      readings: 'Lecturas',
      questions: 'Consultas',
    },
    chart: {
      title: 'Carta Natal',
      subtitleVedic: 'Vedic Kundli Sideral (Lahiri) y Posiciones Planetarias',
      subtitleWestern: 'Carta Natal Western Tropical y Posiciones Planetarias',
    },
    explore: {
      title: 'Explorar',
      subtitle: 'Fase lunar, compatibilidad y lecturas de hoy para los 12 signos.',
      lunarPhase: 'Fase Lunar',
      illuminatedTonight: 'iluminada esta noche',
      compatibility: 'Compatibilidad',
      zodiacTab: 'Zodiaco',
      mulankTab: 'Mulank',
      birthNumberTab: 'Birth No.',
      checkMatch: 'Ver Compatibilidad',
      allSignsTitle: 'Los 12 Signos del Zodiaco',
      numerology: 'Numerología',
      zodiacs: 'Signos del Zodiaco',
    },
    profile: {
      yourProfile: 'Tu Perfil Cósmico',
      subtitle: 'Gestiona tus datos de nacimiento, sistema astrológico, idioma y cuenta.',
      nameLabel: 'Tu Nombre',
      dobLabel: 'Fecha de Nacimiento',
      birthTimeLabel: 'Hora de Nacimiento (Opcional)',
      birthCityLabel: 'Ciudad de Nacimiento (Opcional)',
      sunSignLabel: 'Sun Sign',
      moonSignLabel: 'Moon Sign',
      risingSignLabel: 'Rising Sign (Ascendente)',
      saveChanges: 'Guardar Cambios',
      astrologySystem: 'Sistema Astrológico',
      languageTitle: 'Idioma de la App',
      languageHint: 'Los nombres del zodiaco, Mulank, Kundli y Cosmic Tokens se mantienen en inglés.',
      notifications: 'Notificaciones Diarias',
      reminderTime: 'Hora del Recordatorio',
      cosmicStore: 'Cosmic Store & Plus',
      openStore: 'Abrir Cosmic Store',
      inviteFriends: 'Invitar Amigos',
      redeemTitle: '¿Tienes un código de referido?',
      redeemBtn: 'Canjear Código',
      accountTitle: 'Cuenta y Sincronización',
      signIn: 'Iniciar Sesión / Registro',
      signOut: 'Cerrar Sesión',
      deleteAccount: 'Eliminar Cuenta',
      privacyPolicy: 'Privacidad',
      terms: 'Términos',
      disclaimer: 'Aviso',
      themeTitle: 'Tema Cósmico',
    },
    paywall: {
      title: 'Cosmic Store y Planes',
      currentPlan: 'Plan Actual',
      free: 'GRATIS',
      plusActive: 'PLUS ACTIVO',
      comboBundles: 'Paquetes Combo (Plus + Tokens)',
      tokenPacks: 'Paquetes de Cosmic Tokens',
      couponTitle: '¿Tienes un código promocional?',
      applyCoupon: 'Aplicar',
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
      birthTimeBothBanner: 'Ajoutez heure et ville de naissance pour votre Rising sign exact.',
      birthTimeOnlyBanner: 'Ajoutez votre heure de naissance pour le Rising sign exact.',
      birthCityOnlyBanner: 'Ajoutez votre ville de naissance pour les coordonnées exactes.',
      guestTitle: 'Débloquez Votre Thème Personnel',
      guestBody: 'Entrez vos infos de naissance pour voir vos Sun, Moon, Rising et prévisions.',
      guestCta: 'Entrer Mes Infos',
      share: 'Partager',
      copied: 'Copié !',
    },
    card: {
      dailyReading: 'Horoscope du Jour',
      weeklyReading: 'Horoscope Hebdo',
      monthlyReading: 'Horoscope du Mois',
      vibeCheck: 'Synthèse Cosmique',
      receipts: 'Preuves Astrologiques',
      love: 'Amour',
      career: 'Carrière',
      money: 'Finances',
      wellness: 'Bien-être',
      nextMove: 'Prochaine Action',
      feedbackPrompt: 'Cela résonne-t-il aujourd’hui ?',
    },
    askStars: {
      title: 'Demander aux Étoiles',
      subtitle: 'Obtenez une réponse personnalisée basée sur votre thème.',
      placeholder: 'Posez une question sur l’amour, le travail ou aujourd’hui...',
      askBtn: 'Demander (5 Tokens)',
      asking: 'Lecture des astres...',
    },
    retention: {
      streak: 'Jours Série',
      readings: 'Lectures',
      questions: 'Questions',
    },
    chart: {
      title: 'Thème Natal',
      subtitleVedic: 'Vedic Kundli Sidéral (Lahiri) et Positions Planétaires',
      subtitleWestern: 'Thème Natal Western Tropical et Positions Planétaires',
    },
    explore: {
      title: 'Explorer',
      subtitle: 'Phase lunaire, compatibilité et lectures du jour pour les 12 signes.',
      lunarPhase: 'Phase Lunaire',
      illuminatedTonight: 'illuminée ce soir',
      compatibility: 'Compatibilité',
      zodiacTab: 'Zodiaque',
      mulankTab: 'Mulank',
      birthNumberTab: 'Birth No.',
      checkMatch: 'Voir la Compatibilité',
      allSignsTitle: 'Les 12 Signes du Zodiaque',
      numerology: 'Numérologie',
      zodiacs: 'Signes du Zodiaque',
    },
    profile: {
      yourProfile: 'Votre Profil Cosmique',
      subtitle: 'Gérez vos infos de naissance, système astrologique, langue et compte.',
      nameLabel: 'Votre Nom',
      dobLabel: 'Date de Naissance',
      birthTimeLabel: 'Heure de Naissance (Optionnel)',
      birthCityLabel: 'Ville de Naissance (Optionnel)',
      sunSignLabel: 'Sun Sign',
      moonSignLabel: 'Moon Sign',
      risingSignLabel: 'Rising Sign (Ascendant)',
      saveChanges: 'Enregistrer',
      astrologySystem: 'Système Astrologique',
      languageTitle: "Langue de l'app",
      languageHint: 'Les noms du zodiaque, Mulank, Kundli et Cosmic Tokens restent en anglais.',
      notifications: 'Notifications Quotidiennes',
      reminderTime: 'Heure du Rappel',
      cosmicStore: 'Cosmic Store & Plus',
      openStore: 'Ouvrir Cosmic Store',
      inviteFriends: 'Inviter des Amis',
      redeemTitle: 'Un code de parrainage ?',
      redeemBtn: 'Valider le Code',
      accountTitle: 'Compte Cloud & Synchro',
      signIn: 'Connexion / Inscription',
      signOut: 'Se Déconnecter',
      deleteAccount: 'Supprimer le Compte',
      privacyPolicy: 'Confidentialité',
      terms: 'Conditions',
      disclaimer: 'Avertissement',
      themeTitle: 'Thème Cosmique',
    },
    paywall: {
      title: 'Cosmic Store & Offres',
      currentPlan: 'Offre Actuelle',
      free: 'GRATUIT',
      plusActive: 'PLUS ACTIF',
      comboBundles: 'Packs Combo (Plus + Tokens)',
      tokenPacks: 'Packs de Cosmic Tokens',
      couponTitle: 'Un code promo ?',
      applyCoupon: 'Appliquer',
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
