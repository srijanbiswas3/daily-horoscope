import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PersonalizedChartData } from '../api/natalChartService';
import { useAstrologySystem } from '../context/AstrologyContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS, getThemeInk } from '../theme/colors';
import { useCosmicTheme } from '../theme/ThemeContext';
import { getAstrologyLabels } from '../utils/astrologyI18n';
import { getBirthdayStats } from '../utils/date';
import { getDestinyNumber, getLifePathNumber, getMulankNumber } from '../utils/numerology';
import { ZodiacSignInfo } from '../utils/zodiac';
import { ElementIcon, PlanetIcon, PlanetIconId } from './CosmicIcons';
import { PremiumGateCard } from './PremiumGateCard';

interface CosmicSnapshotProps {
  name: string;
  dob: string;
  sign: ZodiacSignInfo;
  chartData?: PersonalizedChartData | null;
  isPremium?: boolean;
  onUnlockPress?: () => void;
}

export function CosmicSnapshot({
  name,
  dob,
  sign,
  chartData,
  isPremium = false,
  onUnlockPress,
}: CosmicSnapshotProps) {
  const { system } = useAstrologySystem();
  const { language } = useLanguage();
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const labels = getAstrologyLabels(language);
  const s = labels.snapshot;
  const mulank = getMulankNumber(dob);
  const lifePath = getLifePathNumber(dob);
  const destiny = getDestinyNumber(name);
  const { age, daysUntilBirthday, isBirthdayToday } = getBirthdayStats(dob);

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: ink.secondary }]}>{s.sectionTitle}</Text>

      {chartData ? (
        isPremium ? (
          <View style={[styles.chartCard, { backgroundColor: ink.surface, borderColor: ink.border }]}>
            <View style={styles.chartHeader}>
              <Text style={[styles.chartTitle, { color: ink.primary }]}>{s.chartTitle}</Text>
              <Text style={[styles.chartTag, { color: theme.accent, backgroundColor: theme.accentSoft }]}>{chartData.displayTime}</Text>
            </View>

            <View style={styles.planetsRow}>
              <PlanetChip planet="sun" label={labels.planets.Su} sign={chartData.natal.sun.sign} deg={chartData.natal.sun.degrees_in_sign} />
              <PlanetChip planet="moon" label={labels.planets.Mo} sign={chartData.natal.moon.sign} deg={chartData.natal.moon.degrees_in_sign} />
              <PlanetChip planet="mercury" label={labels.planets.Me} sign={chartData.natal.mercury.sign} deg={chartData.natal.mercury.degrees_in_sign} />
              <PlanetChip planet="venus" label={labels.planets.Ve} sign={chartData.natal.venus.sign} deg={chartData.natal.venus.degrees_in_sign} />
              <PlanetChip planet="mars" label={labels.planets.Ma} sign={chartData.natal.mars.sign} deg={chartData.natal.mars.degrees_in_sign} />
            </View>

            {chartData.activeTransits.length > 0 ? (
              <View style={[styles.transitsBlock, { borderTopColor: ink.border }]}>
                <Text style={[styles.transitsHeading, { color: theme.accent }]}>{s.activeTransits}</Text>
                {chartData.activeTransits.map((t, idx) => (
                  <Text key={`${t.transitPlanet}-${t.natalPlanet}-${idx}`} style={[styles.transitItem, { color: ink.secondary }]}>
                    • {t.summary} ({t.orb}° orb)
                  </Text>
                ))}
              </View>
            ) : null}

            {chartData.todaySky.retrogrades.length > 0 ? (
              <Text style={[styles.retroText, { color: ink.muted }]}>
                {s.skyToday}: {s.moonIn} {chartData.todaySky.moon.sign} · {s.retrograde}:{' '}
                {chartData.todaySky.retrogrades.join(', ')}
              </Text>
            ) : null}
          </View>
        ) : (
          <PremiumGateCard
            title={s.gateTitle}
            description={s.gateDesc}
            onUnlockPress={onUnlockPress}
          />
        )
      ) : null}

      <View style={styles.grid}>
        <View style={[styles.tile, { backgroundColor: ink.surface, borderWidth: 1, borderColor: ink.border }]}>
          <Text style={[styles.tileLabel, { color: ink.muted }]}>{s.element}</Text>
          <View style={styles.tileValueRow}>
            <ElementIcon element={sign.element} size={18} />
            <Text style={[styles.tileValue, { color: ink.primary }]}>{sign.element}</Text>
          </View>
        </View>
        <View style={[styles.tile, { backgroundColor: ink.surface, borderWidth: 1, borderColor: ink.border }]}>
          <Text style={[styles.tileLabel, { color: ink.muted }]}>{s.rulingPlanet}</Text>
          <Text style={[styles.tileValue, { color: ink.primary }]}>{sign.rulingPlanet}</Text>
        </View>
        <View style={[styles.tile, { backgroundColor: ink.surface, borderWidth: 1, borderColor: ink.border }]}>
          <Text style={[styles.tileLabel, { color: ink.muted }]}>{s.quality}</Text>
          <Text style={[styles.tileValue, { color: ink.primary }]}>{sign.quality}</Text>
        </View>
        <View style={[styles.tile, { backgroundColor: ink.surface, borderWidth: 1, borderColor: ink.border }]}>
          <Text style={[styles.tileLabel, { color: ink.muted }]}>{s.nextBirthday}</Text>
          <Text style={[styles.tileValue, { color: ink.primary }]}>
            {isBirthdayToday ? s.todayBirthday : `${daysUntilBirthday}d (${age + 1})`}
          </Text>
        </View>
      </View>

      <View style={[styles.numerologyCard, { backgroundColor: ink.surface, borderColor: ink.border }]}>
        <View style={styles.numRow}>
          <View style={[styles.numCircle, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
            <Text style={[styles.numDigit, { color: theme.accent }]}>{mulank.number}</Text>
          </View>
          <View style={styles.numContent}>
            <Text style={[styles.numTitle, { color: ink.primary }]}>
              {system === 'western'
                ? `${s.birthNumber} · ${mulank.title}`
                : `${s.mulank} · ${mulank.planet}`}
            </Text>
            <Text style={[styles.numDesc, { color: ink.secondary }]}>
              {mulank.title}: {mulank.summary}
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: ink.border }]} />

        <View style={styles.numRow}>
          <View style={[styles.numCircle, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
            <Text style={[styles.numDigit, { color: theme.accent }]}>{lifePath.number}</Text>
          </View>
          <View style={styles.numContent}>
            <Text style={[styles.numTitle, { color: ink.primary }]}>{s.lifePath} · {lifePath.title}</Text>
            <Text style={[styles.numDesc, { color: ink.secondary }]}>{lifePath.summary}</Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: ink.border }]} />

        <View style={styles.numRow}>
          <View style={[styles.numCircle, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
            <Text style={[styles.numDigit, { color: theme.accent }]}>{destiny.number}</Text>
          </View>
          <View style={styles.numContent}>
            <Text style={[styles.numTitle, { color: ink.primary }]}>{s.nameDestiny} · {destiny.title}</Text>
            <Text style={[styles.numDesc, { color: ink.secondary }]}>{destiny.summary}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function PlanetChip({
  planet,
  label,
  sign,
  deg,
}: {
  planet: PlanetIconId;
  label: string;
  sign: string;
  deg: number;
}) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  return (
    <View style={[styles.planetChip, { backgroundColor: ink.subtleBg }]}>
      <PlanetIcon planet={planet} size={22} />
      <View>
        <Text style={[styles.planetLabel, { color: ink.muted }]}>{label}</Text>
        <Text style={[styles.planetValue, { color: ink.primary }]}>
          {sign} {deg.toFixed(0)}°
        </Text>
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
  chartCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  chartTag: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  planetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  planetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  planetLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  planetValue: {
    fontSize: 13,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  transitsBlock: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 5,
  },
  transitsHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accent,
  },
  transitItem: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  retroText: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 18,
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
    borderRadius: 16,
    padding: 16,
    gap: 5,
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
  tileValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
