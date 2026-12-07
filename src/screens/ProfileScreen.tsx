import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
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
import { DobField } from '../components/DobField';
import { SignBadge } from '../components/SignBadge';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import {
  loadNotificationsEnabled,
  setDailyReminderEnabled,
} from '../services/notificationService';
import {
  getOrCreateReferralCode,
  hasRedeemedReferral,
  redeemReferralCode,
} from '../services/referralService';
import { PlanTier } from '../services/subscriptionService';
import { loadWidgetTeaser, WidgetTeaserData } from '../services/widgetService';
import {
  clearHoroscopeCache,
  ProfileExtraFields,
  UserProfile,
} from '../storage/profileStorage';
import { COLORS } from '../theme/colors';
import { useCosmicTheme } from '../theme/ThemeContext';
import { calculateRisingSign } from '../utils/astronomy';
import { getZodiacSignFromDob } from '../utils/zodiac';

interface ProfileScreenProps {
  profile: UserProfile | null;
  userId?: string | null;
  userEmail?: string | null;
  planTier: PlanTier;
  tokensBalance: number;
  onTokensUpdated: () => void;
  onOpenStore: () => void;
  onJumpToToday: () => void;
  onSaveProfile: (name: string, dob: string, extra?: ProfileExtraFields) => Promise<void>;
  onAuthChanged: () => void;
  onOpenAuthModal?: () => void;
}

export function ProfileScreen({
  profile,
  userId,
  userEmail,
  planTier,
  tokensBalance,
  onTokensUpdated,
  onOpenStore,
  onJumpToToday,
  onSaveProfile,
  onAuthChanged,
  onOpenAuthModal,
}: ProfileScreenProps) {
  const { theme, themeId, setThemeId, themes } = useCosmicTheme();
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

  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authBusy, setAuthBusy] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [widgetTeaser, setWidgetTeaser] = useState<WidgetTeaserData | null>(null);
  const [myReferralCode, setMyReferralCode] = useState<string>('');
  const [friendCodeInput, setFriendCodeInput] = useState<string>('');
  const [alreadyRedeemedRef, setAlreadyRedeemedRef] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    loadNotificationsEnabled().then(setNotifEnabled);
    loadWidgetTeaser().then(setWidgetTeaser);
    getOrCreateReferralCode(userId).then(setMyReferralCode);
    hasRedeemedReferral().then(setAlreadyRedeemedRef);
  }, [userId]);

  const supabaseEnabled = isSupabaseConfigured();
  const hasValidDob = /^\d{4}-\d{2}-\d{2}$/.test(dob);
  const previewSign = hasValidDob ? getZodiacSignFromDob(dob) : null;
  const previewRising = hasValidDob
    ? calculateRisingSign({
        dobIso: dob,
        birthTime,
        lat: birthLat,
        lng: birthLng,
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

  const handleAuth = async () => {
    const client = getSupabaseClient();
    if (!client) return;

    const email = authEmail.trim();
    if (!email || authPassword.length < 6) {
      setStatusMessage('Enter a valid email and password (6+ characters).');
      return;
    }

    setAuthBusy(true);
    setStatusMessage(null);
    try {
      if (authMode === 'signup') {
        const { error } = await client.auth.signUp({ email, password: authPassword });
        if (error) throw error;
        setStatusMessage('Account created! Check your email if confirmation is enabled.');
      } else {
        const { error } = await client.auth.signInWithPassword({
          email,
          password: authPassword,
        });
        if (error) throw error;
        setStatusMessage('Signed in and synced.');
      }
      onAuthChanged();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    await client.auth.signOut();
    setStatusMessage('Signed out.');
    onAuthChanged();
  };

  const handleDeleteAccount = async () => {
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

  const handleClearCache = async () => {
    const removedCount = await clearHoroscopeCache();
    setStatusMessage(
      removedCount > 0
        ? `Cleared ${removedCount} saved reading(s).`
        : 'Saved readings cache is already empty.'
    );
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={styles.title}>You & Settings</Text>
        <Text style={styles.subtitle}>
          Manage your membership, birth details, cloud sync, and preferences.
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.planRow}>
          <Text style={styles.sectionHeading}>Membership & Tokens</Text>
          <View style={styles.planBadge}>
            <Text style={styles.planBadgeText}>
              {planTier === 'premium' ? 'PLUS ACTIVE' : 'FREE'}
            </Text>
          </View>
        </View>
        <Text style={styles.infoText}>
          Cosmic Tokens Balance: 🪙 {tokensBalance}
        </Text>
        {planTier !== 'premium' ? (
          <Text style={styles.infoText}>
            Upgrade to Plus for Natal Placements, Active Transits, Vedic Dosha analysis, Future Shift timelines, and Sign Compatibility.
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            planTier === 'premium' ? 'Buy more cosmic tokens' : 'Buy Plus subscription or tokens'
          }
          style={planTier === 'premium' ? styles.secondaryBtn : styles.saveBtn}
          onPress={onOpenStore}
        >
          <Text style={planTier === 'premium' ? styles.secondaryBtnText : styles.saveBtnText}>
            {planTier === 'premium' ? 'Buy More Cosmic Tokens' : 'Buy Plus Subscription & Tokens'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Birth Profile</Text>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Name"
            value={name}
            onChangeText={setName}
            placeholder="Your name"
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
          onSelectPlace={(p) => {
            setBirthPlace(p.label);
            setBirthLat(p.latitude);
            setBirthLng(p.longitude);
            setBirthTimezone(p.timezone);
          }}
        />

        {previewSign ? (
          <View style={styles.signRow}>
            <Text style={styles.signLabel}>Sun Sign</Text>
            <SignBadge sign={previewSign} compact />
          </View>
        ) : null}

        {previewRising ? (
          <View style={styles.signRow}>
            <Text style={styles.signLabel}>Rising Sign (Ascendant)</Text>
            <Text style={styles.risingValue}>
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
            !canSubmit && styles.saveBtnDisabled,
          ]}
          disabled={!canSubmit}
          onPress={handleSave}
        >
          <Text style={styles.saveBtnText}>
            {saving
              ? 'Saving...'
              : hasChanges || !profile
              ? 'Save & View Horoscope'
              : 'View My Horoscope'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Cosmic Nebula Theme</Text>
        <Text style={styles.infoText}>
          Pick your sky palette. Changes apply live across the app.
        </Text>
        <View style={styles.themeGrid}>
          {themes.map((item) => {
            const active = item.id === themeId;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Select ${item.name} theme`}
                accessibilityState={{ selected: active }}
                style={[
                  styles.themeOption,
                  active && {
                    borderColor: item.accent,
                    backgroundColor: item.accentSoft,
                  },
                ]}
                onPress={() => setThemeId(item.id)}
              >
                <View style={styles.themeSwatchRow}>
                  {item.nebulaGlows.map((glow, idx) => (
                    <View
                      key={`${item.id}-${idx}`}
                      style={[styles.themeDot, { backgroundColor: glow }]}
                    />
                  ))}
                  {active ? (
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
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Account & Cloud Sync</Text>
        {!supabaseEnabled ? (
          <Text style={styles.infoText}>
            Running in local-only mode. Add your Supabase URL and Anon Key in environment settings to enable encrypted cloud login, streak sync, and cross-device backup.
          </Text>
        ) : userEmail ? (
          <View style={styles.authBlock}>
            <Text style={styles.infoText}>Signed in as {userEmail}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              style={styles.secondaryBtn}
              onPress={handleSignOut}
            >
              <Text style={styles.secondaryBtnText}>Sign Out</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete account"
              style={styles.dangerBtn}
              onPress={handleDeleteAccount}
            >
              <Text style={styles.dangerBtnText}>Delete Account</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.authBlock}>
            <TextInput
              style={styles.input}
              accessibilityLabel="Email address"
              placeholder="Email address"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              value={authEmail}
              onChangeText={setAuthEmail}
            />
            <TextInput
              style={styles.input}
              accessibilityLabel="Password"
              placeholder="Password (6+ chars)"
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry
              value={authPassword}
              onChangeText={setAuthPassword}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={authMode === 'signin' ? 'Sign In' : 'Create Account'}
              style={[styles.saveBtn, authBusy && styles.saveBtnDisabled]}
              disabled={authBusy}
              onPress={handleAuth}
            >
              <Text style={styles.saveBtnText}>
                {authBusy
                  ? 'Please wait...'
                  : authMode === 'signin'
                  ? 'Sign In & Sync'
                  : 'Create Cloud Account'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Switch sign in or sign up mode"
              style={styles.linkBtn}
              onPress={() =>
                setAuthMode((m) => (m === 'signin' ? 'signup' : 'signin'))
              }
            >
              <Text style={styles.linkText}>
                {authMode === 'signin'
                  ? 'New here? Create an account'
                  : 'Already have an account? Sign in'}
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.planRow}>
          <View style={styles.notifTextBlock}>
            <Text style={styles.sectionHeading}>Daily 8:00 AM Reminder</Text>
            <Text style={styles.infoText}>
              Get a morning cosmic ping to keep your streak alive and claim +1 token.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Toggle daily morning reminder"
            value={notifEnabled}
            onValueChange={async (val) => {
              const res = await setDailyReminderEnabled(val, previewSign?.name);
              setNotifEnabled(res.enabled);
              setStatusMessage(res.message);
            }}
            trackColor={{ false: COLORS.border, true: COLORS.accentSoft }}
            thumbColor={notifEnabled ? COLORS.accent : COLORS.textMuted}
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Refer a Friend (+5 Tokens Each)</Text>
        <Text style={styles.infoText}>
          Share your invite code. When a friend signs up and applies it, you both get +5 Cosmic Tokens!
        </Text>
        <View style={styles.referralCodeBox}>
          <Text style={styles.referralCodeText}>{myReferralCode || 'COSMIC-...'}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share referral invite"
            style={styles.shareInviteBtn}
            onPress={async () => {
              const inviteMsg = `Join me on Daily Horoscope! Use my invite code ${myReferralCode} when you sign up and we both get +5 Cosmic Tokens: https://daily-horoscope-sigma.vercel.app?ref=${myReferralCode}`;
              if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
                try {
                  await navigator.clipboard.writeText(inviteMsg);
                  setStatusMessage('Invite link copied to clipboard!');
                  return;
                } catch {
                  // fallback
                }
              }
              await Share.share({ message: inviteMsg }).catch(() => {});
            }}
          >
            <Text style={styles.shareInviteText}>Share Invite</Text>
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
              style={styles.redeemBtn}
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
              <Text style={styles.redeemBtnText}>Claim +5</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Home Screen Widget (Teaser Preview)</Text>
        <Text style={styles.infoText}>
          Shows only your streak & a teaser so tapping it opens the app to reveal today’s reading:
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tap widget preview to open Today reading"
          style={styles.widgetPreview}
          onPress={onJumpToToday}
        >
          <Text style={styles.widgetPreviewTitle}>
            {widgetTeaser?.moonSummary ?? '🌙 Daily Horoscope'}
          </Text>
          <Text style={styles.widgetPreviewLine}>
            {widgetTeaser?.teaserLine ??
              '🔥 Keep your streak alive — tap to reveal today’s reading & claim +1 token'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Troubleshooting</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear saved readings"
          style={styles.secondaryBtn}
          onPress={handleClearCache}
        >
          <Ionicons name="trash-outline" size={16} color={COLORS.textPrimary} />
          <Text style={styles.secondaryBtnText}>Clear Saved Readings</Text>
        </Pressable>
      </View>

      {statusMessage ? <Text style={styles.statusText}>{statusMessage}</Text> : null}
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
    fontSize: 23,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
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
  signRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  inlineLink: {
    color: COLORS.accent,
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
    gap: 10,
  },
  themeOption: {
    width: '48.3%',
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
});
