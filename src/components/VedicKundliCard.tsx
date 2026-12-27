import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { VedicHouse, VedicInsights } from '../api/vedicChartService';
import { useAstrologySystem } from '../context/AstrologyContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS, getThemeInk } from '../theme/colors';
import { useCosmicTheme } from '../theme/ThemeContext';
import { getAstrologyLabels } from '../utils/astrologyI18n';
import { VARGA_CHARTS, VargaChartId } from '../utils/divisionalCharts';
import { animateLayoutTransition } from '../utils/motion';
import { previewSentences } from '../utils/readingFormat';
import { getYogaSectionLabels } from '../utils/vedicYogas';
import { EnragingSunFlare, PlanetIcon, PlanetIconId } from './CosmicIcons';

interface VedicKundliCardProps {
  insights: VedicInsights;
  isPremium?: boolean;
  missingPlace?: boolean;
  doshaPeekUnlocked?: boolean;
  tokensBalance?: number;
  onPeekDoshaWithTokens?: () => void;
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

const GRAHA_LEGEND = [
  { code: 'Su', label: 'Sun' },
  { code: 'Mo', label: 'Moon' },
  { code: 'Ma', label: 'Mars' },
  { code: 'Me', label: 'Mercury' },
  { code: 'Ju', label: 'Jupiter' },
  { code: 'Ve', label: 'Venus' },
  { code: 'Sa', label: 'Saturn' },
  { code: 'Ra', label: 'Rahu' },
  { code: 'Ke', label: 'Ketu' },
] as const;

function GrahaGlyph({
  rawCode,
  x,
  y,
  isLight = false,
}: {
  rawCode: string;
  x: number;
  y: number;
  isLight?: boolean;
}) {
  const isRetro = rawCode.endsWith('(R)');
  const code = rawCode.replace('(R)', '');
  const sunC = isLight ? '#D97706' : '#FCD34D';
  const moonC = isLight ? '#0284C7' : '#BAE6FD';
  const marsC = isLight ? '#E11D48' : '#FB7185';
  const mercC = isLight ? '#059669' : '#6EE7B7';
  const jupC = isLight ? '#B45309' : '#F59E0B';
  const venC = isLight ? '#DB2777' : '#F472B6';
  const satC = isLight ? '#6D28D9' : '#C4B5FD';
  const satRingC = isLight ? '#4C1D95' : '#EDE9FE';
  const rahuC = isLight ? '#5B21B6' : '#A78BFA';
  const ketuC = isLight ? '#0369A1' : '#38BDF8';
  const ascC = isLight ? '#B45309' : '#F5C451';
  const retroC = isLight ? '#BE123C' : '#FCA5A5';

  return (
    <G transform={`translate(${x}, ${y})`}>
      {code === 'Su' && (
        <>
          <Circle cx={0} cy={0} r={3.1} fill={sunC} />
          <Line x1={0} y1={-5.8} x2={0} y2={-4.1} stroke={sunC} strokeWidth={1.2} strokeLinecap="round" />
          <Line x1={0} y1={4.1} x2={0} y2={5.8} stroke={sunC} strokeWidth={1.2} strokeLinecap="round" />
          <Line x1={-5.8} y1={0} x2={-4.1} y2={0} stroke={sunC} strokeWidth={1.2} strokeLinecap="round" />
          <Line x1={4.1} y1={0} x2={5.8} y2={0} stroke={sunC} strokeWidth={1.2} strokeLinecap="round" />
          <Line x1={-4.1} y1={-4.1} x2={-2.9} y2={-2.9} stroke={sunC} strokeWidth={1.1} strokeLinecap="round" />
          <Line x1={2.9} y1={2.9} x2={4.1} y2={4.1} stroke={sunC} strokeWidth={1.1} strokeLinecap="round" />
          <Line x1={4.1} y1={-4.1} x2={2.9} y2={-2.9} stroke={sunC} strokeWidth={1.1} strokeLinecap="round" />
          <Line x1={-2.9} y1={2.9} x2={-4.1} y2={4.1} stroke={sunC} strokeWidth={1.1} strokeLinecap="round" />
        </>
      )}

      {code === 'Mo' && (
        <Path
          d="M2.5 -4.4 A4.6 4.6 0 1 0 2.5 4.4 A3.5 3.5 0 1 1 2.5 -4.4 Z"
          fill={moonC}
        />
      )}

      {code === 'Ma' && (
        <>
          <Circle cx={-1.1} cy={1.2} r={3.1} stroke={marsC} strokeWidth={1.4} fill="none" />
          <Line x1={1.1} y1={-1.0} x2={4.6} y2={-4.5} stroke={marsC} strokeWidth={1.4} strokeLinecap="round" />
          <Path d="M2.0 -4.5 H4.6 V-1.9" stroke={marsC} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      )}

      {code === 'Me' && (
        <>
          <Circle cx={0} cy={0.3} r={2.7} stroke={mercC} strokeWidth={1.35} fill="none" />
          <Path d="M-2.2 -3.7 C-1.4 -2.2 1.4 -2.2 2.2 -3.7" stroke={mercC} strokeWidth={1.3} strokeLinecap="round" fill="none" />
          <Line x1={0} y1={3.0} x2={0} y2={5.6} stroke={mercC} strokeWidth={1.3} strokeLinecap="round" />
          <Line x1={-1.7} y1={4.4} x2={1.7} y2={4.4} stroke={mercC} strokeWidth={1.3} strokeLinecap="round" />
        </>
      )}

      {code === 'Ju' && (
        <Path
          d="M-3.5 -3.6 C-1.8 -5.0 0.6 -4.0 0.4 -2.0 C0.2 -0.2 -2.2 0.8 -3.5 1.8 H4.2 M2.4 -4.5 V4.8"
          stroke={jupC}
          strokeWidth={1.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}

      {code === 'Ve' && (
        <>
          <Circle cx={0} cy={-1.2} r={3.0} stroke={venC} strokeWidth={1.4} fill="none" />
          <Line x1={0} y1={1.8} x2={0} y2={5.2} stroke={venC} strokeWidth={1.4} strokeLinecap="round" />
          <Line x1={-2.0} y1={3.6} x2={2.0} y2={3.6} stroke={venC} strokeWidth={1.4} strokeLinecap="round" />
        </>
      )}

      {code === 'Sa' && (
        <>
          <Circle cx={0} cy={0} r={2.8} fill={satC} />
          <Ellipse
            cx={0}
            cy={0}
            rx={6.0}
            ry={1.9}
            transform="rotate(-24)"
            stroke={satRingC}
            strokeWidth={1.15}
            fill="none"
          />
        </>
      )}

      {code === 'Ra' && (
        <>
          <Path d="M-2.8 2.4 C-3.6 -3.8 3.6 -3.8 2.8 2.4" stroke={rahuC} strokeWidth={1.4} strokeLinecap="round" fill="none" />
          <Circle cx={-2.8} cy={3.4} r={1.2} fill={rahuC} />
          <Circle cx={2.8} cy={3.4} r={1.2} fill={rahuC} />
        </>
      )}

      {code === 'Ke' && (
        <>
          <Path d="M-2.8 -2.4 C-3.6 3.8 3.6 3.8 2.8 -2.4" stroke={ketuC} strokeWidth={1.4} strokeLinecap="round" fill="none" />
          <Circle cx={-2.8} cy={-3.4} r={1.2} fill={ketuC} />
          <Circle cx={2.8} cy={-3.4} r={1.2} fill={ketuC} />
        </>
      )}

      {code === 'Lg' && (
        <SvgText x={0} y={2.5} fill={ascC} fontSize={7.5} fontWeight="800" textAnchor="middle">
          Asc
        </SvgText>
      )}

      {isRetro ? (
        <SvgText x={5.4} y={-2.8} fill={retroC} fontSize={6.5} fontWeight="800">
          R
        </SvgText>
      ) : null}
    </G>
  );
}

function NorthIndianKundliSvg({
  houses,
  showSymbols,
  accentColor,
  isLight,
}: {
  houses: VedicHouse[];
  showSymbols: boolean;
  accentColor: string;
  isLight: boolean;
}) {
  const chartBg = isLight ? '#FFFDF9' : '#101633';
  const diamondFill = isLight ? 'rgba(180, 83, 9, 0.04)' : 'rgba(245, 196, 81, 0.04)';
  const gridStroke = isLight ? 'rgba(67, 56, 96, 0.28)' : 'rgba(160, 169, 209, 0.35)';
  const houseLabelFill = isLight ? '#655A82' : '#8F98C4';
  const signLabelFill = isLight ? '#1E1633' : '#E2E8F8';
  const emptyFill = isLight ? '#9CA3AF' : '#5E6892';

  return (
    <View style={styles.svgWrap}>
      <Svg width={276} height={276} viewBox="0 0 300 300">
        <Rect
          x={4}
          y={4}
          width={292}
          height={292}
          rx={12}
          fill={chartBg}
          stroke={accentColor}
          strokeOpacity={0.55}
          strokeWidth={2}
        />
        <Polygon
          points="150,4 296,150 150,296 4,150"
          fill={diamondFill}
          stroke={accentColor}
          strokeOpacity={0.48}
          strokeWidth={1.6}
        />
        <Line x1={4} y1={4} x2={296} y2={296} stroke={gridStroke} strokeWidth={1.2} />
        <Line x1={296} y1={4} x2={4} y2={296} stroke={gridStroke} strokeWidth={1.2} />

        {houses.map((house) => {
          const pos = HOUSE_COORDS[house.houseNumber];
          const planetLine = house.planets.length > 0 ? house.planets.join(' ') : '—';
          const rashiPrefix =
            typeof house.rashiNumber === 'number' ? `${house.rashiNumber} ` : '';
          return (
            <React.Fragment key={house.houseNumber}>
              <SvgText
                x={pos.x}
                y={pos.y - 16}
                fill={houseLabelFill}
                fontSize={7.5}
                fontWeight="600"
                textAnchor="middle"
              >
                {`H${house.houseNumber}`}
              </SvgText>
              <SvgText
                x={pos.x}
                y={pos.y - 6}
                fill={signLabelFill}
                fontSize={9.5}
                fontWeight="700"
                textAnchor="middle"
              >
                {`${rashiPrefix}${house.sign.slice(0, 3)}`}
              </SvgText>
              {showSymbols && house.planets.length > 0 ? (
                house.planets.map((rawCode, idx) => {
                  const perRow = Math.min(3, house.planets.length);
                  const row = Math.floor(idx / 3);
                  const col = idx % 3;
                  const rowCount =
                    row === Math.floor((house.planets.length - 1) / 3)
                      ? house.planets.length - row * 3
                      : perRow;
                  const gx = pos.x + (col - (rowCount - 1) / 2) * 16;
                  const gy = pos.y + 8 + row * 14;
                  return (
                    <GrahaGlyph
                      key={`${house.houseNumber}-${rawCode}-${idx}`}
                      rawCode={rawCode}
                      x={gx}
                      y={gy}
                      isLight={isLight}
                    />
                  );
                })
              ) : (
                <SvgText
                  x={pos.x}
                  y={pos.y + 10}
                  fill={house.planets.length > 0 ? accentColor : emptyFill}
                  fontSize={10.5}
                  fontWeight="700"
                  textAnchor="middle"
                >
                  {planetLine}
                </SvgText>
              )}
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

function WesternNatalWheelSvg({
  houses,
  sunSign,
  moonSign,
  sunLabel,
  moonLabel,
  showSymbols,
  accentColor,
  isLight,
}: {
  houses: VedicHouse[];
  sunSign: string;
  moonSign: string;
  sunLabel: string;
  moonLabel: string;
  showSymbols: boolean;
  accentColor: string;
  isLight: boolean;
}) {
  const cx = 150;
  const cy = 150;
  const outerR = 142;
  const signRingR = 108;
  const hubR = 42;
  const chartBg = isLight ? '#FFFDF9' : '#101633';
  const hubBg = isLight ? '#F7F1E8' : '#0B1028';
  const spokeStroke = isLight ? 'rgba(67, 56, 96, 0.25)' : 'rgba(160, 169, 209, 0.32)';
  const ringLabelFill = isLight ? '#1E1633' : '#C8D0EC';

  return (
    <View style={styles.svgWrap}>
      <Svg width={276} height={276} viewBox="0 0 300 300">
        <Circle
          cx={cx}
          cy={cy}
          r={outerR}
          fill={chartBg}
          stroke={accentColor}
          strokeOpacity={0.55}
          strokeWidth={2}
        />
        <Circle
          cx={cx}
          cy={cy}
          r={signRingR}
          fill={isLight ? 'rgba(180, 83, 9, 0.03)' : 'rgba(245, 196, 81, 0.03)'}
          stroke={accentColor}
          strokeOpacity={0.35}
          strokeWidth={1.3}
        />
        <Circle
          cx={cx}
          cy={cy}
          r={hubR}
          fill={hubBg}
          stroke={accentColor}
          strokeOpacity={0.5}
          strokeWidth={1.5}
        />

        {houses.map((house, idx) => {
          // Standard Western wheel starts Aries at 9 o'clock (180°) and runs counter-clockwise.
          // In SVG (+Y down), decreasing angle rotates counter-clockwise: 180° -> 90° -> 0° -> -90°.
          const startDeg = 180 - idx * 30;
          const midDeg = startDeg - 15;
          const startRad = (startDeg * Math.PI) / 180;
          const midRad = (midDeg * Math.PI) / 180;

          const x1 = cx + hubR * Math.cos(startRad);
          const y1 = cy + hubR * Math.sin(startRad);
          const x2 = cx + outerR * Math.cos(startRad);
          const y2 = cy + outerR * Math.sin(startRad);

          const labelR = 125;
          const lx = cx + labelR * Math.cos(midRad);
          const ly = cy + labelR * Math.sin(midRad);

          return (
            <React.Fragment key={`west-${house.sign}`}>
              <Line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={spokeStroke}
                strokeWidth={1.1}
              />
              <SvgText
                x={lx}
                y={ly + 3.5}
                fill={ringLabelFill}
                fontSize={9.5}
                fontWeight="700"
                textAnchor="middle"
              >
                {house.sign.slice(0, 3).toUpperCase()}
              </SvgText>

              {house.planets.map((rawCode, pIdx) => {
                const count = house.planets.length;
                const spreadDeg = count > 1 ? (pIdx - (count - 1) / 2) * 10 : 0;
                const planetR = count > 2 && pIdx % 2 === 1 ? 62 : 82;
                const pRad = ((midDeg + spreadDeg) * Math.PI) / 180;
                const px = cx + planetR * Math.cos(pRad);
                const py = cy + planetR * Math.sin(pRad);

                return showSymbols ? (
                  <GrahaGlyph
                    key={`w-${house.sign}-${rawCode}-${pIdx}`}
                    rawCode={rawCode}
                    x={px}
                    y={py}
                    isLight={isLight}
                  />
                ) : (
                  <SvgText
                    key={`wt-${house.sign}-${rawCode}-${pIdx}`}
                    x={px}
                    y={py + 3}
                    fill={accentColor}
                    fontSize={9.5}
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {rawCode}
                  </SvgText>
                );
              })}
            </React.Fragment>
          );
        })}

        <SvgText
          x={cx}
          y={cy - 8}
          fill={accentColor}
          fontSize={8.5}
          fontWeight="800"
          textAnchor="middle"
        >
          {`${sunLabel} ${sunSign.slice(0, 3).toUpperCase()}`}
        </SvgText>
        <SvgText
          x={cx}
          y={cy + 8}
          fill={ringLabelFill}
          fontSize={8.5}
          fontWeight="700"
          textAnchor="middle"
        >
          {`${moonLabel} ${moonSign.slice(0, 3).toUpperCase()}`}
        </SvgText>
      </Svg>
    </View>
  );
}

export function VedicKundliCard({
  insights,
  isPremium = false,
  missingPlace = false,
  doshaPeekUnlocked = false,
  tokensBalance = 0,
  onPeekDoshaWithTokens,
  onUnlockPress,
}: VedicKundliCardProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const { system, setSystem } = useAstrologySystem();
  const { language, t } = useLanguage();
  const labels = getAstrologyLabels(language);
  const yogaLabels = getYogaSectionLabels(language);
  const [showSymbols, setShowSymbols] = useState(true);
  const [selectedVarga, setSelectedVarga] = useState<VargaChartId>('D1');
  const [showAllDoshas, setShowAllDoshas] = useState(false);
  const [showAllYogas, setShowAllYogas] = useState(false);
  const activeVargaMeta =
    VARGA_CHARTS.find((c) => c.id === selectedVarga) ?? VARGA_CHARTS[0];
  const activeVargaLocalized = labels.varga[activeVargaMeta.id];
  const activeVedicHouses =
    insights.divisionalCharts?.[selectedVarga] ?? insights.houses;
  const visibleDoshas = showAllDoshas ? insights.doshas : insights.doshas.slice(0, 2);
  const hiddenDoshaCount = Math.max(0, insights.doshas.length - visibleDoshas.length);
  const visibleYogas = showAllYogas ? insights.yogas : insights.yogas.slice(0, 2);
  const hiddenYogaCount = Math.max(0, insights.yogas.length - visibleYogas.length);

  return (
    <View style={styles.container}>
      <View style={[styles.card, { backgroundColor: ink.surface, borderColor: ink.border }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextWrap}>
            <Text style={[styles.title, { color: ink.primary }]}>
              {system === 'vedic'
                ? `${activeVargaLocalized.title} ${labels.vedicChartSuffix} (${activeVargaMeta.id})`
                : labels.westernChartTitle}
            </Text>
            <Text style={[styles.subtitle, { color: ink.secondary }]}>
              {system === 'vedic'
                ? activeVargaMeta.id === 'D1'
                  ? `${insights.chartBasis === 'lagna' && insights.lagnaSign ? `Lagna: ${insights.lagnaSign} · ` : 'Chandra Kundli · '}${labels.rashiLabel}: ${insights.rashi} · ${insights.nakshatra} (${labels.padaLabel} ${insights.pada})`
                  : activeVargaLocalized.purpose
                : `${labels.sunLabel}: ${insights.westernSunSign} · ${labels.moonLabel}: ${insights.westernMoonSign}`}
            </Text>
          </View>
          <Text style={[styles.badge, { color: theme.accent, backgroundColor: theme.accentSoft }]}>
            {insights.displayTime}
          </Text>
        </View>

        {!insights.timeKnown || missingPlace ? (
          <View
            style={[
              styles.accuracyNoteBox,
              { backgroundColor: ink.surfaceAlt, borderColor: ink.border },
            ]}
          >
            <Ionicons name="information-circle-outline" size={14} color={ink.muted} />
            <Text style={[styles.accuracyNoteText, { color: ink.secondary }]}>
              {!insights.timeKnown && missingPlace
                ? labels.noteBothMissing
                : !insights.timeKnown
                ? labels.noteTimeMissing
                : labels.noteCityMissing}
            </Text>
          </View>
        ) : null}

        <View style={styles.modeSwitchRow}>
          <Text style={[styles.modeSwitchLabel, { color: ink.muted }]}>{t.chart.systemLabel}</Text>
          <View style={[styles.modePillGroup, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Use Vedic Sidereal astrology"
              style={[
                styles.modePill,
                system === 'vedic' && { backgroundColor: theme.accent },
              ]}
              onPress={() => setSystem('vedic')}
            >
              <Text
                style={[
                  styles.modePillText,
                  { color: ink.secondary },
                  system === 'vedic' && { color: ink.btnInk, fontWeight: '800' },
                ]}
              >
                🪔 {labels.systemVedic}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Use Western Tropical astrology"
              style={[
                styles.modePill,
                system === 'western' && { backgroundColor: theme.accent },
              ]}
              onPress={() => setSystem('western')}
            >
              <Text
                style={[
                  styles.modePillText,
                  { color: ink.secondary },
                  system === 'western' && { color: ink.btnInk, fontWeight: '800' },
                ]}
              >
                🌌 {labels.systemWestern}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.modeSwitchRow}>
          <Text style={[styles.modeSwitchLabel, { color: ink.muted }]}>{t.chart.planetViewLabel}</Text>
          <View style={[styles.modePillGroup, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Show pictorial planet symbols"
              style={[
                styles.modePill,
                showSymbols && { backgroundColor: theme.accent },
              ]}
              onPress={() => setShowSymbols(true)}
            >
              <Text
                style={[
                  styles.modePillText,
                  { color: ink.secondary },
                  showSymbols && { color: ink.btnInk, fontWeight: '800' },
                ]}
              >
                {t.chart.symbols}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Show short planet codes"
              style={[
                styles.modePill,
                !showSymbols && { backgroundColor: theme.accent },
              ]}
              onPress={() => setShowSymbols(false)}
            >
              <Text
                style={[
                  styles.modePillText,
                  { color: ink.secondary },
                  !showSymbols && { color: ink.btnInk, fontWeight: '800' },
                ]}
              >
                {t.chart.codes}
              </Text>
            </Pressable>
          </View>
        </View>

        {system === 'vedic' ? (
          <>
            <View style={styles.vargaRow}>
              {VARGA_CHARTS.map((chart) => {
                const active = chart.id === selectedVarga;
                return (
                  <Pressable
                    key={chart.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${chart.id} ${chart.sanskritName} chart`}
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.vargaPill,
                      { backgroundColor: ink.surfaceAlt, borderColor: ink.border },
                      active && {
                        backgroundColor: theme.accent,
                        borderColor: theme.accent,
                      },
                    ]}
                    onPress={() => setSelectedVarga(chart.id)}
                  >
                    <Text
                      style={[
                        styles.vargaPillText,
                        { color: ink.secondary },
                        active && { color: ink.btnInk, fontWeight: '800' },
                      ]}
                    >
                      {chart.shortName}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.vargaDescText, { color: ink.secondary }]}>
              <Text style={{ color: theme.accent, fontWeight: '700' }}>
                {activeVargaMeta.id} · {activeVargaLocalized.title}:{' '}
              </Text>
              {activeVargaLocalized.purpose}
            </Text>
            <NorthIndianKundliSvg
              houses={activeVedicHouses}
              showSymbols={showSymbols}
              accentColor={theme.accent}
              isLight={ink.isLight}
            />
          </>
        ) : (
          <WesternNatalWheelSvg
            houses={insights.westernHouses}
            sunSign={insights.westernSunSign}
            moonSign={insights.westernMoonSign}
            sunLabel={labels.sunLabel.toUpperCase()}
            moonLabel={labels.moonLabel.toUpperCase()}
            showSymbols={showSymbols}
            accentColor={theme.accent}
            isLight={ink.isLight}
          />
        )}

        {showSymbols ? (
          <View style={styles.symbolLegend}>
            {GRAHA_LEGEND.map((item) => (
              <View key={item.code} style={[styles.legendChip, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
                <Svg width={14} height={14} viewBox="-7 -7 14 14">
                  <GrahaGlyph rawCode={item.code} x={0} y={0} isLight={ink.isLight} />
                </Svg>
                <Text style={[styles.legendChipText, { color: ink.secondary }]}>{labels.planets[item.code]}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={[styles.legend, { color: ink.muted }]}>
            {`Su: ${labels.planets.Su} · Mo: ${labels.planets.Mo} · Ma: ${labels.planets.Ma} · Me: ${labels.planets.Me} · Ju: ${labels.planets.Ju} · Ve: ${labels.planets.Ve} · Sa: ${labels.planets.Sa} · Ra/Ke: ${labels.nodesShort}`}
          </Text>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: ink.surface, borderColor: ink.border }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.sectionTitle, { color: ink.primary }]}>{t.chart.doshaTitle}</Text>
          <Text style={[styles.badge, { color: theme.accent, backgroundColor: theme.accentSoft }]}>
            {`${insights.activeDoshaCount} / ${insights.totalDoshaCount} active`}
          </Text>
        </View>
        <View style={styles.doshaList}>
          {visibleDoshas.map((d) => (
            <View key={d.name} style={[styles.doshaRow, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
              <View style={styles.doshaHeader}>
                <View style={styles.doshaTitleLeft}>
                  {d.present ? <EnragingSunFlare size={20} /> : null}
                  <Text style={[styles.doshaName, { color: ink.primary }]}>{d.name}</Text>
                </View>
                <View
                  style={[
                    styles.statusPill,
                    d.present
                      ? { backgroundColor: theme.accentSoft }
                      : styles.statusClear,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      { color: d.present ? theme.accent : ink.isLight ? '#047857' : COLORS.success },
                    ]}
                  >
                    {d.present ? t.chart.present : t.chart.clear}
                  </Text>
                </View>
              </View>
              <Text style={[styles.doshaSummary, { color: ink.secondary }]}>{d.summary}</Text>
            </View>
          ))}

          {insights.doshas.length > 2 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showAllDoshas }}
              accessibilityLabel={
                showAllDoshas
                  ? 'Show fewer Doshas'
                  : `Show all ${insights.doshas.length} Doshas`
              }
              style={[
                styles.moreToggleBtn,
                { borderColor: theme.accentBorder, backgroundColor: theme.accentSoft },
              ]}
              onPress={() => {
                animateLayoutTransition();
                setShowAllDoshas((prev) => !prev);
              }}
            >
              <Text style={[styles.moreToggleText, { color: theme.accent }]}>
                {showAllDoshas
                  ? 'Show less'
                  : `More (${hiddenDoshaCount} more · See all ${insights.doshas.length})`}
              </Text>
              <Ionicons
                name={showAllDoshas ? 'chevron-up' : 'chevron-down'}
                size={15}
                color={theme.accent}
              />
            </Pressable>
          ) : null}

          {!isPremium ? (
            <>
              {!doshaPeekUnlocked ? (
                <View style={[styles.lockedInsightRow, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
                  <Text style={[styles.doshaName, { color: ink.primary }]}>{t.chart.hiddenDosha2}</Text>
                  <View style={[styles.lockPill, { backgroundColor: theme.accentSoft }]}>
                    <Ionicons name="sparkles-outline" size={11} color={theme.accent} />
                    <Text style={[styles.lockPillText, { color: theme.accent }]}>5 tokens</Text>
                  </View>
                </View>
              ) : null}
              <View style={[styles.lockedInsightRow, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
                <Text style={[styles.doshaName, { flex: 1, color: ink.primary }]}>
                  {`+${Math.max(1, insights.totalDoshaCount - 2)} more Doshas (Sade Sati, Dhaiya, Pitra, Guru Chandal, Grahan, Vish, Angarak & Kemadruma)`}
                </Text>
                <View style={[styles.lockPill, { backgroundColor: theme.accentSoft }]}>
                  <Ionicons name="lock-closed" size={11} color={theme.accent} />
                  <Text style={[styles.lockPillText, { color: theme.accent }]}>Plus</Text>
                </View>
              </View>
              <View style={{ gap: 8, marginTop: 4 }}>
                {!doshaPeekUnlocked && onPeekDoshaWithTokens ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Reveal 2nd Dosha once with 5 Cosmic Tokens"
                    style={[
                      styles.inlineUnlockBtn,
                      {
                        backgroundColor: theme.accentSoft,
                        borderWidth: 1,
                        borderColor: theme.accentBorder,
                      },
                    ]}
                    onPress={onPeekDoshaWithTokens}
                  >
                    <Ionicons name="sparkles-outline" size={15} color={theme.accent} />
                    <Text style={[styles.inlineUnlockText, { color: theme.accent }]}>
                      {tokensBalance >= 5
                        ? `${t.chart.revealDoshasPrefix} (5 / ${tokensBalance} tokens)`
                        : `${t.chart.needTokensPrefix} (${tokensBalance})`}
                    </Text>
                  </Pressable>
                ) : null}
                {onUnlockPress ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Unlock all Doshas with Cosmic Plus"
                    style={[styles.inlineUnlockBtn, { backgroundColor: theme.accent, marginTop: 0 }]}
                    onPress={onUnlockPress}
                  >
                    <Ionicons name="lock-open-outline" size={15} color={ink.btnInk} />
                    <Text style={[styles.inlineUnlockText, { color: ink.btnInk }]}>
                      {`Unlock All ${insights.totalDoshaCount} with Cosmic Plus`}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </>
          ) : null}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: ink.surface, borderColor: ink.border }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.sectionTitle, { color: ink.primary }]}>{yogaLabels.title}</Text>
          <Text style={[styles.badge, { color: ink.isLight ? '#047857' : COLORS.success, backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
            {`${insights.activeYogaCount} / ${insights.totalYogaCount} ${yogaLabels.active.toLowerCase()}`}
          </Text>
        </View>
        <View style={styles.doshaList}>
          {visibleYogas.map((y) => (
            <View key={y.id} style={[styles.doshaRow, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
              <View style={styles.doshaHeader}>
                <View style={styles.doshaTitleLeft}>
                  <Ionicons
                    name={y.present ? 'sparkles' : 'ellipse-outline'}
                    size={15}
                    color={y.present ? (ink.isLight ? '#047857' : COLORS.success) : ink.muted}
                  />
                  <Text style={[styles.doshaName, { color: ink.primary }]}>{y.name}</Text>
                </View>
                <View
                  style={[
                    styles.statusPill,
                    y.present
                      ? styles.statusClear
                      : { backgroundColor: ink.subtleBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      { color: y.present ? (ink.isLight ? '#047857' : COLORS.success) : ink.muted },
                    ]}
                  >
                    {y.present ? yogaLabels.active : yogaLabels.notActive}
                  </Text>
                </View>
              </View>
              <Text style={[styles.doshaSummary, { color: ink.secondary }]}>{y.summary}</Text>
            </View>
          ))}

          {insights.yogas.length > 2 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showAllYogas }}
              accessibilityLabel={
                showAllYogas
                  ? 'Show fewer Yogas'
                  : `Show all ${insights.yogas.length} Yogas`
              }
              style={[
                styles.moreToggleBtn,
                {
                  borderColor: ink.isLight ? 'rgba(4, 120, 87, 0.35)' : 'rgba(90, 209, 154, 0.4)',
                  backgroundColor: ink.isLight ? 'rgba(16, 185, 129, 0.1)' : 'rgba(90, 209, 154, 0.12)',
                },
              ]}
              onPress={() => {
                animateLayoutTransition();
                setShowAllYogas((prev) => !prev);
              }}
            >
              <Text style={[styles.moreToggleText, { color: ink.isLight ? '#047857' : COLORS.success }]}>
                {showAllYogas
                  ? 'Show less'
                  : `More (${hiddenYogaCount} more · See all ${insights.yogas.length})`}
              </Text>
              <Ionicons
                name={showAllYogas ? 'chevron-up' : 'chevron-down'}
                size={15}
                color={ink.isLight ? '#047857' : COLORS.success}
              />
            </Pressable>
          ) : null}

          {!isPremium && insights.totalYogaCount > insights.yogas.length ? (
            <>
              <View style={[styles.lockedInsightRow, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
                <Text style={[styles.doshaName, { flex: 1, color: ink.primary }]}>
                  {`+${insights.totalYogaCount - insights.yogas.length} ${yogaLabels.morePrefix}`}
                </Text>
                <View style={[styles.lockPill, { backgroundColor: theme.accentSoft }]}>
                  <Ionicons name="lock-closed" size={11} color={theme.accent} />
                  <Text style={[styles.lockPillText, { color: theme.accent }]}>Plus</Text>
                </View>
              </View>
              {onUnlockPress ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Unlock all Yogas with Cosmic Plus"
                  style={[styles.inlineUnlockBtn, { backgroundColor: theme.accent, marginTop: 4 }]}
                  onPress={onUnlockPress}
                >
                  <Ionicons name="sparkles-outline" size={15} color={ink.btnInk} />
                  <Text style={[styles.inlineUnlockText, { color: ink.btnInk }]}>
                    {yogaLabels.unlockBtn}
                  </Text>
                </Pressable>
              ) : null}
            </>
          ) : null}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: ink.surface, borderColor: ink.border }]}>
        <Text style={[styles.sectionTitle, { color: ink.primary }]}>{t.chart.lifeAreasTitle}</Text>
        {insights.love ? <InsightBlock planet="venus" title={t.chart.loveConnections} text={insights.love} /> : null}
        {insights.career ? <InsightBlock planet="mercury" title={t.chart.careerFocus} text={insights.career} /> : null}
        {isPremium ? (
          <>
            {insights.health ? (
              <InsightBlock planet="mars" title={t.chart.healthBattery} text={insights.health} />
            ) : null}
            {insights.wealth ? (
              <InsightBlock planet="jupiter" title={t.chart.wealthOpps} text={insights.wealth} />
            ) : null}
            {insights.obstacles ? (
              <InsightBlock planet="saturn" title={t.chart.obstaclesTwists} text={insights.obstacles} />
            ) : null}
          </>
        ) : (
          <>
            <LockedInsightRow planet="mars" title={t.chart.healthBattery} accent={theme.accent} accentSoft={theme.accentSoft} />
            <LockedInsightRow planet="jupiter" title={t.chart.wealthOpps} accent={theme.accent} accentSoft={theme.accentSoft} />
            <LockedInsightRow planet="saturn" title={t.chart.obstaclesTwists} accent={theme.accent} accentSoft={theme.accentSoft} />
            {onUnlockPress ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Unlock Health, Wealth & Plot Twists with Cosmic Plus"
                style={[styles.inlineUnlockBtn, { backgroundColor: theme.accent }]}
                onPress={onUnlockPress}
              >
                <Ionicons name="lock-open-outline" size={15} color={ink.btnInk} />
                <Text style={[styles.inlineUnlockText, { color: ink.btnInk }]}>
                  {t.chart.unlockAll5}
                </Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>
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
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const [expanded, setExpanded] = useState(false);
  const { preview, truncated } = previewSentences(text, 2, 150);

  return (
    <View style={[styles.insightBlock, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
      <View style={styles.insightHeader}>
        <PlanetIcon planet={planet} size={18} />
        <Text style={[styles.insightTitle, { color: ink.primary }]}>{title}</Text>
      </View>
      <Text style={[styles.insightText, { color: ink.secondary }]}>
        {expanded || !truncated ? text : preview}
      </Text>
      {truncated ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={expanded ? `Show less ${title}` : `See more ${title}`}
          style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 3, marginTop: 2 }}
          hitSlop={6}
          onPress={() => {
            animateLayoutTransition();
            setExpanded((prev) => !prev);
          }}
        >
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.accent }}>
            {expanded ? 'Show less' : 'See more'}
          </Text>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={13}
            color={theme.accent}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

function LockedInsightRow({
  planet,
  title,
  accent,
  accentSoft,
}: {
  planet: PlanetIconId;
  title: string;
  accent: string;
  accentSoft: string;
}) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  return (
    <View style={[styles.lockedInsightRow, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
      <View style={styles.insightHeader}>
        <PlanetIcon planet={planet} size={18} />
        <Text style={[styles.insightTitle, { color: ink.primary }]}>{title}</Text>
      </View>
      <View style={[styles.lockPill, { backgroundColor: accentSoft }]}>
        <Ionicons name="lock-closed" size={11} color={accent} />
        <Text style={[styles.lockPillText, { color: accent }]}>Plus</Text>
      </View>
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
  headerTextWrap: {
    flex: 1,
  },
  modeSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  modeSwitchLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modePillGroup: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    padding: 3,
    gap: 4,
  },
  modePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  modePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  vargaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  vargaPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  vargaPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  vargaDescText: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  symbolLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  legendChipText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '500',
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
    gap: 14,
  },
  doshaRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
    paddingTop: 12,
    gap: 5,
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
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
    paddingTop: 13,
    gap: 5,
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
  accuracyNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  accuracyNoteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  lockedInsightRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  lockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  lockPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  inlineUnlockBtn: {
    marginTop: 6,
    minHeight: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
  },
  inlineUnlockText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  moreToggleBtn: {
    minHeight: 38,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    marginTop: 2,
  },
  moreToggleText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
