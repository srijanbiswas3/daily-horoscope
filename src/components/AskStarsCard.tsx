import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AiHoroscopeInsight, fetchAiHoroscope } from '../api/aiHoroscopeClient';
import { HoroscopePeriod } from '../api/types';
import { useLanguage } from '../context/LanguageContext';
import { getSupabaseClient } from '../lib/supabase';
import { TOKEN_COST_PER_QUESTION } from '../services/subscriptionService';
import { checkAskStarsQuestion } from '../utils/astrologyScope';
import { getCosmicLoadingPun } from '../utils/loadingPuns';
import { animateLayoutTransition } from '../utils/motion';
import { COLORS, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { getDestinyNumber, getLifePathNumber } from '../utils/numerology';
import { ZodiacSignId, ZodiacSignInfo } from '../utils/zodiac';
import { ConstellationLoader } from './ConstellationLoader';
import { CosmicTokenIcon } from './CosmicIcons';
import { LiquidGlassSurface } from './LiquidGlassSurface';
import { ShareQuoteData, ShareQuoteModal } from './ShareQuoteModal';

interface SavedQuestionItem {
  id: string;
  sign: string;
  question: string;
  answer: string;
  pun?: string | null;
  created_at: string;
}

interface AskStarsCardProps {
  name: string;
  dob: string;
  birthTime?: string;
  birthPlace?: string;
  sign: ZodiacSignInfo;
  period: HoroscopePeriod;
  liveHoroscopeText: string;
  userId?: string | null;
  isLoggedIn?: boolean;
  tokensBalance: number;
  onSpendToken: () => Promise<boolean>;
  onOpenBuyTokens: () => void;
  onRequestAuth?: () => void;
  onQuestionAsked: () => void;
}

const SIGN_PROMPT_POOLS: Record<ZodiacSignId, readonly string[]> = {
  aries: [
    'Should I make the first move today?',
    'How do I channel Mars energy without burnout?',
    'Is today good for a bold career pitch?',
    'Should I hold back or speak my mind?',
    'Where is my biggest lucky break today?',
  ],
  taurus: [
    'Is today good for a money or purchase decision?',
    'What’s my Venus love vibe right now?',
    'Should I stick to my routine or switch it up?',
    'Where am I being too stubborn today?',
    'What brings me the most peace tonight?',
  ],
  gemini: [
    'Should I send that risky text today?',
    'Is Mercury helping or messing with my DMs?',
    'Which idea should I focus on first?',
    'What’s my social & dating vibe today?',
    'Any communication red flags to dodge?',
  ],
  cancer: [
    'Should I trust my gut about that person?',
    'How do I protect my social battery today?',
    'Is it time for an honest emotional talk?',
    'What’s my home & comfort focus today?',
    'Any money or impulse-spend warning?',
  ],
  leo: [
    'How do I own my main-character energy today?',
    'Is today lucky for creative or career spotlight?',
    'What’s my romance & attention vibe?',
    'Am I giving too much energy to the wrong person?',
    'What bold move pays off this week?',
  ],
  virgo: [
    'What detail am I overthinking right now?',
    'What’s my smartest career & study move today?',
    'Is today good for organizing my finances?',
    'How do I stop stress-spiraling today?',
    'What’s a green flag to look for in love?',
  ],
  libra: [
    'Should I say yes or protect my boundaries?',
    'What’s my Venus dating & situationship vibe?',
    'Which choice brings the best balance today?',
    'Is a collab or friendship shift coming?',
    'Any money or aesthetic splurge warning?',
  ],
  scorpio: [
    'What hidden truth should I pay attention to?',
    'Should I trust their intentions right now?',
    'Where should I focus my intense drive today?',
    'Is it time to let go of old baggage?',
    'What’s my power move for money or work?',
  ],
  sagittarius: [
    'Is today lucky for a spontaneous adventure?',
    'What’s my Jupiter luck & opportunity window?',
    'Am I avoiding a commitment I need to face?',
    'What’s my career or study growth move?',
    'Should I shoot my shot today?',
  ],
  capricorn: [
    'What’s my highest-ROI career move today?',
    'Am I overworking instead of resting?',
    'Any Saturn delay or obstacle I should plan around?',
    'What’s my long-term money & goal outlook?',
    'How can I let someone in emotionally today?',
  ],
  aquarius: [
    'Which unconventional idea should I test today?',
    'What’s my friend-group & social vibe?',
    'Am I detaching when I should speak up?',
    'What’s my career & creative breakthrough angle?',
    'Should I text back or take space today?',
  ],
  pisces: [
    'Is my intuition picking up a real signal?',
    'How do I recharge my creative & emotional battery?',
    'What’s my dreamy romance vibe right now?',
    'Any boundary I need to set with friends today?',
    'Any money or daydreaming trap to watch?',
  ],
};

interface ThreadTurn {
  question: string;
  answer: string;
  pun?: string | null;
}

const FOLLOW_UP_COPY: Record<
  string,
  {
    badge: string;
    placeholder: string;
    newTopic: string;
    suggestions: readonly string[];
  }
> = {
  en: {
    badge: 'Follow up',
    placeholder: 'Ask a follow-up question...',
    newTopic: 'New question',
    suggestions: [
      'What should I do next?',
      'What should I avoid here?',
      'When is the best timing?',
    ],
  },
  hi: {
    badge: 'आगे पूछें',
    placeholder: 'इसी विषय पर अगला सवाल पूछें...',
    newTopic: 'नया सवाल',
    suggestions: [
      'अब अगला कदम क्या हो?',
      'यहाँ किस बात से बचें?',
      'सबसे सही समय कब है?',
    ],
  },
  bn: {
    badge: 'আরও জিজ্ঞাসা',
    placeholder: 'এই বিষয়ে পরের প্রশ্ন লিখুন...',
    newTopic: 'নতুন প্রশ্ন',
    suggestions: [
      'এখন পরের পদক্ষেপ কী?',
      'কী এড়িয়ে চলা উচিত?',
      'সেরা সময় কখন?',
    ],
  },
  mr: {
    badge: 'पुढे विचारा',
    placeholder: 'याच विषयावर पुढचा प्रश्न विचारा...',
    newTopic: 'नवीन प्रश्न',
    suggestions: [
      'पुढचे पाऊल काय असावे?',
      'इथे काय टाळावे?',
      'योग्य वेळ कधी आहे?',
    ],
  },
  ta: {
    badge: 'தொடர் கேள்வி',
    placeholder: 'இதைத் தொடர்ந்து கேளுங்கள்...',
    newTopic: 'புதிய கேள்வி',
    suggestions: [
      'அடுத்து என்ன செய்யலாம்?',
      'எதைத் தவிர்க்க வேண்டும்?',
      'சிறந்த நேரம் எப்போது?',
    ],
  },
  gu: {
    badge: 'વધુ પૂછો',
    placeholder: 'આ જ વિષય પર આગળનો પ્રશ્ન પૂછો...',
    newTopic: 'નવો પ્રશ્ન',
    suggestions: [
      'હવે આગળનું પગલું શું?',
      'અહીં શું ટાળવું જોઈએ?',
      'શ્રેષ્ઠ સમય ક્યારે છે?',
    ],
  },
};

function pickLaunchPrompts(signId: ZodiacSignId): string[] {
  const pool = [...SIGN_PROMPT_POOLS[signId]];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

export function AskStarsCard({
  name,
  dob,
  birthTime,
  birthPlace,
  sign,
  period,
  liveHoroscopeText,
  userId,
  isLoggedIn = true,
  tokensBalance,
  onSpendToken,
  onOpenBuyTokens,
  onRequestAuth,
  onQuestionAsked,
}: AskStarsCardProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { language, t } = useLanguage();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<AiHoroscopeInsight | null>(null);
  const [activeQuestion, setActiveQuestion] = useState('');
  const [thread, setThread] = useState<ThreadTurn[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedQuestionItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [shareQuote, setShareQuote] = useState<ShareQuoteData | null>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const followUpCopy = FOLLOW_UP_COPY[language] ?? FOLLOW_UP_COPY.en;
  const quickPrompts = useMemo(() => pickLaunchPrompts(sign.id), [sign.id]);

  const loadHistory = useCallback(async () => {
    if (!isLoggedIn || !userId) {
      setHistory([]);
      return;
    }
    const client = getSupabaseClient();
    if (!client) return;
    const { data, error: fetchErr } = await client
      .from('ai_questions')
      .select('id, sign, question, answer, pun, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(6);
    if (!fetchErr && Array.isArray(data)) {
      setHistory(data as SavedQuestionItem[]);
    }
  }, [isLoggedIn, userId]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleDeleteHistoryItem = async (id: string) => {
    const client = getSupabaseClient();
    if (!client) return;
    setHistory((prev) => prev.filter((item) => item.id !== id));
    await client.from('ai_questions').delete().eq('id', id);
  };

  const lifePath = getLifePathNumber(dob);
  const destiny = getDestinyNumber(name);
  const questionsRemaining = Math.floor(
    Math.max(0, tokensBalance) / TOKEN_COST_PER_QUESTION
  );

  const activeAnswerText = reply?.aiConfigured
    ? (reply.answer || reply.vibeCheck || '').trim()
    : '';
  const displayedHistory = useMemo(() => {
    const threadQuestions = new Set(thread.map((tItem) => tItem.question.trim().toLowerCase()));
    if (!activeAnswerText && threadQuestions.size === 0) return history.slice(0, 5);
    const activeQ = activeQuestion.trim().toLowerCase();
    return history
      .filter((item) => {
        const qNorm = item.question.trim().toLowerCase();
        if (threadQuestions.has(qNorm)) return false;
        if (activeAnswerText && item.answer.trim() === activeAnswerText && (!activeQ || qNorm === activeQ)) {
          return false;
        }
        return true;
      })
      .slice(0, 5);
  }, [history, thread, activeAnswerText, activeQuestion]);

  const startNewTopic = () => {
    animateLayoutTransition();
    setThread([]);
    setReply(null);
    setActiveQuestion('');
    setQuestion('');
    setError(null);
  };

  const continueFromHistory = (item: SavedQuestionItem) => {
    animateLayoutTransition();
    setThread([
      {
        question: item.question,
        answer: item.answer,
        pun: item.pun ?? null,
      },
    ]);
    setReply({ aiConfigured: true, answer: item.answer, pun: item.pun ?? undefined });
    setActiveQuestion(item.question);
    setQuestion('');
    setShowHistory(false);
    setError(null);
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const submitQuestion = async (promptText: string, asNewTopic = false) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const scopeCheck = checkAskStarsQuestion(trimmed);
    if (!scopeCheck.allowed) {
      setError(scopeCheck.reason || 'Please ask an astrology-related question.');
      return;
    }

    if (!isLoggedIn && onRequestAuth) {
      setError(null);
      onRequestAuth();
      return;
    }

    if (tokensBalance < TOKEN_COST_PER_QUESTION) {
      setError(null);
      onOpenBuyTokens();
      return;
    }

    const baseThread = asNewTopic ? [] : thread;
    const followUpContext =
      baseThread.length > 0
        ? baseThread.slice(-3).map((turn) => ({
            question: turn.question,
            answer: turn.answer,
          }))
        : undefined;

    setQuestion(trimmed);
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAiHoroscope({
        sign: sign.name,
        language,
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
        followUpContext,
      });
      if (res.aiConfigured) {
        if (typeof res.tokensRemaining !== 'number') {
          const spent = await onSpendToken();
          if (!spent) {
            setError('Insufficient Cosmic Tokens. Please top up to view your answer.');
            onOpenBuyTokens();
            return;
          }
        }
        const answerText = (res.answer || res.vibeCheck || '').trim();
        animateLayoutTransition();
        setThread([
          ...baseThread,
          { question: trimmed, answer: answerText, pun: res.pun ?? null },
        ]);
        setActiveQuestion(trimmed);
        setQuestion('');
        setReply(res);
        onQuestionAsked();
        void loadHistory();
      } else {
        setActiveQuestion('');
        setReply(res);
      }
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : t.askStars.errorReach;
      const lower = msg.toLowerCase();
      if (
        lower.includes('sign in required') ||
        lower.includes('expired session') ||
        lower.includes('user not found')
      ) {
        if (onRequestAuth) {
          setError(null);
          onRequestAuth();
          return;
        }
      }
      if (
        lower.includes('requires 5 cosmic tokens') ||
        lower.includes('insufficient') ||
        lower.includes('not enough tokens')
      ) {
        setError(null);
        onOpenBuyTokens();
        return;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LiquidGlassSurface
      style={[
        styles.card,
        {
          backgroundColor: ink.isGlass
            ? ink.isLight
              ? 'rgba(255,255,255,0.22)'
              : 'rgba(16,18,44,0.34)'
            : ink.surface,
          borderColor: ink.border,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="chatbubbles-outline" size={18} color={theme.accent} />
          <Text style={[styles.title, { color: ink.primary }]}>{t.askStars.title}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            !isLoggedIn && onRequestAuth
              ? 'Sign in to claim 3 free questions (15 Cosmic Tokens)'
              : `${questionsRemaining} ${questionsRemaining === 1 ? 'question' : 'questions'} remaining (${tokensBalance} Cosmic Tokens). Tap to buy more tokens`
          }
          style={[
            styles.tokenPill,
            {
              backgroundColor: theme.accentSoft,
              borderColor: theme.accentBorder,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
            },
          ]}
          onPress={() => {
            if (!isLoggedIn && onRequestAuth) {
              onRequestAuth();
            } else {
              onOpenBuyTokens();
            }
          }}
        >
          <CosmicTokenIcon size={13} color={theme.accent} />
          <Text style={[styles.tokenText, { color: theme.accent }]}>
            {!isLoggedIn && onRequestAuth
              ? 'Sign in · 3 free'
              : questionsRemaining === 0
                ? '0 left · Get more'
                : `${questionsRemaining} Q&A${questionsRemaining === 1 ? '' : 's'} left`}
          </Text>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
        <Text style={[styles.costNote, { color: ink.muted }]}>
          {!isLoggedIn && onRequestAuth
            ? t.askStars.costNote
            : questionsRemaining === 0
              ? `0 left · ${tokensBalance}`
              : `${questionsRemaining} left · ${tokensBalance}`}
        </Text>
        {!isLoggedIn && onRequestAuth ? null : (
          <>
            <CosmicTokenIcon size={12} color={ink.muted} />
            <Text style={[styles.costNote, { color: ink.muted }]}>(5 / Q)</Text>
          </>
        )}
      </View>

      {thread.length === 0 ? (
        <View style={styles.chipsRow}>
          {t.askStars.chips.map((chip) => (
            <Pressable
              key={chip}
              accessibilityRole="button"
              accessibilityLabel={`Ask: ${chip}`}
              style={[styles.chip, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}
              onPress={() => submitQuestion(chip, true)}
            >
              <Text style={[styles.chipText, { color: ink.secondary }]}>{chip}</Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={styles.threadHeaderRow}>
          <View style={[styles.followUpBadge, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
            <Ionicons name="return-down-forward-outline" size={13} color={theme.accent} />
            <Text style={[styles.followUpBadgeText, { color: theme.accent }]}>
              {followUpCopy.badge} · {thread.length}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Start a new question topic"
            style={[styles.newTopicBtn, { borderColor: ink.border, backgroundColor: ink.surfaceAlt }]}
            onPress={startNewTopic}
          >
            <Ionicons name="add-circle-outline" size={14} color={ink.secondary} />
            <Text style={[styles.newTopicText, { color: ink.secondary }]}>
              {followUpCopy.newTopic}
            </Text>
          </Pressable>
        </View>
      )}

      <View style={styles.inputRow}>
        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            {
              backgroundColor: theme.fieldBg,
              borderColor: ink.border,
              color: ink.primary,
            },
          ]}
          accessibilityLabel={
            thread.length > 0 ? 'Ask a follow-up question' : 'Ask a question about your day'
          }
          placeholder={thread.length > 0 ? followUpCopy.placeholder : t.askStars.placeholder}
          placeholderTextColor={ink.muted}
          maxLength={280}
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
            <ConstellationLoader size="small" color={ink.btnInk} />
          ) : (
            <Ionicons name="send" size={16} color={ink.btnInk} />
          )}
        </Pressable>
      </View>

      {loading ? (
        <Text style={[styles.loadingPunText, { color: ink.secondary }]}>{getCosmicLoadingPun(2)}</Text>
      ) : null}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {reply && !reply.aiConfigured ? (
        <View style={[styles.replyBox, { backgroundColor: ink.surfaceAlt }]}>
          <Text style={[styles.replyMuted, { color: ink.secondary }]}>
            Cosmic Q&A is currently unavailable. Check back shortly.
          </Text>
        </View>
      ) : null}

      {thread.length > 0 ? (
        <View style={styles.threadList}>
          {thread.map((turn, idx) => (
            <View
              key={`${turn.question}-${idx}`}
              style={[
                styles.replyBox,
                { backgroundColor: ink.surfaceAlt },
              ]}
            >
              <Text style={[styles.threadQuestionLabel, { color: theme.accent }]}>
                {idx === 0 ? 'Q' : `Follow-up ${idx}`}: {turn.question}
              </Text>
              <Text style={[styles.replyText, { color: ink.primary }]}>{turn.answer}</Text>
              {turn.pun ? (
                <Text style={[styles.punText, { color: theme.accent }]}>✨ {turn.pun}</Text>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share this quote as a social card"
                style={[
                  styles.shareQuoteBtn,
                  {
                    borderColor: theme.accentBorder,
                    backgroundColor: theme.accentSoft,
                  },
                ]}
                onPress={() =>
                  setShareQuote({
                    question: turn.question,
                    answer: turn.answer,
                    pun: turn.pun ?? null,
                    signId: sign.id,
                    signName: sign.name,
                    signSymbol: sign.symbol,
                    userName: name,
                  })
                }
              >
                <Ionicons name="share-social-outline" size={16} color={theme.accent} />
              </Pressable>
            </View>
          ))}

          <View style={styles.chipsRow}>
            {followUpCopy.suggestions.map((chip) => (
              <Pressable
                key={chip}
                accessibilityRole="button"
                accessibilityLabel={`Follow up: ${chip}`}
                style={[
                  styles.chip,
                  {
                    backgroundColor: theme.accentSoft,
                    borderColor: theme.accentBorder,
                  },
                ]}
                disabled={loading}
                onPress={() => submitQuestion(chip)}
              >
                <Text style={[styles.chipText, { color: theme.accent, fontWeight: '600' }]}>
                  {chip}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {isLoggedIn && displayedHistory.length > 0 ? (
        <View style={[styles.historyBlock, { borderTopColor: ink.border }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle recent Ask the Stars answers"
            style={styles.historyToggle}
            onPress={() => setShowHistory((prev) => !prev)}
          >
            <Text style={[styles.historyToggleText, { color: ink.secondary }]}>
              Recent Answers ({displayedHistory.length})
            </Text>
            <Ionicons
              name={showHistory ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={ink.secondary}
            />
          </Pressable>
          {showHistory
            ? displayedHistory.map((item) => (
              <View key={item.id} style={[styles.historyItem, { backgroundColor: ink.surfaceAlt }]}>
                <View style={styles.historyItemHeader}>
                  <Text style={[styles.historyQuestion, { color: theme.accent }]} numberOfLines={2}>
                    {item.question}
                  </Text>
                  <View style={styles.historyActions}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Follow up on this saved answer"
                      onPress={() => continueFromHistory(item)}
                      hitSlop={8}
                    >
                      <Ionicons name="return-down-forward-outline" size={15} color={theme.accent} />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Share saved answer as a card"
                      onPress={() =>
                        setShareQuote({
                          question: item.question,
                          answer: item.answer,
                          pun: item.pun ?? null,
                          signId: sign.id,
                          signName: sign.name,
                          signSymbol: sign.symbol,
                          userName: name,
                          dateLabel: new Date(item.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          }),
                        })
                      }
                      hitSlop={8}
                    >
                      <Ionicons name="share-social-outline" size={14} color={theme.accent} />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Delete saved answer"
                      onPress={() => void handleDeleteHistoryItem(item.id)}
                      hitSlop={8}
                    >
                      <Ionicons name="trash-outline" size={14} color={ink.muted} />
                    </Pressable>
                  </View>
                </View>
                <Text style={[styles.historyAnswer, { color: ink.primary }]}>{item.answer}</Text>
                {item.pun ? <Text style={[styles.punText, { color: theme.accent }]}>✨ {item.pun}</Text> : null}
              </View>
            ))
            : null}
        </View>
      ) : null}

      <ShareQuoteModal
        visible={Boolean(shareQuote)}
        quote={shareQuote}
        onClose={() => setShareQuote(null)}
      />
    </LiquidGlassSurface>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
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
  threadHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  followUpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  followUpBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  newTopicBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  newTopicText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  threadList: {
    gap: 10,
  },
  threadQuestionLabel: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 17,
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
  shareQuoteBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    marginTop: 4,
  },
  shareQuoteText: {
    fontSize: 12,
    fontWeight: '700',
  },
  historyActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  replyMuted: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  loadingPunText: {
    fontSize: 12,
    fontStyle: 'italic',
    color: COLORS.textSecondary,
  },
  historyBlock: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 8,
  },
  historyToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  historyToggleText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  historyItem: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  historyItemHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  historyQuestion: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.accent,
  },
  historyAnswer: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textPrimary,
  },
});
