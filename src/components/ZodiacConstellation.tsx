import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { ZODIAC_CONSTELLATIONS } from '../data/constellations';
import { COLORS, getThemeInk } from '../theme/colors';
import { useCosmicTheme } from '../theme/ThemeContext';
import { ZodiacSignId } from '../utils/zodiac';

interface ZodiacConstellationProps {
  signId: ZodiacSignId;
  signName?: string;
  dateRange?: string;
  compact?: boolean;
}

export function ZodiacConstellation({
  signId,
  signName,
  dateRange,
  compact = false,
}: ZodiacConstellationProps) {
  const { theme } = useCosmicTheme();
  const data = ZODIAC_CONSTELLATIONS[signId];
  const floatAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.65)).current;

  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.65,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    floatLoop.start();
    pulseLoop.start();
    return () => {
      floatLoop.stop();
      pulseLoop.stop();
    };
  }, [floatAnim, pulseAnim]);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [compact ? -2 : -4, compact ? 2 : 4],
  });

  if (compact) {
    const isLight = Boolean(theme.isLight);
    const lineColor = isLight ? theme.accent : '#F5C451';
    return (
      <Animated.View
        style={[
          styles.compactWrap,
          { transform: [{ translateY }], opacity: pulseAnim },
        ]}
      >
        <Svg width={92} height={60} viewBox="0 0 220 140">
          {data.lines.map(([a, b], idx) => (
            <Line
              key={`l-${idx}`}
              x1={data.stars[a].x}
              y1={data.stars[a].y}
              x2={data.stars[b].x}
              y2={data.stars[b].y}
              stroke={lineColor}
              strokeOpacity={isLight ? 0.78 : 0.48}
              strokeWidth={isLight ? 2.6 : 2}
              strokeLinecap="round"
            />
          ))}
          {data.stars.map((star, idx) => (
            <React.Fragment key={`s-${idx}`}>
              <Circle
                cx={star.x}
                cy={star.y}
                r={star.r * 2.2}
                fill={lineColor}
                fillOpacity={isLight ? 0.24 : 0.22}
              />
              <Circle
                cx={star.x}
                cy={star.y}
                r={isLight ? star.r * 1.2 : star.r}
                fill={lineColor}
              />
            </React.Fragment>
          ))}
        </Svg>
      </Animated.View>
    );
  }

  const isLight = Boolean(theme.isLight);
  const ink = getThemeInk(theme);
  const heroGradient: readonly [string, string, string] = theme.isGlass
    ? isLight
      ? ['rgba(255, 255, 255, 0.36)', 'rgba(255, 255, 255, 0.24)', 'rgba(255, 255, 255, 0.30)']
      : ['rgba(16, 18, 44, 0.44)', 'rgba(22, 26, 58, 0.34)', 'rgba(16, 18, 44, 0.40)']
    : isLight
    ? theme.id === 'sky_opal'
      ? ['#EEF5FF', '#E4EEFF', '#E8F7F4']
      : ['#FFF8EE', '#FCEEE0', '#F7EBF2']
    : ['#12193B', '#1B2552', '#101633'];

  return (
    <LinearGradient
      colors={heroGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.heroCard,
        !theme.isGlass &&
          isLight && {
            shadowColor: '#1E1633',
            shadowOpacity: 0.05,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 3 },
            elevation: 2,
          },
      ]}
    >
      <Animated.View
        style={[
          styles.svgBox,
          { transform: [{ translateY }], opacity: pulseAnim },
        ]}
      >
        <Svg width={86} height={52} viewBox="0 0 220 140">
          <Circle
            cx={110}
            cy={70}
            r={62}
            stroke={isLight ? theme.accent : 'rgba(160, 169, 209, 0.2)'}
            strokeOpacity={isLight ? 0.22 : 1}
            strokeWidth={1.5}
            strokeDasharray="4 6"
            fill="none"
          />
          {data.lines.map(([a, b], idx) => (
            <Line
              key={`l-${idx}`}
              x1={data.stars[a].x}
              y1={data.stars[a].y}
              x2={data.stars[b].x}
              y2={data.stars[b].y}
              stroke={theme.accent}
              strokeOpacity={isLight ? 0.8 : 0.68}
              strokeWidth={isLight ? 2.6 : 2.4}
              strokeLinecap="round"
            />
          ))}
          {data.stars.map((star, idx) => (
            <React.Fragment key={`s-${idx}`}>
              <Circle
                cx={star.x}
                cy={star.y}
                r={star.r * 2.5}
                fill={theme.accent}
                fillOpacity={isLight ? 0.2 : 0.24}
              />
              <Circle
                cx={star.x}
                cy={star.y}
                r={star.r * 1.15}
                fill={isLight ? theme.accent : '#F7F8FC'}
              />
            </React.Fragment>
          ))}
        </Svg>
      </Animated.View>

      {signName ? (
        <View style={styles.captionCol}>
          <Text style={[styles.captionTitle, { color: theme.accent }]} numberOfLines={1}>
            {signName} Constellation
          </Text>
          {dateRange ? (
            <Text style={[styles.captionDate, { color: ink.secondary }]}>{dateRange}</Text>
          ) : null}
        </View>
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  compactWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 12,
    overflow: 'hidden',
  },
  svgBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  captionCol: {
    flex: 1,
    gap: 2,
  },
  captionTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.accent,
    letterSpacing: 0.3,
  },
  captionDate: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
});
