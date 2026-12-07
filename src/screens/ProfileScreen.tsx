import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BirthPlaceField } from '../components/BirthPlaceField';
import { DobField } from '../components/DobField';
import { SignBadge } from '../components/SignBadge';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import {
  clearHoroscopeCache,
  ProfileExtraFields,
  UserProfile,
} from '../storage/profileStorage';
import { COLORS } from '../theme/colors';
import { calculateRisingSign } from '../utils/astronomy';
import { getZodiacSignFromDob } from '../utils/zodiac';

interface ProfileScreenProps {
  profile: UserProfile | null;
  userEmail?: string | null;
  onSaveProfile: (name: string, dob: string, extra?: ProfileExtraFields) => Promise<void>;
  onAuthChanged: () => void;
  onOpenAuthModal?: () => void;
}

export function ProfileScreen({
  profile,
  userEmail,
  onSaveProfile,
  onAuthChanged,
  onOpenAuthModal,
}: ProfileScreenProps) {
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
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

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

  const handleSave = async () => {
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
          Manage your birth details, cloud sync, and preferences.
        </Text>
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

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Birth Time (optional)</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Birth Time"
            value={birthTime}
            onChangeText={setBirthTime}
            placeholder="e.g. 08:30 AM"
            placeholderTextColor={COLORS.textMuted}
          />
        </View>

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
          accessibilityLabel="Save profile changes"
          style={[
            styles.saveBtn,
            (!hasChanges || saving) && styles.saveBtnDisabled,
          ]}
          disabled={!hasChanges || saving}
          onPress={handleSave}
        >
          <Text style={styles.saveBtnText}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Text>
        </Pressable>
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
});
