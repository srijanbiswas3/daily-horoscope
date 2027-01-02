import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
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
import { CosmicTokenBadge, CosmicTokenIcon } from '../components/CosmicIcons';
import { DobField } from '../components/DobField';
import { FeedbackModal } from '../components/FeedbackModal';
import { InfoTooltipButton } from '../components/InfoTooltipButton';
import { LegalModal, LegalTab } from '../components/LegalModal';
import { SlidingSegmentedToggle } from '../components/SlidingSegmentedToggle';
import { trackFeatureClick } from '../services/analyticsService';
import { nativeGoogleSignOut } from '../services/nativeGoogleAuth';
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
  DOB_CHANGE_TOKEN_COST,
  loadUnlockedTargets,
  PlanTier,
  TokenUnlockFeature,
} from '../services/subscriptionService';
import {
  clearHoroscopeCache,
  ProfileExtraFields,
  UserProfile,
} from '../storage/profileStorage';
import { COLORS, CosmicTheme, CosmicThemeId, getGlassCardStyle, getThemeInk } from '../theme/colors';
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
  premiumDob?: string | null;
  premiumDobConfirmed?: boolean;
  onRestorePremiumDob?: () => Promise<void>;
  onConfirmPremiumDob?: (dobIso: string) => Promise<void>;
  tokensBalance: number;
  onSpendToken?: (
    cost?: number,
    feature?: TokenUnlockFeature,
    targetKey?: string
  ) => Promise<boolean>;
  onTokensUpdated: () => void;
  onOpenStore: () => void;
  onOpenBuyTokens?: () => void;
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
  premiumDob = null,
  premiumDobConfirmed = false,
  onRestorePremiumDob,
  onConfirmPremiumDob,
  tokensBalance,
  onSpendToken,
  onTokensUpdated,
  onOpenStore,
  onOpenBuyTokens,
  onJumpToToday,
  onSaveProfile,
  onAuthChanged,
  onOpenAuthModal,
  onReplayTutorial,
  pendingReferralCode,
  onConsumePendingReferral,
}: ProfileScreenProps) {
  const {
    theme,
    themeId,
    setThemeId,
    followSystemTheme,
    setFollowSystemTheme,
    glassMode,
    setGlassMode,
    unlockedThemes,
    unlockTheme,
    themes,
  } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const styles = useMemo(() => makeStyles(theme, ink), [theme, ink]);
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

  const [notifEnabled, setNotifEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState('08:00 AM');
  const [myReferralCode, setMyReferralCode] = useState<string>('');
  const [friendCodeInput, setFriendCodeInput] = useState<string>('');
  const [alreadyRedeemedRef, setAlreadyRedeemedRef] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [previewMoon, setPreviewMoon] = useState<PlanetBody | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [showTokenGuide, setShowTokenGuide] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showLanguageDropdown, setShowLanguageDropdown] = useState(false);
  const [pendingDobConfirmName, setPendingDobConfirmName] = useState<string | null>(null);
  const FREE_DOB_DAILY_LIMIT = 2;
  const GUEST_DOB_TRACKER_KEY = 'daily_horoscope_guest_dob_changes_v1';
  const [freeDobChangesLeft, setFreeDobChangesLeft] = useState<number>(FREE_DOB_DAILY_LIMIT);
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
      timezone: birthTimezone,
      system,
    })
    : null;
  const hasChanges =
    name.trim() !== (profile?.name ?? '') ||
    dob !== (profile?.dob ?? '') ||
    birthTime.trim() !== (profile?.birthTime ?? '') ||
    birthPlace.trim() !== (profile?.birthPlace ?? '') ||
    birthLat !== profile?.birthLat ||
    birthTimezone !== profile?.birthTimezone;

  const canSubmit = Boolean(name.trim()) && hasValidDob && !saving;

  useEffect(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    if (planTier === 'premium') {
      setFreeDobChangesLeft(0);
      return;
    }
    if (userId) {
      const client = getSupabaseClient();
      if (!client) return;
      void client
        .from('profiles')
        .select('dob_change_date, dob_changes_today')
        .eq('id', userId)
        .maybeSingle()
        .then(({ data }) => {
          const row = data as { dob_change_date?: string | null; dob_changes_today?: number } | null;
          const used = row?.dob_change_date === todayIso ? Math.max(0, row.dob_changes_today ?? 0) : 0;
          setFreeDobChangesLeft(Math.max(0, FREE_DOB_DAILY_LIMIT - used));
        });
      return;
    }
    void AsyncStorage.getItem(GUEST_DOB_TRACKER_KEY)
      .then((raw) => {
        if (!raw) {
          setFreeDobChangesLeft(FREE_DOB_DAILY_LIMIT);
          return;
        }
        const parsed = JSON.parse(raw) as { date?: string; count?: number };
        const used = parsed.date === todayIso ? Math.max(0, parsed.count ?? 0) : 0;
        setFreeDobChangesLeft(Math.max(0, FREE_DOB_DAILY_LIMIT - used));
      })
      .catch(() => setFreeDobChangesLeft(FREE_DOB_DAILY_LIMIT));
  }, [userId, planTier, profile?.dob]);

  const dobChangeRequiresTokens =
    planTier === 'premium' ? false : freeDobChangesLeft <= 0;

  const commitProfileSave = async (trimmed: string, isDobChange: boolean) => {
    setSaving(true);
    setStatusMessage(null);
    let chargedTokens = 0;
    try {
      const isRestoringPremiumDob = Boolean(
        planTier === 'premium' && premiumDob && dob === premiumDob
      );
      if (isDobChange && !isRestoringPremiumDob && planTier !== 'premium') {
        const todayIso = new Date().toISOString().slice(0, 10);
        if (!userId) {
          if (freeDobChangesLeft > 0) {
            const usedNext = FREE_DOB_DAILY_LIMIT - freeDobChangesLeft + 1;
            await AsyncStorage.setItem(
              GUEST_DOB_TRACKER_KEY,
              JSON.stringify({ date: todayIso, count: usedNext })
            ).catch(() => {});
            setFreeDobChangesLeft(Math.max(0, freeDobChangesLeft - 1));
          } else {
            if (!onSpendToken || tokensBalance < DOB_CHANGE_TOKEN_COST) {
              (onOpenBuyTokens ?? onOpenStore)();
              return;
            }
            const ok = await onSpendToken(DOB_CHANGE_TOKEN_COST, 'dob_change', dob);
            if (!ok) {
              (onOpenBuyTokens ?? onOpenStore)();
              return;
            }
            chargedTokens = DOB_CHANGE_TOKEN_COST;
          }
        } else {
          const client = getSupabaseClient();
          if (client) {
            const { data, error } = await client.rpc('change_profile_dob', {
              p_new_dob: dob,
            });
            const res = data as {
              ok?: boolean;
              charged?: number;
              freeRemaining?: number;
              error?: string;
            } | null;
            if (error || !res?.ok) {
              const msg = error?.message || res?.error || 'Could not update birthday.';
              if (msg.toLowerCase().includes('token')) {
                setStatusMessage(msg);
                (onOpenBuyTokens ?? onOpenStore)();
                return;
              }
              setStatusMessage(msg);
              return;
            }
            chargedTokens = typeof res.charged === 'number' ? res.charged : 0;
            if (typeof res.freeRemaining === 'number') {
              setFreeDobChangesLeft(Math.max(0, res.freeRemaining));
            }
            onTokensUpdated();
          } else if (onSpendToken && dobChangeRequiresTokens) {
            const ok = await onSpendToken(DOB_CHANGE_TOKEN_COST, 'dob_change', dob);
            if (!ok) {
              (onOpenBuyTokens ?? onOpenStore)();
              return;
            }
            chargedTokens = DOB_CHANGE_TOKEN_COST;
          }
        }
      }

      await onSaveProfile(trimmed, dob, {
        birthTime: birthTime.trim(),
        birthPlace: birthPlace.trim(),
        birthLat,
        birthLng,
        birthTimezone,
      });
      setStatusMessage(
        chargedTokens > 0
          ? `Birthday updated (-${chargedTokens} Cosmic Tokens).`
          : isDobChange
          ? 'Birthday updated (free daily change used).'
          : 'Profile updated.'
      );
      onJumpToToday();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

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

    const isDobChange = Boolean(profile?.dob && dob !== profile.dob);
    if (isDobChange) {
      setPendingDobConfirmName(trimmed);
      return;
    }

    await commitProfileSave(trimmed, false);
  };

  const handleSignOut = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    await client.auth.signOut();
    await nativeGoogleSignOut();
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
    await nativeGoogleSignOut();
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
          <CosmicTokenBadge
            value={String(tokensBalance)}
            label={tokensBalance === 1 ? 'Cosmic Token' : 'Cosmic Tokens'}
            iconSize={18}
            fontSize={22}
            color={theme.accent}
            textColor={ink.primary}
          />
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
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text style={[styles.saveBtnText, { color: ink.btnInk }]}>
                {t.profile.signInPlusTokens.replace(/\s*\(\+15\s+Tokens?\)\s*/i, ' (+15')}
              </Text>
              <CosmicTokenIcon size={14} color={ink.btnInk} />
              <Text style={[styles.saveBtnText, { color: ink.btnInk }]}>)</Text>
            </View>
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
          onPress={planTier === 'premium' && onOpenBuyTokens ? onOpenBuyTokens : onOpenStore}
        >
          <Text
            style={
              planTier === 'premium'
                ? styles.secondaryBtnText
                : [styles.saveBtnText, { color: ink.btnInk }]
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
            placeholderTextColor={ink.muted}
            autoCapitalize="words"
          />
        </View>

        <DobField valueIso={dob} onChangeIso={setDob} />
        {planTier === 'premium' && premiumDob && !premiumDobConfirmed && onConfirmPremiumDob && hasValidDob ? (
          <View
            style={[
              styles.plusDobBanner,
              {
                backgroundColor: theme.accentSoft,
                borderColor: theme.accentBorder,
              },
            ]}
          >
            <View style={styles.plusDobTextRow}>
              <Ionicons name="shield-checkmark-outline" size={14} color={theme.accent} />
              <Text style={[styles.plusDobBannerText, { color: ink.primary }]}>
                Fix any typo first, then permanently lock{' '}
                <Text style={styles.plusDobDateBold}>{dob}</Text> as your Plus birthdate.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Lock ${dob} as permanent Plus birthdate`}
              style={[styles.restorePlusBtn, { backgroundColor: theme.accent }]}
              onPress={() => {
                const runLock = () => {
                  void onConfirmPremiumDob(dob).then(() => {
                    setStatusMessage(`Plus is now permanently linked to ${dob}.`);
                  });
                };
                if (Platform.OS === 'web') {
                  runLock();
                } else {
                  Alert.alert(
                    'Lock Plus Birthdate?',
                    `Plus will stay permanently linked to ${dob}. You can still peek at other dates in Free view anytime.`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Lock Birthdate', onPress: runLock },
                    ]
                  );
                }
              }}
            >
              <Ionicons name="lock-closed" size={14} color={ink.btnInk} />
              <Text style={[styles.restorePlusBtnText, { color: ink.btnInk }]}>
                Lock {dob} as My Plus DOB
              </Text>
            </Pressable>
          </View>
        ) : planTier === 'premium' && premiumDob && profile?.dob && profile.dob !== premiumDob ? (
          <View
            style={[
              styles.plusDobBanner,
              {
                backgroundColor: theme.accentSoft,
                borderColor: theme.accentBorder,
              },
            ]}
          >
            <View style={styles.plusDobTextRow}>
              <Ionicons name="lock-closed-outline" size={14} color={theme.accent} />
              <Text style={[styles.plusDobBannerText, { color: ink.primary }]}>
                Showing Free view · Plus is linked to{' '}
                <Text style={styles.plusDobDateBold}>{premiumDob}</Text>
              </Text>
            </View>
            {onRestorePremiumDob ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Switch back to ${premiumDob} to restore Plus`}
                style={[styles.restorePlusBtn, { backgroundColor: theme.accent }]}
                onPress={async () => {
                  await onRestorePremiumDob();
                  setDob(premiumDob);
                  setStatusMessage('Restored your Plus birthday!');
                }}
              >
                <Ionicons name="sparkles" size={14} color={ink.btnInk} />
                <Text style={[styles.restorePlusBtnText, { color: ink.btnInk }]}>
                  Use {premiumDob} · Restore Plus
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : profile?.dob ? (
          <View style={styles.dobFeeNoteRow}>
            <CosmicTokenIcon size={12} color={theme.accent} />
            <Text style={[styles.dobFeeNoteText, { color: ink.muted }]}>
              {planTier === 'premium' && premiumDob
                ? `Plus is linked to ${premiumDob} · Changing DOB shows Free view until you switch back`
                : freeDobChangesLeft > 0
                ? `${freeDobChangesLeft} of ${FREE_DOB_DAILY_LIMIT} free birthday changes left today (${DOB_CHANGE_TOKEN_COST} tokens after) · Name & location always free`
                : `Free limit used today · Next birthday change costs ${DOB_CHANGE_TOKEN_COST} Cosmic Tokens`}
            </Text>
          </View>
        ) : null}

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
          <SlidingSegmentedToggle
            compact
            value={system}
            onChange={(next) => setSystem(next)}
            style={{ width: 152 }}
            options={[
              {
                value: 'vedic',
                label: labels.systemVedic,
                accessibilityLabel: 'Use Vedic Sidereal astrology',
              },
              {
                value: 'western',
                label: labels.systemWestern,
                accessibilityLabel: 'Use Western Tropical astrology',
              },
            ]}
          />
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
          <Text style={[styles.saveBtnText, { color: ink.btnInk }]}>
            {saving
              ? t.profile.saving
              : hasChanges || !profile
                ? t.profile.saveChanges
                : t.profile.saveChanges}
          </Text>
        </Pressable>
      </View>

      {(() => {
        const previewTheme = pendingThemeId
          ? themes.find((item) => item.id === pendingThemeId) ?? null
          : null;
        const cardTheme = previewTheme ?? theme;
        const cardInk = previewTheme ? getThemeInk(previewTheme) : ink;
        const pendingIndex = previewTheme
          ? themes.findIndex((item) => item.id === previewTheme.id)
          : -1;
        // Insert the inline demo + buy bar directly beneath the row of the tapped locked theme (2-col grid).
        const insertBarAfterIndex =
          pendingIndex >= 0
            ? Math.min(themes.length - 1, Math.floor(pendingIndex / 2) * 2 + 1)
            : -1;

        return (
          <View
            style={[
              styles.card,
              previewTheme && {
                backgroundColor: cardTheme.bg,
                borderColor: cardTheme.accentBorder,
                borderWidth: 1.5,
              },
            ]}
          >
            <View style={styles.headingWithInfo}>
              <Text style={[styles.sectionHeading, previewTheme && { color: cardInk.primary }]}>
                {t.profile.themeTitle}
              </Text>
              <InfoTooltipButton
                title="Cosmic Nebula Themes"
                message="1 Dark (Cosmic Nebula) & 1 Light (Ivory Dawn) are free. Toggle Glass Skin (free) to turn any theme into frosted glass with drifting orbs."
              />
              {previewTheme ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Exit theme preview"
                  hitSlop={6}
                  style={{
                    marginLeft: 'auto',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: cardTheme.accentSoft,
                    borderWidth: 1,
                    borderColor: cardTheme.accentBorder,
                  }}
                  onPress={() => setPendingThemeId(null)}
                >
                  <Ionicons name="eye-outline" size={12} color={cardTheme.accent} />
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: cardTheme.accent }}>
                    {`Preview: ${previewTheme.name} ✕`}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <View style={[styles.planRow, styles.systemThemeRow, { backgroundColor: cardInk.surfaceAlt }]}>
              <View style={styles.notifTextBlock}>
                <Text style={[styles.themeName, previewTheme && { color: cardInk.primary }]}>
                  Adapt to System
                </Text>
                <Text style={[styles.themeTagline, previewTheme && { color: cardInk.secondary }]}>
                  Auto-switch between Cosmic Nebula (dark) & Ivory Dawn (light)
                </Text>
              </View>
              <Switch
                accessibilityLabel="Adapt theme to system dark or light mode"
                value={followSystemTheme}
                onValueChange={(val) => {
                  setPendingThemeId(null);
                  setFollowSystemTheme(val);
                }}
                trackColor={{ false: cardInk.border, true: cardTheme.accentSoft }}
                thumbColor={followSystemTheme ? cardTheme.accent : cardInk.muted}
              />
            </View>
            <View style={[styles.planRow, styles.systemThemeRow, { backgroundColor: cardInk.surfaceAlt }]}>
              <View style={styles.notifTextBlock}>
                <Text style={[styles.themeName, previewTheme && { color: cardInk.primary }]}>
                  Glass Skin
                </Text>
                <Text style={[styles.themeTagline, previewTheme && { color: cardInk.secondary }]}>
                  Apply frosted blur, soft orbs & floating pill tab bar to any theme
                </Text>
              </View>
              <Switch
                accessibilityLabel="Toggle Glass Skin effect on current theme"
                value={glassMode}
                onValueChange={(val) => setGlassMode(val)}
                trackColor={{ false: cardInk.border, true: cardTheme.accentSoft }}
                thumbColor={glassMode ? cardTheme.accent : cardInk.muted}
              />
            </View>
            <View style={styles.themeGrid}>
              {themes.map((item, idx) => {
                const active = item.id === themeId;
                const isPreviewing = previewTheme?.id === item.id;
                const locked =
                  !item.isFree &&
                  planTier !== 'premium' &&
                  !unlockedThemes.includes(item.id);
                return (
                  <React.Fragment key={item.id}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        locked
                          ? `Preview and unlock ${item.name} theme`
                          : `Select ${item.name} theme`
                      }
                      accessibilityState={{ selected: active || isPreviewing }}
                      style={[
                        styles.themeOption,
                        previewTheme && {
                          backgroundColor: cardInk.surface,
                          borderColor: cardInk.border,
                        },
                        active && {
                          borderColor: item.accent,
                          backgroundColor: item.accentSoft,
                        },
                        isPreviewing && {
                          borderColor: item.accent,
                          borderWidth: 2,
                          backgroundColor: item.accentSoft,
                        },
                      ]}
                      onPress={() => {
                        if (locked) {
                          trackFeatureClick('theme_preview', { theme: item.id });
                          setPendingThemeId((prev) => (prev === item.id ? null : item.id));
                          return;
                        }
                        setPendingThemeId(null);
                        setThemeId(item.id);
                      }}
                    >
                      <View style={styles.themeSwatchRow}>
                        {item.nebulaGlows.map((glow, gIdx) => (
                          <View
                            key={`${item.id}-${gIdx}`}
                            style={[styles.themeDot, { backgroundColor: glow }]}
                          />
                        ))}
                        {locked ? (
                          <View
                            style={[
                              styles.themeLockPill,
                              {
                                backgroundColor: cardTheme.accentSoft,
                                borderColor: cardTheme.accentBorder,
                              },
                            ]}
                          >
                            <Ionicons name="lock-closed" size={10} color={cardTheme.accent} />
                            <CosmicTokenIcon size={10} color={cardTheme.accent} />
                            <Text style={[styles.themeLockText, { color: cardTheme.accent }]}>
                              25
                            </Text>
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
                      <Text style={[styles.themeName, previewTheme && { color: cardInk.primary }]}>
                        {item.name}
                      </Text>
                      <Text style={[styles.themeTagline, previewTheme && { color: cardInk.secondary }]}>
                        {item.tagline}
                      </Text>
                    </Pressable>

                    {previewTheme && idx === insertBarAfterIndex ? (
                      <View
                        style={[
                          styles.themeUnlockBar,
                          {
                            width: '100%',
                            marginTop: 2,
                            marginBottom: 4,
                            borderColor: previewTheme.accentBorder,
                            backgroundColor: previewTheme.accentSoft,
                          },
                        ]}
                      >
                        <Text style={[styles.infoText, { color: cardInk.primary }]}>
                          Previewing{' '}
                          <Text style={{ color: previewTheme.accent, fontWeight: '800' }}>
                            {previewTheme.name}
                          </Text>{' '}
                          inside this card. Unlock forever for 25 Cosmic Tokens, or get all themes with Plus.
                        </Text>
                        <View style={styles.themeUnlockActions}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Unlock ${previewTheme.name} for 25 tokens`}
                            style={[
                              styles.themeUnlockTokenBtn,
                              { backgroundColor: previewTheme.accent },
                            ]}
                            onPress={async () => {
                              if (!onSpendToken || tokensBalance < 25) {
                                (onOpenBuyTokens ?? onOpenStore)();
                                return;
                              }
                              const ok = await onSpendToken(25, 'theme', previewTheme.id);
                              if (ok) {
                                unlockTheme(previewTheme.id);
                                setThemeId(previewTheme.id);
                                setPendingThemeId(null);
                                setStatusMessage(`${previewTheme.name} theme unlocked!`);
                              } else {
                                (onOpenBuyTokens ?? onOpenStore)();
                              }
                            }}
                          >
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                              <Text style={[styles.themeUnlockTokenText, { color: cardInk.btnInk }]}>
                                {tokensBalance >= 25
                                  ? `Unlock · 25/${tokensBalance}`
                                  : `Buy Tokens (25 needed)`}
                              </Text>
                              <CosmicTokenIcon size={13} color={cardInk.btnInk} />
                            </View>
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Get Plus for all themes"
                            style={[
                              styles.themeUnlockPlusBtn,
                              {
                                backgroundColor: cardInk.surfaceAlt,
                                borderColor: previewTheme.accentBorder,
                              },
                            ]}
                            onPress={onOpenStore}
                          >
                            <Text style={[styles.secondaryBtnText, { color: cardInk.primary }]}>
                              Get Plus
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    ) : null}
                  </React.Fragment>
                );
              })}
            </View>
          </View>
        );
      })()}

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
      <FeedbackModal
        visible={showFeedbackModal}
        userId={userId}
        signId={previewSign?.id ?? null}
        onClose={() => setShowFeedbackModal(false)}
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
                <Text style={[styles.shareInviteText, { color: ink.btnInk }]}>Share Invite</Text>
              </Pressable>
            </View>

            {!alreadyRedeemedRef ? (
              <View style={styles.redeemRow}>
                <TextInput
                  style={styles.redeemInput}
                  accessibilityLabel="Friend's referral code"
                  placeholder="Friend's code (COSMIC-XXXXXX)"
                  placeholderTextColor={ink.muted}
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
          <Text style={styles.sectionHeading}>Home Screen Widgets</Text>
          <InfoTooltipButton
            title="How to add AstroDrop Widgets"
            message="On Android or iOS, long-press your home screen, open Widgets, and add AstroDrop: Daily Reading (+ Caution), Cosmic Big 3, or Daily Meme."
          />
        </View>
        <Text style={styles.infoText}>
          Add Daily Reading (with ⚠️ Caution), Cosmic Big 3, or Daily Meme directly to your phone’s home screen. Long-press your home screen → Widgets → AstroDrop.
        </Text>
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
                <Text style={styles.menuSub}>Walk through every tab & feature</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={ink.muted} />
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send feedback"
            style={[styles.menuRow, onReplayTutorial && styles.menuRowBorder]}
            onPress={() => setShowFeedbackModal(true)}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={theme.accent} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Feedback</Text>
              <Text style={styles.menuSub}>Rate today’s reading or suggest a feature</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={ink.muted} />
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
            <Ionicons name="chevron-forward" size={16} color={ink.muted} />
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
            <Ionicons name="chevron-forward" size={16} color={ink.muted} />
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
            <Ionicons name="chevron-forward" size={16} color={ink.muted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear cache"
            style={[styles.menuRow, styles.menuRowBorder]}
            onPress={() => void handleClearCache()}
          >
            <Ionicons name="trash-outline" size={18} color={ink.secondary} />
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Clear Cache</Text>
              <Text style={styles.menuSub}>Remove saved readings & cached chart data</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={ink.muted} />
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

      <Modal
        visible={pendingDobConfirmName !== null}
        transparent
        animationType="fade"
        accessibilityLabel="Confirm birthday change"
        onRequestClose={() => setPendingDobConfirmName(null)}
      >
        <View style={[styles.dobConfirmBackdrop, { backgroundColor: ink.backdrop }]}>
          <View
            style={[
              styles.dobConfirmCard,
              { backgroundColor: ink.modalBg },
            ]}
          >
            <View style={styles.dobConfirmHeader}>
              <View style={[styles.dobConfirmIconWrap, { backgroundColor: theme.accentSoft }]}>
                <CosmicTokenIcon size={18} color={theme.accent} />
              </View>
              <Text style={[styles.dobConfirmTitle, { color: ink.primary }]}>
                Change Birthday?
              </Text>
            </View>

            <Text style={[styles.dobConfirmBody, { color: ink.secondary }]}>
              Changing your birthday from{' '}
              <Text style={{ color: ink.primary, fontWeight: '700' }}>{profile?.dob}</Text> to{' '}
              <Text style={{ color: theme.accent, fontWeight: '700' }}>{dob}</Text>
              {dobChangeRequiresTokens ? (
                <>
                  {' '}costs{' '}
                  <Text style={{ color: theme.accent, fontWeight: '700' }}>
                    {DOB_CHANGE_TOKEN_COST} Cosmic Tokens
                  </Text>
                  {planTier === 'premium' ? ' (Plus protection against sharing charts).' : ' (free daily limit used).'}
                </>
              ) : (
                <>
                  {' '}will use{' '}
                  <Text style={{ color: theme.accent, fontWeight: '700' }}>
                    1 free change ({freeDobChangesLeft} of {FREE_DOB_DAILY_LIMIT} left today)
                  </Text>
                  .
                </>
              )}{' '}
              Name & birth location are always free to edit.
            </Text>

            <View
              style={[
                styles.dobConfirmBalanceBox,
                { backgroundColor: ink.surfaceAlt },
              ]}
            >
              <Text style={[styles.dobConfirmBalanceText, { color: ink.secondary }]}>
                {!dobChangeRequiresTokens
                  ? `Cost: Free · ${Math.max(0, freeDobChangesLeft - 1)} free change${freeDobChangesLeft - 1 === 1 ? '' : 's'} left today`
                  : tokensBalance >= DOB_CHANGE_TOKEN_COST
                  ? `Balance: ${tokensBalance} → ${tokensBalance - DOB_CHANGE_TOKEN_COST} Cosmic Tokens`
                  : `Balance: ${tokensBalance} tokens · Need ${DOB_CHANGE_TOKEN_COST} Cosmic Tokens`}
              </Text>
            </View>

            <View style={styles.dobConfirmActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel birthday change"
                style={[styles.dobConfirmBtn, { backgroundColor: ink.surfaceAlt }]}
                onPress={() => setPendingDobConfirmName(null)}
              >
                <Text style={[styles.dobConfirmCancelText, { color: ink.primary }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  !dobChangeRequiresTokens
                    ? 'Confirm free birthday change'
                    : tokensBalance >= DOB_CHANGE_TOKEN_COST
                    ? `Confirm birthday change for ${DOB_CHANGE_TOKEN_COST} Cosmic Tokens`
                    : 'Buy Cosmic Tokens to change birthday'
                }
                style={[styles.dobConfirmBtn, { backgroundColor: theme.accent }]}
                onPress={() => {
                  const targetName = pendingDobConfirmName;
                  setPendingDobConfirmName(null);
                  if (!targetName) return;
                  if (dobChangeRequiresTokens && tokensBalance < DOB_CHANGE_TOKEN_COST) {
                    (onOpenBuyTokens ?? onOpenStore)();
                    return;
                  }
                  void commitProfileSave(targetName, true);
                }}
              >
                <Text style={[styles.dobConfirmOkText, { color: ink.btnInk }]}>
                  {!dobChangeRequiresTokens
                    ? 'Change Free'
                    : tokensBalance >= DOB_CHANGE_TOKEN_COST
                    ? `Use ${DOB_CHANGE_TOKEN_COST} Tokens`
                    : 'Buy Tokens'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function makeStyles(theme: CosmicTheme, ink: ReturnType<typeof getThemeInk>) {
  return StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  container: {
    padding: 20,
    paddingBottom: 104,
    gap: 18,
  },
  header: {
    gap: 4,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 25,
    lineHeight: 32,
    color: ink.primary,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: ink.secondary,
    lineHeight: 20,
  },
  card: {
    backgroundColor: ink.surface,
    borderRadius: 18,
    padding: 18,
    gap: 14,
    ...(ink.isGlass ? (getGlassCardStyle(theme, Platform.OS === 'web') as object) : null),
  },
  dobFeeNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: -6,
  },
  plusDobBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginTop: -4,
  },
  plusDobTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  plusDobBannerText: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 12.5,
    lineHeight: 17.5,
  },
  plusDobDateBold: {
    fontFamily: FONTS.bodyBold,
  },
  restorePlusBtn: {
    minHeight: 40,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  restorePlusBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
  },
  dobFeeNoteText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: ink.secondary,
  },
  input: {
    minHeight: 46,
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: ink.primary,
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
    backgroundColor: ink.surfaceAlt,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: ink.border,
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
    color: ink.secondary,
  },
  systemHintText: {
    fontSize: 12,
    color: ink.muted,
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
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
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
    color: ink.primary,
  },
  langDropdownSub: {
    fontSize: 12.5,
    fontWeight: '500',
    color: ink.muted,
  },
  langDropdownList: {
    backgroundColor: ink.surfaceAlt,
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
    borderTopColor: ink.border,
  },
  langOptionTextWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langOptionNative: {
    fontSize: 14.5,
    fontWeight: '600',
    color: ink.primary,
  },
  langOptionEnglish: {
    fontSize: 12.5,
    color: ink.muted,
  },
  signLabel: {
    fontSize: 14,
    color: ink.secondary,
  },
  risingValue: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.accent,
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
    backgroundColor: theme.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  planBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.accent,
  },
  notifTextBlock: {
    flex: 1,
    gap: 4,
  },
  widgetPreview: {
    backgroundColor: ink.surfaceAlt,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  widgetPreviewTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.accent,
  },
  widgetPreviewLine: {
    fontSize: 13,
    lineHeight: 19,
    color: ink.primary,
  },
  referralCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: ink.surfaceAlt,
    borderColor: ink.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  referralCodeText: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.accent,
    letterSpacing: 1,
  },
  shareInviteBtn: {
    backgroundColor: theme.accent,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  shareInviteText: {
    fontSize: 12,
    fontWeight: '700',
    color: ink.btnInk,
  },
  redeemRow: {
    flexDirection: 'row',
    gap: 8,
  },
  redeemInput: {
    flex: 1,
    minHeight: 44,
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 13,
    color: ink.primary,
  },
  redeemBtn: {
    minHeight: 44,
    backgroundColor: theme.accentSoft,
    borderWidth: 1,
    borderColor: theme.accent,
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  redeemBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.accent,
  },
  saveBtn: {
    minHeight: 48,
    backgroundColor: theme.accent,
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
    color: ink.btnInk,
    fontWeight: '700',
    fontSize: 15,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: ink.primary,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: ink.secondary,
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
    color: ink.primary,
  },
  tokenBalanceLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    fontWeight: '600',
    color: ink.secondary,
  },
  inlineLink: {
    color: theme.accent,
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
    borderTopColor: ink.border,
  },
  menuTextWrap: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: ink.primary,
  },
  menuSub: {
    fontSize: 12,
    color: ink.muted,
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
    color: theme.accent,
    fontWeight: '600',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 12,
    paddingVertical: 12,
  },
  secondaryBtnText: {
    fontFamily: FONTS.bodySemiBold,
    color: ink.primary,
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
    color: theme.accent,
    fontWeight: '500',
  },
  dobConfirmBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  dobConfirmCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    padding: 18,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  dobConfirmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dobConfirmIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dobConfirmTitle: {
    fontSize: 16.5,
    fontWeight: '700',
  },
  dobConfirmBody: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  dobConfirmBalanceBox: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  dobConfirmBalanceText: {
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  dobConfirmActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  dobConfirmBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  dobConfirmCancelText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  dobConfirmOkText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  systemThemeRow: {
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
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
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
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
    color: ink.primary,
  },
  themeTagline: {
    fontSize: 11,
    lineHeight: 15,
    color: ink.muted,
  },
  themeUnlockBar: {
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
    borderColor: ink.border,
    backgroundColor: ink.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  });
}
