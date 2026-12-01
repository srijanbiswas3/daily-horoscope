import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DobField } from '../components/DobField';
import { SignBadge } from '../components/SignBadge';
import { COLORS } from '../theme/colors';
import { getLifePathNumber } from '../utils/numerology';
import { getZodiacSignFromDob } from '../utils/zodiac';

interface OnboardingScreenProps {
  onComplete: (name: string, dob: string) => Promise<void>;
}

const DEFAULT_DOB = '1998-06-15';

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [name, setName] = useState('');
  const [dob, setDob] = useState(DEFAULT_DOB);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detectedSign = getZodiacSignFromDob(dob);
  const lifePath = getLifePathNumber(dob);

  const handleSubmit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter your name to personalize your reading.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onComplete(trimmed, dob);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="sparkles" size={28} color={COLORS.accent} />
          </View>
          <Text style={styles.title}>Daily Horoscope</Text>
          <Text style={styles.subtitle}>
            Enter your name and date of birth to unlock your live daily reading and cosmic profile.
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Your Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Aarav Sharma"
              placeholderTextColor={COLORS.textMuted}
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (error) setError(null);
              }}
              autoCapitalize="words"
              returnKeyType="done"
            />
          </View>

          <DobField valueIso={dob} onChangeIso={setDob} />

          <View style={styles.previewCard}>
            <View style={styles.previewHeader}>
              <Text style={styles.previewLabel}>Detected Sign</Text>
              <SignBadge sign={detectedSign} compact />
            </View>
            <Text style={styles.previewMeta}>
              {detectedSign.dateRange} · {detectedSign.element} · Ruled by{' '}
              {detectedSign.rulingPlanet}
            </Text>
            <Text style={styles.previewMeta}>
              Life Path {lifePath.number} ({lifePath.title})
            </Text>
          </View>

          {error && <Text style={styles.errorText}>{error}</Text>}

          <Pressable
            style={({ pressed }) => [
              styles.ctaButton,
              submitting && styles.ctaDisabled,
              pressed && styles.ctaPressed,
            ]}
            disabled={submitting}
            onPress={handleSubmit}
          >
            <Text style={styles.ctaText}>
              {submitting ? 'Saving...' : 'Reveal My Horoscope'}
            </Text>
            <Ionicons name="arrow-forward" size={18} color={COLORS.bg} />
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 28,
  },
  header: {
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 320,
  },
  form: {
    gap: 18,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    letterSpacing: 0.4,
  },
  input: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  previewCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  previewMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 13,
    textAlign: 'center',
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.accent,
    borderRadius: 14,
    paddingVertical: 16,
    marginTop: 4,
  },
  ctaDisabled: {
    opacity: 0.65,
  },
  ctaPressed: {
    opacity: 0.9,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.bg,
  },
});
