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
  };
  chart: {
    title: string;
    subtitleVedic: string;
    subtitleWestern: string;
  };
  explore: {
    title: string;
    compatibility: string;
    numerology: string;
    zodiacs: string;
  };
  profile: {
    yourProfile: string;
    saveChanges: string;
    astrologySystem: string;
    languageTitle: string;
    languageHint: string;
    notifications: string;
    cosmicStore: string;
    inviteFriends: string;
    signOut: string;
    deleteAccount: string;
    privacyPolicy: string;
    terms: string;
    disclaimer: string;
  };
  paywall: {
    title: string;
    currentPlan: string;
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
    },
    chart: {
      title: 'Birth Chart',
      subtitleVedic: 'Sidereal (Lahiri) Vedic Kundli & Planetary Positions',
      subtitleWestern: 'Tropical Western Natal Chart & Planetary Positions',
    },
    explore: {
      title: 'Explore',
      compatibility: 'Compatibility',
      numerology: 'Numerology',
      zodiacs: 'Zodiac Signs',
    },
    profile: {
      yourProfile: 'Your Cosmic Profile',
      saveChanges: 'Save Changes',
      astrologySystem: 'Astrology System',
      languageTitle: 'App Language',
      languageHint: 'Zodiac names, Mulank, Kundli & Cosmic Tokens stay in English.',
      notifications: 'Daily Notifications',
      cosmicStore: 'Cosmic Store & Plus',
      inviteFriends: 'Invite Friends',
      signOut: 'Sign Out',
      deleteAccount: 'Delete Account',
      privacyPolicy: 'Privacy Policy',
      terms: 'Terms',
      disclaimer: 'Disclaimer',
    },
    paywall: {
      title: 'Cosmic Store & Plans',
      currentPlan: 'Current Plan',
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
    },
    chart: {
      title: 'जन्म कुंडली',
      subtitleVedic: 'निरयण (Lahiri) Vedic Kundli और ग्रह स्थिति',
      subtitleWestern: 'Tropical Western Natal Chart और ग्रह स्थिति',
    },
    explore: {
      title: 'खोजें',
      compatibility: 'मिलान (Compatibility)',
      numerology: 'अंक ज्योतिष',
      zodiacs: 'राशियाँ (Zodiacs)',
    },
    profile: {
      yourProfile: 'आपकी प्रोफ़ाइल',
      saveChanges: 'बदलाव सहेजें',
      astrologySystem: 'ज्योतिष प्रणाली',
      languageTitle: 'ऐप भाषा',
      languageHint: 'राशि के नाम, Mulank, Kundli और Cosmic Tokens अंग्रेज़ी में ही रहते हैं।',
      notifications: 'दैनिक सूचनाएं',
      cosmicStore: 'Cosmic Store और Plus',
      inviteFriends: 'दोस्तों को आमंत्रित करें',
      signOut: 'साइन आउट',
      deleteAccount: 'खाता हटाएं',
      privacyPolicy: 'गोपनीयता नीति',
      terms: 'शर्तें',
      disclaimer: 'अस्वीकरण',
    },
    paywall: {
      title: 'Cosmic Store और प्लान',
      currentPlan: 'वर्तमान प्लान',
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
    },
    chart: {
      title: 'Carta Natal',
      subtitleVedic: 'Vedic Kundli Sideral (Lahiri) y Posiciones Planetarias',
      subtitleWestern: 'Carta Natal Western Tropical y Posiciones Planetarias',
    },
    explore: {
      title: 'Explorar',
      compatibility: 'Compatibilidad',
      numerology: 'Numerología',
      zodiacs: 'Signos del Zodiaco',
    },
    profile: {
      yourProfile: 'Tu Perfil Cósmico',
      saveChanges: 'Guardar Cambios',
      astrologySystem: 'Sistema Astrológico',
      languageTitle: 'Idioma de la App',
      languageHint: 'Los nombres del zodiaco, Mulank, Kundli y Cosmic Tokens se mantienen en inglés.',
      notifications: 'Notificaciones Diarias',
      cosmicStore: 'Cosmic Store & Plus',
      inviteFriends: 'Invitar Amigos',
      signOut: 'Cerrar Sesión',
      deleteAccount: 'Eliminar Cuenta',
      privacyPolicy: 'Privacidad',
      terms: 'Términos',
      disclaimer: 'Aviso',
    },
    paywall: {
      title: 'Cosmic Store y Planes',
      currentPlan: 'Plan Actual',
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
    },
    chart: {
      title: 'Thème Natal',
      subtitleVedic: 'Vedic Kundli Sidéral (Lahiri) et Positions Planétaires',
      subtitleWestern: 'Thème Natal Western Tropical et Positions Planétaires',
    },
    explore: {
      title: 'Explorer',
      compatibility: 'Compatibilité',
      numerology: 'Numérologie',
      zodiacs: 'Signes du Zodiaque',
    },
    profile: {
      yourProfile: 'Votre Profil Cosmique',
      saveChanges: 'Enregistrer',
      astrologySystem: 'Système Astrologique',
      languageTitle: "Langue de l'app",
      languageHint: 'Les noms du zodiaque, Mulank, Kundli et Cosmic Tokens restent en anglais.',
      notifications: 'Notifications Quotidiennes',
      cosmicStore: 'Cosmic Store & Plus',
      inviteFriends: 'Inviter des Amis',
      signOut: 'Se Déconnecter',
      deleteAccount: 'Supprimer le Compte',
      privacyPolicy: 'Confidentialité',
      terms: 'Conditions',
      disclaimer: 'Avertissement',
    },
    paywall: {
      title: 'Cosmic Store & Offres',
      currentPlan: 'Offre Actuelle',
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
