import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { VedicInsights } from '../api/vedicChartService';
import { COLORS } from '../theme/colors';

interface VedicKundliCardProps {
  insights: VedicInsights;
}

export function VedicKundliCard({ insights }: VedicKundliCardProps) {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Chandra Kundli (Sidereal / Lahiri)</Text>
            <Text style={styles.subtitle}>
              Rashi: {insights.rashi} · {insights.nakshatra} (Pada {insights.pada})
            </Text>
          </View>
          <Text style={styles.badge}>
            {insights.timeKnown ? 'Birth Time' : 'Noon Est.'}
          </Text>
        </View>

        <View style={styles.kundliGrid}>
          {insights.houses.map((house) => {
            const isFirst = house.houseNumber === 1;
            return (
              <View
                key={house.houseNumber}
                style={[styles.houseCell, isFirst && styles.houseCellFirst]}
              >
                <View style={styles.houseTop}>
                  <Text style={styles.houseNum}>H{house.houseNumber}</Text>
                  <Text style={styles.houseSign}>{house.sign.slice(0, 3)}</Text>
                </View>
                <Text style={styles.housePlanets}>
                  {house.planets.length > 0 ? house.planets.join(' ') : '—'}
                </Text>
              </View>
            );
          })}
        </View>
        <Text style={styles.legend}>
          Su: Sun · Mo: Moon · Ma: Mars · Me: Mercury · Ju: Jupiter · Ve: Venus · Sa: Saturn · Ra/Ke: Nodes
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Dosha & Transit Check</Text>
        <View style={styles.doshaList}>
          {insights.doshas.map((d) => (
            <View key={d.name} style={styles.doshaRow}>
              <View style={styles.doshaHeader}>
                <Text style={styles.doshaName}>{d.name}</Text>
                <View
                  style={[
                    styles.statusPill,
                    d.present ? styles.statusPresent : styles.statusClear,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      { color: d.present ? COLORS.accent : COLORS.success },
                    ]}
                  >
                    {d.present ? 'Present' : 'Clear'}
                  </Text>
                </View>
              </View>
              <Text style={styles.doshaSummary}>{d.summary}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Health, Wealth & Obstacles</Text>
        <InsightBlock icon="fitness-outline" title="Health & Vitality" text={insights.health} />
        <InsightBlock icon="cash-outline" title="Wealth & Prosperity" text={insights.wealth} />
        <InsightBlock icon="shield-outline" title="Obstacles & Guidance" text={insights.obstacles} />
      </View>
    </View>
  );
}

function InsightBlock({
  icon,
  title,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
}) {
  return (
    <View style={styles.insightBlock}>
      <View style={styles.insightHeader}>
        <Ionicons name={icon} size={16} color={COLORS.accent} />
        <Text style={styles.insightTitle}>{title}</Text>
      </View>
      <Text style={styles.insightText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  badge: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  kundliGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  houseCell: {
    width: '31.5%',
    flexGrow: 1,
    minHeight: 68,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 8,
    justifyContent: 'space-between',
  },
  houseCellFirst: {
    borderColor: COLORS.accent,
    backgroundColor: 'rgba(245, 196, 81, 0.08)',
  },
  houseTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  houseNum: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.accent,
  },
  houseSign: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  housePlanets: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  legend: {
    fontSize: 11,
    color: COLORS.textMuted,
    lineHeight: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  doshaList: {
    gap: 10,
  },
  doshaRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 4,
  },
  doshaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  doshaName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusPresent: {
    backgroundColor: COLORS.accentSoft,
  },
  statusClear: {
    backgroundColor: 'rgba(90, 209, 154, 0.14)',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  doshaSummary: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  insightBlock: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 4,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  insightTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  insightText: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
});
