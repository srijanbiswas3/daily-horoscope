import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { VedicHouse, VedicInsights } from '../api/vedicChartService';
import { COLORS } from '../theme/colors';
import { EnragingSunFlare, PlanetIcon, PlanetIconId } from './CosmicIcons';
import { PremiumGateCard } from './PremiumGateCard';

interface VedicKundliCardProps {
  insights: VedicInsights;
  isPremium?: boolean;
  onUnlockPress?: () => void;
}

// Center coordinates for each of the 12 North-Indian Kundli houses in a 300x300 viewBox
const HOUSE_COORDS: Record<number, { x: number; y: number }> = {
  1: { x: 150, y: 72 },
  2: { x: 75, y: 34 },
  3: { x: 34, y: 75 },
  4: { x: 75, y: 150 },
  5: { x: 34, y: 225 },
  6: { x: 75, y: 266 },
  7: { x: 150, y: 228 },
  8: { x: 225, y: 266 },
  9: { x: 266, y: 225 },
  10: { x: 225, y: 150 },
  11: { x: 266, y: 75 },
  12: { x: 225, y: 34 },
};

function NorthIndianKundliSvg({ houses }: { houses: VedicHouse[] }) {
  return (
    <View style={styles.svgWrap}>
      <Svg width={276} height={276} viewBox="0 0 300 300">
        <Rect
          x={4}
          y={4}
          width={292}
          height={292}
          rx={12}
          fill="#101633"
          stroke="rgba(245, 196, 81, 0.5)"
          strokeWidth={2}
        />
        <Polygon
          points="150,4 296,150 150,296 4,150"
          fill="rgba(245, 196, 81, 0.04)"
          stroke="rgba(245, 196, 81, 0.45)"
          strokeWidth={1.6}
        />
        <Line x1={4} y1={4} x2={296} y2={296} stroke="rgba(160, 169, 209, 0.35)" strokeWidth={1.2} />
        <Line x1={296} y1={4} x2={4} y2={296} stroke="rgba(160, 169, 209, 0.35)" strokeWidth={1.2} />

        {houses.map((house) => {
          const pos = HOUSE_COORDS[house.houseNumber];
          const planetLine = house.planets.length > 0 ? house.planets.join(' ') : '—';
          return (
            <React.Fragment key={house.houseNumber}>
              <SvgText
                x={pos.x}
                y={pos.y - 8}
                fill="#A0A9D1"
                fontSize={10}
                fontWeight="600"
                textAnchor="middle"
              >
                {`H${house.houseNumber} ${house.sign.slice(0, 3)}`}
              </SvgText>
              <SvgText
                x={pos.x}
                y={pos.y + 8}
                fill={house.planets.length > 0 ? '#F5C451' : '#5E6892'}
                fontSize={11}
                fontWeight="700"
                textAnchor="middle"
              >
                {planetLine}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

export function VedicKundliCard({
  insights,
  isPremium = false,
  onUnlockPress,
}: VedicKundliCardProps) {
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
          <Text style={styles.badge}>{insights.displayTime}</Text>
        </View>

        <NorthIndianKundliSvg houses={insights.houses} />

        <Text style={styles.legend}>
          Su: Sun · Mo: Moon · Ma: Mars · Me: Mercury · Ju: Jupiter · Ve: Venus · Sa: Saturn · Ra/Ke: Nodes
        </Text>
      </View>

      {isPremium ? (
        <>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Dosha & Transit Check</Text>
            <View style={styles.doshaList}>
              {insights.doshas.map((d) => (
                <View key={d.name} style={styles.doshaRow}>
                  <View style={styles.doshaHeader}>
                    <View style={styles.doshaTitleLeft}>
                      {d.present ? <EnragingSunFlare size={20} /> : null}
                      <Text style={styles.doshaName}>{d.name}</Text>
                    </View>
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
            <Text style={styles.sectionTitle}>Life Areas & Vibe Check</Text>
            <InsightBlock planet="venus" title="Love & Connections" text={insights.love} />
            <InsightBlock planet="mercury" title="Career & Focus" text={insights.career} />
            <InsightBlock planet="mars" title="Health & Social Battery" text={insights.health} />
            <InsightBlock planet="jupiter" title="Wealth & Opportunities" text={insights.wealth} />
            <InsightBlock planet="saturn" title="Obstacles & Plot Twists" text={insights.obstacles} />
          </View>
        </>
      ) : (
        <>
          <PremiumGateCard
            title="Dosha & Sade Sati Analysis"
            fomoQuote={
              insights.activeDoshaCount > 0
                ? `${insights.activeDoshaCount}/3 Doshas active in your chart right now — tap to reveal which ones & when they clear!`
                : '0/3 major Doshas active right now — rare green-flag window! Unlock to see your exact timing shifts.'
            }
            description="Check Mangal Dosha, Kaal Sarp Dosha, and active Shani Sade Sati phases from your Sidereal Moon."
            onUnlockPress={onUnlockPress}
          />
          <PremiumGateCard
            title="Love, Career, Health, Wealth & Plot Twists"
            description="Unlock all 5 life-area readings, exact house placements, and when your current blockers shift into a better cycle."
            onUnlockPress={onUnlockPress}
          />
        </>
      )}
    </View>
  );
}

function InsightBlock({
  planet,
  title,
  text,
}: {
  planet: PlanetIconId;
  title: string;
  text: string;
}) {
  return (
    <View style={styles.insightBlock}>
      <View style={styles.insightHeader}>
        <PlanetIcon planet={planet} size={18} />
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
  svgWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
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
  doshaTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
