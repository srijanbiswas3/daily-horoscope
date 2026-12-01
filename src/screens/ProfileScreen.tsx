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
import { DobField } from '../components/DobField';
import { SignBadge } from '../components/SignBadge';
import { clearHoroscopeCache, UserProfile } from '../storage/profileStorage';
import { COLORS } from '../theme/colors';
import { getZodiacSignFromDob } from '../utils/zodiac';

interface ProfileScreenProps {
  profile: UserProfile;
  onSaveProfile: (name: string, dob: string) => Promise<void>;
}

export function ProfileScreen({ profile, onSaveProfile }: ProfileScreenProps) {
  const [name, setName] = useState(profile.name);
  const [dob, setDob] = useState(profile.dob);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const previewSign = getZodiacSignFromDob(dob);
  const hasChanges = name.trim() !== profile.name || dob !== profile.dob;

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setStatusMessage('Name cannot be empty.');
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    try {
      await onSaveProfile(trimmed, dob);
      setStatusMessage('Profile updated.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearCache = async () => {
    const removedCount = await clearHoroscopeCache();
    setStatusMessage(
      removedCount > 0
        ? `Cleared ${removedCount} cached reading(s).`
        : 'Cache is already empty.'
    );
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={styles.title}>Profile & Settings</Text>
        <Text style={styles.subtitle}>
          Update your name or birth date to recalculate your sign and numerology.
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={COLORS.textMuted}
            autoCapitalize="words"
          />
        </View>

        <DobField valueIso={dob} onChangeIso={setDob} />

        <View style={styles.signRow}>
          <Text style={styles.signLabel}>Calculated Sign</Text>
          <SignBadge sign={previewSign} compact />
        </View>

        <Pressable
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
        <Text style={styles.sectionHeading}>Live Data & Cache</Text>
        <Text style={styles.infoText}>
          Primary API: FreeHoroscopeAPI (Keyless, CORS-enabled){'\n'}
          Fallback API: Horoscope App API / Ohmanda
        </Text>

        <Pressable style={styles.secondaryBtn} onPress={handleClearCache}>
          <Ionicons name="trash-outline" size={16} color={COLORS.textPrimary} />
          <Text style={styles.secondaryBtnText}>Clear Cached Readings</Text>
        </Pressable>
      </View>

      {statusMessage && <Text style={styles.statusText}>{statusMessage}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    padding: 20,
    paddingBottom: 32,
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
    gap: 16,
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
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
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
  saveBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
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
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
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
  statusText: {
    textAlign: 'center',
    fontSize: 13,
    color: COLORS.accent,
    fontWeight: '500',
  },
});
