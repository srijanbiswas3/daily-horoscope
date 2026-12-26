import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { ZODIAC_CONSTELLATIONS } from '../data/constellations';
import { COLORS } from '../theme/colors';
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
              stroke="rgba(245, 196, 81, 0.45)"
              strokeWidth={2}
            />
          ))}
          {data.stars.map((star, idx) => (
            <React.Fragment key={`s-${idx}`}>
              <Circle
                cx={star.x}
                cy={star.y}
                r={star.r * 2.1}
                fill="rgba(245, 196, 81, 0.22)"
              />
              <Circle cx={star.x} cy={star.y} r={star.r} fill="#F5C451" />
            </React.Fragment>
          ))}
        </Svg>
      </Animated.View>
    );
  }

  return (
    <LinearGradient
      colors={['#12193B', '#1B2552', '#101633']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.heroCard, { borderColor: theme.accentBorder }]}
    >
      <Animated.View
        style={[
          styles.svgBox,
          { transform: [{ translateY }], opacity: pulseAnim },
        ]}
      >
        <Svg width="100%" height={140} viewBox="0 0 220 140">
          <Circle
            cx={110}
            cy={70}
            r={62}
            stroke="rgba(160, 169, 209, 0.16)"
            strokeWidth={1}
            strokeDasharray="3 5"
            fill="none"
          />
          <Circle
            cx={110}
            cy={70}
            r={44}
            stroke="rgba(245, 196, 81, 0.12)"
            strokeWidth={1}
            fill="none"
          />
          {data.lines.map(([a, b], idx) => (
            <Line
              key={`l-${idx}`}
              x1={data.stars[a].x}
              y1={data.stars[a].y}
              x2={data.stars[b].x}
              y2={data.stars[b].y}
              stroke="rgba(245, 196, 81, 0.55)"
              strokeWidth={1.8}
            />
          ))}
          {data.stars.map((star, idx) => (
            <React.Fragment key={`s-${idx}`}>
              <Circle
                cx={star.x}
                cy={star.y}
                r={star.r * 2.4}
                fill="rgba(245, 196, 81, 0.2)"
              />
              <Circle cx={star.x} cy={star.y} r={star.r} fill="#F7F8FC" />
            </React.Fragment>
          ))}
        </Svg>
      </Animated.View>

      {signName ? (
        <View style={styles.captionRow}>
          <Text style={[styles.captionTitle, { color: theme.accent }]}>{signName} Constellation</Text>
          {dateRange ? <Text style={styles.captionDate}>{dateRange}</Text> : null}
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
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.25)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 6,
    overflow: 'hidden',
  },
  svgBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  captionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accent,
    letterSpacing: 0.4,
  },
  captionDate: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});
