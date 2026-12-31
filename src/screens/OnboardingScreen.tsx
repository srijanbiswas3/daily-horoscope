import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState, useMemo } from 'react';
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
import { BirthPlaceField } from '../components/BirthPlaceField';
import { BrandLogo } from '../components/BrandLogo';
import { BirthTimeField } from '../components/BirthTimeField';
import { DobField } from '../components/DobField';
import { SignBadge } from '../components/SignBadge';
import { ZodiacConstellation } from '../components/ZodiacConstellation';
import { ProfileExtraFields, UserProfile } from '../storage/profileStorage';
import { COLORS, CosmicTheme, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useAstrologySystem } from '../context/AstrologyContext';
import { useLanguage } from '../context/LanguageContext';
import { useCosmicTheme } from '../theme/ThemeContext';
import { calculateSunSign } from '../utils/astronomy';
import { getLifePathNumber } from '../utils/numerology';
import { isAtLeastAge } from '../utils/date';
import {
  getZodiacDateRange,
  getZodiacSignById,
  getZodiacSignFromDob,
  ZodiacSignId,
} from '../utils/zodiac';

interface OnboardingScreenProps {
  initialProfile?: UserProfile | null;
  onComplete: (name: string, dob: string, extra?: ProfileExtraFields) => Promise<void>;
}

export function OnboardingScreen({ initialProfile, onComplete }: OnboardingScreenProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const styles = useMemo(() => makeStyles(theme, ink), [theme, ink]);
  const { system } = useAstrologySystem();
  const { t } = useLanguage();
  const isEditing = Boolean(initialProfile);
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [dob, setDob] = useState(initialProfile?.dob ?? '');
  const [birthTime, setBirthTime] = useState(initialProfile?.birthTime ?? '');
  const [birthPlace, setBirthPlace] = useState(initialProfile?.birthPlace ?? '');
  const [birthLat, setBirthLat] = useState<number | undefined>(initialProfile?.birthLat);
  const [birthLng, setBirthLng] = useState<number | undefined>(initialProfile?.birthLng);
  const [birthTimezone, setBirthTimezone] = useState<string | undefined>(
    initialProfile?.birthTimezone
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [dobError, setDobError] = useState<string | null>(null);

  useEffect(() => {
    setName(initialProfile?.name ?? '');
    setDob(initialProfile?.dob ?? '');
    setBirthTime(initialProfile?.birthTime ?? '');
    setBirthPlace(initialProfile?.birthPlace ?? '');
    setBirthLat(initialProfile?.birthLat);
    setBirthLng(initialProfile?.birthLng);
    setBirthTimezone(initialProfile?.birthTimezone);
  }, [initialProfile]);

  const hasValidDob = /^\d{4}-\d{2}-\d{2}$/.test(dob);
  const detectedSun = hasValidDob
    ? calculateSunSign({ dobIso: dob, birthTime, system })
    : null;
  const detectedSign = hasValidDob
    ? system === 'vedic' && detectedSun
      ? getZodiacSignById(detectedSun.sign.toLowerCase() as ZodiacSignId)
      : getZodiacSignFromDob(dob)
    : null;
  const lifePath = hasValidDob ? getLifePathNumber(dob) : null;

  const handleSubmit = async () => {
    const trimmed = name.trim();
    const nextNameErr = !trimmed ? 'Please enter your name.' : null;
    const nextDobErr = !hasValidDob
      ? 'Please select your date of birth.'
      : !isAtLeastAge(dob, 13)
        ? 'You must be at least 13 years old to use AstroDrop.'
        : null;

    setNameError(nextNameErr);
    setDobError(nextDobErr);
    if (nextNameErr || nextDobErr) {
      setError(null);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onComplete(trimmed, dob, {
        birthTime: birthTime.trim() || undefined,
        birthPlace: birthPlace.trim() || undefined,
        birthLat,
        birthLng,
        birthTimezone,
      });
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
          <BrandLogo size={60} style={{ marginBottom: 4 }} />
          <Text style={[styles.title, { color: ink.primary }]}>
            {isEditing ? 'Update Birth Details' : t.onboarding.title}
          </Text>
          <Text style={[styles.subtitle, { color: ink.secondary }]}>
            {isEditing
              ? 'Your saved details are pre-filled — just add your birth time or city for exact accuracy.'
              : t.onboarding.subtitle}
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: nameError ? COLORS.error : ink.secondary }]}>
              {t.onboarding.nameLabel}
            </Text>
            <TextInput
              style={[styles.input, nameError && styles.inputError]}
              accessibilityLabel="Your Name"
              placeholder={t.profile.namePlaceholder}
              placeholderTextColor={ink.muted}
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (nameError) setNameError(null);
                if (error) setError(null);
              }}
              autoCapitalize="words"
              returnKeyType="done"
            />
            {nameError ? <Text style={styles.fieldErrorText}>{nameError}</Text> : null}
          </View>

          <View style={styles.fieldGroup}>
            <DobField
              valueIso={dob}
              hasError={Boolean(dobError)}
              onChangeIso={(next) => {
                setDob(next);
                if (dobError) setDobError(null);
                if (error) setError(null);
              }}
            />
            {dobError ? <Text style={styles.fieldErrorText}>{dobError}</Text> : null}
          </View>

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

          {detectedSign && lifePath ? (
            <View style={styles.previewCard}>
              <View style={styles.previewHeader}>
                <Text style={styles.previewLabel}>
                  {system === 'vedic' ? 'Detected Sun Sign (Vedic)' : 'Detected Sign'}
                </Text>
                <SignBadge sign={detectedSign} compact />
              </View>
              <ZodiacConstellation signId={detectedSign.id} compact />
              <Text style={styles.previewMeta}>
                {getZodiacDateRange(detectedSign.id, system)} · {detectedSign.element} · Ruled by{' '}
                {detectedSign.rulingPlanet}
              </Text>
              <Text style={styles.previewMeta}>
                Life Path {lifePath.number} ({lifePath.title})
              </Text>
            </View>
          ) : null}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isEditing ? 'Save birth details' : 'Reveal My Horoscope'}
            style={({ pressed }) => [
              styles.ctaButton,
              { backgroundColor: theme.accent },
              submitting && styles.ctaDisabled,
              pressed && styles.ctaPressed,
            ]}
            disabled={submitting}
            onPress={handleSubmit}
          >
            <Text style={[styles.ctaText, { color: ink.btnInk }]}>
              {submitting
                ? t.profile.saving
                : isEditing
                  ? t.profile.saveChanges
                  : t.onboarding.submitBtn}
            </Text>
            <Ionicons name="arrow-forward" size={18} color={ink.btnInk} />
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function makeStyles(theme: CosmicTheme, ink: ReturnType<typeof getThemeInk>) {
  return StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: 'transparent',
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
    backgroundColor: theme.accentSoft,
    borderWidth: 1,
    borderColor: theme.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 28,
    lineHeight: 36,
    color: ink.primary,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 15,
    color: ink.secondary,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 340,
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
    color: ink.secondary,
    letterSpacing: 0.4,
  },
  input: {
    minHeight: 48,
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: ink.primary,
  },
  inputError: {
    borderColor: COLORS.error,
    borderWidth: 1.5,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  fieldErrorText: {
    color: COLORS.error,
    fontSize: 12,
    marginTop: 2,
  },
  previewCard: {
    backgroundColor: ink.surface,
    borderWidth: 1,
    borderColor: ink.border,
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
    color: ink.muted,
    fontWeight: '600',
  },
  previewMeta: {
    fontSize: 13,
    color: ink.secondary,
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
    minHeight: 52,
    backgroundColor: theme.accent,
    borderRadius: 14,
    paddingVertical: 14,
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
    color: ink.btnInk,
  },
  });
}
