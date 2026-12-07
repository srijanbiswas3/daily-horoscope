import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

const STAR_FIELD = [
  { top: '6%', left: '12%', size: 2.5, delay: 0 },
  { top: '11%', left: '78%', size: 2, delay: 400 },
  { top: '18%', left: '42%', size: 3, delay: 900 },
  { top: '24%', left: '88%', size: 2.2, delay: 200 },
  { top: '31%', left: '18%', size: 1.8, delay: 700 },
  { top: '39%', left: '66%', size: 2.6, delay: 1100 },
  { top: '47%', left: '9%', size: 2.2, delay: 500 },
  { top: '54%', left: '84%', size: 2.8, delay: 1300 },
  { top: '63%', left: '28%', size: 2, delay: 300 },
  { top: '71%', left: '73%', size: 2.4, delay: 800 },
  { top: '79%', left: '14%', size: 2.6, delay: 1000 },
  { top: '86%', left: '56%', size: 2, delay: 600 },
  { top: '92%', left: '90%', size: 2.5, delay: 150 },
] as const;

function TwinklingStar({
  top,
  left,
  size,
  delay,
}: {
  top: `${number}%`;
  left: `${number}%`;
  size: number;
  delay: number;
}) {
  const opacity = useRef(new Animated.Value(0.25)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.2,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [delay, opacity]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.star,
        {
          top,
          left,
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity,
        },
      ]}
    />
  );
}

export function CosmicBackdrop({ children }: { children: React.ReactNode }) {
  return (
    <LinearGradient
      colors={['#060918', '#0C1230', '#131B42']}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={styles.gradient}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {STAR_FIELD.map((s, idx) => (
          <TwinklingStar key={idx} top={s.top} left={s.left} size={s.size} delay={s.delay} />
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
  star: {
    position: 'absolute',
    backgroundColor: '#F5C451',
  },
});
