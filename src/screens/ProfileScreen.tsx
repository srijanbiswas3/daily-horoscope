import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BirthPlaceField } from '../components/BirthPlaceField';
import { BirthTimeField } from '../components/BirthTimeField';
import { CosmicTokenIcon } from '../components/CosmicIcons';
import { DobField } from '../components/DobField';
import { InfoTooltipButton } from '../components/InfoTooltipButton';
import { LegalModal, LegalTab } from '../components/LegalModal';
import { TokenGuideModal } from '../components/TokenGuideModal';
import { RetentionBar } from '../components/RetentionBar';
import { SignBadge } from '../components/SignBadge';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import {
  loadNotificationsEnabled,
  loadReminderTime,
  saveReminderTime,
  setDailyReminderEnabled,
} from '../services/notificationService';
import {
  getOrCreateReferralCode,
  hasRedeemedReferral,
  redeemReferralCode,
} from '../services/referralService';
import { loadUserStats, UserStats } from '../services/retentionService';
import {
  loadUnlockedTargets,
  PlanTier,
  TokenUnlockFeature,
} from '../services/subscriptionService';
import { loadWidgetTeaser, WidgetTeaserData } from '../services/widgetService';
import {
  clearHoroscopeCache,
  ProfileExtraFields,
  UserProfile,
} from '../storage/profileStorage';
import { COLORS, CosmicThemeId, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { useAstrologySystem } from '../context/AstrologyContext';
import { SUPPORTED_LANGUAGES, useLanguage } from '../context/LanguageContext';
import { getAstrologyLabels } from '../utils/astrologyI18n';
import { calculateMoonSign, calculateRisingSign, calculateSunSign } from '../utils/astronomy';
import { isAtLeastAge } from '../utils/date';
import { getPersonalizedChartData, PlanetBody } from '../api/natalChartService';
import { getZodiacSignById, getZodiacSignFromDob, ZodiacSignId } from '../utils/zodiac';

interface ProfileScreenProps {
  profile: UserProfile | null;
  userId?: string | null;
  userEmail?: string | null;
  planTier: PlanTier;
  tokensBalance: number;
  onSpendToken?: (
    cost?: number,
    feature?: TokenUnlockFeature,
    targetKey?: string
  ) => Promise<boolean>;
  onTokensUpdated: () => void;
  onOpenStore: () => void;
  onJumpToToday: () => void;
  onSaveProfile: (name: string, dob: string, extra?: ProfileExtraFields) => Promise<void>;
  onAuthChanged: () => void;
  onOpenAuthModal?: () => void;
  onReplayTutorial?: () => void;
  pendingReferralCode?: string | null;
  onConsumePendingReferral?: () => void;
}

export function ProfileScreen({
  profile,
  userId,
  userEmail,
  planTier,
  tokensBalance,
  onSpendToken,
  onTokensUpdated,
  onOpenStore,
  onJumpToToday,
  onSaveProfile,
  onAuthChanged,
  onOpenAuthModal,
  onReplayTutorial,
  pendingReferralCode,
  onConsumePendingReferral,
}: ProfileScreenProps) {
  const { theme, themeId, setThemeId, unlockedThemes, unlockTheme, themes } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { system, setSystem } = useAstrologySystem();
  const { language, setLanguage, t } = useLanguage();
  const labels = getAstrologyLabels(language);
  const [pendingThemeId, setPendingThemeId] = useState<string | null>(null);
  const [name, setName] = useState(profile?.name ?? '');
  const [dob, setDob] = useState(profile?.dob ?? '');
  const [birthTime, setBirthTime] = useState(profile?.birthTime ?? '');
  const [birthPlace, setBirthPlace] = useState(profile?.birthPlace ?? '');
  const [birthLat, setBirthLat] = useState<number | undefined>(profile?.birthLat);
  const [birthLng, setBirthLng] = useState<number | undefined>(profile?.birthLng);
  const [birthTimezone, setBirthTimezone] = useState<string | undefined>(
    profile?.birthTimezone
  );
  const [saving, setSaving] = useState(false);

  const [notifEnabled, setNotifEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('08:00 AM');
  const [widgetTeaser, setWidgetTeaser] = useState<WidgetTeaserData | null>(null);
  const [myReferralCode, setMyReferralCode] = useState<string>('');
  const [friendCodeInput, setFriendCodeInput] = useState<string>('');
  const [alreadyRedeemedRef, setAlreadyRedeemedRef] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [previewMoon, setPreviewMoon] = useState<PlanetBody | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [showTokenGuide, setShowTokenGuide] = useState(false);
  const [showLanguageDropdown, setShowLanguageDropdown] = useState(false);
  const [userStats, setUserStats] = useState<UserStats>({
    totalReadingsCount: 0,
    aiQuestionsCount: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastCheckInDate: null,
  });

  useEffect(() => {
    loadNotificationsEnabled().then(setNotifEnabled);
    loadReminderTime().then(setReminderTime);
    loadWidgetTeaser().then(setWidgetTeaser);
    loadUserStats(userId).then(setUserStats).catch(() => {});
    if (userId) {
      getOrCreateReferralCode(userId).then(setMyReferralCode);
    } else {
      setMyReferralCode('');
    }
    hasRedeemedReferral(userId).then(setAlreadyRedeemedRef);
    loadUnlockedTargets('theme', userId)
      .then((keys) => {
        keys.forEach((k) => {
          unlockTheme(k as CosmicThemeId);
        });
      })
      .catch(() => { });
  }, [userId, unlockTheme]);

  useEffect(() => {
    loadUserStats(userId).then(setUserStats).catch(() => {});
  }, [userId, tokensBalance]);

  useEffect(() => {
    if (pendingReferralCode) {
      setFriendCodeInput(pendingReferralCode);
      onConsumePendingReferral?.();
    }
  }, [pendingReferralCode, onConsumePendingReferral]);

  const supabaseEnabled = isSupabaseConfigured();
  const hasValidDob = /^\d{4}-\d{2}-\d{2}$/.test(dob);

  useEffect(() => {
    let cancelled = false;
    if (!hasValidDob) {
      setPreviewMoon(null);
      return;
    }
    getPersonalizedChartData(dob, birthTime, system)
      .then((data) => {
        if (!cancelled) {
          setPreviewMoon(data.natal.moon);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewMoon(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [hasValidDob, dob, birthTime, system]);
  const westernPreviewSign = hasValidDob ? getZodiacSignFromDob(dob) : null;
  const fallbackSun = hasValidDob
    ? calculateSunSign({ dobIso: dob, birthTime, system })
    : null;
  const previewSign =
    system === 'vedic' && fallbackSun
      ? getZodiacSignById(fallbackSun.sign.toLowerCase() as ZodiacSignId)
      : westernPreviewSign;
  const previewMoonFallback = hasValidDob
    ? calculateMoonSign({ dobIso: dob, birthTime, system })
    : null;
  const resolvedMoonSign = previewMoon?.sign ?? previewMoonFallback?.sign ?? null;
  const resolvedMoonDegree =
    previewMoon != null
      ? Math.round(previewMoon.degrees_in_sign)
      : previewMoonFallback?.degree ?? null;
  const previewRising = hasValidDob
    ? calculateRisingSign({
      dobIso: dob,
      birthTime,
      lat: birthLat,
      lng: birthLng,
      system,
    })
    : null;
  const hasChanges =
    name.trim() !== (profile?.name ?? '') ||
    dob !== (profile?.dob ?? '') ||
    birthTime.trim() !== (profile?.birthTime ?? '') ||
    birthPlace.trim() !== (profile?.birthPlace ?? '') ||
    birthLat !== profile?.birthLat;

  const canSubmit = Boolean(name.trim()) && hasValidDob && !saving;

  const handleSave = async () => {
    if (!hasChanges && profile) {
      onJumpToToday();
      return;
    }

    const trimmed = name.trim();
    if (!trimmed) {
      setStatusMessage('Name cannot be empty.');
      return;
    }
    if (!hasValidDob) {
      setStatusMessage('Please select your date of birth.');
      return;
    }
    if (!isAtLeastAge(dob, 13)) {
      setStatusMessage('You must be at least 13 years old to use AstroDrop.');
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    try {
      await onSaveProfile(trimmed, dob, {
        birthTime: birthTime.trim(),
        birthPlace: birthPlace.trim(),
        birthLat,
        birthLng,
        birthTimezone,
      });
      setStatusMessage('Profile updated.');
      onJumpToToday();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    await client.auth.signOut();
    setStatusMessage('Signed out.');
    onAuthChanged();
  };

  const performDeleteAccount = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    const { error } = await client.rpc('delete_own_account');
    if (error) {
      setStatusMessage(error.message);
      return;
    }
    await client.auth.signOut();
    setStatusMessage('Your cloud account has been deleted.');
    onAuthChanged();
  };

  const handleDeleteAccount = () => {
    const confirmMsg =
      'Permanently delete your AstroDrop account, profile, tokens, streaks, and saved Q&A history? This cannot be undone.';
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.confirm === 'function') {
      if (window.confirm(confirmMsg)) {
        void performDeleteAccount();
      }
      return;
    }
    Alert.alert('Delete Account?', confirmMsg, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => void performDeleteAccount(),
      },
    ]);
  };

  const handleClearCache = async () => {
    const removedCount = await clearHoroscopeCache();
    setStatusMessage(
      removedCount > 0
        ? `Cache cleared (${removedCount} saved item${removedCount === 1 ? '' : 's'} removed).`
        : 'Cache is already clean.'
    );
  };

  const handleSendFeedback = async () => {
    const subject = encodeURIComponent('AstroDrop Feedback');
    const url = `mailto:orbitworks.co@gmail.com?subject=${subject}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        setStatusMessage('Send feedback anytime to orbitworks.co@gmail.com');
      }
    } catch {
      setStatusMessage('Send feedback anytime to orbitworks.co@gmail.com');
    }
  };

  const handleRateUs = async () => {
    if (Platform.OS === 'android') {
      const playUrl = 'https://play.google.com/store/apps/details?id=com.orbitworks.astrodrop';
      try {
        await Linking.openURL(playUrl);
        return;
      } catch {
        // fallback below
      }
    }
    setStatusMessage('Store rating opens once live on your device. Thank you for supporting AstroDrop!');
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: ink.primary }]}>{labels.settingsTitle}</Text>
        <Text style={[styles.subtitle, { color: ink.secondary }]}>
          Manage your membership, birth details, cloud sync, and preferences.
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.planRow}>
          <View style={styles.headingWithInfo}>
            <Text style={styles.sectionHeading}>Membership & Tokens</Text>
            <InfoTooltipButton
              title="Membership & Cosmic Tokens"
              message="Use Cosmic Tokens for Ask the Stars Q&A, 24h Compatibility, Dosha reveals & Nebula themes. Upgrade to Plus for Natal Placements, Active Transits, Vedic Dosha analysis, Future Shift timelines, and unlimited Compatibility."
            />
          </View>
          <View
            style={[
              styles.planBadge,
              { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
            ]}
          >
            <Text style={[styles.planBadgeText, { color: theme.accent }]}>
              {planTier === 'premium' ? 'PLUS ACTIVE' : 'FREE'}
            </Text>
          </View>
        </View>
        <View style={styles.tokenBalanceRow}>
          <CosmicTokenIcon size={16} color={theme.accent} />
          <Text style={styles.tokenBalanceValue}>{tokensBalance}</Text>
          <Text style={styles.tokenBalanceLabel}>Cosmic Tokens</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open Tokens and Plus benefits guide"
          style={styles.guideLinkRow}
          onPress={() => setShowTokenGuide(true)}
        >
          <Ionicons name="book-outline" size={14} color={theme.accent} />
          <Text style={[styles.guideLinkText, { color: theme.accent }]}>
            How Tokens & Plus work
          </Text>
          <Ionicons name="chevron-forward" size={14} color={theme.accent} />
        </Pressable>
        <RetentionBar stats={userStats} showFeedback={false} />
        {!userEmail && onOpenAuthModal ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign in or create account"
            style={[styles.saveBtn, { backgroundColor: theme.accent }]}
            onPress={onOpenAuthModal}
          >
            <Text style={[styles.saveBtnText, { color: theme.bg }]}>
              {t.profile.signInPlusTokens}
            </Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            planTier === 'premium' ? 'Buy more cosmic tokens' : 'Buy Plus subscription or tokens'
          }
          style={
            planTier === 'premium'
              ? styles.secondaryBtn
              : [styles.saveBtn, { backgroundColor: theme.accent }]
          }
          onPress={onOpenStore}
        >
          <Text
            style={
              planTier === 'premium'
                ? styles.secondaryBtnText
                : [styles.saveBtnText, { color: theme.bg }]
            }
          >
            {planTier === 'premium' ? t.profile.buyTokens : t.profile.buyPlusTokens}
          </Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>{t.profile.birthProfileTitle}</Text>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>{t.profile.nameLabel}</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Name"
            value={name}
            onChangeText={setName}
            placeholder={t.profile.namePlaceholder}
            placeholderTextColor={COLORS.textMuted}
            autoCapitalize="words"
          />
        </View>

        <DobField valueIso={dob} onChangeIso={setDob} />

        <BirthTimeField
          value={birthTime}
          onChange={setBirthTime}
        />

        <BirthPlaceField
          value={birthPlace}
          latitude={birthLat}
          longitude={birthLng}
          timezone={birthTimezone}
          onSelectPlace={(p) => {
            setBirthPlace(p.label);
            setBirthLat(p.latitude);
            setBirthLng(p.longitude);
            setBirthTimezone(p.timezone);
          }}
        />

        <View style={styles.signRow}>
          <Text style={styles.signLabel}>{t.profile.astrologySystem}</Text>
          <View style={styles.systemPillGroup}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Use Vedic Sidereal astrology"
              style={[
                styles.systemPill,
                system === 'vedic' && { backgroundColor: theme.accent },
              ]}
              onPress={() => setSystem('vedic')}
            >
              <Text
                style={[
                  styles.systemPillText,
                  system === 'vedic' && { color: theme.bg, fontWeight: '800' },
                ]}
              >
                {labels.systemVedic}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Use Western Tropical astrology"
              style={[
                styles.systemPill,
                system === 'western' && { backgroundColor: theme.accent },
              ]}
              onPress={() => setSystem('western')}
            >
              <Text
                style={[
                  styles.systemPillText,
                  system === 'western' && { color: theme.bg, fontWeight: '800' },
                ]}
              >
                {labels.systemWestern}
              </Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Not matching? Try changing to ${system === 'vedic' ? 'Western' : 'Vedic'}`}
          onPress={() => setSystem(system === 'vedic' ? 'western' : 'vedic')}
        >
          <Text style={styles.systemHintText}>
            {labels.notMatchingHint}{' '}
            <Text style={{ color: theme.accent, fontWeight: '600' }}>
              {system === 'vedic' ? labels.trySwitchToWestern : labels.trySwitchToVedic}
            </Text>
          </Text>
        </Pressable>

        <View style={styles.langDropdownWrap}>
          <Text style={styles.label}>{t.profile.languageTitle}</Text>
          {(() => {
            const currentLang =
              SUPPORTED_LANGUAGES.find((item) => item.code === language) ??
              SUPPORTED_LANGUAGES[0];
            return (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`App language: ${currentLang.englishName}. Tap to change`}
                  accessibilityState={{ expanded: showLanguageDropdown }}
                  style={[
                    styles.langDropdownBtn,
                    showLanguageDropdown && { borderColor: theme.accent },
                  ]}
                  onPress={() => setShowLanguageDropdown((prev) => !prev)}
                >
                  <View style={styles.langDropdownLeft}>
                    <Ionicons name="globe-outline" size={17} color={theme.accent} />
                    <Text style={styles.langDropdownValue}>
                      {currentLang.nativeLabel}
                      {currentLang.code !== 'en' ? (
                        <Text style={styles.langDropdownSub}>
                          {'  '}· {currentLang.englishName}
                        </Text>
                      ) : null}
                    </Text>
                  </View>
                  <Ionicons
                    name={showLanguageDropdown ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={theme.accent}
                  />
                </Pressable>

                {showLanguageDropdown ? (
                  <View
                    style={[
                      styles.langDropdownList,
                      { borderColor: theme.accentBorder },
                    ]}
                  >
                    {SUPPORTED_LANGUAGES.map((item, idx) => {
                      const selected = language === item.code;
                      return (
                        <Pressable
                          key={item.code}
                          accessibilityRole="button"
                          accessibilityLabel={`Switch language to ${item.englishName}`}
                          accessibilityState={{ selected }}
                          onPress={() => {
                            setLanguage(item.code);
                            setShowLanguageDropdown(false);
                          }}
                          style={[
                            styles.langDropdownOption,
                            idx > 0 && styles.langDropdownOptionBorder,
                            selected && { backgroundColor: theme.accentSoft },
                          ]}
                        >
                          <View style={styles.langOptionTextWrap}>
                            <Text
                              style={[
                                styles.langOptionNative,
                                selected && { color: theme.accent, fontWeight: '800' },
                              ]}
                            >
                              {item.nativeLabel}
                            </Text>
                            {item.code !== 'en' ? (
                              <Text style={styles.langOptionEnglish}>
                                {item.englishName}
                              </Text>
                            ) : null}
                          </View>
                          {selected ? (
                            <Ionicons
                              name="checkmark-circle"
                              size={17}
                              color={theme.accent}
                            />
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </>
            );
          })()}
          <Text style={styles.systemHintText}>{t.profile.languageHint}</Text>
        </View>

        {previewSign ? (
          <View style={styles.signRow}>
            <Text style={styles.signLabel}>{t.profile.sunSignLabel}</Text>
            <SignBadge sign={previewSign} compact />
          </View>
        ) : null}

        {resolvedMoonSign ? (
          <View style={styles.signRow}>
            <Text style={styles.signLabel}>{t.profile.moonSignLabel}</Text>
            <Text style={[styles.risingValue, { color: theme.accent }]}>
              {resolvedMoonSign}
              {resolvedMoonDegree !== null ? ` (${resolvedMoonDegree}°)` : ''}
            </Text>
          </View>
        ) : null}

        {previewRising ? (
          <View style={styles.signRow}>
            <Text style={styles.signLabel}>
              {system === 'vedic' ? 'Lagna (Ascendant)' : t.profile.risingSignLabel}
            </Text>
            <Text style={[styles.risingValue, { color: theme.accent }]}>
              {previewRising.sign} ({previewRising.degree}°)
            </Text>
          </View>
        ) : null}

        {supabaseEnabled && !userEmail && onOpenAuthModal ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign in with Google or Email"
            style={styles.secondaryBtn}
            onPress={onOpenAuthModal}
          >
            <Text style={styles.secondaryBtnText}>Sign In with Google or Email</Text>
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            hasChanges || !profile ? 'Save and view horoscope' : 'View my horoscope'
          }
          style={[
            styles.saveBtn,
            { backgroundColor: theme.accent },
            !canSubmit && styles.saveBtnDisabled,
          ]}
          disabled={!canSubmit}
          onPress={handleSave}
        >
          <Text style={[styles.saveBtnText, { color: theme.bg }]}>
            {saving
              ? t.profile.saving
              : hasChanges || !profile
                ? t.profile.saveChanges
                : t.profile.saveChanges}
          </Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <View style={styles.headingWithInfo}>
          <Text style={styles.sectionHeading}>{t.profile.themeTitle}</Text>
          <InfoTooltipButton
            title="Cosmic Nebula Themes"
            message="Cosmic Nebula & Ivory Dawn are free. Unlock extra palettes permanently for 25 Cosmic Tokens each, or unlock all palettes with Plus."
          />
        </View>
        <View style={styles.themeGrid}>
          {themes.map((item) => {
            const active = item.id === themeId;
            const locked =
              !item.isFree &&
              planTier !== 'premium' &&
              !unlockedThemes.includes(item.id);
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={
                  locked
                    ? `Unlock ${item.name} theme`
                    : `Select ${item.name} theme`
                }
                accessibilityState={{ selected: active }}
                style={[
                  styles.themeOption,
                  active && {
                    borderColor: item.accent,
                    backgroundColor: item.accentSoft,
                  },
                  pendingThemeId === item.id && {
                    borderColor: item.accent,
                  },
                ]}
                onPress={() => {
                  if (locked) {
                    setPendingThemeId((prev) => (prev === item.id ? null : item.id));
                    return;
                  }
                  setPendingThemeId(null);
                  setThemeId(item.id);
                }}
              >
                <View style={styles.themeSwatchRow}>
                  {item.nebulaGlows.map((glow, idx) => (
                    <View
                      key={`${item.id}-${idx}`}
                      style={[styles.themeDot, { backgroundColor: glow }]}
                    />
                  ))}
                  {locked ? (
                    <View style={[styles.themeLockPill, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
                      <Ionicons name="lock-closed" size={10} color={theme.accent} />
                      <CosmicTokenIcon size={10} color={theme.accent} />
                      <Text style={[styles.themeLockText, { color: theme.accent }]}>25</Text>
                    </View>
                  ) : active ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={item.accent}
                      style={styles.themeCheck}
                    />
                  ) : null}
                </View>
                <Text style={styles.themeName}>{item.name}</Text>
                <Text style={styles.themeTagline}>{item.tagline}</Text>
              </Pressable>
            );
          })}
        </View>

        {pendingThemeId ? (() => {
          const targetTheme = themes.find((t) => t.id === pendingThemeId);
          if (!targetTheme) return null;
          return (
            <View style={[styles.themeUnlockBar, { borderColor: theme.accentBorder, backgroundColor: theme.accentSoft }]}>
              <Text style={styles.infoText}>
                Unlock <Text style={{ color: theme.accent, fontWeight: '700' }}>{targetTheme.name}</Text> forever for 25 Cosmic Tokens, or get all themes with Plus.
              </Text>
              <View style={styles.themeUnlockActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Unlock ${targetTheme.name} for 25 tokens`}
                  style={[styles.themeUnlockTokenBtn, { backgroundColor: theme.accent }]}
                  onPress={async () => {
                    if (!onSpendToken || tokensBalance < 25) {
                      onOpenStore();
                      return;
                    }
                    const ok = await onSpendToken(25, 'theme', targetTheme.id);
                    if (ok) {
                      unlockTheme(targetTheme.id);
                      setThemeId(targetTheme.id);
                      setPendingThemeId(null);
                      setStatusMessage(`${targetTheme.name} theme unlocked!`);
                    } else {
                      onOpenStore();
                    }
                  }}
                >
                  <Text style={[styles.themeUnlockTokenText, { color: theme.bg }]}>
                    {tokensBalance >= 25
                      ? `Unlock (25 / ${tokensBalance} tokens)`
                      : `Need 25 Tokens (${tokensBalance} left)`}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Get Plus for all themes"
                  style={styles.themeUnlockPlusBtn}
                  onPress={onOpenStore}
                >
                  <Text style={styles.secondaryBtnText}>Get Plus</Text>
                </Pressable>
              </View>
            </View>
          );
        })() : null}
      </View>

      {supabaseEnabled && userEmail ? (
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>{t.profile.accountTitle}</Text>
          <View style={styles.authBlock}>
            <Text style={styles.infoText}>{t.profile.signedInAs} {userEmail}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              style={styles.secondaryBtn}
              onPress={handleSignOut}
            >
              <Text style={styles.secondaryBtnText}>{t.profile.signOut}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete account"
              style={styles.dangerBtn}
              onPress={handleDeleteAccount}
            >
              <Text style={styles.dangerBtnText}>{t.profile.deleteAccount}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <LegalModal
        visible={legalTab !== null}
        initialTab={legalTab ?? 'privacy'}
        onClose={() => setLegalTab(null)}
      />
      <TokenGuideModal
        visible={showTokenGuide}
        currentPlan={planTier}
        tokensBalance={tokensBalance}
        currentStreak={userStats.currentStreak}
        onClose={() => setShowTokenGuide(false)}
        onOpenStore={onOpenStore}
      />

      <View style={styles.card}>
        <View style={styles.planRow}>
          <View style={styles.notifTextBlock}>
            <Text style={styles.sectionHeading}>
              {t.profile.notifications} ({reminderTime})
            </Text>
            <Text style={styles.infoText}>
              {language === 'hi'
                ? 'अपनी स्ट्रीक बनाए रखने और रोज़ +1 token पाने के लिए दैनिक रिमाइंडर पाएं।'
                : language === 'bn'
                ? 'আপনার স্ট্রিক ধরে রাখতে ও প্রতিদিন +1 token পেতে দৈনিক রিমাইন্ডার পান।'
                : language === 'mr'
                ? 'तुमची स्ट्रीक टिकवण्यासाठी आणि दररोज +1 token मिळवण्यासाठी दैनिक रिमाइंडर मिळवा.'
                : language === 'ta'
                ? 'உங்கள் தொடரைக் காத்து தினமும் +1 token பெற தினசரி நினைவூட்டலைப் பெறுங்கள்.'
                : language === 'gu'
                ? 'તમારી સ્ટ્રીક જાળવવા અને દરરોજ +1 token મેળવવા દૈનિક રિમાઇન્ડર મેળવો.'
                : 'Get a daily cosmic ping to keep your streak alive and claim +1 token.'}
            </Text>
          </View>
          <Switch
            accessibilityLabel="Toggle daily reminder"
            value={notifEnabled}
            onValueChange={async (val) => {
              const res = await setDailyReminderEnabled(val, previewSign?.name, reminderTime);
              setNotifEnabled(res.enabled);
              setStatusMessage(res.message);
            }}
            trackColor={{ false: COLORS.border, true: theme.accentSoft }}
            thumbColor={notifEnabled ? theme.accent : COLORS.textMuted}
          />
        </View>
        <BirthTimeField
          label={t.profile.reminderTime}
          placeholder="08:00 AM"
          value={reminderTime}
          onChange={async (nextTime) => {
            setReminderTime(nextTime);
            await saveReminderTime(nextTime);
            if (notifEnabled) {
              const res = await setDailyReminderEnabled(true, previewSign?.name, nextTime);
              setStatusMessage(res.message);
            }
          }}
        />
      </View>

      <View style={styles.card}>
        <View style={styles.headingWithInfo}>
          <Text style={styles.sectionHeading}>{t.profile.inviteFriends} (+5 Tokens)</Text>
          <InfoTooltipButton
            title="Referral Bonus"
            message="Share your unique invite code after signing in. When a friend signs up and applies it, you both receive +5 Cosmic Tokens!"
          />
        </View>
        {userId ? (
          <>
            <View style={styles.referralCodeBox}>
              <Text style={[styles.referralCodeText, { color: theme.accent }]}>{myReferralCode || 'COSMIC-...'}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share referral invite"
                style={[styles.shareInviteBtn, { backgroundColor: theme.accent }]}
                onPress={async () => {
                  const inviteMsg = `Join me on AstroDrop! Use my invite code ${myReferralCode} when you sign up and we both get +5 Cosmic Tokens: https://astrodrop-app.vercel.app?ref=${myReferralCode}`;
                  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
                    try {
                      await navigator.clipboard.writeText(inviteMsg);
                      setStatusMessage('Invite link copied to clipboard!');
                      return;
                    } catch {
                      // fallback
                    }
                  }
                  await Share.share({ message: inviteMsg }).catch(() => { });
                }}
              >
                <Text style={[styles.shareInviteText, { color: theme.bg }]}>Share Invite</Text>
              </Pressable>
            </View>

            {!alreadyRedeemedRef ? (
              <View style={styles.redeemRow}>
                <TextInput
                  style={styles.redeemInput}
                  accessibilityLabel="Friend's referral code"
                  placeholder="Friend's code (COSMIC-XXXXXX)"
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="characters"
                  value={friendCodeInput}
                  onChangeText={setFriendCodeInput}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Redeem referral code"
                  style={[styles.redeemBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
                  onPress={async () => {
                    const res = await redeemReferralCode(friendCodeInput, userId);
                    setStatusMessage(res.message);
                    if (res.ok) {
                      setAlreadyRedeemedRef(true);
                      setFriendCodeInput('');
                      onTokensUpdated();
                    }
                  }}
                >
                  <Text style={[styles.redeemBtnText, { color: theme.accent }]}>Claim +5</Text>
                </Pressable>
              </View>
            ) : null}
          </>
        ) : (
          <View style={styles.authBlock}>
            <Text style={styles.infoText}>
              Sign in or create an account to get your unique invite code and earn +5 Cosmic Tokens when friends join.
            </Text>
            {onOpenAuthModal ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sign in to unlock referral invite"
                style={[styles.secondaryBtn, { borderColor: theme.accentBorder }]}
                onPress={onOpenAuthModal}
              >
                <Text style={[styles.secondaryBtnText, { color: theme.accent }]}>
                  Sign In to Unlock Invite Code
                </Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.headingWithInfo}>
          <Text style={styles.sectionHeading}>Home Screen Widget</Text>
          <InfoTooltipButton
            title="Home Screen Widget"
            message="Displays your zodiac sign, daily streak, and a 1-line horoscope teaser on your home screen—tap it anytime to open Today’s full reading."
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tap widget preview to open Today reading"
          style={styles.widgetPreview}
          onPress={onJumpToToday}
        >
          <Text style={[styles.widgetPreviewTitle, { color: theme.accent }]}>
            {widgetTeaser?.moonSummary ?? '🌙 AstroDrop'}
          </Text>
          <Text style={styles.widgetPreviewLine}>
            {widgetTeaser?.teaserLine ??
              '🔥 Keep your streak alive — tap to reveal today’s reading & claim +1 token'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Support, Help & Legal</Text>
        <View style={styles.settingsMenu}>
          {onReplayTutorial ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Replay beginner tutorial"
              style={styles.menuRow}
              onPress={onReplayTutorial}
            >
              <Ionicons name="compass-outline" size={18} color={theme.accent} />
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>Replay Beginner Tutorial</Text>
                <Text style={styles.menuSub}>Revisit the quick AstroDrop walkthrough</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send feedback"
            style={[styles.menuRow, onReplayTutorial && styles.menuRowBorder]}
            onPress={() => void handleSendFeedback()}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={theme.accent} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Feedback</Text>
              <Text style={styles.menuSub}>Report a bug or suggest a feature</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Rate us"
            style={[styles.menuRow, styles.menuRowBorder]}
            onPress={() => void handleRateUs()}
          >
            <Ionicons name="star-outline" size={18} color={theme.accent} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Rate Us</Text>
              <Text style={styles.menuSub}>Love AstroDrop? Leave a quick rating</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="User Agreement"
            style={[styles.menuRow, styles.menuRowBorder]}
            onPress={() => setLegalTab('terms')}
          >
            <Ionicons name="document-text-outline" size={18} color={theme.accent} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>User Agreement</Text>
              <Text style={styles.menuSub}>Terms of service & account rules</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Privacy Policy"
            style={[styles.menuRow, styles.menuRowBorder]}
            onPress={() => setLegalTab('privacy')}
          >
            <Ionicons name="shield-checkmark-outline" size={18} color={theme.accent} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Privacy Policy</Text>
              <Text style={styles.menuSub}>How your birth data & privacy are protected</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear cache"
            style={[styles.menuRow, styles.menuRowBorder]}
            onPress={() => void handleClearCache()}
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.textSecondary} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Clear Cache</Text>
              <Text style={styles.menuSub}>Remove saved readings & cached chart data</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
          </Pressable>
        </View>
      </View>

      <View style={styles.disclaimerFooter}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Astrology disclaimer"
          onPress={() => setLegalTab('disclaimer')}
        >
          <Text style={[styles.disclaimerLink, { color: ink.muted }]}>
            {t.profile.disclaimer}
          </Text>
        </Pressable>
      </View>

      {statusMessage ? (
        <Text style={[styles.statusText, { color: theme.accent }]}>{statusMessage}</Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  container: {
    padding: 20,
    paddingBottom: 36,
    gap: 18,
  },
  header: {
    gap: 4,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: 0.3,
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    gap: 14,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  input: {
    minHeight: 46,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  honeypot: {
    position: 'absolute',
    left: -9999,
    width: 1,
    height: 1,
    opacity: 0,
  },
  signRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  systemPillGroup: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 2,
    gap: 2,
  },
  systemPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  systemPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  systemHintText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: -6,
  },
  langDropdownWrap: {
    gap: 8,
    marginTop: 4,
  },
  langDropdownBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  langDropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  langDropdownValue: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  langDropdownSub: {
    fontSize: 12.5,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  langDropdownList: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  langDropdownOption: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  langDropdownOptionBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  langOptionTextWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langOptionNative: {
    fontSize: 14.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  langOptionEnglish: {
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  signLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  risingValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.accent,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headingWithInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  planBadge: {
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  planBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.accent,
  },
  notifTextBlock: {
    flex: 1,
    gap: 4,
  },
  widgetPreview: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.35)',
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  widgetPreviewTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accent,
  },
  widgetPreviewLine: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textPrimary,
  },
  referralCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  referralCodeText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.accent,
    letterSpacing: 1,
  },
  shareInviteBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  shareInviteText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.bg,
  },
  redeemRow: {
    flexDirection: 'row',
    gap: 8,
  },
  redeemInput: {
    flex: 1,
    minHeight: 44,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  redeemBtn: {
    minHeight: 44,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  redeemBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accent,
  },
  saveBtn: {
    minHeight: 48,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.45,
  },
  saveBtnText: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.bg,
    fontWeight: '700',
    fontSize: 15,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  tokenBalanceBlock: {
    gap: 6,
  },
  tokenBalanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  guideLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 2,
  },
  guideLinkText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  tokenBalanceValue: {
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  tokenBalanceLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  inlineLink: {
    color: COLORS.accent,
    textDecorationLine: 'underline',
  },
  settingsMenu: {
    gap: 0,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
  },
  menuRowBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  menuTextWrap: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  menuSub: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  disclaimerFooter: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  disclaimerLink: {
    fontSize: 12,
    textDecorationLine: 'underline',
  },
  authBlock: {
    gap: 12,
  },
  linkBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: {
    fontSize: 13,
    color: COLORS.accent,
    fontWeight: '600',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 12,
  },
  secondaryBtnText: {
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textPrimary,
    fontWeight: '600',
    fontSize: 14,
  },
  dangerBtn: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.4)',
    backgroundColor: COLORS.errorSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtnText: {
    color: COLORS.error,
    fontWeight: '600',
    fontSize: 14,
  },
  statusText: {
    textAlign: 'center',
    fontSize: 13,
    color: COLORS.accent,
    fontWeight: '500',
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  themeOption: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  themeSwatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  themeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  themeCheck: {
    marginLeft: 'auto',
  },
  themeLockPill: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  themeLockText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  themeName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  themeTagline: {
    fontSize: 11,
    lineHeight: 15,
    color: COLORS.textMuted,
  },
  themeUnlockBar: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  themeUnlockActions: {
    flexDirection: 'row',
    gap: 8,
  },
  themeUnlockTokenBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  themeUnlockTokenText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12.5,
    fontWeight: '700',
  },
  themeUnlockPlusBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
