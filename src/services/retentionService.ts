import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabaseClient } from '../lib/supabase';
import { toLocalIsoDate } from '../utils/date';
import { addCosmicTokens } from './subscriptionService';

const STATS_STORAGE_KEY = 'daily_horoscope_user_stats_v1';
const FEEDBACK_STORAGE_PREFIX = 'daily_horoscope_feedback_v1:';

const STREAK_MILESTONES = new Set([3, 5, 7, 10, 15, 20, 30, 50, 75, 100]);

export interface UserStats {
  totalReadingsCount: number;
  aiQuestionsCount: number;
  currentStreak: number;
  longestStreak: number;
  lastCheckInDate: string | null;
}

export interface CheckInRewardResult {
  stats: UserStats;
  tokensEarned: number;
  milestoneBonus: boolean;
}

export type AccuracyVote = 'yes' | 'kinda' | 'nope';

const EMPTY_STATS: UserStats = {
  totalReadingsCount: 0,
  aiQuestionsCount: 0,
  currentStreak: 0,
  longestStreak: 0,
  lastCheckInDate: null,
};

function getYesterdayIso(today: Date = new Date()): string {
  const prev = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  return toLocalIsoDate(prev);
}

export function isStreakMilestone(streak: number): boolean {
  if (STREAK_MILESTONES.has(streak)) return true;
  return streak > 20 && streak % 10 === 0;
}

export async function loadUserStats(userId?: string | null): Promise<UserStats> {
  if (userId) {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('profiles')
        .select(
          'total_readings_count, ai_questions_count, current_streak, longest_streak, last_checkin_date'
        )
        .eq('id', userId)
        .maybeSingle();

      if (data) {
        const cloudStats: UserStats = {
          totalReadingsCount: data.total_readings_count ?? 0,
          aiQuestionsCount: data.ai_questions_count ?? 0,
          currentStreak: data.current_streak ?? 0,
          longestStreak: data.longest_streak ?? 0,
          lastCheckInDate: data.last_checkin_date ?? null,
        };
        await AsyncStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(cloudStats));
        return cloudStats;
      }
    }
  }

  try {
    const raw = await AsyncStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return EMPTY_STATS;
    return { ...EMPTY_STATS, ...(JSON.parse(raw) as Partial<UserStats>) };
  } catch {
    return EMPTY_STATS;
  }
}

async function persistStats(stats: UserStats, userId?: string | null): Promise<void> {
  await AsyncStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  if (userId) {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase
        .from('profiles')
        .update({
          total_readings_count: stats.totalReadingsCount,
          ai_questions_count: stats.aiQuestionsCount,
          current_streak: stats.currentStreak,
          longest_streak: stats.longestStreak,
          last_checkin_date: stats.lastCheckInDate,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);
    }
  }
}

/**
 * Records a daily check-in, updates streak + total count,
 * awards +1 daily Cosmic Token, and +1 bonus token on streak milestones (3, 5, 7, 10, 15, 20...).
 */
export async function recordDailyReadingCheckIn(
  userId?: string | null
): Promise<CheckInRewardResult> {
  const current = await loadUserStats(userId);
  const todayIso = toLocalIsoDate(new Date());

  if (userId) {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('record_daily_checkin');
      if (!error && data && typeof data === 'object') {
        const res = data as {
          ok?: boolean;
          alreadyCheckedIn?: boolean;
          currentStreak?: number;
          longestStreak?: number;
          awarded?: number;
          tokensBalance?: number;
        };
        if (res.ok) {
          const nextStats: UserStats = {
            ...current,
            totalReadingsCount: res.alreadyCheckedIn
              ? current.totalReadingsCount
              : current.totalReadingsCount + 1,
            currentStreak:
              typeof res.currentStreak === 'number'
                ? res.currentStreak
                : current.currentStreak,
            longestStreak:
              typeof res.longestStreak === 'number'
                ? res.longestStreak
                : current.longestStreak,
            lastCheckInDate: todayIso,
          };
          await AsyncStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(nextStats)).catch(
            () => {}
          );
          if (typeof res.tokensBalance === 'number') {
            await AsyncStorage.setItem(
              'daily_horoscope_tokens_balance_v1',
              String(res.tokensBalance)
            ).catch(() => {});
          }
          const tokensEarned = typeof res.awarded === 'number' ? res.awarded : 0;
          return {
            stats: nextStats,
            tokensEarned,
            milestoneBonus: tokensEarned > 1,
          };
        }
      }

      // Signed-in Supabase user while offline or RPC unavailable: update local streak display without minting fake tokens.
      const offlineStreak =
        current.lastCheckInDate === getYesterdayIso() ? current.currentStreak + 1 : 1;
      const offlineStats: UserStats =
        current.lastCheckInDate === todayIso
          ? current
          : {
              ...current,
              totalReadingsCount: current.totalReadingsCount + 1,
              currentStreak: offlineStreak,
              longestStreak: Math.max(current.longestStreak, offlineStreak),
              lastCheckInDate: todayIso,
            };
      await AsyncStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(offlineStats)).catch(() => {});
      return { stats: offlineStats, tokensEarned: 0, milestoneBonus: false };
    }
  }

  const yesterdayIso = getYesterdayIso();

  if (current.lastCheckInDate === todayIso) {
    return { stats: current, tokensEarned: 0, milestoneBonus: false };
  }

  const nextStreak =
    current.lastCheckInDate === yesterdayIso ? current.currentStreak + 1 : 1;
  const nextStats: UserStats = {
    ...current,
    totalReadingsCount: current.totalReadingsCount + 1,
    currentStreak: nextStreak,
    longestStreak: Math.max(current.longestStreak, nextStreak),
    lastCheckInDate: todayIso,
  };

  await persistStats(nextStats, userId);

  if (!userId) {
    return { stats: nextStats, tokensEarned: 0, milestoneBonus: false };
  }

  const milestoneBonus = isStreakMilestone(nextStreak);
  const tokensEarned = 1 + (milestoneBonus ? 1 : 0);
  await addCosmicTokens(tokensEarned, userId);

  return { stats: nextStats, tokensEarned, milestoneBonus };
}

export async function incrementAiQuestionCount(
  userId?: string | null
): Promise<UserStats> {
  const current = await loadUserStats(userId);
  const nextStats: UserStats = {
    ...current,
    aiQuestionsCount: current.aiQuestionsCount + 1,
  };
  await persistStats(nextStats, userId);
  return nextStats;
}

export async function saveReadingFeedback(params: {
  userId?: string | null;
  sign: string;
  period: string;
  accurate: AccuracyVote;
}): Promise<void> {
  const todayIso = toLocalIsoDate(new Date());
  const key = `${FEEDBACK_STORAGE_PREFIX}${params.sign}:${params.period}:${todayIso}`;
  await AsyncStorage.setItem(key, params.accurate);

  if (params.userId) {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.from('reading_feedback').upsert(
        {
          user_id: params.userId,
          sign: params.sign,
          period: params.period,
          reading_date: todayIso,
          accurate: params.accurate,
        },
        { onConflict: 'user_id,sign,period,reading_date' }
      );
    }
  }
}

export async function loadTodayFeedback(
  sign: string,
  period: string
): Promise<AccuracyVote | null> {
  const todayIso = toLocalIsoDate(new Date());
  const key = `${FEEDBACK_STORAGE_PREFIX}${sign}:${period}:${todayIso}`;
  const val = await AsyncStorage.getItem(key);
  if (val === 'yes' || val === 'kinda' || val === 'nope') {
    return val;
  }
  return null;
}
