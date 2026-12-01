import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { loadUserProfile, saveUserProfile, UserProfile } from './src/storage/profileStorage';
import { COLORS } from './src/theme/colors';

type TabKey = 'today' | 'explore' | 'profile';

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('today');

  useEffect(() => {
    let mounted = true;
    loadUserProfile()
      .then((loaded) => {
        if (mounted) setProfile(loaded);
      })
      .finally(() => {
        if (mounted) setInitializing(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSaveProfile = async (name: string, dob: string) => {
    const saved = await saveUserProfile(name, dob);
    setProfile(saved);
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {initializing ? (
          <View style={styles.splash}>
            <ActivityIndicator size="large" color={COLORS.accent} />
          </View>
        ) : !profile ? (
          <OnboardingScreen onComplete={handleSaveProfile} />
        ) : (
          <View style={styles.appShell}>
            <View style={styles.screenArea}>
              {activeTab === 'today' && <TodayScreen profile={profile} />}
              {activeTab === 'explore' && <ExploreScreen />}
              {activeTab === 'profile' && (
                <ProfileScreen profile={profile} onSaveProfile={handleSaveProfile} />
              )}
            </View>

            <View style={styles.tabBar}>
              <TabButton
                label="Today"
                icon="sparkles-outline"
                activeIcon="sparkles"
                active={activeTab === 'today'}
                onPress={() => setActiveTab('today')}
              />
              <TabButton
                label="Explore"
                icon="planet-outline"
                activeIcon="planet"
                active={activeTab === 'explore'}
                onPress={() => setActiveTab('explore')}
              />
              <TabButton
                label="Profile"
                icon="person-outline"
                activeIcon="person"
                active={activeTab === 'profile'}
                onPress={() => setActiveTab('profile')}
              />
            </View>
          </View>
        )}
      </SafeAreaView>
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
    <Pressable style={styles.tabBtn} onPress={onPress}>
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
    backgroundColor: COLORS.bg,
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
    paddingTop: 8,
    paddingBottom: 6,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  tabLabelActive: {
    color: COLORS.accent,
  },
});
