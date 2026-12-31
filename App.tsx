import {
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  BackHandler,
  Dimensions,
  LayoutChangeEvent,
  Linking,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppTourOverlay, TOUR_TABS } from './src/components/AppTourOverlay';
import { BrandLogo } from './src/components/BrandLogo';
import { ConstellationLoader } from './src/components/ConstellationLoader';
import { LiquidGlassSurface } from './src/components/LiquidGlassSurface';
import { CosmicPressable, PeacefulTabPane } from './src/components/MotionPrimitives';
import { CosmicBackdrop } from './src/components/CosmicBackdrop';
import { PaywallModal } from './src/components/PaywallModal';
import { syncNativeWidgetFromStorage } from './src/services/widgetService';
import { ensureDefaultDailyReminder } from './src/services/notificationService';
import { AstrologyProvider } from './src/context/AstrologyContext';
import { LanguageProvider, useLanguage } from './src/context/LanguageContext';
import { TourProvider, TourTarget } from './src/context/TourContext';
import { getSupabaseClient, isSupabaseConfigured } from './src/lib/supabase';
import { AskScreen } from './src/screens/AskScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { VedicScreen } from './src/screens/VedicScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppErrorBoundary } from './src/components/AppErrorBoundary';
import {
  identifyAnalyticsUser,
  installGlobalCrashHandlers,
  trackEvent,
  trackScreenView,
} from './src/services/analyticsService';
import { loadUserStats } from './src/services/retentionService';
import {
  addCosmicTokens,
  isDevMode,
  loadTokenBalance,
  loadVerifiedPlanTier,
  PlanTier,
  savePlanTier,
  spendCosmicToken,
  TokenUnlockFeature,
} from './src/services/subscriptionService';
import {
  hasSeenAppTour,
  hasSeenWelcome,
  loadUserProfile,
  markAppTourSeen,
  markWelcomeSeen,
  ProfileExtraFields,
  saveUserProfile,
  UserProfile,
} from './src/storage/profileStorage';
import { getCosmicLoadingPun } from './src/utils/loadingPuns';
import { COLORS, getThemeInk } from './src/theme/colors';
import { ThemeProvider, useCosmicTheme } from './src/theme/ThemeContext';

type TabKey = 'today' | 'ask' | 'vedic' | 'explore' | 'profile';

const TAB_ORDER: readonly TabKey[] = ['today', 'ask', 'vedic', 'explore'];

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [planTier, setPlanTier] = useState<PlanTier>('free');
  const [premiumDob, setPremiumDob] = useState<string | null>(null);
  const [premiumDobConfirmed, setPremiumDobConfirmed] = useState<boolean>(false);
  const [tokensBalance, setTokensBalance] = useState<number>(0);
  const [currentStreak, setCurrentStreak] = useState<number>(0);
  const [showPaywallModal, setShowPaywallModal] = useState(false);
  const [paywallMode, setPaywallMode] = useState<'store' | 'tokens'>('store');
  const openPaywall = useCallback((mode: 'store' | 'tokens' = 'store') => {
    setPaywallMode(mode);
    setShowPaywallModal(true);
  }, []);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingPaywallAfterAuth, setPendingPaywallAfterAuth] = useState(false);
  const [pendingReferralCode, setPendingReferralCode] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const [showAppTour, setShowAppTour] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const autoTourCheckedRef = useRef(false);
  const pendingTourAfterProfileRef = useRef(false);
  const [initializing, setInitializing] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('today');
  const [tabDirection, setTabDirection] = useState<-1 | 0 | 1>(0);
  const activeTabRef = useRef<TabKey>('today');
  const lastMainTabRef = useRef<TabKey>('today');
  const dragX = useRef(new Animated.Value(0)).current;
  const [dailyReadingText, setDailyReadingText] = useState<string>('');
  const [statsRefreshNonce, setStatsRefreshNonce] = useState<number>(0);
  const [visitedTabs, setVisitedTabs] = useState<Record<TabKey, boolean>>({
    today: true,
    ask: false,
    vedic: false,
    explore: false,
    profile: false,
  });

  useEffect(() => {
    if (!profile?.dob) return;
    ensureDefaultDailyReminder().catch(() => {});
  }, [profile?.dob]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = 'AstroDrop — Vedic & Western Horoscopes';
    }
    syncNativeWidgetFromStorage().catch(() => {});
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncNativeWidgetFromStorage().catch(() => {});
      }
    });
    return () => sub.remove();
  }, []);

  const handleSelectTab = useCallback((tab: TabKey) => {
    const prevTab = activeTabRef.current;
    if (tab !== 'profile') {
      lastMainTabRef.current = tab;
    }
    const prevIdx = TAB_ORDER.indexOf(prevTab);
    const nextIdx = TAB_ORDER.indexOf(tab);
    if (tab === 'profile' && prevTab !== 'profile') {
      setTabDirection(1);
    } else if (prevTab === 'profile' && tab !== 'profile') {
      setTabDirection(-1);
    } else if (nextIdx !== prevIdx) {
      setTabDirection(nextIdx > prevIdx ? 1 : -1);
    }
    activeTabRef.current = tab;
    setActiveTab(tab);
    setVisitedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
  }, []);

  const handleSelectTabRef = useRef(handleSelectTab);
  handleSelectTabRef.current = handleSelectTab;

  const swipeBlockedRef = useRef(false);
  swipeBlockedRef.current =
    showPaywallModal || showOnboardingModal || showAuthModal || showAppTour;

  // Reserve outer left/right edges so Android gesture back & iOS edge-swipe never conflict.
  const EDGE_GUARD_PX = Platform.OS === 'web' ? 10 : 38;

  // Web: support horizontal trackpad/wheel swipes and Left/Right arrow keys between the 4 main tabs.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    let accumX = 0;
    let lastSwitchAt = 0;
    let resetTimer: ReturnType<typeof setTimeout> | null = null;

    const resetDrag = () => {
      accumX = 0;
      Animated.spring(dragX, {
        toValue: 0,
        damping: 22,
        stiffness: 260,
        useNativeDriver: true,
      }).start();
    };

    const onWheel = (e: WheelEvent) => {
      if (swipeBlockedRef.current || activeTabRef.current === 'profile') return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.35 || Math.abs(e.deltaX) < 12) {
        return;
      }
      const now = Date.now();
      if (now - lastSwitchAt < 420) return;

      const idx = TAB_ORDER.indexOf(activeTabRef.current);
      if (idx < 0) return;

      accumX += e.deltaX;
      const preview = Math.max(-44, Math.min(44, -accumX * 0.4));
      dragX.setValue(preview);

      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(resetDrag, 160);

      if (accumX > 65 && idx < TAB_ORDER.length - 1) {
        lastSwitchAt = now;
        accumX = 0;
        if (resetTimer) clearTimeout(resetTimer);
        dragX.setValue(0);
        handleSelectTabRef.current(TAB_ORDER[idx + 1]);
      } else if (accumX < -65 && idx > 0) {
        lastSwitchAt = now;
        accumX = 0;
        if (resetTimer) clearTimeout(resetTimer);
        dragX.setValue(0);
        handleSelectTabRef.current(TAB_ORDER[idx - 1]);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (swipeBlockedRef.current || activeTabRef.current === 'profile') return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      const idx = TAB_ORDER.indexOf(activeTabRef.current);
      if (idx < 0) return;
      if (e.key === 'ArrowRight' && idx < TAB_ORDER.length - 1) {
        handleSelectTabRef.current(TAB_ORDER[idx + 1]);
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        handleSelectTabRef.current(TAB_ORDER[idx - 1]);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, [dragX]);

  const swipePanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, g) => {
        if (swipeBlockedRef.current || activeTabRef.current === 'profile') return false;
        const winWidth = Dimensions.get('window').width;
        if (g.x0 < EDGE_GUARD_PX || g.x0 > winWidth - EDGE_GUARD_PX) {
          return false;
        }
        return Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 1.7;
      },
      onPanResponderTerminationRequest: () => true,
      onPanResponderMove: (_evt, g) => {
        const idx = TAB_ORDER.indexOf(activeTabRef.current);
        if (idx < 0) return;
        const atEdge =
          (idx === 0 && g.dx > 0) || (idx === TAB_ORDER.length - 1 && g.dx < 0);
        const factor = atEdge ? 0.14 : 0.3;
        const clamped = Math.max(-42, Math.min(42, g.dx * factor));
        dragX.setValue(clamped);
      },
      onPanResponderRelease: (_evt, g) => {
        const idx = TAB_ORDER.indexOf(activeTabRef.current);
        if (idx < 0) return;
        if ((g.dx < -55 || g.vx < -0.45) && idx < TAB_ORDER.length - 1) {
          dragX.setValue(0);
          handleSelectTabRef.current(TAB_ORDER[idx + 1]);
          return;
        }
        if ((g.dx > 55 || g.vx > 0.45) && idx > 0) {
          dragX.setValue(0);
          handleSelectTabRef.current(TAB_ORDER[idx - 1]);
          return;
        }
        Animated.spring(dragX, {
          toValue: 0,
          damping: 22,
          stiffness: 260,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(dragX, {
          toValue: 0,
          damping: 22,
          stiffness: 260,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  const startAppTour = useCallback(() => {
    setTourStep(0);
    handleSelectTab(TOUR_TABS[0]);
    setShowAppTour(true);
  }, [handleSelectTab]);

  const closeAppTour = useCallback(() => {
    markAppTourSeen();
    setShowAppTour(false);
    handleSelectTab('today');
  }, [handleSelectTab]);

  const flushPendingTour = useCallback(() => {
    if (!pendingTourAfterProfileRef.current) return;
    pendingTourAfterProfileRef.current = false;
    setTimeout(() => {
      startAppTour();
    }, 240);
  }, [startAppTour]);

  const closeOnboardingModal = useCallback(() => {
    // Only launch the spotlight tour after birth details are actually saved;
    // skipping onboarding leaves daily meme / birth chart / dosha cards unmounted.
    pendingTourAfterProfileRef.current = false;
    setShowOnboardingModal(false);
  }, []);

  const promptProfileThenTour = useCallback(
    (hasDob: boolean) => {
      if (!hasDob) {
        pendingTourAfterProfileRef.current = true;
        setShowOnboardingModal(true);
      } else {
        startAppTour();
      }
    },
    [startAppTour]
  );

  const maybeStartFirstEntryTour = useCallback(
    async (hasDobOverride?: boolean) => {
      const seen = await hasSeenAppTour();
      if (!seen) {
        const hasDob =
          typeof hasDobOverride === 'boolean' ? hasDobOverride : Boolean(profile?.dob);
        promptProfileThenTour(hasDob);
      }
    },
    [profile?.dob, promptProfileThenTour]
  );

  const [fontsLoaded] = useFonts({
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    if (Platform.OS === 'web' && fontsLoaded && typeof document !== 'undefined') {
      document.body.style.fontFamily =
        "'PlusJakartaSans_400Regular', system-ui, -apple-system, sans-serif";
    }
  }, [fontsLoaded]);

  const supabaseEnabled = isSupabaseConfigured();

  const syncSessionAndProfile = useCallback(async () => {
    const supabase = getSupabaseClient();
    let currentUserId: string | null = null;
    let currentEmail: string | null = null;

    if (supabase) {
      const { data } = await supabase.auth.getSession();
      currentUserId = data.session?.user?.id ?? null;
      currentEmail = data.session?.user?.email ?? null;
    }

    setUserId(currentUserId);
    setUserEmail(currentEmail);
    identifyAnalyticsUser(currentUserId);

    const [loaded, verifiedTier, tokens, stats, welcomeSeen, tourSeen] = await Promise.all([
      loadUserProfile(currentUserId),
      loadVerifiedPlanTier(currentUserId),
      loadTokenBalance(currentUserId),
      loadUserStats(currentUserId),
      hasSeenWelcome(),
      hasSeenAppTour(),
    ]);
    setProfile(loaded);
    setPlanTier(verifiedTier);
    setTokensBalance(tokens);
    setCurrentStreak(stats.currentStreak);
    const shouldShowWelcome = !welcomeSeen && !currentUserId && !loaded;
    if (shouldShowWelcome) {
      setShowWelcome(true);
    } else if (currentUserId || loaded) {
      setShowWelcome(false);
    }
    if (!autoTourCheckedRef.current) {
      autoTourCheckedRef.current = true;
      if (!shouldShowWelcome && !tourSeen) {
        if (!loaded?.dob) {
          pendingTourAfterProfileRef.current = true;
          setShowOnboardingModal(true);
        } else {
          setTourStep(0);
          setActiveTab(TOUR_TABS[0]);
          setVisitedTabs((prev) => (prev.today ? prev : { ...prev, today: true }));
          setShowAppTour(true);
        }
      }
    }
    return loaded;
  }, []);

  useEffect(() => {
    installGlobalCrashHandlers();
    trackEvent('app_open');
    let mounted = true;
    syncSessionAndProfile().finally(() => {
      if (mounted) setInitializing(false);
    });

    const supabase = getSupabaseClient();
    const subscription = supabase?.auth.onAuthStateChange(() => {
      syncSessionAndProfile();
    });

    const handleDeepLink = async (url: string | null | undefined) => {
      if (!url) return;
      const lower = url.toLowerCase();
      if (lower.includes('explore') || lower.includes('compat') || lower.includes('from=moon_widget')) {
        setActiveTab('explore');
        setVisitedTabs((prev) => (prev.explore ? prev : { ...prev, explore: true }));
      } else if (lower.includes('ask') || lower.includes('qa')) {
        setActiveTab('ask');
        setVisitedTabs((prev) => (prev.ask ? prev : { ...prev, ask: true }));
      } else if (
        lower.includes('chart') ||
        lower.includes('vedic') ||
        lower.includes('from=big3_widget')
      ) {
        setActiveTab('vedic');
        setVisitedTabs((prev) => (prev.vedic ? prev : { ...prev, vedic: true }));
      } else if (lower.includes('profile')) {
        setActiveTab('profile');
        setVisitedTabs((prev) => (prev.profile ? prev : { ...prev, profile: true }));
      } else if (lower.includes('today')) {
        setActiveTab('today');
        setVisitedTabs((prev) => (prev.today ? prev : { ...prev, today: true }));
      }
      const queryPart = url.split('?')[1]?.split('#')[0] ?? '';
      const hashPart = url.split('#')[1] ?? '';
      const combinedQuery = queryPart || hashPart;
      if (combinedQuery) {
        const params = new URLSearchParams(combinedQuery);
        const refParam = params.get('ref')?.trim().toUpperCase();
        if (refParam && refParam.startsWith('COSMIC-')) {
          setPendingReferralCode(refParam);
          setActiveTab('profile');
          setVisitedTabs((prev) => (prev.profile ? prev : { ...prev, profile: true }));
        }
        const checkoutStatus = params.get('checkout');
        const sessionId = params.get('session_id');
        if (checkoutStatus === 'success' || sessionId) {
          syncSessionAndProfile();
        }
        if (supabase && Platform.OS !== 'web') {
          const hashParams = hashPart ? new URLSearchParams(hashPart) : params;
          const access_token = hashParams.get('access_token');
          const refresh_token = hashParams.get('refresh_token');
          if (access_token && refresh_token) {
            await supabase.auth.setSession({ access_token, refresh_token });
            setShowAuthModal(false);
            syncSessionAndProfile();
          }
        }
      }
    };

    Linking.getInitialURL().then(handleDeepLink).catch(() => { });
    const linkSub = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    const handleChangePlanTier = async (nextTier: PlanTier) => {
      setPlanTier(nextTier);
      await savePlanTier(nextTier);
    };

    const isPremium = planTier === 'premium';

    return () => {
      mounted = false;
      subscription?.data.subscription.unsubscribe();
      linkSub.remove();
    };
  }, [syncSessionAndProfile]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showPaywallModal) {
        setShowPaywallModal(false);
        return true;
      }
      if (showOnboardingModal) {
        closeOnboardingModal();
        return true;
      }
      if (showAuthModal) {
        setShowAuthModal(false);
        setPendingPaywallAfterAuth(false);
        return true;
      }
      if (showAppTour) {
        closeAppTour();
        return true;
      }
      if (activeTab !== 'today') {
        setActiveTab('today');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activeTab, showAppTour, closeAppTour, closeOnboardingModal, showPaywallModal, showOnboardingModal, showAuthModal]);

  const handleSaveProfile = async (
    name: string,
    dob: string,
    extra?: ProfileExtraFields
  ) => {
    const saved = await saveUserProfile(name, dob, {
      userId,
      ...extra,
    });
    if (!profile) {
      trackEvent('onboarding_complete', {
        birth_time_provided: Boolean(extra?.birthTime),
        place_selected: Boolean(extra?.birthLat),
      });
    }
    setProfile(saved);
    setShowOnboardingModal(false);
    syncNativeWidgetFromStorage().catch(() => {});
    flushPendingTour();
  };

  const handleSpendToken = async (
    cost?: number,
    feature: TokenUnlockFeature = 'ai_question',
    targetKey: string = ''
  ): Promise<boolean> => {
    const res = await spendCosmicToken(userId, cost, feature, targetKey);
    setTokensBalance(res.remaining);
    if (res.ok) {
      trackEvent('token_spent', { feature, cost: cost ?? 5 });
    }
    return res.ok;
  };

  const handleRedeemCoupon = async (result: {
    activatePlus: boolean;
    bonusTokens: number;
  }) => {
    // Only allow client-side entitlement grants in explicit dev mode; production uses server webhooks.
    if (!isDevMode()) {
      return;
    }
    if (result.activatePlus) {
      await savePlanTier('premium');
      setPlanTier('premium');
    }
    if (result.bonusTokens > 0) {
      const updated = await addCosmicTokens(result.bonusTokens, userId);
      setTokensBalance(updated);
    }
  };

  useEffect(() => {
    if (initializing || !fontsLoaded) return;
    if (showWelcome) {
      trackScreenView('welcome');
    } else if (showAuthModal) {
      trackScreenView('auth');
    } else if (showOnboardingModal) {
      trackScreenView('onboarding');
    } else {
      trackScreenView(activeTab);
    }
  }, [initializing, fontsLoaded, showWelcome, showAuthModal, showOnboardingModal, activeTab]);

  // Bind Plus entitlement to the birthdate with which Plus was active so users can freely
  // peek at other birthdates in Free view without abuse, then 1-tap restore their Plus DOB.
  useEffect(() => {
    if (planTier !== 'premium') {
      setPremiumDob(null);
      setPremiumDobConfirmed(false);
      return;
    }
    const key = `astrodrop_premium_dob_v1:${userId || 'guest'}`;
    const lockKey = `astrodrop_premium_dob_locked_v1:${userId || 'guest'}`;
    let active = true;
    Promise.all([AsyncStorage.getItem(key), AsyncStorage.getItem(lockKey)])
      .then(([stored, locked]) => {
        if (!active) return;
        setPremiumDobConfirmed(locked === '1');
        if (stored && /^\d{4}-\d{2}-\d{2}$/.test(stored)) {
          setPremiumDob(stored);
        } else if (profile?.dob && /^\d{4}-\d{2}-\d{2}$/.test(profile.dob)) {
          setPremiumDob(profile.dob);
          AsyncStorage.setItem(key, profile.dob).catch(() => {});
        }
      })
      .catch(() => {
        if (active && profile?.dob) setPremiumDob(profile.dob);
      });
    return () => {
      active = false;
    };
  }, [planTier, userId, profile?.dob]);

  const handleConfirmPremiumDob = useCallback(async (newDob: string) => {
    if (premiumDobConfirmed || !/^\d{4}-\d{2}-\d{2}$/.test(newDob)) return;
    const key = `astrodrop_premium_dob_v1:${userId || 'guest'}`;
    const lockKey = `astrodrop_premium_dob_locked_v1:${userId || 'guest'}`;
    await Promise.all([
      AsyncStorage.setItem(key, newDob),
      AsyncStorage.setItem(lockKey, '1'),
    ]).catch(() => {});
    setPremiumDob(newDob);
    setPremiumDobConfirmed(true);
    if (profile && profile.dob !== newDob) {
      const saved = await saveUserProfile(profile.name, newDob, {
        userId,
        birthTime: profile.birthTime,
        birthPlace: profile.birthPlace,
        birthLat: profile.birthLat,
        birthLng: profile.birthLng,
        birthTimezone: profile.birthTimezone,
      });
      setProfile(saved);
    }
  }, [premiumDobConfirmed, profile, userId]);

  const handleRestorePremiumDob = useCallback(async () => {
    if (!premiumDob || !profile) return;
    const saved = await saveUserProfile(profile.name, premiumDob, {
      userId,
      birthTime: profile.birthTime,
      birthPlace: profile.birthPlace,
      birthLat: profile.birthLat,
      birthLng: profile.birthLng,
      birthTimezone: profile.birthTimezone,
    });
    setProfile(saved);
  }, [premiumDob, profile, userId]);

  const hasPlusDobMismatch =
    planTier === 'premium' &&
    Boolean(premiumDob) &&
    Boolean(profile?.dob) &&
    profile!.dob !== premiumDob;
  const isPremium = planTier === 'premium' && !hasPlusDobMismatch;

  return (
    <AppErrorBoundary>
    <LanguageProvider>
    <AstrologyProvider>
    <ThemeProvider isPremium={isPremium}>
    <TourProvider>
      <SafeAreaProvider>
      <ThemedStatusBar />
      <CosmicBackdrop>
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          <View style={styles.centeredShell}>
            {initializing || !fontsLoaded ? (
              <View style={styles.splash}>
                <BrandLogo size={72} />
                <ConstellationLoader size="large" />
                <ThemedSplashPun text={getCosmicLoadingPun(0)} />
              </View>
            ) : showWelcome ? (
              <View style={styles.appShell}>
                <WelcomeScreen
                  onContinueToLogin={() => {
                    markWelcomeSeen();
                    setShowWelcome(false);
                    if (!userId) {
                      setShowAuthModal(true);
                    } else {
                      void maybeStartFirstEntryTour();
                    }
                  }}
                  onSkipToBasic={() => {
                    markWelcomeSeen();
                    setShowWelcome(false);
                    void maybeStartFirstEntryTour();
                  }}
                  onStartTour={() => {
                    markWelcomeSeen();
                    setShowWelcome(false);
                    promptProfileThenTour(Boolean(profile?.dob));
                  }}
                />
              </View>
            ) : (
              <View style={styles.appShell}>
                <TopChromeBar
                  isProfileOpen={activeTab === 'profile'}
                  profileInitial={
                    profile?.name?.trim()?.[0]?.toUpperCase() ||
                    userEmail?.trim()?.[0]?.toUpperCase() ||
                    null
                  }
                  isPremium={isPremium}
                  onBack={() => handleSelectTab(lastMainTabRef.current)}
                  onToggleProfile={() =>
                    handleSelectTab(
                      activeTab === 'profile' ? lastMainTabRef.current : 'profile'
                    )
                  }
                />

                <Animated.View
                  style={[styles.screenArea, { transform: [{ translateX: dragX }] }]}
                  {...swipePanResponder.panHandlers}
                >
                  {visitedTabs.today && (
                    <PeacefulTabPane
                      active={activeTab === 'today'}
                      direction={tabDirection}
                      style={styles.tabPane}
                    >
                      <TodayScreen
                        profile={profile}
                        userId={userId}
                        isPremium={isPremium}
                        statsRefreshNonce={statsRefreshNonce}
                        onTokensChanged={() => loadTokenBalance(userId).then(setTokensBalance)}
                        onReadingTextChanged={setDailyReadingText}
                        onOpenUpgrade={() => setShowPaywallModal(true)}
                        onRequestPersonalize={() => setShowOnboardingModal(true)}
                        onRequestAuth={() => setShowAuthModal(true)}
                        onOpenExplore={() => handleSelectTab('explore')}
                      />
                    </PeacefulTabPane>
                  )}
                  {visitedTabs.ask && (
                    <PeacefulTabPane
                      active={activeTab === 'ask'}
                      direction={tabDirection}
                      style={styles.tabPane}
                    >
                      <AskScreen
                        profile={profile}
                        userId={userId}
                        tokensBalance={tokensBalance}
                        liveHoroscopeText={dailyReadingText}
                        onSpendToken={handleSpendToken}
                        onOpenBuyTokens={() => openPaywall('tokens')}
                        onRequestPersonalize={() => setShowOnboardingModal(true)}
                        onRequestAuth={() => setShowAuthModal(true)}
                        onQuestionAsked={() => setStatsRefreshNonce((n) => n + 1)}
                      />
                    </PeacefulTabPane>
                  )}
                  {visitedTabs.vedic && (
                    <PeacefulTabPane
                      active={activeTab === 'vedic'}
                      direction={tabDirection}
                      style={styles.tabPane}
                    >
                      <VedicScreen
                        profile={profile}
                        userId={userId}
                        isPremium={isPremium}
                        tokensBalance={tokensBalance}
                        onSpendToken={handleSpendToken}
                        onOpenUpgrade={() => setShowPaywallModal(true)}
                        onRequestPersonalize={() => setShowOnboardingModal(true)}
                      />
                    </PeacefulTabPane>
                  )}
                  {visitedTabs.explore && (
                    <PeacefulTabPane
                      active={activeTab === 'explore'}
                      direction={tabDirection}
                      style={styles.tabPane}
                    >
                      <ExploreScreen
                        userId={userId}
                        userDob={profile?.dob}
                        isPremium={isPremium}
                        tokensBalance={tokensBalance}
                        onSpendToken={handleSpendToken}
                        onOpenUpgrade={() => setShowPaywallModal(true)}
                      />
                    </PeacefulTabPane>
                  )}
                  {visitedTabs.profile && (
                    <PeacefulTabPane
                      active={activeTab === 'profile'}
                      direction={tabDirection}
                      style={styles.tabPane}
                    >
                      <ProfileScreen
                        profile={profile}
                        userId={userId}
                        userEmail={userEmail}
                        planTier={planTier}
                        premiumDob={planTier === 'premium' ? premiumDob : null}
                        premiumDobConfirmed={planTier === 'premium' ? premiumDobConfirmed : false}
                        onRestorePremiumDob={handleRestorePremiumDob}
                        onConfirmPremiumDob={handleConfirmPremiumDob}
                        tokensBalance={tokensBalance}
                        onSpendToken={handleSpendToken}
                        onTokensUpdated={() => loadTokenBalance(userId).then(setTokensBalance)}
                        onOpenStore={() => openPaywall('store')}
                        onOpenBuyTokens={() => openPaywall('tokens')}
                        onJumpToToday={() => handleSelectTab('today')}
                        onSaveProfile={handleSaveProfile}
                        onAuthChanged={syncSessionAndProfile}
                        onOpenAuthModal={() => setShowAuthModal(true)}
                        onReplayTutorial={() => promptProfileThenTour(Boolean(profile?.dob))}
                        pendingReferralCode={pendingReferralCode}
                        onConsumePendingReferral={() => setPendingReferralCode(null)}
                      />
                    </PeacefulTabPane>
                  )}
                </Animated.View>

                <ThemedTabBar
                  activeIndex={TAB_ORDER.indexOf(activeTab)}
                  tabCount={TAB_ORDER.length}
                >
                  <TabButton
                    tabKey="today"
                    label="Today"
                    icon="sparkles-outline"
                    activeIcon="sparkles"
                    active={activeTab === 'today'}
                    onPress={() => handleSelectTab('today')}
                  />
                  <TabButton
                    tabKey="ask"
                    label="Ask"
                    icon="chatbubbles-outline"
                    activeIcon="chatbubbles"
                    active={activeTab === 'ask'}
                    onPress={() => handleSelectTab('ask')}
                  />
                  <TabButton
                    tabKey="chart"
                    label="Chart"
                    icon="compass-outline"
                    activeIcon="compass"
                    active={activeTab === 'vedic'}
                    onPress={() => handleSelectTab('vedic')}
                  />
                  <TabButton
                    tabKey="explore"
                    label="Compatibility"
                    icon="heart-outline"
                    activeIcon="heart"
                    active={activeTab === 'explore'}
                    onPress={() => handleSelectTab('explore')}
                  />
                </ThemedTabBar>

                <AppTourOverlay
                  visible={showAppTour}
                  step={tourStep}
                  onChangeStep={(nextStep) => {
                    const clamped = Math.max(0, Math.min(TOUR_TABS.length - 1, nextStep));
                    setTourStep(clamped);
                    handleSelectTab(TOUR_TABS[clamped]);
                  }}
                  onClose={closeAppTour}
                />
              </View>
            )}
          </View>

          <PaywallModal
            visible={showPaywallModal}
            initialMode={paywallMode}
            currentPlan={planTier}
            tokensBalance={tokensBalance}
            currentStreak={currentStreak}
            isSignedIn={Boolean(userId)}
            onRequestAuth={
              supabaseEnabled
                ? () => {
                    setShowPaywallModal(false);
                    setPendingPaywallAfterAuth(true);
                    setShowAuthModal(true);
                  }
                : undefined
            }
            onClose={() => setShowPaywallModal(false)}
            onRedeemSuccess={handleRedeemCoupon}
          />

          <Modal
            visible={showOnboardingModal}
            animationType="slide"
            accessibilityLabel="Birth details setup"
            onRequestClose={closeOnboardingModal}
          >
            <CosmicBackdrop>
              <SafeAreaView style={styles.modalRoot} edges={['top', 'bottom']}>
                <View style={styles.modalShell}>
                  <ThemedModalClose
                    label="Close birth details form"
                    onPress={closeOnboardingModal}
                  />
                  <OnboardingScreen
                    initialProfile={profile}
                    onComplete={handleSaveProfile}
                  />
                </View>
              </SafeAreaView>
            </CosmicBackdrop>
          </Modal>

          <Modal
            visible={showAuthModal}
            animationType="slide"
            accessibilityLabel="Sign in or create account"
            onRequestClose={() => {
              setShowAuthModal(false);
              setPendingPaywallAfterAuth(false);
            }}
          >
            <CosmicBackdrop>
              <SafeAreaView style={styles.modalRoot} edges={['top', 'bottom']}>
                <View style={styles.modalShell}>
                  <ThemedModalClose
                    label="Close sign in"
                    onPress={() => {
                      setShowAuthModal(false);
                      setPendingPaywallAfterAuth(false);
                    }}
                  />
                  <AuthScreen
                    onAuthenticated={() => {
                      setShowAuthModal(false);
                      void syncSessionAndProfile().then((loadedProfile) => {
                        if (pendingPaywallAfterAuth) {
                          setPendingPaywallAfterAuth(false);
                          setShowPaywallModal(true);
                        } else {
                          void maybeStartFirstEntryTour(Boolean(loadedProfile?.dob));
                        }
                      });
                    }}
                    onContinueLocal={() => {
                      setShowAuthModal(false);
                      setPendingPaywallAfterAuth(false);
                      void maybeStartFirstEntryTour();
                    }}
                  />
                </View>
              </SafeAreaView>
            </CosmicBackdrop>
          </Modal>
        </SafeAreaView>
      </CosmicBackdrop>
    </SafeAreaProvider>
    </TourProvider>
    </ThemeProvider>
    </AstrologyProvider>
    </LanguageProvider>
    </AppErrorBoundary>
  );
}

function ThemedStatusBar() {
  const { theme } = useCosmicTheme();
  return <StatusBar style={theme.isLight ? 'dark' : 'light'} />;
}

function ThemedSplashPun({ text }: { text: string }) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  return <Text style={[styles.splashPunText, { color: ink.secondary }]}>{text}</Text>;
}

function TopChromeBar({
  isProfileOpen,
  profileInitial,
  isPremium,
  onBack,
  onToggleProfile,
}: {
  isProfileOpen: boolean;
  profileInitial: string | null;
  isPremium: boolean;
  onBack: () => void;
  onToggleProfile: () => void;
}) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);

  return (
    <View style={styles.topChromeBar}>
      {isProfileOpen ? (
        <CosmicPressable
          accessibilityRole="button"
          accessibilityLabel="Back to previous tab"
          hitSlop={8}
          activeScale={0.93}
          style={[
            styles.topBackBtn,
            { backgroundColor: ink.surfaceAlt },
          ]}
          onPress={onBack}
        >
          <Ionicons name="chevron-back" size={16} color={theme.accent} />
          <Text style={[styles.topBackText, { color: ink.primary }]}>Back</Text>
        </CosmicPressable>
      ) : (
        <View style={styles.topBrandRow}>
          <BrandLogo size={22} />
          <Text style={[styles.topBrandText, { color: ink.primary }]}>AstroDrop</Text>
        </View>
      )}

      <TourTarget id="profile_btn" style={{ alignSelf: 'center', flexShrink: 0 }}>
      <CosmicPressable
        accessibilityRole="button"
        accessibilityLabel={isProfileOpen ? 'Close profile' : 'Open profile and settings'}
        accessibilityState={{ selected: isProfileOpen }}
        hitSlop={8}
        activeScale={0.9}
        style={[
          styles.topProfileBtn,
          {
            backgroundColor: isProfileOpen ? theme.accent : ink.surfaceAlt,
            borderColor: isProfileOpen ? theme.accent : theme.accentBorder,
          },
        ]}
        onPress={onToggleProfile}
      >
        {profileInitial ? (
          <Text
            style={[
              styles.topProfileInitial,
              { color: isProfileOpen ? ink.btnInk : ink.primary },
            ]}
          >
            {profileInitial}
          </Text>
        ) : (
          <Ionicons
            name={isProfileOpen ? 'person' : 'person-outline'}
            size={17}
            color={isProfileOpen ? ink.btnInk : ink.primary}
          />
        )}
        {isPremium && !isProfileOpen ? (
          <View
            style={[
              styles.topPremiumDot,
              { backgroundColor: theme.accent, borderColor: ink.isLight ? '#FFFFFF' : theme.bg },
            ]}
          />
        ) : null}
      </CosmicPressable>
      </TourTarget>
    </View>
  );
}

function ThemedTabBar({
  activeIndex,
  tabCount,
  children,
}: {
  activeIndex: number;
  tabCount: number;
  children: React.ReactNode;
}) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const [barWidth, setBarWidth] = useState(0);
  const clampedIndex = activeIndex >= 0 ? activeIndex : 0;
  const slideAnim = useRef(new Animated.Value(clampedIndex)).current;
  const mountedRef = useRef(false);

  useEffect(() => {
    if (activeIndex < 0) return;
    if (!mountedRef.current) {
      mountedRef.current = true;
      slideAnim.setValue(activeIndex);
      return;
    }
    Animated.spring(slideAnim, {
      toValue: activeIndex,
      damping: 20,
      stiffness: 260,
      mass: 0.78,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, slideAnim]);

  const padH = ink.isGlass ? 8 : 4;
  const segWidth = barWidth / Math.max(1, tabCount);
  const translateX = slideAnim.interpolate({
    inputRange: Array.from({ length: tabCount }, (_, i) => i),
    outputRange: Array.from({ length: tabCount }, (_, i) => i * segWidth),
    extrapolate: 'clamp',
  });

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - barWidth) > 0.5) {
      setBarWidth(w);
    }
  };

  return (
    <View pointerEvents="box-none" style={styles.tabDock}>
      {/* Soft progressive blur + fade scrim so scrolling content melts gently behind the tab bar */}
      <View
        pointerEvents="none"
        style={[
          styles.tabFadeScrim,
          Platform.OS === 'web' &&
            ({
              backdropFilter: 'blur(14px)',
              WebkitBackdropFilter: 'blur(14px)',
              maskImage:
                'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.72) 52%, rgba(0,0,0,1) 100%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.72) 52%, rgba(0,0,0,1) 100%)',
            } as object),
        ]}
      >
        {Platform.OS !== 'web' && ink.isGlass ? (
          <BlurView
            intensity={28}
            tint={ink.isLight ? 'systemUltraThinMaterialLight' : 'systemUltraThinMaterialDark'}
            blurMethod="dimezisBlurViewSdk31Plus"
            blurReductionFactor={3}
            style={styles.nativeTabBlur}
          />
        ) : null}
        <LinearGradient
          colors={[
            'transparent',
            ink.isLight ? 'rgba(255, 252, 248, 0.45)' : 'rgba(9, 7, 26, 0.45)',
            ink.isLight ? 'rgba(255, 252, 248, 0.78)' : 'rgba(9, 7, 26, 0.78)',
          ]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <LiquidGlassSurface
        interactive
        intensity={75}
        style={[
          styles.tabBar,
          {
            backgroundColor: ink.tabBarBg,
            paddingHorizontal: padH,
          },
          ink.isGlass && {
            marginHorizontal: 14,
            marginBottom: 10,
            borderRadius: 999,
            borderWidth: 0,
            borderTopWidth: 0,
            paddingHorizontal: 8,
            backgroundColor: ink.isLight
              ? 'rgba(255, 255, 255, 0.24)'
              : 'rgba(16, 18, 44, 0.42)',
          },
        ]}
        accessibilityRole="tablist"
      >
        <View onLayout={handleLayout} style={styles.tabBarInner}>
          {segWidth > 0 && activeIndex >= 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.tabActivePill,
                {
                  width: segWidth,
                  backgroundColor: ink.isGlass
                    ? ink.isLight
                      ? 'rgba(255, 255, 255, 0.56)'
                      : 'rgba(255, 255, 255, 0.14)'
                    : theme.accentSoft,
                  transform: [{ translateX }],
                },
              ]}
            />
          ) : null}
          {children}
        </View>
      </LiquidGlassSurface>
    </View>
  );
}

function ThemedModalClose({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.modalClose,
        ink.isLight && { backgroundColor: ink.chipBg, borderWidth: 1, borderColor: ink.chipBorder },
      ]}
      onPress={onPress}
    >
      <Ionicons name="close" size={22} color={ink.primary} />
    </Pressable>
  );
}

interface TabButtonProps {
  tabKey: 'today' | 'ask' | 'chart' | 'explore' | 'you';
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
}

function TabButton({ tabKey, label, icon, activeIcon, active, onPress }: TabButtonProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { t } = useLanguage();
  const displayLabel = t.tabs[tabKey] || label;
  const iconScale = useRef(new Animated.Value(active ? 1.12 : 1)).current;

  useEffect(() => {
    Animated.spring(iconScale, {
      toValue: active ? 1.12 : 1,
      damping: 16,
      stiffness: 240,
      mass: 0.7,
      useNativeDriver: true,
    }).start();
  }, [active, iconScale]);

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={displayLabel}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.tabBtn,
        pressed && { opacity: 0.65, transform: [{ scale: 0.94 }] },
      ]}
      onPress={onPress}
    >
      <Animated.View style={{ transform: [{ scale: iconScale }] }}>
        <Ionicons
          name={active ? activeIcon : icon}
          size={21}
          color={active ? theme.accent : ink.muted}
        />
      </Animated.View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.78}
        style={[
          styles.tabLabel,
          { color: ink.muted },
          active && { color: theme.accent, fontWeight: '700' },
        ]}
      >
        {displayLabel}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
    alignItems: 'center',
  },
  centeredShell: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
  },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
  },
  splashPunText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  appShell: {
    flex: 1,
    overflow: 'hidden',
  },
  topChromeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 2,
    minHeight: 46,
    zIndex: 10,
  },
  topBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topBrandText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  topBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  topBackText: {
    fontSize: 13,
    fontWeight: '700',
  },
  topProfileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  topProfileInitial: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  topPremiumDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  screenArea: {
    flex: 1,
    overflow: 'hidden',
    ...(Platform.OS === 'web' ? ({ touchAction: 'pan-y' } as object) : {}),
  },
  tabPane: {
    flex: 1,
  },
  tabPaneHidden: {
    display: 'none',
  },
  tabDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
  },
  tabFadeScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 112,
    overflow: 'hidden',
  },
  nativeTabBlur: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 68,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingTop: 5,
    paddingBottom: 5,
    minHeight: 58,
  },
  tabBarInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  tabActivePill: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    left: 0,
    borderRadius: 999,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 46,
    zIndex: 1,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  tabLabelActive: {
    color: COLORS.accent,
  },
  modalRoot: {
    flex: 1,
    backgroundColor: 'transparent',
    alignItems: 'center',
    paddingTop: Platform.OS === 'android' ? Math.max(RNStatusBar.currentHeight ?? 24, 24) : 0,
  },
  modalShell: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
  },
  modalClose: {
    alignSelf: 'flex-end',
    margin: 12,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
