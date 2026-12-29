import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../context/LanguageContext';
import { trackEvent } from '../services/analyticsService';
import {
  AccuracyVote,
  loadTodayFeedback,
  saveReadingFeedback,
} from '../services/retentionService';
import { getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { CosmicBackdrop } from './CosmicBackdrop';

interface FeedbackModalProps {
  visible: boolean;
  userId?: string | null;
  signId?: string | null;
  onClose: () => void;
}

const VOTE_OPTIONS: readonly { key: AccuracyVote }[] = [
  { key: 'yes' },
  { key: 'kinda' },
  { key: 'nope' },
];

export function FeedbackModal({
  visible,
  userId,
  signId,
  onClose,
}: FeedbackModalProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight ?? 28 : 16
  );
  const bottomInset = Math.max(insets.bottom, 16);

  const [vote, setVote] = useState<AccuracyVote | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setStatusNote(null);
    if (!signId) {
      setVote(null);
      return;
    }
    loadTodayFeedback(signId, 'daily')
      .then(setVote)
      .catch(() => setVote(null));
  }, [visible, signId]);

  const handleVote = async (nextVote: AccuracyVote) => {
    if (!signId) {
      setStatusNote('Add your birth date in You first so we can tie feedback to your sign.');
      return;
    }
    setVote(nextVote);
    setStatusNote('Thanks! Your feedback helps tune daily readings.');
    trackEvent('reading_feedback', { sign: signId, period: 'daily', accurate: nextVote });
    await saveReadingFeedback({
      userId,
      sign: signId,
      period: 'daily',
      accurate: nextVote,
    }).catch(() => {});
  };

  const handleEmailFeedback = async () => {
    const subject = encodeURIComponent('AstroDrop Feedback');
    const url = `mailto:orbitworks.co@gmail.com?subject=${subject}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        setStatusNote('Send feedback anytime to orbitworks.co@gmail.com');
      }
    } catch {
      setStatusNote('Send feedback anytime to orbitworks.co@gmail.com');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" accessibilityLabel="Send feedback" onRequestClose={onClose}>
      <CosmicBackdrop>
        <View style={[styles.root, { paddingTop: topInset, paddingBottom: bottomInset }]}>
          <View style={styles.shell}>
            <View style={styles.topBar}>
              <View style={styles.titleWrap}>
                <Text style={[styles.topTitle, { color: ink.primary }]}>Feedback</Text>
                <Text style={[styles.topSub, { color: ink.muted }]}>
                  Rate today’s reading or share an idea with us.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close feedback"
                onPress={onClose}
                style={[
                  styles.closeBtn,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Ionicons name="close" size={22} color={ink.primary} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.cardTitle, { color: ink.primary }]}>
                  {t.card.feedbackPrompt}
                </Text>
                <Text style={[styles.cardDesc, { color: ink.secondary }]}>
                  Let us know how accurate today’s reading felt for you.
                </Text>
                <View style={styles.voteRow}>
                  {VOTE_OPTIONS.map((opt) => {
                    const active = vote === opt.key;
                    const label =
                      opt.key === 'yes'
                        ? t.card.voteYes
                        : opt.key === 'kinda'
                        ? t.card.voteKinda
                        : t.card.voteNope;
                    return (
                      <Pressable
                        key={opt.key}
                        accessibilityRole="button"
                        accessibilityLabel={`Rate reading as ${label}`}
                        accessibilityState={{ selected: active }}
                        style={[
                          styles.voteBtn,
                          {
                            backgroundColor: active ? theme.accentSoft : theme.surfaceAlt,
                            borderColor: active ? theme.accent : theme.border,
                          },
                        ]}
                        onPress={() => void handleVote(opt.key)}
                      >
                        <Text
                          style={[
                            styles.voteText,
                            { color: active ? theme.accent : ink.secondary },
                            active && { fontWeight: '800' },
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {statusNote ? (
                  <Text style={[styles.statusText, { color: theme.accent }]}>
                    {statusNote}
                  </Text>
                ) : null}
              </View>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.cardTitle, { color: ink.primary }]}>
                  Report a bug or suggest a feature
                </Text>
                <Text style={[styles.cardDesc, { color: ink.secondary }]}>
                  Have an idea, translation fix, or issue to report? Email us directly at{' '}
                  <Text style={{ color: theme.accent, fontWeight: '700' }}>
                    orbitworks.co@gmail.com
                  </Text>
                  .
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Email AstroDrop feedback"
                  style={[styles.emailBtn, { backgroundColor: theme.accent }]}
                  onPress={() => void handleEmailFeedback()}
                >
                  <Ionicons name="mail-outline" size={18} color={ink.btnInk} />
                  <Text style={[styles.emailBtnText, { color: ink.btnInk }]}>
                    Send Email Feedback
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </CosmicBackdrop>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  titleWrap: {
    flex: 1,
    gap: 3,
  },
  topTitle: {
    fontFamily: FONTS.display,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.1,
  },
  topSub: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 18,
  },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 32,
    gap: 14,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  voteRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  voteBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  voteEmoji: {
    fontSize: 18,
  },
  voteText: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusText: {
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 2,
  },
  emailBtn: {
    marginTop: 4,
    minHeight: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  emailBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
});
