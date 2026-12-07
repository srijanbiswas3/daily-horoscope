import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CosmicBackdrop } from './src/components/CosmicBackdrop';
import { getSupabaseClient, isSupabaseConfigured } from './src/lib/supabase';
import { AuthScreen } from './src/screens/AuthScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { VedicScreen } from './src/screens/VedicScreen';
import { trackEvent } from './src/services/analyticsService';
import {
  loadUserProfile,
  ProfileExtraFields,
  saveUserProfile,
  UserProfile,
} from './src/storage/profileStorage';
import { COLORS } from './src/theme/colors';

type TabKey = 'today' | 'vedic' | 'explore' | 'profile';

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('today');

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

    const loaded = await loadUserProfile(currentUserId);
    setProfile(loaded);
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
      if (!url || !supabase || Platform.OS === 'web') return;
      const hashPart = url.split('#')[1] ?? url.split('?')[1];
      if (!hashPart) return;
      const params = new URLSearchParams(hashPart);
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      if (access_token && refresh_token) {
        await supabase.auth.setSession({ access_token, refresh_token });
        setShowAuthModal(false);
        syncSessionAndProfile();
      }
    };

    Linking.getInitialURL().then(handleDeepLink).catch(() => {});
    const linkSub = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    return () => {
      mounted = false;
      subscription?.data.subscription.unsubscribe();
      linkSub.remove();
    };
  }, [syncSessionAndProfile]);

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
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <CosmicBackdrop>
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.centeredShell}>
          {initializing ? (
            <View style={styles.splash}>
              <ActivityIndicator size="large" color={COLORS.accent} />
            </View>
          ) : (
            <View style={styles.appShell}>
              <View style={styles.screenArea}>
                {activeTab === 'today' && (
                  <TodayScreen
                    profile={profile}
                    userId={userId}
                    onRequestPersonalize={() => setShowOnboardingModal(true)}
                    onRequestAuth={supabaseEnabled ? () => setShowAuthModal(true) : undefined}
                    onOpenExplore={() => setActiveTab('explore')}
                  />
                )}
                {activeTab === 'vedic' && (
                  <VedicScreen
                    profile={profile}
                    onRequestPersonalize={() => setShowOnboardingModal(true)}
                  />
                )}
                {activeTab === 'explore' && <ExploreScreen />}
                {activeTab === 'profile' && (
                  <ProfileScreen
                    profile={profile}
                    userEmail={userEmail}
                    onSaveProfile={handleSaveProfile}
                    onAuthChanged={syncSessionAndProfile}
                    onOpenAuthModal={supabaseEnabled ? () => setShowAuthModal(true) : undefined}
                  />
                )}
              </View>

              <View style={styles.tabBar} accessibilityRole="tablist">
                <TabButton
                  label="Today"
                  icon="sparkles-outline"
                  activeIcon="sparkles"
                  active={activeTab === 'today'}
                  onPress={() => setActiveTab('today')}
                />
                <TabButton
                  label="Vedic"
                  icon="sunny-outline"
                  activeIcon="sunny"
                  active={activeTab === 'vedic'}
                  onPress={() => setActiveTab('vedic')}
                />
                <TabButton
                  label="Explore"
                  icon="planet-outline"
                  activeIcon="planet"
                  active={activeTab === 'explore'}
                  onPress={() => setActiveTab('explore')}
                />
                <TabButton
                  label="You"
                  icon="person-outline"
                  activeIcon="person"
                  active={activeTab === 'profile'}
                  onPress={() => setActiveTab('profile')}
                />
              </View>
            </View>
          )}
        </View>

        <Modal
          visible={showOnboardingModal}
          animationType="slide"
          onRequestClose={() => setShowOnboardingModal(false)}
        >
          <SafeAreaView style={styles.modalRoot} edges={['top', 'bottom']}>
            <View style={styles.modalShell}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close birth details form"
                style={styles.modalClose}
                onPress={() => setShowOnboardingModal(false)}
              >
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </Pressable>
              <OnboardingScreen onComplete={handleSaveProfile} />
            </View>
          </SafeAreaView>
        </Modal>

        <Modal
          visible={showAuthModal}
          animationType="slide"
          onRequestClose={() => setShowAuthModal(false)}
        >
          <SafeAreaView style={styles.modalRoot} edges={['top', 'bottom']}>
            <View style={styles.modalShell}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close sign in"
                style={styles.modalClose}
                onPress={() => setShowAuthModal(false)}
              >
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </Pressable>
              <AuthScreen
                onAuthenticated={() => {
                  setShowAuthModal(false);
                  syncSessionAndProfile();
                }}
              />
            </View>
          </SafeAreaView>
        </Modal>
        </SafeAreaView>
      </CosmicBackdrop>
    </SafeAreaProvider>
  );
}

interface TabButtonProps {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
}

function TabButton({ label, icon, activeIcon, active, onPress }: TabButtonProps) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={styles.tabBtn}
      onPress={onPress}
    >
      <Ionicons
        name={active ? activeIcon : icon}
        size={21}
        color={active ? COLORS.accent : COLORS.textMuted}
      />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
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
  },
  appShell: {
    flex: 1,
  },
  screenArea: {
    flex: 1,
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
    backgroundColor: COLORS.bg,
    alignItems: 'center',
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
