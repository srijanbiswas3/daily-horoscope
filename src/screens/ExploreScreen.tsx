import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getHoroscopeReading } from '../api/horoscopeService';
import { HoroscopeReading } from '../api/types';
import { HoroscopeCard } from '../components/HoroscopeCard';
import { PremiumGateCard } from '../components/PremiumGateCard';
import { SignBadge } from '../components/SignBadge';
import { ZodiacConstellation } from '../components/ZodiacConstellation';
import { ZodiacGlyph } from '../components/ZodiacGlyph';
import { trackEvent } from '../services/analyticsService';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { getMoonPhase } from '../utils/astronomy';
import { getSignCompatibility } from '../utils/compatibility';
import { ORDERED_ZODIAC_SIGNS, ZodiacSignId, ZodiacSignInfo } from '../utils/zodiac';

interface ExploreScreenProps {
  isPremium?: boolean;
  tokensBalance?: number;
  onSpendToken?: (cost?: number) => Promise<boolean>;
  onOpenUpgrade: () => void;
}

export function ExploreScreen({
  isPremium = false,
  tokensBalance = 0,
  onSpendToken,
  onOpenUpgrade,
}: ExploreScreenProps) {
  const { theme } = useCosmicTheme();
  const [compatPeekUnlocked, setCompatPeekUnlocked] = useState(false);
  const [selectedSign, setSelectedSign] = useState<ZodiacSignInfo | null>(null);
  const [reading, setReading] = useState<HoroscopeReading | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signA, setSignA] = useState<ZodiacSignId>('aries');
  const [signB, setSignB] = useState<ZodiacSignId>('leo');
  const [pickingSlot, setPickingSlot] = useState<'A' | 'B' | null>(null);
  const modalScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const moonPhase = getMoonPhase();
  const compatibility = getSignCompatibility(signA, signB);

  const openSign = useCallback(async (sign: ZodiacSignInfo, forceRefresh = false) => {
    trackEvent('sign_explored', { sign: sign.id });
    setSelectedSign(sign);
    setReading(null);
    setError(null);
    setLoading(true);
    setTimeout(() => modalScrollRef.current?.scrollTo({ y: 0, animated: false }), 0);

    try {
      const data = await getHoroscopeReading(
        { sign: sign.id, period: 'daily', day: 'today' },
        { forceRefresh }
      );
      setReading(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch horoscope.');
    } finally {
      setLoading(false);
    }
  }, []);

  const activeSlotSign = pickingSlot === 'A' ? signA : signB;

  const handleSelectCompatibilitySign = (id: ZodiacSignId) => {
    if (pickingSlot === 'A') {
      setSignA(id);
    } else if (pickingSlot === 'B') {
      setSignB(id);
    }
    setPickingSlot(null);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Explore</Text>
          <Text style={styles.subtitle}>
            Moon phase, sign compatibility, and today’s readings for all 12 signs.
          </Text>
        </View>

        <View style={styles.moonBanner}>
          <Text style={styles.moonEmoji}>{moonPhase.emoji}</Text>
          <View style={styles.moonTextBlock}>
            <Text style={styles.moonTitle}>Lunar Phase: {moonPhase.name}</Text>
            <Text style={styles.moonSubtitle}>
              {moonPhase.illuminationPct}% illuminated tonight
            </Text>
          </View>
        </View>

        {isPremium || compatPeekUnlocked ? (
          <View style={styles.compatCard}>
            <View style={styles.compatHeader}>
              <Text style={styles.compatTitle}>Sign Compatibility</Text>
              <Text
                style={[
                  styles.compatScore,
                  { color: theme.accent, backgroundColor: theme.accentSoft },
                ]}
              >
                {compatibility.score}% Match
              </Text>
            </View>

            <View style={styles.compatPickers}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Choose first sign for compatibility"
                style={[
                  styles.signPickerBtn,
                  pickingSlot === 'A' && {
                    borderColor: theme.accent,
                    backgroundColor: theme.accentSoft,
                  },
                ]}
                onPress={() => setPickingSlot((prev) => (prev === 'A' ? null : 'A'))}
              >
                <ZodiacGlyph signId={signA} size={15} color={theme.accent} />
                <Text style={styles.signPickerText}>
                  {ORDERED_ZODIAC_SIGNS.find((s) => s.id === signA)?.name}
                </Text>
                <Ionicons
                  name={pickingSlot === 'A' ? 'chevron-up' : 'chevron-down'}
                  size={14}
                  color={theme.accent}
                />
              </Pressable>

              <Text style={styles.plusSign}>×</Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Choose second sign for compatibility"
                style={[
                  styles.signPickerBtn,
                  pickingSlot === 'B' && {
                    borderColor: theme.accent,
                    backgroundColor: theme.accentSoft,
                  },
                ]}
                onPress={() => setPickingSlot((prev) => (prev === 'B' ? null : 'B'))}
              >
                <ZodiacGlyph signId={signB} size={15} color={theme.accent} />
                <Text style={styles.signPickerText}>
                  {ORDERED_ZODIAC_SIGNS.find((s) => s.id === signB)?.name}
                </Text>
                <Ionicons
                  name={pickingSlot === 'B' ? 'chevron-up' : 'chevron-down'}
                  size={14}
                  color={theme.accent}
                />
              </Pressable>
            </View>

            {pickingSlot ? (
              <View style={[styles.signDropdownGrid, { borderColor: theme.accentBorder }]}>
                <Text style={[styles.signDropdownTitle, { color: theme.accent }]}>
                  Choose {pickingSlot === 'A' ? 'First' : 'Second'} Sign
                </Text>
                <View style={styles.signDropdownWrap}>
                  {ORDERED_ZODIAC_SIGNS.map((item) => {
                    const selected = item.id === activeSlotSign;
                    return (
                      <Pressable
                        key={item.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Select ${item.name}`}
                        style={[
                          styles.signDropdownChip,
                          selected && {
                            backgroundColor: theme.accent,
                            borderColor: theme.accent,
                          },
                        ]}
                        onPress={() => handleSelectCompatibilitySign(item.id)}
                      >
                        <ZodiacGlyph
                          signId={item.id}
                          size={13}
                          color={selected ? theme.bg : theme.accent}
                        />
                        <Text
                          style={[
                            styles.signDropdownChipText,
                            selected && { color: theme.bg, fontWeight: '800' },
                          ]}
                        >
                          {item.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <Text style={styles.compatHeadline}>{compatibility.headline}</Text>
            <Text style={styles.compatBody}>{compatibility.strengths}</Text>
            <Text style={styles.compatWatch}>Watch out: {compatibility.watchOut}</Text>
          </View>
        ) : (
          <PremiumGateCard
            title="Sign Compatibility"
            description="Compare any two zodiac signs for elemental harmony, strengths, and friction points."
            onUnlockPress={onOpenUpgrade}
            tokenCtaLabel={
              tokensBalance >= 5
                ? 'Peek Sign Compatibility (5 Tokens)'
                : 'Need 5 Tokens to Peek — Get Tokens'
            }
            onTokenUnlockPress={async () => {
              if (!onSpendToken || tokensBalance < 5) {
                onOpenUpgrade();
                return;
              }
              const ok = await onSpendToken(5);
              if (ok) {
                setCompatPeekUnlocked(true);
              } else {
                onOpenUpgrade();
              }
            }}
          />
        )}

        <Text style={styles.sectionHeading}>All 12 Zodiac Signs</Text>
        <View style={styles.grid}>
          {ORDERED_ZODIAC_SIGNS.map((sign) => (
            <Pressable
              key={sign.id}
              accessibilityRole="button"
              accessibilityLabel={`Read today's horoscope for ${sign.name}`}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => openSign(sign)}
            >
              <ZodiacConstellation signId={sign.id} compact />
              <Text style={styles.name}>{sign.name}</Text>
              <Text style={styles.range}>{sign.dateRange}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <Modal
        visible={selectedSign !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedSign(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              {selectedSign ? <SignBadge sign={selectedSign} /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close sign reading"
                onPress={() => setSelectedSign(null)}
                hitSlop={10}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </Pressable>
            </View>

            <ScrollView
              ref={modalScrollRef}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator
            >
              {selectedSign ? (
                <ZodiacConstellation
                  signId={selectedSign.id}
                  signName={selectedSign.name}
                  dateRange={selectedSign.dateRange}
                />
              ) : null}

              {selectedSign ? (
                <Text style={styles.modalMeta}>
                  {selectedSign.dateRange} · {selectedSign.element} · Ruled by{' '}
                  {selectedSign.rulingPlanet}
                </Text>
              ) : null}

              <HoroscopeCard
                reading={reading}
                loading={loading}
                error={error}
                onRetry={() => {
                  if (selectedSign) openSign(selectedSign, true);
                }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
    gap: 16,
  },
  header: {
    gap: 4,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  moonBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
  },
  moonEmoji: {
    fontSize: 28,
  },
  moonTextBlock: {
    flex: 1,
    gap: 2,
  },
  moonTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  moonSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  compatCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  compatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compatTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  compatScore: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  compatPickers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  signPickerBtn: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  signPickerText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  plusSign: {
    fontSize: 16,
    color: COLORS.textMuted,
    fontWeight: '700',
  },
  signDropdownGrid: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  signDropdownTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  signDropdownWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  signDropdownChip: {
    width: '31.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  signDropdownChipText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  compatHeadline: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.accent,
  },
  compatBody: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  compatWatch: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textMuted,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '48%',
    flexGrow: 1,
    minHeight: 112,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cardPressed: {
    opacity: 0.85,
    borderColor: COLORS.accent,
  },
  symbol: {
    fontSize: 28,
    color: COLORS.accent,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  range: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 15, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '85%',
    backgroundColor: COLORS.bg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScrollContent: {
    gap: 14,
    paddingBottom: 8,
  },
  modalMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
});
