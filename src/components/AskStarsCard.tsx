import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AiHoroscopeInsight, fetchAiHoroscope } from '../api/aiHoroscopeClient';
import { HoroscopePeriod } from '../api/types';
import { TOKEN_COST_PER_QUESTION } from '../services/subscriptionService';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { getDestinyNumber, getLifePathNumber } from '../utils/numerology';
import { ZodiacSignInfo } from '../utils/zodiac';

interface AskStarsCardProps {
  name: string;
  dob: string;
  birthTime?: string;
  birthPlace?: string;
  sign: ZodiacSignInfo;
  period: HoroscopePeriod;
  liveHoroscopeText: string;
  tokensBalance: number;
  onSpendToken: () => Promise<boolean>;
  onOpenBuyTokens: () => void;
  onQuestionAsked: () => void;
}

const QUICK_PROMPTS = [
  'Should I send that text today?',
  'What’s my career vibe?',
  'Any money warning?',
] as const;

export function AskStarsCard({
  name,
  dob,
  birthTime,
  birthPlace,
  sign,
  period,
  liveHoroscopeText,
  tokensBalance,
  onSpendToken,
  onOpenBuyTokens,
  onQuestionAsked,
}: AskStarsCardProps) {
  const { theme } = useCosmicTheme();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<AiHoroscopeInsight | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lifePath = getLifePathNumber(dob);
  const destiny = getDestinyNumber(name);

  const submitQuestion = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    if (tokensBalance < TOKEN_COST_PER_QUESTION) {
      onOpenBuyTokens();
      return;
    }

    setQuestion(trimmed);
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAiHoroscope({
        sign: sign.name,
        element: sign.element,
        rulingPlanet: sign.rulingPlanet,
        quality: sign.quality,
        period,
        name,
        bday: dob,
        time: birthTime,
        birthPlace,
        lifePath: lifePath.number,
        destinyNumber: destiny.number,
        liveHoroscopeText,
        question: trimmed,
      });
      setReply(res);
      if (res.aiConfigured) {
        await onSpendToken();
        onQuestionAsked();
      }
    } catch {
      setError('Couldn’t reach the cosmic Q&A right now. Try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="chatbubbles-outline" size={18} color={COLORS.accent} />
          <Text style={styles.title}>Ask the Stars</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Cosmic tokens balance: ${tokensBalance}. Tap to buy more tokens`}
          style={[
            styles.tokenPill,
            { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
          ]}
          onPress={onOpenBuyTokens}
        >
          <Text style={[styles.tokenText, { color: theme.accent }]}>
            🪙 {tokensBalance} tokens
          </Text>
        </Pressable>
      </View>

      <Text style={styles.costNote}>
        Each question uses {TOKEN_COST_PER_QUESTION} Cosmic Tokens.
      </Text>

      <View style={styles.chipsRow}>
        {QUICK_PROMPTS.map((chip) => (
          <Pressable
            key={chip}
            accessibilityRole="button"
            accessibilityLabel={`Ask: ${chip}`}
            style={styles.chip}
            onPress={() => submitQuestion(chip)}
          >
            <Text style={styles.chipText}>{chip}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          accessibilityLabel="Ask a question about your day"
          placeholder="Ask anything (love, work, decisions)..."
          placeholderTextColor={COLORS.textMuted}
          value={question}
          onChangeText={setQuestion}
          returnKeyType="send"
          onSubmitEditing={() => submitQuestion(question)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send question"
          style={[
            styles.sendBtn,
            { backgroundColor: theme.accent },
            (!question.trim() || loading) && styles.sendDisabled,
          ]}
          disabled={!question.trim() || loading}
          onPress={() => submitQuestion(question)}
        >
          {loading ? (
            <ActivityIndicator size="small" color={theme.bg} />
          ) : (
            <Ionicons name="send" size={16} color={theme.bg} />
          )}
        </Pressable>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {reply && !reply.aiConfigured ? (
        <View style={styles.replyBox}>
          <Text style={styles.replyMuted}>
            Cosmic Q&A is currently unavailable. Check back shortly.
          </Text>
        </View>
      ) : null}

      {reply && reply.aiConfigured && (reply.answer || reply.vibeCheck) ? (
        <View style={styles.replyBox}>
          <Text style={styles.replyText}>{reply.answer || reply.vibeCheck}</Text>
          {reply.pun ? <Text style={styles.punText}>✨ {reply.pun}</Text> : null}
          {reply.receipts ? (
            <Text style={styles.receiptText}>Receipts: {reply.receipts}</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tokenPill: {
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.35)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tokenText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accent,
  },
  costNote: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  title: {
    fontFamily: FONTS.bodyBold,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 44,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.45,
  },
  errorText: {
    fontSize: 13,
    color: COLORS.error,
  },
  replyBox: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  replyText: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textPrimary,
  },
  punText: {
    fontSize: 13,
    color: COLORS.accent,
    fontWeight: '600',
  },
  receiptText: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  replyMuted: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
});
