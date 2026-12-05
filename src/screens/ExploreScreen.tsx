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
import { SignBadge } from '../components/SignBadge';
import { COLORS } from '../theme/colors';
import { ORDERED_ZODIAC_SIGNS, ZodiacSignInfo } from '../utils/zodiac';

export function ExploreScreen() {
  const [selectedSign, setSelectedSign] = useState<ZodiacSignInfo | null>(null);
  const [reading, setReading] = useState<HoroscopeReading | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const modalScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const openSign = useCallback(async (sign: ZodiacSignInfo, forceRefresh = false) => {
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

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>All Zodiac Signs</Text>
          <Text style={styles.subtitle}>
            Tap any sign to read today’s horoscope.
          </Text>
        </View>

        <View style={styles.grid}>
          {ORDERED_ZODIAC_SIGNS.map((sign) => (
            <Pressable
              key={sign.id}
              accessibilityRole="button"
              accessibilityLabel={`Read today's horoscope for ${sign.name}`}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => openSign(sign)}
            >
              <Text style={styles.symbol}>{sign.symbol}</Text>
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
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
    gap: 18,
  },
  header: {
    gap: 4,
  },
  title: {
    fontSize: 23,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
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
