import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';
import { getBirthdayStats } from '../utils/date';
import { getDestinyNumber, getLifePathNumber } from '../utils/numerology';
import { ZodiacSignInfo } from '../utils/zodiac';

interface CosmicSnapshotProps {
  name: string;
  dob: string;
  sign: ZodiacSignInfo;
}

export function CosmicSnapshot({ name, dob, sign }: CosmicSnapshotProps) {
  const lifePath = getLifePathNumber(dob);
  const destiny = getDestinyNumber(name);
  const { age, daysUntilBirthday, isBirthdayToday } = getBirthdayStats(dob);

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Your Cosmic Profile</Text>

      <View style={styles.grid}>
        <View style={styles.tile}>
          <Text style={styles.tileLabel}>Element</Text>
          <Text style={styles.tileValue}>{sign.element}</Text>
        </View>
        <View style={styles.tile}>
          <Text style={styles.tileLabel}>Ruling Planet</Text>
          <Text style={styles.tileValue}>{sign.rulingPlanet}</Text>
        </View>
        <View style={styles.tile}>
          <Text style={styles.tileLabel}>Quality</Text>
          <Text style={styles.tileValue}>{sign.quality}</Text>
        </View>
        <View style={styles.tile}>
          <Text style={styles.tileLabel}>Next Birthday</Text>
          <Text style={styles.tileValue}>
            {isBirthdayToday ? 'Today! 🎂' : `${daysUntilBirthday}d (Age ${age + 1})`}
          </Text>
        </View>
      </View>

      <View style={styles.numerologyCard}>
        <View style={styles.numRow}>
          <View style={styles.numCircle}>
            <Text style={styles.numDigit}>{lifePath.number}</Text>
          </View>
          <View style={styles.numContent}>
            <Text style={styles.numTitle}>Life Path · {lifePath.title}</Text>
            <Text style={styles.numDesc}>{lifePath.summary}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.numRow}>
          <View style={styles.numCircle}>
            <Text style={styles.numDigit}>{destiny.number}</Text>
          </View>
          <View style={styles.numContent}>
            <Text style={styles.numTitle}>Name Destiny · {destiny.title}</Text>
            <Text style={styles.numDesc}>{destiny.summary}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 0.3,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  tileLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  tileValue: {
    fontSize: 15,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  numerologyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    gap: 14,
  },
  numRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  numCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numDigit: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.accent,
  },
  numContent: {
    flex: 1,
    gap: 2,
  },
  numTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  numDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
});
