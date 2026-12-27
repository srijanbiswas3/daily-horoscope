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
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  BackHandler,
  Linking,
  Modal,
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
import { PeacefulTabPane } from './src/components/MotionPrimitives';
import { CosmicBackdrop } from './src/components/CosmicBackdrop';
import { PaywallModal } from './src/components/PaywallModal';
import { syncNativeWidgetFromStorage } from './src/services/widgetService';
import { AstrologyProvider } from './src/context/AstrologyContext';
import { LanguageProvider, useLanguage } from './src/context/LanguageContext';
import { getSupabaseClient, isSupabaseConfigured } from './src/lib/supabase';
import { AskScreen } from './src/screens/AskScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { VedicScreen } from './src/screens/VedicScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import { identifyAnalyticsUser, trackEvent } from './src/services/analyticsService';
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

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [planTier, setPlanTier] = useState<PlanTier>('free');
  const [tokensBalance, setTokensBalance] = useState<number>(0);
  const [currentStreak, setCurrentStreak] = useState<number>(0);
  const [showPaywallModal, setShowPaywallModal] = useState(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingPaywallAfterAuth, setPendingPaywallAfterAuth] = useState(false);
  const [pendingReferralCode, setPendingReferralCode] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const [showAppTour, setShowAppTour] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const autoTourCheckedRef = useRef(false);
  const [initializing, setInitializing] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('today');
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
    setActiveTab(tab);
    setVisitedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
  }, []);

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

  const maybeStartFirstEntryTour = useCallback(async () => {
    const seen = await hasSeenAppTour();
    if (!seen) {
      startAppTour();
    }
  }, [startAppTour]);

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
        setTourStep(0);
        setActiveTab(TOUR_TABS[0]);
        setVisitedTabs((prev) => (prev.today ? prev : { ...prev, today: true }));
        setShowAppTour(true);
      }
    }
  }, []);

  useEffect(() => {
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
        setShowOnboardingModal(false);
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
  }, [activeTab, showAppTour, closeAppTour, showPaywallModal, showOnboardingModal, showAuthModal]);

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

  const isPremium = planTier === 'premium';

  return (
    <LanguageProvider>
    <AstrologyProvider>
    <ThemeProvider>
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
                    startAppTour();
                  }}
                />
              </View>
            ) : (
              <View style={styles.appShell}>
                <View style={styles.screenArea}>
                  {visitedTabs.today && (
                    <PeacefulTabPane active={activeTab === 'today'} style={styles.tabPane}>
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
                    <PeacefulTabPane active={activeTab === 'ask'} style={styles.tabPane}>
                      <AskScreen
                        profile={profile}
                        userId={userId}
                        tokensBalance={tokensBalance}
                        liveHoroscopeText={dailyReadingText}
                        onSpendToken={handleSpendToken}
                        onOpenBuyTokens={() => setShowPaywallModal(true)}
                        onRequestPersonalize={() => setShowOnboardingModal(true)}
                        onRequestAuth={() => setShowAuthModal(true)}
                        onQuestionAsked={() => setStatsRefreshNonce((n) => n + 1)}
                      />
                    </PeacefulTabPane>
                  )}
                  {visitedTabs.vedic && (
                    <PeacefulTabPane active={activeTab === 'vedic'} style={styles.tabPane}>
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
                    <PeacefulTabPane active={activeTab === 'explore'} style={styles.tabPane}>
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
                    <PeacefulTabPane active={activeTab === 'profile'} style={styles.tabPane}>
                      <ProfileScreen
                        profile={profile}
                        userId={userId}
                        userEmail={userEmail}
                        planTier={planTier}
                        tokensBalance={tokensBalance}
                        onSpendToken={handleSpendToken}
                        onTokensUpdated={() => loadTokenBalance(userId).then(setTokensBalance)}
                        onOpenStore={() => setShowPaywallModal(true)}
                        onJumpToToday={() => handleSelectTab('today')}
                        onSaveProfile={handleSaveProfile}
                        onAuthChanged={syncSessionAndProfile}
                        onOpenAuthModal={() => setShowAuthModal(true)}
                        onReplayTutorial={startAppTour}
                        pendingReferralCode={pendingReferralCode}
                        onConsumePendingReferral={() => setPendingReferralCode(null)}
                      />
                    </PeacefulTabPane>
                  )}
                </View>

                <ThemedTabBar>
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
                  <TabButton
                    tabKey="you"
                    label="Profile"
                    icon="person-outline"
                    activeIcon="person"
                    active={activeTab === 'profile'}
                    onPress={() => handleSelectTab('profile')}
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
            onRequestClose={() => setShowOnboardingModal(false)}
          >
            <CosmicBackdrop>
              <SafeAreaView style={styles.modalRoot} edges={['top', 'bottom']}>
                <View style={styles.modalShell}>
                  <ThemedModalClose
                    label="Close birth details form"
                    onPress={() => setShowOnboardingModal(false)}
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
                      syncSessionAndProfile();
                      if (pendingPaywallAfterAuth) {
                        setPendingPaywallAfterAuth(false);
                        setShowPaywallModal(true);
                      } else {
                        void maybeStartFirstEntryTour();
                      }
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
    </ThemeProvider>
    </AstrologyProvider>
    </LanguageProvider>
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

function ThemedTabBar({ children }: { children: React.ReactNode }) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  return (
    <LiquidGlassSurface
      interactive
      intensity={75}
      style={[
        styles.tabBar,
        { backgroundColor: ink.tabBarBg, borderTopColor: ink.tabBarBorder },
        ink.isGlass && {
          marginHorizontal: 14,
          marginBottom: 10,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.85)',
          paddingHorizontal: 8,
          backgroundColor: 'rgba(255, 255, 255, 0.24)',
        },
      ]}
      accessibilityRole="tablist"
    >
      {children}
    </LiquidGlassSurface>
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
  },
  screenArea: {
    flex: 1,
  },
  tabPane: {
    flex: 1,
  },
  tabPaneHidden: {
    display: 'none',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 6,
    paddingBottom: 6,
    minHeight: 56,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 44,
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
