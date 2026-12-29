import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState, useMemo } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, CosmicTheme, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { CosmicBackdrop } from './CosmicBackdrop';

export type LegalTab = 'privacy' | 'terms' | 'disclaimer';

interface LegalModalProps {
  visible: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
}

export function LegalModal({
  visible,
  initialTab = 'privacy',
  onClose,
}: LegalModalProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const styles = useMemo(() => makeStyles(theme, ink), [theme, ink]);
  const [tab, setTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    if (visible) {
      setTab(initialTab);
    }
  }, [visible, initialTab]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      accessibilityLabel="Legal and Privacy Policy"
      onRequestClose={onClose}
    >
      <CosmicBackdrop>
        <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
          <View style={styles.shell}>
            <View style={styles.header}>
              <Text style={[styles.title, { color: ink.primary }]}>Legal & Privacy</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close legal information"
                onPress={onClose}
                style={[
                  styles.closeBtn,
                  ink.isLight && { backgroundColor: ink.chipBg, borderWidth: 1, borderColor: ink.chipBorder },
                ]}
              >
                <Ionicons name="close" size={22} color={ink.primary} />
              </Pressable>
            </View>

            <View style={styles.tabRow}>
              {(
                [
                  { id: 'privacy', label: 'Privacy Policy' },
                  { id: 'terms', label: 'User Agreement' },
                  { id: 'disclaimer', label: 'Disclaimer' },
                ] as const
              ).map((item) => {
                const active = tab === item.id;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => setTab(item.id)}
                    style={[
                      styles.tabPill,
                      ink.isLight && !active && { backgroundColor: ink.chipBg, borderColor: ink.chipBorder },
                      active && { backgroundColor: theme.accent, borderColor: theme.accent },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        !active && { color: ink.secondary },
                        active && { color: ink.btnInk, fontWeight: '700' },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <ScrollView
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
            >
              {tab === 'privacy' ? (
                <View style={styles.section}>
                  <Text style={styles.heading}>Privacy Policy</Text>
                  <Text style={styles.meta}>Effective Date: December 2026</Text>
                  <Text style={styles.body}>
                    AstroDrop ("we", "our") respects your privacy. This policy explains how we collect, use, and protect your information.
                  </Text>
                  <Text style={[styles.subheading, { color: theme.accent }]}>1. Information We Collect</Text>
                  <Text style={styles.body}>
                    • Birth Details: Name, date of birth (13+ required), optional birth time, and optional birth city/coordinates used to calculate your Sun, Moon, Rising, Vedic Kundli, and Numerology readings.{'\n'}
                    • Account Info: Email address or phone number and authentication ID when you sign up via Supabase Auth (Google, Email/Password, or Phone if enabled).{'\n'}
                    • App Activity: Daily check-in streaks, Cosmic Token balance, unlocked insights, reading accuracy votes, referral codes, and Ask the Stars Q&A history (saved so you can revisit past answers).{'\n'}
                    • Product Analytics: Basic pseudonymous retention events (app opens, reading views, feature taps, streaks) logged in Supabase (and optionally PostHog) to improve the app.{'\n'}
                    • Anti-Abuse & Coupon Records: A one-way SHA-256 hash of your normalized email or phone number is retained solely to prevent repeat claiming of one-time signup/referral bonuses and single-use promo coupons after account deletion (plus anonymized paid coupon redemption metadata without plaintext email/phone).
                  </Text>
                  <Text style={[styles.subheading, { color: theme.accent }]}>2. Third-Party Services</Text>
                  <Text style={styles.body}>
                    We do not sell your personal information. Service providers include:{'\n'}
                    • Supabase: Cloud authentication, Edge Functions, and RLS-protected PostgreSQL storage.{'\n'}
                    • Vercel: Web hosting and optional serverless API routes.{'\n'}
                    • AI Providers (Groq / Google Gemini / OpenAI): Processes your Ask the Stars questions and sign context to generate responses.{'\n'}
                    • Payment Providers (Google Play Billing / Apple StoreKit / RevenueCat / Stripe): Payment processing (we never store your full card number).{'\n'}
                    • OpenStreetMap Nominatim / Komoot Photon / MyMemory: Geocodes optional birth city searches and translates fallback reading text.
                  </Text>
                  <Text style={[styles.subheading, { color: theme.accent }]}>3. Age Requirement, Deletion & Contact</Text>
                  <Text style={styles.body}>
                    You must be at least 13 years old (or the minimum digital consent age in your region) to use this app. You can permanently delete your cloud account, profile, and saved Q&A history anytime from Profile → Delete Account, or contact OrbitWorks at orbitworks.co@gmail.com.
                  </Text>
                </View>
              ) : null}

              {tab === 'terms' ? (
                <View style={styles.section}>
                  <Text style={styles.heading}>User Agreement & Terms of Service</Text>
                  <Text style={styles.meta}>Last Updated: December 2026</Text>
                  <Text style={styles.body}>
                    By accessing or using AstroDrop, you agree to these Terms.
                  </Text>
                  <Text style={[styles.subheading, { color: theme.accent }]}>1. Accounts & Cosmic Tokens</Text>
                  <Text style={styles.body}>
                    New signed-up accounts receive 15 Cosmic Tokens and can earn 1 daily check-in token per day. Cosmic Tokens have no cash value, are non-transferable, and are tied to your account.
                  </Text>
                  <Text style={[styles.subheading, { color: theme.accent }]}>2. Subscriptions & Payments</Text>
                  <Text style={styles.body}>
                    Cosmic Plus subscriptions renew automatically unless canceled at least 24 hours before the end of the current billing period via your payment provider (App Store, Google Play, or Stripe billing portal).
                  </Text>
                  <Text style={[styles.subheading, { color: theme.accent }]}>3. Acceptable Use</Text>
                  <Text style={styles.body}>
                    You agree not to abuse API endpoints, bypass server-side token checks, or use automated scraping against the service.
                  </Text>
                </View>
              ) : null}

              {tab === 'disclaimer' ? (
                <View style={styles.section}>
                  <Text style={styles.heading}>Astrology & Entertainment Disclaimer</Text>
                  <Text style={styles.body}>
                    All horoscopes, Vedic/Western natal charts, doshas, numerology/Mulank insights, compatibility scores, and AI-generated Ask the Stars answers are provided strictly for entertainment, self-reflection, and personal wellness inspiration.
                  </Text>
                  <Text style={styles.body}>
                    Nothing in AstroDrop constitutes medical, psychological, financial, investment, or legal advice. Always consult qualified professionals for important life, health, or financial decisions.
                  </Text>
                </View>
              ) : null}
            </ScrollView>
          </View>
        </SafeAreaView>
      </CosmicBackdrop>
    </Modal>
  );
}

function makeStyles(theme: CosmicTheme, ink: ReturnType<typeof getThemeInk>) {
  return StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 20,
    color: ink.primary,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: ink.subtleBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: ink.subtleBorder,
    backgroundColor: ink.subtleBg,
    alignItems: 'center',
  },
  tabText: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: ink.secondary,
  },
  content: {
    paddingBottom: 32,
  },
  section: {
    gap: 10,
    backgroundColor: ink.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: ink.subtleBorder,
  },
  heading: {
    fontFamily: FONTS.display,
    fontSize: 18,
    color: ink.primary,
  },
  meta: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: ink.muted,
  },
  subheading: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
    color: theme.accent,
    marginTop: 6,
  },
  body: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    lineHeight: 20,
    color: ink.secondary,
  },
  });
}
