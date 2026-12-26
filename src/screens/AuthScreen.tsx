import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LegalModal, LegalTab } from '../components/LegalModal';
import { isTurnstileActive, TurnstileWidget } from '../components/TurnstileWidget';
import { useLanguage } from '../context/LanguageContext';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { trackEvent } from '../services/analyticsService';
import { tryNativeGoogleSignIn } from '../services/nativeGoogleAuth';
import { COLORS, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';

interface AuthScreenProps {
  onAuthenticated: () => void;
  onContinueLocal?: () => void;
}

export function AuthScreen({ onAuthenticated, onContinueLocal }: AuthScreenProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaResetNonce, setCaptchaResetNonce] = useState(0);
  const [honeypot, setHoneypot] = useState('');

  const supabaseEnabled = isSupabaseConfigured();
  const turnstileRequired = isTurnstileActive();

  const handleGoogleSignIn = async () => {
    const client = getSupabaseClient();
    if (!client) return;

    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const nativeOutcome = await tryNativeGoogleSignIn(client);
      if (nativeOutcome === 'signed-in') {
        trackEvent('auth_success', { method: 'google_native' });
        setBusy(false);
        onAuthenticated();
        return;
      }
      if (nativeOutcome === 'cancelled') {
        setBusy(false);
        return;
      }

      const redirectTo =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? window.location.origin
          : 'astrodrop://auth-callback';

      const { data, error: oauthError } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: Platform.OS !== 'web',
        },
      });

      if (oauthError) throw oauthError;
      if (Platform.OS !== 'web' && data?.url) {
        await Linking.openURL(data.url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
      setBusy(false);
    }
  };

  const handleEmailAuth = async () => {
    const client = getSupabaseClient();
    if (!client) return;

    // Silent honeypot trap for automated form bots
    if (honeypot.trim().length > 0) {
      setError('Unable to complete request. Please try again.');
      return;
    }

    const trimmedEmail = email.trim();
    const minPasswordLen = mode === 'signup' ? 8 : 6;
    if (!trimmedEmail || !trimmedEmail.includes('@') || password.length < minPasswordLen) {
      setError(
        mode === 'signup'
          ? 'Enter a valid email and a password of at least 8 characters.'
          : 'Enter a valid email and password (6+ characters).'
      );
      return;
    }

    if (turnstileRequired && !captchaToken) {
      setError('Please complete the human verification check.');
      return;
    }

    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const authOptions = captchaToken ? { captchaToken } : undefined;
      if (mode === 'signup') {
        const { data, error: signUpError } = await client.auth.signUp({
          email: trimmedEmail,
          password,
          options: authOptions,
        });
        if (signUpError) throw signUpError;
        trackEvent('auth_success', { method: 'email_signup' });
        if (data.session) {
          onAuthenticated();
        } else {
          setMessage('Check your email to confirm your account, then sign in.');
        }
      } else {
        const { error: signInError } = await client.auth.signInWithPassword({
          email: trimmedEmail,
          password,
          options: authOptions,
        });
        if (signInError) throw signInError;
        trackEvent('auth_success', { method: 'email_signin' });
        onAuthenticated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      if (turnstileRequired) {
        setCaptchaToken(null);
        setCaptchaResetNonce((n) => n + 1);
      }
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={[styles.iconCircle, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
            <Ionicons name="shield-checkmark-outline" size={28} color={theme.accent} />
          </View>
          <Text style={[styles.title, { color: ink.primary }]}>{t.auth.title}</Text>
          <Text style={[styles.subtitle, { color: ink.secondary }]}>
            {t.auth.subtitle}
          </Text>
        </View>

        {supabaseEnabled ? (
          <View style={styles.card}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue with Google"
              style={({ pressed }) => [styles.googleBtn, pressed && styles.pressed]}
              disabled={busy}
              onPress={handleGoogleSignIn}
            >
              <Ionicons name="logo-google" size={18} color={COLORS.bg} />
              <Text style={styles.googleBtnText}>{t.auth.continueGoogle}</Text>
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or with email</Text>
              <View style={styles.dividerLine} />
            </View>

            <TextInput
              style={styles.input}
              accessibilityLabel="Email address"
              placeholder={t.auth.emailPlaceholder}
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              style={styles.input}
              accessibilityLabel="Password"
              placeholder={t.auth.passwordPlaceholder}
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            {Platform.OS === 'web' ? (
              <TextInput
                style={styles.honeypot}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                autoComplete="off"
                value={honeypot}
                onChangeText={setHoneypot}
              />
            ) : null}

            <TurnstileWidget
              resetNonce={captchaResetNonce}
              onVerify={setCaptchaToken}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {message ? <Text style={styles.messageText}>{message}</Text> : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={mode === 'signup' ? 'Register with Email' : 'Sign In with Email'}
              style={[
                styles.primaryBtn,
                { backgroundColor: theme.accent },
                busy && styles.disabled,
              ]}
              disabled={busy}
              onPress={handleEmailAuth}
            >
              <Text style={[styles.primaryBtnText, { color: theme.bg }]}>
                {busy ? '...' : mode === 'signup' ? t.auth.createAccount : t.auth.signIn}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Switch between sign up and sign in"
              style={styles.switchBtn}
              onPress={() => {
                setMode((m) => (m === 'signup' ? 'signin' : 'signup'));
                setError(null);
                setMessage(null);
              }}
            >
              <Text style={[styles.switchText, { color: theme.accent }]}>
                {mode === 'signup'
                  ? t.auth.switchToSignIn
                  : t.auth.switchToSignUp}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.subtitle}>
              Cloud sign-in is temporarily unavailable right now. You can continue on this device and your chart will be saved locally.
            </Text>
            {onContinueLocal ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Continue on this device"
                style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
                onPress={onContinueLocal}
              >
                <Text style={[styles.primaryBtnText, { color: theme.isLight ? '#FFFFFF' : theme.bg }]}>{t.auth.continueDevice}</Text>
              </Pressable>
            ) : null}
          </View>
        )}

        <View style={styles.legalRow}>
          <Pressable onPress={() => setLegalTab('privacy')}>
            <Text style={[styles.legalLink, { color: ink.secondary }]}>Privacy Policy</Text>
          </Pressable>
          <Text style={[styles.legalDot, { color: ink.muted }]}>·</Text>
          <Pressable onPress={() => setLegalTab('terms')}>
            <Text style={[styles.legalLink, { color: ink.secondary }]}>Terms</Text>
          </Pressable>
          <Text style={[styles.legalDot, { color: ink.muted }]}>·</Text>
          <Pressable onPress={() => setLegalTab('disclaimer')}>
            <Text style={[styles.legalLink, { color: ink.secondary }]}>13+ & Disclaimer</Text>
          </Pressable>
        </View>
      </ScrollView>
      <LegalModal
        visible={legalTab !== null}
        initialTab={legalTab ?? 'privacy'}
        onClose={() => setLegalTab(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: 'transparent' },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 24,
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
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 25,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 48,
    backgroundColor: COLORS.textPrimary,
    borderRadius: 12,
    paddingVertical: 12,
  },
  googleBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.bg,
  },
  pressed: { opacity: 0.85 },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  input: {
    minHeight: 48,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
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
  primaryBtn: {
    minHeight: 48,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.55 },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.bg,
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  legalLink: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textDecorationLine: 'underline',
  },
  legalDot: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  switchBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchText: {
    fontSize: 13,
    color: COLORS.accent,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 13,
    color: COLORS.error,
    textAlign: 'center',
  },
  messageText: {
    fontSize: 13,
    color: COLORS.success,
    textAlign: 'center',
  },
});
