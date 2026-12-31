import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
import { TourTarget } from '../context/TourContext';
import { COLORS, getGlassCardStyle, getThemeInk } from '../theme/colors';
import { useCosmicTheme } from '../theme/ThemeContext';
import { getAstrologyLabels } from '../utils/astrologyI18n';
import { getHouseInterpretation } from '../utils/chartHouseMeanings';
import { VARGA_CHARTS, VargaChartId } from '../utils/divisionalCharts';
import { trackFeatureClick } from '../services/analyticsService';
import { animateLayoutTransition } from '../utils/motion';
import { withInlineEmojis } from '../utils/readingFormat';
import { getYogaSectionLabels } from '../utils/vedicYogas';
import {
  CosmicTokenBadge,
  CosmicTokenIcon,
  EnragingSunFlare,
  PlanetIcon,
  PlanetIconId,
} from './CosmicIcons';
import {
  CosmicFadeView,
  CosmicPressable,
  RotatingChevron,
  SmoothCollapsible,
  SmoothExpandableText,
} from './MotionPrimitives';
import { SlidingSegmentedToggle } from './SlidingSegmentedToggle';

interface VedicKundliCardProps {
  insights: VedicInsights;
  isPremium?: boolean;
  missingPlace?: boolean;
  doshaPeekUnlocked?: boolean;
  tokensBalance?: number;
  onPeekDoshaWithTokens?: () => void;
  onUnlockPress?: () => void;
}

// Free tier unlocks the 3 core life houses: H1 (Self), H7 (Marriage/Partners), H10 (Career).
const FREE_CHART_HOUSES = new Set([1, 7, 10]);

function TierBadge({
  tier,
  unlocked = true,
  isLight,
  labelOverride,
  alwaysExpanded = false,
}: {
  tier: 'free' | 'plus';
  unlocked?: boolean;
  isLight: boolean;
  labelOverride?: string;
  alwaysExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(alwaysExpanded);
  const labelAnim = useRef(new Animated.Value(alwaysExpanded ? 1 : 0)).current;
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isOpen = alwaysExpanded || expanded;
  const isPlus = tier === 'plus';
  const fg = isPlus
    ? isLight
      ? '#B45309'
      : '#FCD34D'
    : isLight
      ? '#047857'
      : '#6EE7B7';
  const bg = isPlus
    ? isLight
      ? 'rgba(245, 158, 11, 0.14)'
      : 'rgba(251, 191, 36, 0.15)'
    : isLight
      ? 'rgba(16, 185, 129, 0.11)'
      : 'rgba(52, 211, 153, 0.12)';
  const border = isPlus
    ? isLight
      ? 'rgba(217, 119, 6, 0.36)'
      : 'rgba(251, 191, 36, 0.38)'
    : isLight
      ? 'rgba(5, 150, 105, 0.28)'
      : 'rgba(52, 211, 153, 0.3)';
  const textLabel = labelOverride ?? (isPlus ? 'PLUS' : 'FREE');

  const setOpenState = (next: boolean) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    animateLayoutTransition();
    setExpanded(next);
    Animated.timing(labelAnim, {
      toValue: next ? 1 : 0,
      duration: 240,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: false,
    }).start();
    if (next) {
      closeTimerRef.current = setTimeout(() => {
        animateLayoutTransition();
        setExpanded(false);
        Animated.timing(labelAnim, {
          toValue: 0,
          duration: 240,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
          useNativeDriver: false,
        }).start();
        closeTimerRef.current = null;
      }, 2200);
    }
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const toggle = () => {
    if (alwaysExpanded) return;
    setOpenState(!expanded);
  };

  const inner = (
    <View
      style={[
        styles.tierBadge,
        !isOpen && styles.tierBadgeCompact,
        { backgroundColor: bg, borderColor: border },
        Platform.OS === 'web' &&
          ({
            transition: 'padding 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          } as object),
      ]}
    >
      {isPlus ? (
        <Ionicons
          name={unlocked ? 'sparkles' : 'lock-closed'}
          size={isOpen ? 9.5 : 10.5}
          color={fg}
        />
      ) : (
        <View
          style={[
            styles.tierDot,
            !isOpen && { width: 6.5, height: 6.5, borderRadius: 3.25 },
            { backgroundColor: fg },
          ]}
        />
      )}
      {alwaysExpanded ? (
        <Text style={[styles.tierBadgeText, { color: fg, marginLeft: 4 }]}>{textLabel}</Text>
      ) : (
        <Animated.View
          style={{
            overflow: 'hidden',
            opacity: labelAnim,
            maxWidth: labelAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 120],
            }),
            marginLeft: labelAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 4],
            }),
          }}
        >
          <Text numberOfLines={1} style={[styles.tierBadgeText, { color: fg }]}>
            {textLabel}
          </Text>
        </Animated.View>
      )}
    </View>
  );

  if (alwaysExpanded) return inner;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${textLabel} feature badge — tap to ${isOpen ? 'collapse' : 'expand'}`}
      accessibilityState={{ expanded: isOpen }}
      hitSlop={8}
      onPress={toggle}
    >
      {inner}
    </Pressable>
  );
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

// Exact non-overlapping polygons matching the 12 North-Indian diamond houses (4..296 grid)
const HOUSE_POLYGONS: Record<number, string> = {
  1: '150,4 223,77 150,150 77,77',
  2: '4,4 150,4 77,77',
  3: '4,4 77,77 4,150',
  4: '4,150 77,77 150,150 77,223',
  5: '4,150 77,223 4,296',
  6: '4,296 77,223 150,296',
  7: '77,223 150,150 223,223 150,296',
  8: '150,296 223,223 296,296',
  9: '223,223 296,150 296,296',
  10: '150,150 223,77 296,150 223,223',
  11: '223,77 296,4 296,150',
  12: '150,4 296,4 223,77',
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
  isPremium,
  selectedHouse,
  onSelectHouse,
}: {
  houses: VedicHouse[];
  showSymbols: boolean;
  accentColor: string;
  isLight: boolean;
  isPremium: boolean;
  selectedHouse: number | null;
  onSelectHouse: (houseNumber: number) => void;
}) {
  const [hoveredHouse, setHoveredHouse] = useState<number | null>(null);
  const chartBg = isLight ? '#FFFDF9' : '#101633';
  const diamondFill = isLight ? 'rgba(180, 83, 9, 0.04)' : 'rgba(245, 196, 81, 0.04)';
  const gridStroke = isLight ? 'rgba(67, 56, 96, 0.28)' : 'rgba(160, 169, 209, 0.35)';
  const houseLabelFill = isLight ? '#655A82' : '#8F98C4';
  const plusColor = isLight ? '#B45309' : '#FCD34D';
  const freeColor = isLight ? '#047857' : '#6EE7B7';
  const plusTint = isLight ? 'rgba(245, 158, 11, 0.07)' : 'rgba(251, 191, 36, 0.06)';
  const freeTint = isLight ? 'rgba(16, 185, 129, 0.07)' : 'rgba(52, 211, 153, 0.06)';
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

        {/* Subtle Free (emerald) vs Plus (gold) tint per house — stays visible for Plus members too */}
        {houses.map((house) => {
          const isFree = FREE_CHART_HOUSES.has(house.houseNumber);
          return (
            <Polygon
              key={`tier-${house.houseNumber}`}
              points={HOUSE_POLYGONS[house.houseNumber]}
              fill={isFree ? freeTint : plusTint}
              stroke={isFree ? freeColor : plusColor}
              strokeOpacity={isFree ? 0.34 : isPremium ? 0.24 : 0.28}
              strokeWidth={isFree ? 1.1 : 0.9}
            />
          );
        })}

        {/* Hover highlight (web mouse/trackpad) so every block feels alive & clickable */}
        {hoveredHouse && hoveredHouse !== selectedHouse && HOUSE_POLYGONS[hoveredHouse] ? (
          <Polygon
            points={HOUSE_POLYGONS[hoveredHouse]}
            fill={accentColor}
            fillOpacity={isLight ? 0.14 : 0.17}
            stroke={accentColor}
            strokeOpacity={0.75}
            strokeWidth={1.8}
          />
        ) : null}

        {/* Selected house visual highlight under grid lines & glyphs */}
        {selectedHouse && HOUSE_POLYGONS[selectedHouse] ? (
          <Polygon
            points={HOUSE_POLYGONS[selectedHouse]}
            fill={accentColor}
            fillOpacity={isLight ? 0.22 : 0.26}
            stroke={accentColor}
            strokeWidth={2.4}
          />
        ) : null}

        <Line x1={4} y1={4} x2={296} y2={296} stroke={gridStroke} strokeWidth={1.2} />
        <Line x1={296} y1={4} x2={4} y2={296} stroke={gridStroke} strokeWidth={1.2} />

        {houses.map((house) => {
          const pos = HOUSE_COORDS[house.houseNumber];
          const isFree = FREE_CHART_HOUSES.has(house.houseNumber);
          const planetLine = house.planets.length > 0 ? house.planets.join(' ') : '—';
          const rashiPrefix =
            typeof house.rashiNumber === 'number' ? `${house.rashiNumber} ` : '';
          return (
            <React.Fragment key={house.houseNumber}>
              <SvgText
                x={pos.x}
                y={pos.y - 16}
                fill={
                  selectedHouse === house.houseNumber
                    ? accentColor
                    : isFree
                      ? freeColor
                      : plusColor
                }
                fontSize={7.5}
                fontWeight="800"
                textAnchor="middle"
              >
                {isFree ? `H${house.houseNumber}` : `H${house.houseNumber} ✦`}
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

        {/* Transparent hit polygons layered on top so tapping anywhere inside a house works */}
        {houses.map((house) => {
          const webHoverProps =
            Platform.OS === 'web'
              ? ({
                  onMouseEnter: () => setHoveredHouse(house.houseNumber),
                  onMouseLeave: () =>
                    setHoveredHouse((prev) => (prev === house.houseNumber ? null : prev)),
                  style: { cursor: 'pointer' },
                } as object)
              : {};
          return (
            <Polygon
              key={`hit-${house.houseNumber}`}
              points={HOUSE_POLYGONS[house.houseNumber]}
              fill="transparent"
              onPress={() => onSelectHouse(house.houseNumber)}
              {...webHoverProps}
            />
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
  isPremium,
  selectedHouse,
  onSelectHouse,
}: {
  houses: VedicHouse[];
  sunSign: string;
  moonSign: string;
  sunLabel: string;
  moonLabel: string;
  showSymbols: boolean;
  accentColor: string;
  isLight: boolean;
  isPremium: boolean;
  selectedHouse: number | null;
  onSelectHouse: (houseNumber: number) => void;
}) {
  const [hoveredHouse, setHoveredHouse] = useState<number | null>(null);
  const cx = 150;
  const cy = 150;
  const outerR = 142;
  const signRingR = 108;
  const hubR = 42;
  const chartBg = isLight ? '#FFFDF9' : '#101633';
  const hubBg = isLight ? '#F7F1E8' : '#0B1028';
  const spokeStroke = isLight ? 'rgba(67, 56, 96, 0.25)' : 'rgba(160, 169, 209, 0.32)';
  const ringLabelFill = isLight ? '#1E1633' : '#C8D0EC';
  const plusColor = isLight ? '#B45309' : '#FCD34D';
  const freeColor = isLight ? '#047857' : '#6EE7B7';
  const plusTint = isLight ? 'rgba(245, 158, 11, 0.08)' : 'rgba(251, 191, 36, 0.06)';
  const freeTint = isLight ? 'rgba(16, 185, 129, 0.09)' : 'rgba(52, 211, 153, 0.08)';

  const makeWedgePath = (idx: number) => {
    const startDeg = 180 - idx * 30;
    const endDeg = startDeg - 30;
    const startRad = (startDeg * Math.PI) / 180;
    const endRad = (endDeg * Math.PI) / 180;
    const xO1 = cx + outerR * Math.cos(startRad);
    const yO1 = cy + outerR * Math.sin(startRad);
    const xO2 = cx + outerR * Math.cos(endRad);
    const yO2 = cy + outerR * Math.sin(endRad);
    const xI2 = cx + hubR * Math.cos(endRad);
    const yI2 = cy + hubR * Math.sin(endRad);
    const xI1 = cx + hubR * Math.cos(startRad);
    const yI1 = cy + hubR * Math.sin(startRad);
    return `M ${xO1} ${yO1} A ${outerR} ${outerR} 0 0 0 ${xO2} ${yO2} L ${xI2} ${yI2} A ${hubR} ${hubR} 0 0 1 ${xI1} ${yI1} Z`;
  };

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

        {/* Subtle Free (emerald) vs Plus (gold) tint per wedge */}
        {houses.map((house, idx) => {
          const isFree = FREE_CHART_HOUSES.has(house.houseNumber);
          return (
            <Path
              key={`tier-w-${house.houseNumber}`}
              d={makeWedgePath(idx)}
              fill={isFree ? freeTint : plusTint}
              stroke={isFree ? freeColor : plusColor}
              strokeOpacity={isFree ? 0.34 : isPremium ? 0.2 : 0.25}
              strokeWidth={isFree ? 1.1 : 0.8}
            />
          );
        })}

        {/* Hover highlight wedge (web mouse/trackpad) */}
        {houses.map((house, idx) =>
          hoveredHouse === house.houseNumber && selectedHouse !== house.houseNumber ? (
            <Path
              key={`hov-w-${house.houseNumber}`}
              d={makeWedgePath(idx)}
              fill={accentColor}
              fillOpacity={isLight ? 0.14 : 0.17}
              stroke={accentColor}
              strokeOpacity={0.75}
              strokeWidth={1.6}
            />
          ) : null
        )}

        {/* Selected house wedge highlight */}
        {houses.map((house, idx) =>
          selectedHouse === house.houseNumber ? (
            <Path
              key={`sel-w-${house.houseNumber}`}
              d={makeWedgePath(idx)}
              fill={accentColor}
              fillOpacity={isLight ? 0.22 : 0.26}
              stroke={accentColor}
              strokeWidth={2}
            />
          ) : null
        )}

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
                fill={selectedHouse === house.houseNumber ? accentColor : ringLabelFill}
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

        {/* Transparent clickable wedges layered above labels/glyphs */}
        {houses.map((house, idx) => {
          const webHoverProps =
            Platform.OS === 'web'
              ? ({
                  onMouseEnter: () => setHoveredHouse(house.houseNumber),
                  onMouseLeave: () =>
                    setHoveredHouse((prev) => (prev === house.houseNumber ? null : prev)),
                  style: { cursor: 'pointer' },
                } as object)
              : {};
          return (
            <Path
              key={`hit-w-${house.houseNumber}`}
              d={makeWedgePath(idx)}
              fill="transparent"
              onPress={() => onSelectHouse(house.houseNumber)}
              {...webHoverProps}
            />
          );
        })}
      </Svg>
    </View>
  );
}

function MiniHouseBlockPreview({
  system,
  houseNumber,
  accentColor,
  isLight,
}: {
  system: 'vedic' | 'western';
  houseNumber: number;
  accentColor: string;
  isLight: boolean;
}) {
  const bg = isLight ? '#FFFDF9' : '#101633';
  const gridStroke = isLight ? 'rgba(67, 56, 96, 0.28)' : 'rgba(160, 169, 209, 0.34)';
  const outerStroke = isLight ? 'rgba(67, 56, 96, 0.42)' : 'rgba(160, 169, 209, 0.5)';

  if (system === 'western') {
    const [hoveredHouse, setHoveredHouse] = useState<number | null>(null);
  const cx = 150;
    const cy = 150;
    const outerR = 138;
    const hubR = 46;
    const idx = Math.max(0, Math.min(11, houseNumber - 1));
    const startDeg = 180 - idx * 30;
    const endDeg = startDeg - 30;
    const startRad = (startDeg * Math.PI) / 180;
    const endRad = (endDeg * Math.PI) / 180;
    const wedgePath = `M ${cx + outerR * Math.cos(startRad)} ${cy + outerR * Math.sin(startRad)} A ${outerR} ${outerR} 0 0 0 ${cx + outerR * Math.cos(endRad)} ${cy + outerR * Math.sin(endRad)} L ${cx + hubR * Math.cos(endRad)} ${cy + hubR * Math.sin(endRad)} A ${hubR} ${hubR} 0 0 1 ${cx + hubR * Math.cos(startRad)} ${cy + hubR * Math.sin(startRad)} Z`;

    return (
      <View
        style={[
          styles.miniChartBox,
          { backgroundColor: bg, borderColor: gridStroke },
        ]}
      >
        <Svg width={56} height={56} viewBox="0 0 300 300">
          <Circle cx={cx} cy={cy} r={outerR} fill="none" stroke={outerStroke} strokeWidth={5} />
          <Circle cx={cx} cy={cy} r={hubR} fill="none" stroke={gridStroke} strokeWidth={4} />
          {Array.from({ length: 12 }, (_, i) => {
            const rad = ((180 - i * 30) * Math.PI) / 180;
            return (
              <Line
                key={`mw-${i}`}
                x1={cx + hubR * Math.cos(rad)}
                y1={cy + hubR * Math.sin(rad)}
                x2={cx + outerR * Math.cos(rad)}
                y2={cy + outerR * Math.sin(rad)}
                stroke={gridStroke}
                strokeWidth={3}
              />
            );
          })}
          <Path
            d={wedgePath}
            fill={accentColor}
            fillOpacity={0.35}
            stroke={accentColor}
            strokeWidth={7}
          />
          <SvgText
            x={cx}
            y={cy + 14}
            fill={accentColor}
            fontSize={42}
            fontWeight="800"
            textAnchor="middle"
          >
            {`H${houseNumber}`}
          </SvgText>
        </Svg>
      </View>
    );
  }

  const pos = HOUSE_COORDS[houseNumber] ?? { x: 150, y: 150 };
  const poly = HOUSE_POLYGONS[houseNumber] ?? HOUSE_POLYGONS[1];
  return (
    <View
      style={[
        styles.miniChartBox,
        { backgroundColor: bg, borderColor: gridStroke },
      ]}
    >
      <Svg width={56} height={56} viewBox="0 0 300 300">
        <Rect
          x={6}
          y={6}
          width={288}
          height={288}
          rx={18}
          fill="none"
          stroke={outerStroke}
          strokeWidth={6}
        />
        <Polygon
          points="150,6 294,150 150,294 6,150"
          fill="none"
          stroke={gridStroke}
          strokeWidth={4.5}
        />
        <Line x1={6} y1={6} x2={294} y2={294} stroke={gridStroke} strokeWidth={4} />
        <Line x1={294} y1={6} x2={6} y2={294} stroke={gridStroke} strokeWidth={4} />
        <Polygon
          points={poly}
          fill={accentColor}
          fillOpacity={0.35}
          stroke={accentColor}
          strokeWidth={8}
        />
        <Circle cx={pos.x} cy={pos.y} r={16} fill={accentColor} />
      </Svg>
    </View>
  );
}

function getHouseOriginOffset(
  houseNumber: number,
  system: 'vedic' | 'western'
): { x: number; y: number } {
  const scale = 276 / 300;
  if (system === 'western') {
    const midDeg = 180 - (houseNumber - 1) * 30 - 15;
    const midRad = (midDeg * Math.PI) / 180;
    const r = 82 * scale;
    return { x: Math.cos(midRad) * r, y: Math.sin(midRad) * r };
  }
  const pos = HOUSE_COORDS[houseNumber] ?? { x: 150, y: 150 };
  return { x: (pos.x - 150) * scale, y: (pos.y - 150) * scale };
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
  const [selectedHouseNumber, setSelectedHouseNumber] = useState<number | null>(null);
  const [hasTappedHouse, setHasTappedHouse] = useState(false);
  const [modalMounted, setModalMounted] = useState(false);
  const [rippleHouse, setRippleHouse] = useState<{ x: number; y: number; key: number } | null>(null);
  const [showAllDoshas, setShowAllDoshas] = useState(false);
  const [showAllYogas, setShowAllYogas] = useState(false);
  const cuePulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (hasTappedHouse) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cuePulse, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(cuePulse, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [hasTappedHouse, cuePulse]);

  // Choreography refs for house-to-popup morph, ripple burst & house-to-house slide
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const cardProgress = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.45)).current;
  const cardOriginX = useRef(new Animated.Value(0)).current;
  const cardOriginY = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentShiftX = useRef(new Animated.Value(0)).current;
  const contentShiftY = useRef(new Animated.Value(14)).current;
  const chartScale = useRef(new Animated.Value(1)).current;
  const chartOpacity = useRef(new Animated.Value(1)).current;
  const rippleProgress = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);

  const openHouseModal = (houseNumber: number) => {
    isClosingRef.current = false;
    setHasTappedHouse(true);
    trackFeatureClick('chart_house_click', { house: houseNumber, system });
    const origin = getHouseOriginOffset(houseNumber, system);
    setSelectedHouseNumber(houseNumber);
    setRippleHouse({ x: origin.x, y: origin.y, key: Date.now() });

    // Instant expanding ripple from the exact clicked house
    rippleProgress.setValue(0);
    Animated.timing(rippleProgress, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    // Prepare popup starting right at the clicked house offset
    cardOriginX.setValue(origin.x * 0.85);
    cardOriginY.setValue(origin.y * 0.85);
    cardScale.setValue(0.42);
    cardProgress.setValue(0);
    backdropOpacity.setValue(0);
    contentOpacity.setValue(0);
    contentShiftX.setValue(0);
    contentShiftY.setValue(16);
    setModalMounted(true);

    // Slight pause lets the house highlight & ripple register before morphing out
    Animated.parallel([
      Animated.timing(chartScale, {
        toValue: 0.96,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(chartOpacity, {
        toValue: 0.72,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 260,
        delay: 45,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardProgress, {
        toValue: 1,
        duration: 300,
        delay: 55,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(cardScale, {
        toValue: 1,
        friction: 7,
        tension: 68,
        useNativeDriver: true,
      }),
      Animated.timing(cardOriginX, {
        toValue: 0,
        duration: 340,
        delay: 55,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardOriginY, {
        toValue: 0,
        duration: 340,
        delay: 55,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 280,
        delay: 145,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(contentShiftY, {
        toValue: 0,
        duration: 300,
        delay: 145,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeHouseModal = () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    const targetOrigin =
      selectedHouseNumber !== null
        ? getHouseOriginOffset(selectedHouseNumber, system)
        : { x: 0, y: 0 };

    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardProgress, {
        toValue: 0,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardScale, {
        toValue: 0.48,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardOriginX, {
        toValue: targetOrigin.x * 0.78,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardOriginY, {
        toValue: targetOrigin.y * 0.78,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(chartScale, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(chartOpacity, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setModalMounted(false);
      setSelectedHouseNumber(null);
      setRippleHouse(null);
      isClosingRef.current = false;
    });
  };

  const stepHouse = (delta: -1 | 1) => {
    if (selectedHouseNumber === null) return;
    const nextHouse =
      delta === -1
        ? ((selectedHouseNumber - 2 + 12) % 12) + 1
        : (selectedHouseNumber % 12) + 1;

    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 0,
        duration: 105,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(contentShiftX, {
        toValue: -delta * 20,
        duration: 105,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setSelectedHouseNumber(nextHouse);
      contentShiftX.setValue(delta * 24);
      Animated.parallel([
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 210,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(contentShiftX, {
          toValue: 0,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    });
  };
  const activeVargaMeta =
    VARGA_CHARTS.find((c) => c.id === selectedVarga) ?? VARGA_CHARTS[0];
  const activeVargaLocalized = labels.varga[activeVargaMeta.id];
  const activeVedicHouses =
    insights.divisionalCharts?.[selectedVarga] ?? insights.houses;
  const activeChartHouses =
    system === 'vedic' ? activeVedicHouses : insights.westernHouses;
  const selectedHouseObj =
    selectedHouseNumber !== null
      ? activeChartHouses.find((h) => h.houseNumber === selectedHouseNumber) ?? null
      : null;
  const selectedInterpretation = selectedHouseObj
    ? getHouseInterpretation({
        houseNumber: selectedHouseObj.houseNumber,
        sign: selectedHouseObj.sign,
        planets: selectedHouseObj.planets,
        chartId: system === 'vedic' ? selectedVarga : 'D1',
        system,
      })
    : null;
  const isSelectedHouseLocked =
    !isPremium &&
    selectedInterpretation !== null &&
    !FREE_CHART_HOUSES.has(selectedInterpretation.houseNumber);
  const visibleDoshas = showAllDoshas ? insights.doshas : insights.doshas.slice(0, 2);
  const hiddenDoshaCount = Math.max(0, insights.doshas.length - visibleDoshas.length);
  const visibleYogas = showAllYogas ? insights.yogas : insights.yogas.slice(0, 2);
  const hiddenYogaCount = Math.max(0, insights.yogas.length - visibleYogas.length);

  return (
    <View style={styles.container}>
      <TourTarget id="birth_chart">
      <View
        style={[
          styles.card,
          { backgroundColor: ink.surface, borderColor: ink.border },
          ink.isGlass && (getGlassCardStyle(theme, Platform.OS === 'web') as object),
        ]}
      >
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
                  ? `${insights.chartBasis === 'lagna' && insights.lagnaSign ? `Lagna: ${insights.lagnaSign} · ` : 'Chandra Kundli · '}${labels.rashiLabel}: ${insights.rashi} · ${insights.nakshatra} (${labels.padaLabel} ${insights.pada}${insights.timeKnown ? '' : ' est.'})`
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
          <SlidingSegmentedToggle
            compact
            value={system}
            onChange={(next) => {
              setSelectedHouseNumber(null);
              setSystem(next);
            }}
            style={{ width: 152 }}
            options={[
              {
                value: 'vedic',
                label: labels.systemVedic,
                accessibilityLabel: 'Use Vedic Sidereal astrology',
              },
              {
                value: 'western',
                label: labels.systemWestern,
                accessibilityLabel: 'Use Western Tropical astrology',
              },
            ]}
          />
        </View>

        <View style={styles.modeSwitchRow}>
          <Text style={[styles.modeSwitchLabel, { color: ink.muted }]}>{t.chart.planetViewLabel}</Text>
          <SlidingSegmentedToggle
            compact
            value={showSymbols ? 'symbols' : 'codes'}
            onChange={(next) => setShowSymbols(next === 'symbols')}
            style={{ width: 146 }}
            options={[
              {
                value: 'symbols',
                label: t.chart.symbols,
                accessibilityLabel: 'Show pictorial planet symbols',
              },
              {
                value: 'codes',
                label: t.chart.codes,
                accessibilityLabel: 'Show short planet codes',
              },
            ]}
          />
        </View>

        {system === 'vedic' ? (
          <>
            <View style={styles.vargaRow}>
              {VARGA_CHARTS.map((chart) => {
                const active = chart.id === selectedVarga;
                return (
                  <CosmicPressable
                    key={chart.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${chart.id} ${chart.sanskritName} chart`}
                    accessibilityState={{ selected: active }}
                    activeScale={0.9}
                    style={[
                      styles.vargaPill,
                      { backgroundColor: ink.surfaceAlt, borderColor: ink.border },
                      active && {
                        backgroundColor: theme.accent,
                        borderColor: theme.accent,
                      },
                    ]}
                    onPress={() => {
                      animateLayoutTransition();
                      setSelectedHouseNumber(null);
                      setModalMounted(false);
                      setSelectedVarga(chart.id);
                    }}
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
                  </CosmicPressable>
                );
              })}
            </View>
            <Text style={[styles.vargaDescText, { color: ink.secondary }]}>
              <Text style={{ color: theme.accent, fontWeight: '700' }}>
                {activeVargaMeta.id} · {activeVargaLocalized.title}:{' '}
              </Text>
              {activeVargaLocalized.purpose}
            </Text>
            <CosmicFadeView triggerKey={`${system}:${selectedVarga}:${showSymbols ? 's' : 'c'}`}>
              <Animated.View
                style={[
                  styles.chartStage,
                  {
                    opacity: chartOpacity,
                    transform: [{ scale: chartScale }],
                  },
                ]}
              >
                <NorthIndianKundliSvg
                  houses={activeVedicHouses}
                  showSymbols={showSymbols}
                  accentColor={theme.accent}
                  isLight={ink.isLight}
                  isPremium={isPremium}
                  selectedHouse={selectedHouseNumber}
                  onSelectHouse={openHouseModal}
                />
                {!hasTappedHouse && !rippleHouse ? (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.houseCueRing,
                      {
                        borderColor: theme.accent,
                        transform: [
                          { translateX: getHouseOriginOffset(1, 'vedic').x },
                          { translateY: getHouseOriginOffset(1, 'vedic').y },
                          {
                            scale: cuePulse.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0.75, 1.35],
                            }),
                          },
                        ],
                        opacity: cuePulse.interpolate({
                          inputRange: [0, 0.5, 1],
                          outputRange: [0.75, 0.35, 0],
                        }),
                      },
                    ]}
                  />
                ) : null}
                {rippleHouse ? (
                  <Animated.View
                    key={rippleHouse.key}
                    pointerEvents="none"
                    style={[
                      styles.houseRipple,
                      {
                        borderColor: theme.accent,
                        backgroundColor: theme.accentSoft,
                        transform: [
                          { translateX: rippleHouse.x },
                          { translateY: rippleHouse.y },
                          {
                            scale: rippleProgress.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0.35, 2.35],
                            }),
                          },
                        ],
                        opacity: rippleProgress.interpolate({
                          inputRange: [0, 0.25, 1],
                          outputRange: [0.95, 0.65, 0],
                        }),
                      },
                    ]}
                  />
                ) : null}
              </Animated.View>
            </CosmicFadeView>
          </>
        ) : (
          <CosmicFadeView triggerKey={`${system}:${showSymbols ? 's' : 'c'}`}>
            <Animated.View
              style={[
                styles.chartStage,
                {
                  opacity: chartOpacity,
                  transform: [{ scale: chartScale }],
                },
              ]}
            >
              <WesternNatalWheelSvg
                houses={insights.westernHouses}
                sunSign={insights.westernSunSign}
                moonSign={insights.westernMoonSign}
                sunLabel={labels.sunLabel.toUpperCase()}
                moonLabel={labels.moonLabel.toUpperCase()}
                showSymbols={showSymbols}
                accentColor={theme.accent}
                isLight={ink.isLight}
                isPremium={isPremium}
                selectedHouse={selectedHouseNumber}
                onSelectHouse={openHouseModal}
              />
              {rippleHouse ? (
                <Animated.View
                  key={rippleHouse.key}
                  pointerEvents="none"
                  style={[
                    styles.houseRipple,
                    {
                      borderColor: theme.accent,
                      backgroundColor: theme.accentSoft,
                      transform: [
                        { translateX: rippleHouse.x },
                        { translateY: rippleHouse.y },
                        {
                          scale: rippleProgress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.35, 2.35],
                          }),
                        },
                      ],
                      opacity: rippleProgress.interpolate({
                        inputRange: [0, 0.25, 1],
                        outputRange: [0.95, 0.65, 0],
                      }),
                    },
                  ]}
                />
              ) : null}
            </Animated.View>
          </CosmicFadeView>
        )}

        <View style={[styles.tapCuePill, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
          <Ionicons name="hand-left-outline" size={13} color={theme.accent} />
          <Text style={[styles.tapCueText, { color: theme.accent }]}>
            {hasTappedHouse
              ? 'Tap any house to switch reading'
              : 'Tap any house block to see its meaning'}
          </Text>
        </View>

        <View style={styles.tierLegendRow}>
          <TierBadge tier="free" isLight={ink.isLight} labelOverride="Free · H1, H7, H10" alwaysExpanded />
          <TierBadge
            tier="plus"
            unlocked={isPremium}
            isLight={ink.isLight}
            labelOverride={isPremium ? 'Plus · All 12 Active' : 'Plus · All 12 Houses'}
            alwaysExpanded
          />
        </View>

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
      </TourTarget>

      <TourTarget id="doshas_yogas">
      <View
        style={[
          styles.card,
          { backgroundColor: ink.surface, borderColor: ink.border },
          ink.isGlass && (getGlassCardStyle(theme, Platform.OS === 'web') as object),
        ]}
      >
        <View style={styles.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
            <Text style={[styles.sectionTitle, { color: ink.primary, flexShrink: 1 }]}>
              {t.chart.doshaTitle}
            </Text>
            <TierBadge tier="plus" unlocked={isPremium} isLight={ink.isLight} />
          </View>
          <Text
            numberOfLines={1}
            style={[styles.badge, { color: theme.accent, backgroundColor: theme.accentSoft }]}
          >
            {`${insights.activeDoshaCount}/${insights.totalDoshaCount} ${insights.timeKnown ? 'active' : 'est.'}`}
          </Text>
        </View>
        {!insights.timeKnown ? (
          <View
            style={[
              styles.accuracyNoteBox,
              { backgroundColor: ink.warningBg, borderColor: 'transparent' },
            ]}
          >
            <Ionicons name="time-outline" size={14} color={ink.warningInk} />
            <Text style={[styles.accuracyNoteText, { color: ink.warningInk }]}>
              {language === 'hi'
                ? 'दोपहर के अनुमान से — सटीक दोष और योग के लिए जन्म समय जोड़ें।'
                : language === 'bn'
                ? 'দুপুরের আনুমানিক হিসাব — সঠিক দোষ ও যোগ জানতে জন্ম সময় যোগ করুন।'
                : language === 'mr'
                ? 'दुपारच्या अंदाजावरून — अचूक दोष व योगासाठी जन्मवेळ जोडा.'
                : language === 'ta'
                ? 'மதிய நேரக் கணிப்பு — துல்லியமான தோஷம்/யோகத்திற்கு பிறந்த நேரத்தைச் சேர்க்கவும்.'
                : language === 'gu'
                ? 'બપોરના અંદાજ પરથી — ચોક્કસ દોષ અને યોગ માટે જન્મ સમય ઉમેરો.'
                : 'Estimated from noon — add your exact birth time to confirm Doshas, Pada & Yogas.'}
            </Text>
          </View>
        ) : null}
        <View style={styles.doshaList}>
          {insights.doshas.slice(0, 2).map((d, idx) => {
            const isPlusRow = idx >= 1;
            return (
              <View
                key={d.name}
                style={[
                  styles.doshaRow,
                  {
                    backgroundColor: ink.surfaceAlt,
                    borderColor: isPlusRow
                      ? ink.isLight
                        ? 'rgba(217, 119, 6, 0.34)'
                        : 'rgba(251, 191, 36, 0.32)'
                      : ink.border,
                    borderWidth: isPlusRow ? 1 : 0,
                  },
                ]}
              >
                <View style={styles.doshaHeader}>
                  <View style={styles.doshaTitleLeft}>
                    {d.present ? <EnragingSunFlare size={20} /> : null}
                    <Text style={[styles.doshaName, { color: ink.primary }]}>{d.name}</Text>
                    <TierBadge
                      tier={isPlusRow ? 'plus' : 'free'}
                      unlocked
                      isLight={ink.isLight}
                    />
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      d.present
                        ? { backgroundColor: theme.accentSoft }
                        : { backgroundColor: ink.positiveBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: d.present ? theme.accent : ink.positiveInk },
                      ]}
                    >
                      {d.present ? t.chart.present : t.chart.clear}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.doshaSummary, { color: ink.secondary }]}>
                  {withInlineEmojis(d.summary, 3)}
                </Text>
              </View>
            );
          })}

          {insights.doshas.length > 2 ? (
            <SmoothCollapsible expanded={showAllDoshas} estimatedMaxHeight={1600}>
              <View style={styles.doshaList}>
                {insights.doshas.slice(2).map((d) => (
                  <View
                    key={d.name}
                    style={[
                      styles.doshaRow,
                      {
                        backgroundColor: ink.surfaceAlt,
                        borderColor: ink.isLight
                          ? 'rgba(217, 119, 6, 0.34)'
                          : 'rgba(251, 191, 36, 0.32)',
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <View style={styles.doshaHeader}>
                      <View style={styles.doshaTitleLeft}>
                        {d.present ? <EnragingSunFlare size={20} /> : null}
                        <Text style={[styles.doshaName, { color: ink.primary }]}>{d.name}</Text>
                        <TierBadge tier="plus" unlocked={isPremium} isLight={ink.isLight} />
                      </View>
                      <View
                        style={[
                          styles.statusPill,
                          d.present
                            ? { backgroundColor: theme.accentSoft }
                            : { backgroundColor: ink.positiveBg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            { color: d.present ? theme.accent : ink.positiveInk },
                          ]}
                        >
                          {d.present ? t.chart.present : t.chart.clear}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.doshaSummary, { color: ink.secondary }]}>
                      {withInlineEmojis(d.summary, 3)}
                    </Text>
                  </View>
                ))}
              </View>
            </SmoothCollapsible>
          ) : null}

          {insights.doshas.length > 2 ? (
            <CosmicPressable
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
                  : `More (${Math.max(0, insights.doshas.length - 2)} more · See all ${insights.doshas.length})`}
              </Text>
              <RotatingChevron expanded={showAllDoshas} color={theme.accent} size={15} />
            </CosmicPressable>
          ) : null}

          {!isPremium ? (
            <>
              {!doshaPeekUnlocked ? (
                <View style={[styles.lockedInsightRow, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
                  <Text style={[styles.doshaName, { color: ink.primary }]}>{t.chart.hiddenDosha2}</Text>
                  <CosmicTokenBadge
                    pill
                    value="5"
                    label="Cosmic Tokens"
                    iconSize={12}
                    fontSize={11}
                    color={theme.accent}
                    textColor={theme.accent}
                    backgroundColor={theme.accentSoft}
                    borderColor={theme.accentBorder}
                  />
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
                    <CosmicTokenIcon size={14} color={theme.accent} />
                    <Text style={[styles.inlineUnlockText, { color: theme.accent }]}>
                      {tokensBalance >= 5
                        ? `${t.chart.revealDoshasPrefix} · 5/${tokensBalance}`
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
                    <Ionicons name="sparkles-outline" size={15} color={ink.btnInk} />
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
      </TourTarget>

      <View
        style={[
          styles.card,
          { backgroundColor: ink.surface, borderColor: ink.border },
          ink.isGlass && (getGlassCardStyle(theme, Platform.OS === 'web') as object),
        ]}
      >
        <View style={styles.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
            <Text style={[styles.sectionTitle, { color: ink.primary, flexShrink: 1 }]}>
              {yogaLabels.title}
            </Text>
            <TierBadge tier="plus" unlocked={isPremium} isLight={ink.isLight} />
          </View>
          <Text
            numberOfLines={1}
            style={[
              styles.badge,
              {
                color: ink.positiveInk,
                backgroundColor: ink.positiveBg,
              },
            ]}
          >
            {`${insights.activeYogaCount}/${insights.totalYogaCount} ${yogaLabels.active.toLowerCase()}`}
          </Text>
        </View>
        <View style={styles.doshaList}>
          {insights.yogas.slice(0, 2).map((y) => (
            <View key={y.id} style={[styles.doshaRow, { backgroundColor: ink.surfaceAlt, borderColor: ink.border }]}>
              <View style={styles.doshaHeader}>
                <View style={styles.doshaTitleLeft}>
                  <Ionicons
                    name={y.present ? 'sparkles' : 'ellipse-outline'}
                    size={15}
                    color={y.present ? ink.positiveInk : ink.muted}
                  />
                  <Text style={[styles.doshaName, { color: ink.primary }]}>{y.name}</Text>
                  <TierBadge tier="free" unlocked isLight={ink.isLight} />
                </View>
                <View
                  style={[
                    styles.statusPill,
                    y.present
                      ? { backgroundColor: ink.positiveBg }
                      : { backgroundColor: ink.subtleBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      { color: y.present ? ink.positiveInk : ink.muted },
                    ]}
                  >
                    {y.present ? yogaLabels.active : yogaLabels.notActive}
                  </Text>
                </View>
              </View>
              <Text style={[styles.doshaSummary, { color: ink.secondary }]}>
                {withInlineEmojis(y.summary, 3)}
              </Text>
            </View>
          ))}

          {insights.yogas.length > 2 ? (
            <SmoothCollapsible expanded={showAllYogas} estimatedMaxHeight={1600}>
              <View style={styles.doshaList}>
                {insights.yogas.slice(2).map((y) => (
                  <View
                    key={y.id}
                    style={[
                      styles.doshaRow,
                      {
                        backgroundColor: ink.surfaceAlt,
                        borderColor: ink.isLight
                          ? 'rgba(217, 119, 6, 0.34)'
                          : 'rgba(251, 191, 36, 0.32)',
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <View style={styles.doshaHeader}>
                      <View style={styles.doshaTitleLeft}>
                        <Ionicons
                          name={y.present ? 'sparkles' : 'ellipse-outline'}
                          size={15}
                          color={y.present ? ink.positiveInk : ink.muted}
                        />
                        <Text style={[styles.doshaName, { color: ink.primary }]}>{y.name}</Text>
                        <TierBadge tier="plus" unlocked={isPremium} isLight={ink.isLight} />
                      </View>
                      <View
                        style={[
                          styles.statusPill,
                          y.present
                            ? { backgroundColor: ink.positiveBg }
                            : { backgroundColor: ink.subtleBg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            { color: y.present ? ink.positiveInk : ink.muted },
                          ]}
                        >
                          {y.present ? yogaLabels.active : yogaLabels.notActive}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.doshaSummary, { color: ink.secondary }]}>
                      {withInlineEmojis(y.summary, 3)}
                    </Text>
                  </View>
                ))}
              </View>
            </SmoothCollapsible>
          ) : null}

          {insights.yogas.length > 2 ? (
            <CosmicPressable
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
              <Text style={[styles.moreToggleText, { color: ink.positiveInk }]}>
                {showAllYogas
                  ? 'Show less'
                  : `More (${Math.max(0, insights.yogas.length - 2)} more · See all ${insights.yogas.length})`}
              </Text>
              <RotatingChevron
                expanded={showAllYogas}
                color={ink.positiveInk}
                size={15}
              />
            </CosmicPressable>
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

      <View
        style={[
          styles.card,
          { backgroundColor: ink.surface, borderColor: ink.border },
          ink.isGlass && (getGlassCardStyle(theme, Platform.OS === 'web') as object),
        ]}
      >
        <Text style={[styles.sectionTitle, { color: ink.primary }]}>{t.chart.lifeAreasTitle}</Text>
        {insights.love ? (
          <InsightBlock planet="venus" title={t.chart.loveConnections} text={insights.love} tier="free" />
        ) : null}
        {insights.career ? (
          <InsightBlock planet="mercury" title={t.chart.careerFocus} text={insights.career} tier="free" />
        ) : null}
        {isPremium ? (
          <>
            {insights.health ? (
              <InsightBlock planet="mars" title={t.chart.healthBattery} text={insights.health} tier="plus" />
            ) : null}
            {insights.wealth ? (
              <InsightBlock planet="jupiter" title={t.chart.wealthOpps} text={insights.wealth} tier="plus" />
            ) : null}
            {insights.obstacles ? (
              <InsightBlock planet="saturn" title={t.chart.obstaclesTwists} text={insights.obstacles} tier="plus" />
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
                <Ionicons name="sparkles-outline" size={15} color={ink.btnInk} />
                <Text style={[styles.inlineUnlockText, { color: ink.btnInk }]}>
                  {t.chart.unlockAll5.replace(/^✨\s*/, '')}
                </Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>

      <Modal
        visible={modalMounted && selectedInterpretation !== null}
        transparent
        animationType="none"
        accessibilityLabel="House interpretation"
        onRequestClose={closeHouseModal}
      >
        <Animated.View
          style={[styles.houseModalBackdrop, { opacity: backdropOpacity }]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityRole="button"
            accessibilityLabel="Close house interpretation modal"
            onPress={closeHouseModal}
          />
          {selectedInterpretation ? (
            <Animated.View
              style={[
                styles.houseModalCard,
                {
                  backgroundColor: ink.isLight ? '#FFFDF9' : '#131735',
                  borderColor: theme.accentBorder,
                  opacity: cardProgress,
                  transform: [
                    { translateX: cardOriginX },
                    { translateY: cardOriginY },
                    { scale: cardScale },
                  ],
                },
              ]}
            >
              <View style={styles.houseModalHeader}>
                <MiniHouseBlockPreview
                  system={system}
                  houseNumber={selectedInterpretation.houseNumber}
                  accentColor={theme.accent}
                  isLight={ink.isLight}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.houseBadgeRow}>
                    <Text
                      style={[
                        styles.houseNumBadge,
                        { color: theme.accent, backgroundColor: theme.accentSoft },
                      ]}
                    >
                      {`H${selectedInterpretation.houseNumber}`}
                    </Text>
                    <TierBadge
                      tier={
                        FREE_CHART_HOUSES.has(selectedInterpretation.houseNumber)
                          ? 'free'
                          : 'plus'
                      }
                      unlocked={isPremium}
                      isLight={ink.isLight}
                    />
                    <Text style={[styles.houseSignTag, { color: ink.secondary }]}>
                      {system === 'vedic'
                        ? `${selectedInterpretation.chartId} · ${selectedInterpretation.houseSanskrit}`
                        : 'Western Natal'}
                    </Text>
                  </View>
                  <Text style={[styles.houseModalTitle, { color: ink.primary }]}>
                    {`${selectedInterpretation.houseTitle} · ${selectedInterpretation.sign}`}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close house meaning"
                  hitSlop={10}
                  style={[styles.houseCloseBtn, { backgroundColor: ink.surfaceAlt }]}
                  onPress={closeHouseModal}
                >
                  <Ionicons name="close" size={18} color={ink.primary} />
                </Pressable>
              </View>

              <ScrollView
                style={styles.houseModalScroll}
                contentContainerStyle={styles.houseModalScrollContent}
                showsVerticalScrollIndicator={false}
              >
                <Animated.View
                  style={{
                    gap: 12,
                    opacity: contentOpacity,
                    transform: [
                      { translateX: contentShiftX },
                      { translateY: contentShiftY },
                    ],
                  }}
                >
                <View
                  style={[
                    styles.houseMetaStrip,
                    { backgroundColor: ink.surfaceAlt },
                  ]}
                >
                  <Text style={[styles.houseMetaStripText, { color: ink.secondary }]}>
                    {`${selectedInterpretation.signRuler}-ruled · ${selectedInterpretation.signElement} · ${selectedInterpretation.signModality}`}
                  </Text>
                </View>

                <Text style={[styles.houseModalSummary, { color: ink.primary }]}>
                  {selectedInterpretation.houseSummary}
                </Text>
                <Text style={[styles.houseLensText, { color: ink.muted }]}>
                  {selectedInterpretation.chartLensNote}
                </Text>

                {isSelectedHouseLocked ? (
                  <View
                    style={[
                      styles.lockedHouseBox,
                      {
                        backgroundColor: theme.accentSoft,
                        borderColor: theme.accentBorder,
                      },
                    ]}
                  >
                    <View style={styles.lockedHouseTop}>
                      <Ionicons name="lock-closed" size={18} color={theme.accent} />
                      <Text style={[styles.lockedHouseTitle, { color: ink.primary }]}>
                        {`Unlock House ${selectedInterpretation.houseNumber} with Cosmic Plus`}
                      </Text>
                    </View>
                    <Text style={[styles.lockedHouseBody, { color: ink.secondary }]}>
                      {selectedInterpretation.planets.length > 0
                        ? `Contains ${selectedInterpretation.planets
                            .map((p) => (p.retrograde ? `${p.name} (R)` : p.name))
                            .join(', ')}. Upgrade to read full planet-in-house meanings, dignities, and conjunction yogas across all 12 houses.`
                        : `Ruled by ${selectedInterpretation.signRuler}. Upgrade to unlock all 12 interactive houses across D1–D12 & Western charts.`}
                    </Text>
                    <Text style={[styles.lockedHouseHint, { color: ink.muted }]}>
                      Free plan includes H1 (Self), H7 (Love & Marriage), and H10 (Career).
                    </Text>
                    {onUnlockPress ? (
                      <CosmicPressable
                        accessibilityRole="button"
                        accessibilityLabel="Unlock all 12 interactive chart houses with Cosmic Plus"
                        activeScale={0.96}
                        style={[styles.inlineUnlockBtn, { backgroundColor: theme.accent }]}
                        onPress={() => {
                          closeHouseModal();
                          setTimeout(() => onUnlockPress(), 220);
                        }}
                      >
                        <Ionicons name="sparkles-outline" size={15} color={ink.btnInk} />
                        <Text style={[styles.inlineUnlockText, { color: ink.btnInk }]}>
                          Unlock All 12 Houses with Plus
                        </Text>
                      </CosmicPressable>
                    ) : null}
                  </View>
                ) : (
                  <>
                    {selectedInterpretation.conjunctions.length > 0 ? (
                      <View style={styles.houseSectionBlock}>
                        <Text style={[styles.houseSectionLabel, { color: theme.accent }]}>
                          ✨ Planetary Conjunction
                        </Text>
                        {selectedInterpretation.conjunctions.map((conj) => (
                          <View
                            key={conj.codes.join('+')}
                            style={[
                              styles.conjunctionBox,
                              {
                                backgroundColor: theme.accentSoft,
                                borderLeftColor: theme.accent,
                              },
                            ]}
                          >
                            <Text style={[styles.conjunctionTitle, { color: ink.primary }]}>
                              {conj.title}
                            </Text>
                            <Text style={[styles.conjunctionText, { color: ink.secondary }]}>
                              {conj.meaning}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    {selectedInterpretation.planets.length > 0 ? (
                      <View style={styles.houseSectionBlock}>
                        <Text style={[styles.houseSectionLabel, { color: theme.accent }]}>
                          {`Planets in House ${selectedInterpretation.houseNumber}`}
                        </Text>
                        {selectedInterpretation.planets.map((planet) => {
                          const dignityColor =
                            planet.dignity === 'Exalted'
                              ? ink.positiveInk
                              : planet.dignity === 'Own Sign'
                                ? theme.accent
                                : planet.dignity === 'Debilitated'
                                  ? ink.warningInk
                                  : null;
                          const dignityBg =
                            planet.dignity === 'Exalted'
                              ? ink.positiveBg
                              : planet.dignity === 'Own Sign'
                                ? theme.accentSoft
                                : planet.dignity === 'Debilitated'
                                  ? ink.warningBg
                                  : 'transparent';
                          return (
                            <View
                              key={planet.rawCode}
                              style={[
                                styles.planetDetailCard,
                                { backgroundColor: ink.surfaceAlt },
                              ]}
                            >
                              <View style={styles.planetDetailHeader}>
                                <Svg width={18} height={18} viewBox="-9 -9 18 18">
                                  <GrahaGlyph
                                    rawCode={planet.rawCode}
                                    x={0}
                                    y={0}
                                    isLight={ink.isLight}
                                  />
                                </Svg>
                                <Text style={[styles.planetDetailName, { color: ink.primary }]}>
                                  {system === 'vedic'
                                    ? `${planet.name} (${planet.sanskrit})`
                                    : planet.name}
                                </Text>
                                {planet.retrograde ? (
                                  <Text
                                    style={[
                                      styles.dignityPill,
                                      {
                                        color: ink.isLight ? '#BE123C' : '#FDA4AF',
                                        backgroundColor: ink.isLight
                                          ? 'rgba(244, 63, 94, 0.12)'
                                          : 'rgba(244, 63, 94, 0.18)',
                                      },
                                    ]}
                                  >
                                    Retrograde
                                  </Text>
                                ) : null}
                                {planet.dignity && dignityColor ? (
                                  <Text
                                    style={[
                                      styles.dignityPill,
                                      {
                                        color: dignityColor,
                                        backgroundColor: dignityBg,
                                      },
                                    ]}
                                  >
                                    {planet.dignity}
                                  </Text>
                                ) : null}
                              </View>
                              <Text style={[styles.planetDetailBody, { color: ink.primary }]}>
                                {planet.inHouseMeaning}
                              </Text>
                              <Text style={[styles.planetDetailSub, { color: ink.secondary }]}>
                                {planet.inSignMeaning}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    ) : null}

                    {selectedInterpretation.emptyNote ? (
                      <View style={[styles.planetDetailCard, { backgroundColor: ink.surfaceAlt }]}>
                        <Text style={[styles.planetDetailBody, { color: ink.secondary }]}>
                          {selectedInterpretation.emptyNote}
                        </Text>
                      </View>
                    ) : null}
                  </>
                )}

                <Text style={[styles.houseAttributionNote, { color: ink.muted }]}>
                  {selectedInterpretation.attributionNote}
                </Text>
                </Animated.View>
              </ScrollView>

              <View style={styles.houseNavRow}>
                <CosmicPressable
                  accessibilityRole="button"
                  accessibilityLabel="View previous house"
                  activeScale={0.93}
                  style={[styles.houseNavBtn, { backgroundColor: ink.surfaceAlt }]}
                  onPress={() => stepHouse(-1)}
                >
                  <Ionicons name="chevron-back" size={16} color={theme.accent} />
                  <Text style={[styles.houseNavBtnText, { color: ink.primary }]}>
                    {(() => {
                      const prevH =
                        ((selectedInterpretation.houseNumber - 2 + 12) % 12) + 1;
                      if (FREE_CHART_HOUSES.has(prevH)) return `H${prevH}`;
                      return isPremium ? `H${prevH} ✦` : `H${prevH} 🔒`;
                    })()}
                  </Text>
                </CosmicPressable>
                <CosmicPressable
                  accessibilityRole="button"
                  accessibilityLabel="View next house"
                  activeScale={0.93}
                  style={[styles.houseNavBtn, { backgroundColor: ink.surfaceAlt }]}
                  onPress={() => stepHouse(1)}
                >
                  <Text style={[styles.houseNavBtnText, { color: ink.primary }]}>
                    {(() => {
                      const nextH = (selectedInterpretation.houseNumber % 12) + 1;
                      if (FREE_CHART_HOUSES.has(nextH)) return `H${nextH}`;
                      return isPremium ? `H${nextH} ✦` : `H${nextH} 🔒`;
                    })()}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={theme.accent} />
                </CosmicPressable>
              </View>
            </Animated.View>
          ) : null}
        </Animated.View>
      </Modal>
    </View>
  );
}

function InsightBlock({
  planet,
  title,
  text,
  tier,
}: {
  planet: PlanetIconId;
  title: string;
  text: string;
  tier?: 'free' | 'plus';
}) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(text.trim().length > 72);
  const isPlus = tier === 'plus';

  return (
    <View
      style={[
        styles.insightBlock,
        {
          backgroundColor: ink.surfaceAlt,
          borderColor: isPlus
            ? ink.isLight
              ? 'rgba(217, 119, 6, 0.34)'
              : 'rgba(251, 191, 36, 0.32)'
            : ink.border,
          borderWidth: isPlus ? 1 : 0,
        },
      ]}
    >
      <View style={[styles.insightHeader, { justifyContent: 'space-between' }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          <PlanetIcon planet={planet} size={18} />
          <Text style={[styles.insightTitle, { color: ink.primary }]}>{title}</Text>
        </View>
        {tier ? <TierBadge tier={tier} unlocked isLight={ink.isLight} /> : null}
      </View>
      <SmoothExpandableText
        expanded={expanded}
        collapsedHeight={42}
        onOverflowChange={setOverflows}
      >
        <Text style={[styles.insightText, { color: ink.secondary }]}>
          {withInlineEmojis(text, 10)}
        </Text>
      </SmoothExpandableText>
      {overflows ? (
        <CosmicPressable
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
          <RotatingChevron expanded={expanded} color={theme.accent} size={13} />
        </CosmicPressable>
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
    fontWeight: '700',
    color: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    flexShrink: 0,
    ...(Platform.OS === 'web' ? ({ whiteSpace: 'nowrap' } as object) : {}),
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
    borderWidth: 1,
    borderColor: COLORS.border,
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
    gap: 10,
  },
  doshaRow: {
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 6,
  },
  doshaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  doshaTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  doshaName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flexShrink: 1,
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
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 6,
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
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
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
  tierLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: -2,
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: 1,
    gap: 0,
  },
  tierBadgeCompact: {
    width: 20,
    height: 20,
    paddingHorizontal: 0,
    paddingVertical: 0,
    justifyContent: 'center',
  },
  tierDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  tierBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  tapHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: -2,
  },
  chartStage: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  houseRipple: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
  },
  houseCueRing: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
  },
  tapCuePill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 2,
  },
  tapCueText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  tapHintText: {
    fontSize: 11.5,
    fontWeight: '500',
    textAlign: 'center',
  },
  houseModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 10, 26, 0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  houseModalCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '84%',
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  houseModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  miniChartBox: {
    width: 64,
    height: 64,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  houseBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  houseNumBadge: {
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  houseSignTag: {
    fontSize: 12,
    fontWeight: '600',
  },
  houseModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 23,
  },
  houseCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  houseModalScroll: {
    flexGrow: 0,
  },
  houseModalScrollContent: {
    gap: 12,
    paddingBottom: 6,
  },
  houseMetaStrip: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  houseMetaStripText: {
    fontSize: 12,
    fontWeight: '600',
  },
  houseModalSummary: {
    fontSize: 14,
    lineHeight: 20.5,
  },
  houseLensText: {
    fontSize: 12,
    lineHeight: 17,
    fontStyle: 'italic',
    marginTop: -6,
  },
  houseSectionBlock: {
    gap: 8,
  },
  houseSectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  conjunctionBox: {
    borderLeftWidth: 3,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  conjunctionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  conjunctionText: {
    fontSize: 13,
    lineHeight: 19,
  },
  planetDetailCard: {
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 5,
  },
  planetDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },
  planetDetailName: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  dignityPill: {
    fontSize: 10.5,
    fontWeight: '800',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  planetDetailBody: {
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  planetDetailSub: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  houseAttributionNote: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
    marginTop: 4,
  },
  lockedHouseBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  lockedHouseTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lockedHouseTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
  },
  lockedHouseBody: {
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  lockedHouseHint: {
    fontSize: 11.5,
    lineHeight: 16,
    fontStyle: 'italic',
  },
  houseNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 2,
  },
  houseNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  houseNavBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
