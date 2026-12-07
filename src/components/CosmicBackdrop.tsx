import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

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

const FLOATING_SIGNS = [
  { glyph: '♈', top: '14%', left: '6%', delay: 0 },
  { glyph: '♊', top: '26%', left: '86%', delay: 900 },
  { glyph: '♌', top: '42%', left: '90%', delay: 1600 },
  { glyph: '♏', top: '57%', left: '7%', delay: 600 },
  { glyph: '♐', top: '73%', left: '88%', delay: 1200 },
  { glyph: '♓', top: '88%', left: '10%', delay: 300 },
] as const;

const SHOOTING_STARS = [
  { top: '12%', left: '15%', delay: 800, repeatDelay: 5200 },
  { top: '34%', left: '45%', delay: 3400, repeatDelay: 6400 },
] as const;

function GlitterStar({ spec }: { spec: StarSpec }) {
  const anim = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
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
  }, [anim, spec.delay, spec.duration]);

  const scale = anim.interpolate({
    inputRange: [0.15, 1],
    outputRange: [0.75, 1.25],
  });

  if (spec.sparkle) {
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
            fill={spec.color}
          />
        </Svg>
      </Animated.View>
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
          width: spec.size,
          height: spec.size,
          borderRadius: spec.size / 2,
          backgroundColor: spec.color,
          opacity: anim,
          transform: [{ scale }],
        },
      ]}
    />
  );
}

function FloatingGlyph({
  glyph,
  top,
  left,
  delay,
}: {
  glyph: string;
  top: `${number}%`;
  left: `${number}%`;
  delay: number;
}) {
  const drift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(drift, {
          toValue: 1,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 4200,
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
    outputRange: [-8, 8],
  });
  const opacity = drift.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.06, 0.16, 0.06],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.starPos, { top, left, opacity, transform: [{ translateY }] }]}
    >
      <Text style={styles.glyphText}>{glyph}</Text>
    </Animated.View>
  );
}

function ShootingStar({
  top,
  left,
  delay,
  repeatDelay,
}: {
  top: `${number}%`;
  left: `${number}%`;
  delay: number;
  repeatDelay: number;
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
          opacity,
          transform: [{ translateX }, { translateY }, { rotate: '28deg' }],
        },
      ]}
    />
  );
}

export function CosmicBackdrop({ children }: { children: React.ReactNode }) {
  return (
    <LinearGradient
      colors={['#050714', '#0D1333', '#191B4B', '#0B1028']}
      locations={[0, 0.35, 0.72, 1]}
      start={{ x: 0.05, y: 0 }}
      end={{ x: 0.95, y: 1 }}
      style={styles.gradient}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {STAR_FIELD.map((spec, idx) => (
          <GlitterStar key={`star-${idx}`} spec={spec} />
        ))}
        {FLOATING_SIGNS.map((item, idx) => (
          <FloatingGlyph
            key={`glyph-${idx}`}
            glyph={item.glyph}
            top={item.top}
            left={item.left}
            delay={item.delay}
          />
        ))}
        {SHOOTING_STARS.map((meteor, idx) => (
          <ShootingStar
            key={`meteor-${idx}`}
            top={meteor.top}
            left={meteor.left}
            delay={meteor.delay}
            repeatDelay={meteor.repeatDelay}
          />
        ))}
      </View>
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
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
});
