import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getHoroscopeReading } from '../api/horoscopeService';
import { HoroscopePeriod, HoroscopeReading } from '../api/types';
import { useAstrologySystem } from '../context/AstrologyContext';
import { useLanguage } from '../context/LanguageContext';
import { trackEvent } from '../services/analyticsService';
import { COLORS, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import {
  getZodiacDateRange,
  ORDERED_ZODIAC_SIGNS,
  ZodiacSignInfo,
} from '../utils/zodiac';
import { HoroscopeCard } from './HoroscopeCard';
import { SignBadge } from './SignBadge';
import { ZodiacConstellation } from './ZodiacConstellation';
import { ZodiacGlyph } from './ZodiacGlyph';

export function AllSignsSection() {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { system } = useAstrologySystem();
  const { language, t } = useLanguage();

  const [selectedSign, setSelectedSign] = useState<ZodiacSignInfo | null>(null);
  const [modalPeriod, setModalPeriod] = useState<HoroscopePeriod>('daily');
  const [reading, setReading] = useState<HoroscopeReading | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const modalScrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const requestSeqRef = useRef(0);

  const openSign = useCallback(
    async (
      sign: ZodiacSignInfo,
      forceRefresh = false,
      period: HoroscopePeriod = 'daily'
    ) => {
      const seq = ++requestSeqRef.current;
      trackEvent('sign_explored', { sign: sign.id, period });
      setSelectedSign(sign);
      setModalPeriod(period);
      setReading(null);
      setError(null);
      setLoading(true);
      setTimeout(() => modalScrollRef.current?.scrollTo({ y: 0, animated: false }), 0);

      try {
        const result = await getHoroscopeReading(
          {
            sign: sign.id,
            period,
            day: period === 'daily' ? 'today' : undefined,
            system,
            language,
          },
          { forceRefresh }
        );
        if (seq !== requestSeqRef.current) return;
        setReading(result);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        const msg = err instanceof Error ? err.message : '';
        const isOffline = /network|timed out|failed to fetch|enotfound|offline/i.test(msg);
        setError(
          isOffline
            ? 'You appear to be offline. Connect to the internet to view this reading.'
            : msg || 'Unable to load horoscope.'
        );
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [system, language]
  );

  const closeModal = () => {
    requestSeqRef.current += 1;
    setSelectedSign(null);
    setReading(null);
    setError(null);
    setLoading(false);
  };

  return (
    <View style={styles.section}>
      <Text style={[styles.heading, { color: ink.primary }]}>
        {t.explore.allSignsTitle}
      </Text>
      <View style={styles.grid}>
        {ORDERED_ZODIAC_SIGNS.map((sign) => (
          <Pressable
            key={sign.id}
            accessibilityRole="button"
            accessibilityLabel={`Read today's horoscope for ${sign.name}`}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: ink.surface, borderColor: ink.border },
              pressed && { opacity: 0.85, borderColor: theme.accent },
            ]}
            onPress={() => void openSign(sign)}
          >
            <ZodiacConstellation signId={sign.id} compact />
            <View style={styles.signNameRow}>
              <ZodiacGlyph signId={sign.id} size={15} color={theme.accent} />
              <Text style={[styles.name, { color: ink.primary }]}>{sign.name}</Text>
            </View>
            <Text style={[styles.range, { color: ink.muted }]}>{getZodiacDateRange(sign.id, system)}</Text>
          </Pressable>
        ))}
      </View>

      <Modal
        visible={selectedSign !== null}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: ink.backdrop }]}>
          <View style={[styles.modalSheet, { backgroundColor: ink.modalBg, borderColor: ink.border }]}>
            <View style={styles.modalHeader}>
              {selectedSign ? <SignBadge sign={selectedSign} /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close sign reading"
                onPress={closeModal}
                hitSlop={10}
                style={[styles.closeBtn, { backgroundColor: ink.surfaceAlt }]}
              >
                <Ionicons name="close" size={22} color={ink.primary} />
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
                  dateRange={getZodiacDateRange(selectedSign.id, system)}
                />
              ) : null}

              {selectedSign ? (
                <Text style={[styles.modalMeta, { color: ink.secondary }]}>
                  {getZodiacDateRange(selectedSign.id, system)} · {selectedSign.element} ·{' '}
                  {language === 'hi'
                    ? 'स्वामी ग्रह '
                    : language === 'bn'
                    ? 'অধিপতি গ্রহ '
                    : language === 'mr'
                    ? 'स्वामी ग्रह '
                    : language === 'ta'
                    ? 'ஆளும் கிரகம் '
                    : language === 'gu'
                    ? 'સ્વામી ગ્રહ '
                    : 'Ruled by '}
                  {selectedSign.rulingPlanet}
                </Text>
              ) : null}

              <View style={styles.modalTimeframeRow}>
                {(
                  [
                    { period: 'daily', label: t.today.daily },
                    { period: 'weekly', label: t.today.weekly },
                    { period: 'monthly', label: t.today.monthly },
                  ] as const
                ).map((item) => {
                  const active = modalPeriod === item.period;
                  return (
                    <Pressable
                      key={item.period}
                      accessibilityRole="button"
                      accessibilityLabel={`Show ${item.label} horoscope`}
                      accessibilityState={{ selected: active }}
                      style={[
                        styles.modalTimeframePill,
                        { backgroundColor: ink.surface, borderColor: ink.border },
                        active && {
                          backgroundColor: theme.accentSoft,
                          borderColor: theme.accent,
                        },
                      ]}
                      onPress={() => {
                        if (selectedSign && item.period !== modalPeriod) {
                          void openSign(selectedSign, false, item.period);
                        }
                      }}
                    >
                      <Text
                        style={[
                          styles.modalTimeframeText,
                          { color: ink.secondary },
                          active && { color: theme.accent, fontWeight: '700' },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <HoroscopeCard
                reading={reading}
                loading={loading}
                error={error}
                onRetry={() => {
                  if (selectedSign) void openSign(selectedSign, true, modalPeriod);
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
  section: {
    gap: 12,
    marginTop: 4,
  },
  heading: {
    fontFamily: FONTS.display,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '48%',
    flexGrow: 1,
    minWidth: 140,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    gap: 6,
  },
  signNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  range: {
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 4, 14, 0.78)',
    alignItems: 'center',
    justifyContent: Platform.OS === 'web' ? 'center' : 'flex-end',
    paddingHorizontal: Platform.OS === 'web' ? 20 : 0,
    paddingVertical: Platform.OS === 'web' ? 24 : 0,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '88%',
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: Platform.OS === 'web' ? 24 : 0,
    borderBottomRightRadius: Platform.OS === 'web' ? 24 : 0,
    borderWidth: Platform.OS === 'web' ? 1 : 0,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    paddingBottom: 28,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScrollContent: {
    gap: 14,
    paddingBottom: 18,
  },
  modalMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  modalTimeframeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modalTimeframePill: {
    flex: 1,
    minHeight: 38,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTimeframeText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});
