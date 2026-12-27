import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, Path, RadialGradient, Stop } from 'react-native-svg';
import { ZODIAC_CONSTELLATIONS } from '../data/constellations';
import { useCosmicTheme } from '../theme/ThemeContext';
import { ZodiacSignId } from '../utils/zodiac';

interface StarSpec {
  top: `${number}%`;
  left: `${number}%`;
  size: number;
  delay: number;
  duration: number;
  sparkle?: boolean;
  color: string;
}

const STAR_FIELD: readonly StarSpec[] = [
  { top: '4%', left: '8%', size: 10, delay: 0, duration: 1900, sparkle: true, color: '#F5C451' },
  { top: '7%', left: '82%', size: 3, delay: 300, duration: 1500, color: '#F7F8FC' },
  { top: '10%', left: '46%', size: 9, delay: 700, duration: 2200, sparkle: true, color: '#FFE599' },
  { top: '13%', left: '22%', size: 2.5, delay: 150, duration: 1600, color: '#A5B4FC' },
  { top: '16%', left: '91%', size: 11, delay: 500, duration: 2000, sparkle: true, color: '#F5C451' },
  { top: '20%', left: '64%', size: 2.8, delay: 950, duration: 1700, color: '#F7F8FC' },
  { top: '24%', left: '12%', size: 3, delay: 400, duration: 1400, color: '#F5C451' },
  { top: '28%', left: '76%', size: 8, delay: 1100, duration: 2100, sparkle: true, color: '#C7D2FE' },
  { top: '32%', left: '36%', size: 2.2, delay: 250, duration: 1800, color: '#F7F8FC' },
  { top: '36%', left: '5%', size: 8, delay: 800, duration: 2300, sparkle: true, color: '#F5C451' },
  { top: '40%', left: '54%', size: 2.5, delay: 600, duration: 1500, color: '#FDE68A' },
  { top: '44%', left: '88%', size: 3, delay: 1200, duration: 1650, color: '#F7F8FC' },
  { top: '49%', left: '19%', size: 10, delay: 350, duration: 2100, sparkle: true, color: '#F5C451' },
  { top: '53%', left: '71%', size: 2.4, delay: 900, duration: 1450, color: '#A5B4FC' },
  { top: '58%', left: '41%', size: 8, delay: 1350, duration: 2000, sparkle: true, color: '#F7F8FC' },
  { top: '62%', left: '93%', size: 2.8, delay: 200, duration: 1750, color: '#F5C451' },
  { top: '66%', left: '10%', size: 2.5, delay: 750, duration: 1550, color: '#F7F8FC' },
  { top: '70%', left: '60%', size: 11, delay: 450, duration: 2250, sparkle: true, color: '#F5C451' },
  { top: '74%', left: '29%', size: 3, delay: 1050, duration: 1600, color: '#C7D2FE' },
  { top: '78%', left: '84%', size: 9, delay: 550, duration: 1950, sparkle: true, color: '#FFE599' },
  { top: '83%', left: '15%', size: 8, delay: 1250, duration: 2100, sparkle: true, color: '#F7F8FC' },
  { top: '87%', left: '50%', size: 2.6, delay: 300, duration: 1500, color: '#F5C451' },
  { top: '91%', left: '75%', size: 3, delay: 850, duration: 1700, color: '#A5B4FC' },
  { top: '95%', left: '34%', size: 9, delay: 650, duration: 2000, sparkle: true, color: '#F5C451' },
];

const FLOATING_CONSTELLATIONS: readonly {
  signId: ZodiacSignId;
  top: `${number}%`;
  left: `${number}%`;
  delay: number;
  width: number;
}[] = [
  { signId: 'aries', top: '12%', left: '4%', delay: 0, width: 88 },
  { signId: 'leo', top: '42%', left: '76%', delay: 1200, width: 92 },
  { signId: 'pisces', top: '82%', left: '6%', delay: 600, width: 90 },
];

const SHOOTING_STARS = [
  { top: '14%', left: '15%', delay: 1200, repeatDelay: 7000 },
] as const;

interface LightGlitterSpec {
  top: `${number}%`;
  left: `${number}%`;
  size: number;
  delay: number;
  duration: number;
  kind: 'star' | 'diamond' | 'pearl';
}

const LIGHT_GLITTER_FIELD: readonly LightGlitterSpec[] = [
  { top: '5%', left: '16%', size: 13, delay: 0, duration: 1700, kind: 'star' },
  { top: '8%', left: '68%', size: 9, delay: 400, duration: 1500, kind: 'diamond' },
  { top: '12%', left: '89%', size: 14, delay: 800, duration: 1900, kind: 'star' },
  { top: '18%', left: '34%', size: 7, delay: 200, duration: 1400, kind: 'pearl' },
  { top: '22%', left: '7%', size: 11, delay: 600, duration: 1800, kind: 'star' },
  { top: '27%', left: '56%', size: 12, delay: 1000, duration: 1650, kind: 'star' },
  { top: '31%', left: '92%', size: 8, delay: 300, duration: 1550, kind: 'diamond' },
  { top: '38%', left: '24%', size: 10, delay: 750, duration: 2000, kind: 'diamond' },
  { top: '43%', left: '79%', size: 14, delay: 150, duration: 1750, kind: 'star' },
  { top: '48%', left: '47%', size: 7, delay: 950, duration: 1350, kind: 'pearl' },
  { top: '54%', left: '12%', size: 13, delay: 500, duration: 1850, kind: 'star' },
  { top: '60%', left: '63%', size: 10, delay: 1200, duration: 1600, kind: 'diamond' },
  { top: '65%', left: '87%', size: 12, delay: 350, duration: 1950, kind: 'star' },
  { top: '71%', left: '38%', size: 8, delay: 850, duration: 1450, kind: 'pearl' },
  { top: '76%', left: '18%', size: 14, delay: 100, duration: 1800, kind: 'star' },
  { top: '82%', left: '72%', size: 11, delay: 650, duration: 1700, kind: 'diamond' },
  { top: '88%', left: '44%', size: 13, delay: 1100, duration: 1900, kind: 'star' },
  { top: '93%', left: '82%', size: 9, delay: 450, duration: 1500, kind: 'pearl' },
];

function LightGlitterSpark({
  spec,
  color,
}: {
  spec: LightGlitterSpec;
  color: string;
}) {
  const shimmer = useRef(new Animated.Value(0.25)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(spec.delay),
        Animated.timing(shimmer, {
          toValue: 1,
          duration: spec.duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0.18,
          duration: spec.duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [shimmer, spec.delay, spec.duration]);

  const scale = shimmer.interpolate({
    inputRange: [0.18, 1],
    outputRange: [0.7, 1.28],
  });
  const rotate = shimmer.interpolate({
    inputRange: [0.18, 1],
    outputRange: ['-8deg', '10deg'],
  });

  if (spec.kind === 'pearl') {
    return (
      <Animated.View
        pointerEvents="none"
        style={[
          styles.starPos,
          {
            top: spec.top,
            left: spec.left,
            width: spec.size,
            height: spec.size,
            borderRadius: spec.size / 2,
            backgroundColor: '#FFFFFF',
            borderWidth: 1,
            borderColor: color,
            opacity: shimmer,
            transform: [{ scale }],
          },
        ]}
      />
    );
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.starPos,
        {
          top: spec.top,
          left: spec.left,
          opacity: shimmer,
          transform: [{ scale }, { rotate }],
        },
      ]}
    >
      <Svg width={spec.size} height={spec.size} viewBox="0 0 24 24">
        {spec.kind === 'diamond' ? (
          <>
            <Path
              d="M12 1 L19 12 L12 23 L5 12 Z"
              fill={color}
              fillOpacity={0.42}
            />
            <Path d="M12 5 L15.5 12 L12 19 L8.5 12 Z" fill="#FFFFFF" fillOpacity={0.9} />
          </>
        ) : (
          <>
            <Path
              d="M12 0 L14.8 9.2 L24 12 L14.8 14.8 L12 24 L9.2 14.8 L0 12 L9.2 9.2 Z"
              fill={color}
              fillOpacity={0.78}
            />
            <Circle cx={12} cy={12} r={2.8} fill="#FFFFFF" fillOpacity={0.95} />
          </>
        )}
      </Svg>
    </Animated.View>
  );
}

function GlitterStar({ spec, colorOverride }: { spec: StarSpec; colorOverride?: string }) {
  const starColor = colorOverride ?? spec.color;
  const anim = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
    if (!spec.sparkle) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(spec.delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: spec.duration,
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0.15,
          duration: spec.duration,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim, spec.delay, spec.duration, spec.sparkle]);

  if (!spec.sparkle) {
    return (
      <View
        pointerEvents="none"
        style={[
          styles.starPos,
          {
            top: spec.top,
            left: spec.left,
            width: spec.size,
            height: spec.size,
            borderRadius: spec.size / 2,
            backgroundColor: starColor,
            opacity: 0.55,
          },
        ]}
      />
    );
  }

  const scale = anim.interpolate({
    inputRange: [0.15, 1],
    outputRange: [0.75, 1.25],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.starPos,
        { top: spec.top, left: spec.left, opacity: anim, transform: [{ scale }] },
      ]}
    >
      <Svg width={spec.size} height={spec.size} viewBox="0 0 24 24">
        <Path
          d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z"
          fill={starColor}
        />
      </Svg>
    </Animated.View>
  );
}

function FloatingConstellation({
  signId,
  top,
  left,
  delay,
  width,
  color,
  isLight = false,
}: {
  signId: ZodiacSignId;
  top: `${number}%`;
  left: `${number}%`;
  delay: number;
  width: number;
  color: string;
  isLight?: boolean;
}) {
  const drift = useRef(new Animated.Value(0)).current;
  const data = ZODIAC_CONSTELLATIONS[signId];
  const height = Math.round((width * 140) / 220);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(drift, {
          toValue: 1,
          duration: 4600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 4600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [delay, drift]);

  const translateY = drift.interpolate({
    inputRange: [0, 1],
    outputRange: [-7, 7],
  });
  const opacity = drift.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: isLight ? [0.28, 0.55, 0.28] : [0.14, 0.34, 0.14],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.starPos, { top, left, opacity, transform: [{ translateY }] }]}
    >
      <Svg width={width} height={height} viewBox="0 0 220 140">
        {data.lines.map(([fromIdx, toIdx], idx) => {
          const from = data.stars[fromIdx];
          const to = data.stars[toIdx];
          if (!from || !to) return null;
          return (
            <Line
              key={`line-${idx}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={color}
              strokeWidth={isLight ? 2.1 : 1.6}
              strokeOpacity={isLight ? 0.78 : 0.55}
              strokeLinecap="round"
            />
          );
        })}
        {data.stars.map((star, idx) => (
          <Circle
            key={`cstar-${idx}`}
            cx={star.x}
            cy={star.y}
            r={isLight ? star.r * 1.3 : star.r * 1.15}
            fill={color}
          />
        ))}
      </Svg>
    </Animated.View>
  );
}

function ShootingStar({
  top,
  left,
  delay,
  repeatDelay,
  color,
}: {
  top: `${number}%`;
  left: `${number}%`;
  delay: number;
  repeatDelay: number;
  color: string;
}) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(progress, {
          toValue: 1,
          duration: 950,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.delay(repeatDelay),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [delay, progress, repeatDelay]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 180],
  });
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 95],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.2, 0.85, 1],
    outputRange: [0, 0.95, 0.7, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.shootingStar,
        {
          top,
          left,
          backgroundColor: color,
          opacity,
          transform: [{ translateX }, { translateY }, { rotate: '28deg' }],
        },
      ]}
    />
  );
}

function LiquidGlassBackdropLayer({
  glows,
  isLight,
}: {
  glows: readonly [string, string, string];
  isLight: boolean;
}) {
  const [glowA, glowB, glowC] = glows;
  const driftA = useRef(new Animated.Value(0)).current;
  const driftB = useRef(new Animated.Value(0)).current;
  const sheen = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loopA = Animated.loop(
      Animated.sequence([
        Animated.timing(driftA, {
          toValue: 1,
          duration: 7200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(driftA, {
          toValue: 0,
          duration: 7200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const loopB = Animated.loop(
      Animated.sequence([
        Animated.timing(driftB, {
          toValue: 1,
          duration: 9400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(driftB, {
          toValue: 0,
          duration: 9400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const loopSheen = Animated.loop(
      Animated.sequence([
        Animated.timing(sheen, {
          toValue: 1,
          duration: 5400,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.delay(3600),
        Animated.timing(sheen, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    loopA.start();
    loopB.start();
    loopSheen.start();
    return () => {
      loopA.stop();
      loopB.stop();
      loopSheen.stop();
    };
  }, [driftA, driftB, sheen]);

  const orb1X = driftA.interpolate({ inputRange: [0, 1], outputRange: [-18, 28] });
  const orb1Y = driftA.interpolate({ inputRange: [0, 1], outputRange: [-12, 22] });
  const orb2X = driftB.interpolate({ inputRange: [0, 1], outputRange: [20, -24] });
  const orb2Y = driftB.interpolate({ inputRange: [0, 1], outputRange: [18, -26] });
  const orb3Scale = driftA.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.1] });
  const sheenX = sheen.interpolate({ inputRange: [0, 1], outputRange: [-320, 520] });
  const sheenOpacity = sheen.interpolate({
    inputRange: [0, 0.35, 0.7, 1],
    outputRange: [0, 0.34, 0.24, 0],
  });

  const orbBlurStyle =
    Platform.OS === 'web'
      ? ({ filter: isLight ? 'blur(76px)' : 'blur(54px)', willChange: 'transform' } as object)
      : undefined;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdropClip]}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <RadialGradient id="lgA" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={glowA} stopOpacity={isLight ? '0.58' : '0.48'} />
            <Stop offset="55%" stopColor={glowA} stopOpacity={isLight ? '0.2' : '0.18'} />
            <Stop offset="100%" stopColor={glowA} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="lgB" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={glowB} stopOpacity={isLight ? '0.54' : '0.46'} />
            <Stop offset="55%" stopColor={glowB} stopOpacity={isLight ? '0.18' : '0.16'} />
            <Stop offset="100%" stopColor={glowB} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="lgC" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={glowC} stopOpacity={isLight ? '0.48' : '0.42'} />
            <Stop offset="55%" stopColor={glowC} stopOpacity={isLight ? '0.16' : '0.15'} />
            <Stop offset="100%" stopColor={glowC} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="lgD" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={glowA} stopOpacity={isLight ? '0.44' : '0.36'} />
            <Stop offset="60%" stopColor={glowB} stopOpacity={isLight ? '0.14' : '0.12'} />
            <Stop offset="100%" stopColor={glowB} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="16" cy="18" r="46" fill="url(#lgA)" />
        <Circle cx="86" cy="36" r="48" fill="url(#lgB)" />
        <Circle cx="24" cy="78" r="44" fill="url(#lgC)" />
        <Circle cx="82" cy="84" r="40" fill="url(#lgD)" />
      </Svg>

      {Platform.OS === 'web' || !isLight ? (
        <>
          <Animated.View
            style={[
              styles.liquidOrb,
              {
                top: '2%',
                left: '-12%',
                width: 320,
                height: 320,
                backgroundColor: glowA,
                opacity: isLight ? 0.24 : 0.36,
                transform: [{ translateX: orb1X }, { translateY: orb1Y }],
              },
              orbBlurStyle,
            ]}
          />
          <Animated.View
            style={[
              styles.liquidOrb,
              {
                top: '24%',
                right: '-14%',
                width: 340,
                height: 340,
                backgroundColor: glowB,
                opacity: isLight ? 0.22 : 0.34,
                transform: [{ translateX: orb2X }, { translateY: orb2Y }],
              },
              orbBlurStyle,
            ]}
          />
          <Animated.View
            style={[
              styles.liquidOrb,
              {
                bottom: '8%',
                left: '4%',
                width: 280,
                height: 280,
                backgroundColor: glowC,
                opacity: isLight ? 0.2 : 0.3,
                transform: [{ scale: orb3Scale }],
              },
              orbBlurStyle,
            ]}
          />
          <Animated.View
            style={[
              styles.liquidOrb,
              {
                bottom: '0%',
                right: '-4%',
                width: 240,
                height: 240,
                backgroundColor: glowA,
                opacity: isLight ? 0.18 : 0.28,
                transform: [{ translateX: orb2X }],
              },
              orbBlurStyle,
            ]}
          />
        </>
      ) : null}
      <Animated.View
        style={[
          styles.glassSheen,
          Platform.OS === 'web' && ({ filter: 'blur(22px)', willChange: 'transform, opacity' } as object),
          {
            backgroundColor: isLight
              ? 'rgba(255, 255, 255, 0.42)'
              : 'rgba(255, 255, 255, 0.14)',
            opacity: sheenOpacity,
            transform: [{ translateX: sheenX }, { rotate: '22deg' }],
          },
        ]}
      />
    </View>
  );
}

export const CosmicBackdrop = React.memo(function CosmicBackdrop({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme } = useCosmicTheme();
  const [glowA, glowB, glowC] = theme.nebulaGlows;

  return (
    <LinearGradient
      colors={theme.gradientColors}
      locations={[0, 0.35, 0.72, 1]}
      start={{ x: 0.05, y: 0 }}
      end={{ x: 0.95, y: 1 }}
      style={styles.gradient}
    >
      {theme.isGlass ? (
        <LiquidGlassBackdropLayer
          glows={theme.nebulaGlows}
          isLight={Boolean(theme.isLight)}
        />
      ) : null}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.backdropClip, theme.isLight && { opacity: 0.85 }]}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            <RadialGradient id="nebulaA" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={glowA} stopOpacity={theme.isLight ? '0.26' : '0.34'} />
              <Stop offset="55%" stopColor={glowA} stopOpacity={theme.isLight ? '0.1' : '0.12'} />
              <Stop offset="100%" stopColor={glowA} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="nebulaB" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={glowB} stopOpacity={theme.isLight ? '0.22' : '0.28'} />
              <Stop offset="55%" stopColor={glowB} stopOpacity={theme.isLight ? '0.09' : '0.1'} />
              <Stop offset="100%" stopColor={glowB} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="nebulaC" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={glowC} stopOpacity={theme.isLight ? '0.22' : '0.3'} />
              <Stop offset="60%" stopColor={glowC} stopOpacity={theme.isLight ? '0.08' : '0.1'} />
              <Stop offset="100%" stopColor={glowC} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="18" cy="18" r="42" fill="url(#nebulaA)" />
          <Circle cx="86" cy="46" r="44" fill="url(#nebulaB)" />
          <Circle cx="28" cy="84" r="46" fill="url(#nebulaC)" />
        </Svg>

        {STAR_FIELD.map((spec, idx) => (
          <GlitterStar
            key={`star-${idx}`}
            spec={spec}
            colorOverride={
              spec.sparkle
                ? theme.starColors[idx % theme.starColors.length]
                : theme.isLight
                ? idx % 2 === 0
                  ? '#FFFFFF'
                  : theme.starColors[idx % theme.starColors.length]
                : idx % 3 === 0
                ? theme.starColors[idx % theme.starColors.length]
                : undefined
            }
          />
        ))}
        {theme.isLight
          ? LIGHT_GLITTER_FIELD.map((spec, idx) => (
              <LightGlitterSpark
                key={`glitter-${idx}`}
                spec={spec}
                color={theme.starColors[idx % theme.starColors.length]}
              />
            ))
          : null}
        {FLOATING_CONSTELLATIONS.map((item, idx) => (
          <FloatingConstellation
            key={`constellation-${item.signId}`}
            signId={item.signId}
            top={item.top}
            left={item.left}
            delay={item.delay}
            width={item.width}
            color={theme.isLight ? theme.accent : theme.starColors[idx % theme.starColors.length]}
            isLight={Boolean(theme.isLight)}
          />
        ))}
        {SHOOTING_STARS.map((meteor, idx) => (
          <ShootingStar
            key={`meteor-${idx}`}
            top={meteor.top}
            left={meteor.left}
            delay={meteor.delay}
            repeatDelay={meteor.repeatDelay}
            color={theme.starColors[idx % theme.starColors.length]}
          />
        ))}
      </View>
      {children}
    </LinearGradient>
  );
});

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
    overflow: 'hidden',
  },
  backdropClip: {
    overflow: 'hidden',
  },
  starPos: {
    position: 'absolute',
  },
  glyphText: {
    fontSize: 22,
    color: '#F5C451',
    fontWeight: '600',
  },
  shootingStar: {
    position: 'absolute',
    width: 64,
    height: 2,
    borderRadius: 2,
    backgroundColor: '#FFE599',
  },
  liquidOrb: {
    position: 'absolute',
    borderRadius: 999,
  },
  glassSheen: {
    position: 'absolute',
    top: '-25%',
    bottom: '-25%',
    width: 110,
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
  },
});
