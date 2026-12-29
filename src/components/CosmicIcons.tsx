import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  Line,
  Path,
  Polygon,
} from 'react-native-svg';
import { ZodiacElement } from '../utils/zodiac';

export type PlanetIconId =
  | 'sun'
  | 'moon'
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn';

export function PlanetIcon({
  planet,
  size = 20,
}: {
  planet: PlanetIconId;
  size?: number;
}) {
  switch (planet) {
    case 'sun':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={5.5} fill="#F5C451" />
          <Circle cx={12} cy={12} r={7.8} fill="rgba(245, 196, 81, 0.22)" />
          <Line x1={12} y1={1.5} x2={12} y2={4.2} stroke="#F5C451" strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={12} y1={19.8} x2={12} y2={22.5} stroke="#F5C451" strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={1.5} y1={12} x2={4.2} y2={12} stroke="#F5C451" strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={19.8} y1={12} x2={22.5} y2={12} stroke="#F5C451" strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={4.6} y1={4.6} x2={6.5} y2={6.5} stroke="#F5C451" strokeWidth={1.5} strokeLinecap="round" />
          <Line x1={17.5} y1={17.5} x2={19.4} y2={19.4} stroke="#F5C451" strokeWidth={1.5} strokeLinecap="round" />
          <Line x1={19.4} y1={4.6} x2={17.5} y2={6.5} stroke="#F5C451" strokeWidth={1.5} strokeLinecap="round" />
          <Line x1={6.5} y1={17.5} x2={4.6} y2={19.4} stroke="#F5C451" strokeWidth={1.5} strokeLinecap="round" />
        </Svg>
      );

    case 'moon':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M15.8 3.6a8.6 8.6 0 1 0 4.6 15.2 7.2 7.2 0 0 1-4.6-15.2Z"
            fill="#E2E8F8"
          />
          <Circle cx={10.5} cy={11.5} r={1.1} fill="rgba(115, 124, 163, 0.45)" />
          <Circle cx={12.8} cy={15.2} r={0.8} fill="rgba(115, 124, 163, 0.45)" />
        </Svg>
      );

    case 'mercury':
      // Spherical reddish-amber rocky planet with subtle crater detail
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={7.5} fill="#D97254" />
          <Circle cx={12} cy={12} r={9.2} fill="rgba(217, 114, 84, 0.18)" />
          <Circle cx={9.5} cy={9.8} r={1.6} fill="#B85338" />
          <Circle cx={14.6} cy={13.8} r={1.2} fill="#B85338" />
          <Circle cx={14.2} cy={8.8} r={0.8} fill="#F29E85" />
        </Svg>
      );

    case 'venus':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={7.5} fill="#E9B872" />
          <Path
            d="M6.2 10.5c3.5-1.4 8.2-1.2 11.6 0.4"
            stroke="#F6D8A8"
            strokeWidth={1.3}
            fill="none"
            strokeLinecap="round"
          />
          <Path
            d="M7 14.5c3.2 1.1 7.2 0.9 10-0.3"
            stroke="#C98E46"
            strokeWidth={1.2}
            fill="none"
            strokeLinecap="round"
          />
        </Svg>
      );

    case 'mars':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={7.5} fill="#E05347" />
          <Circle cx={12} cy={6.2} r={1.7} fill="#F6D5D2" />
          <Circle cx={14.4} cy={13.5} r={1.8} fill="#A83228" />
        </Svg>
      );

    case 'jupiter':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={8} fill="#D6A46E" />
          <Line x1={5.2} y1={9.2} x2={18.8} y2={9.2} stroke="#A86B3E" strokeWidth={1.8} />
          <Line x1={4.6} y1={13} x2={19.4} y2={13} stroke="#F0D2AE" strokeWidth={1.5} />
          <Ellipse cx={14.5} cy={15.2} rx={2.1} ry={1.2} fill="#C95942" />
        </Svg>
      );

    case 'saturn':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={5.8} fill="#D9BD78" />
          <Ellipse
            cx={12}
            cy={12}
            rx={10.5}
            ry={3.4}
            rotation={-22}
            origin="12, 12"
            stroke="#F5C451"
            strokeWidth={1.6}
            fill="none"
          />
        </Svg>
      );
  }
}

export function ElementIcon({
  element,
  size = 18,
}: {
  element: ZodiacElement;
  size?: number;
}) {
  switch (element) {
    case 'Fire':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M12 2.5c2.2 3.2 5.5 5.4 5.5 10a5.5 5.5 0 1 1-11 0c0-2.5 1.1-4.8 2.6-6.5.2 1.6 1.2 2.6 2.2 2.9-.5-2.1 0-4.4.7-6.4Z"
            fill="#FF7A45"
          />
        </Svg>
      );

    case 'Air':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M3 9h12.5a2.5 2.5 0 1 0-2.4-3.1M3 13h15a2.5 2.5 0 1 1-2.4 3.1M3 17h9.5"
            stroke="#7CC6FF"
            strokeWidth={2}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      );

    case 'Water':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M12 3s6 6.7 6 11a6 6 0 1 1-12 0c0-4.3 6-11 6-11Z"
            fill="#5AA9FF"
          />
        </Svg>
      );

    case 'Earth':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M12 3.5c-4.5 2.2-7.5 6.3-7.5 10.7a7.5 7.5 0 0 0 15 0c0-4.4-3-8.5-7.5-10.7Z"
            fill="#5AD19A"
          />
          <Line x1={12} y1={8} x2={12} y2={20} stroke="#0B0E1E" strokeWidth={1.6} strokeLinecap="round" />
        </Svg>
      );
  }
}

/**
 * Fiery pulsing solar-flare animation for active Doshas / intense planetary periods.
 */
export function EnragingSunFlare({ size = 24 }: { size?: number }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 9000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    pulseLoop.start();
    spinLoop.start();
    return () => {
      pulseLoop.stop();
      spinLoop.stop();
    };
  }, [pulse, spin]);

  const scale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.18],
  });
  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={[flareStyles.wrap, { width: size, height: size }]}>
      <Animated.View
        style={{
          transform: [{ scale }, { rotate }],
        }}
      >
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={9.5} fill="rgba(255, 107, 61, 0.25)" />
          <Circle cx={12} cy={12} r={6} fill="#FF6B3D" />
          <Circle cx={12} cy={12} r={3.6} fill="#F5C451" />
          <Line x1={12} y1={1} x2={12} y2={4} stroke="#FF8A5B" strokeWidth={1.8} strokeLinecap="round" />
          <Line x1={12} y1={20} x2={12} y2={23} stroke="#FF8A5B" strokeWidth={1.8} strokeLinecap="round" />
          <Line x1={1} y1={12} x2={4} y2={12} stroke="#FF8A5B" strokeWidth={1.8} strokeLinecap="round" />
          <Line x1={20} y1={12} x2={23} y2={12} stroke="#FF8A5B" strokeWidth={1.8} strokeLinecap="round" />
          <Line x1={4.2} y1={4.2} x2={6.4} y2={6.4} stroke="#F5C451" strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={17.6} y1={17.6} x2={19.8} y2={19.8} stroke="#F5C451" strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={19.8} y1={4.2} x2={17.6} y2={6.4} stroke="#F5C451" strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={6.4} y1={17.6} x2={4.2} y2={19.8} stroke="#F5C451" strokeWidth={1.6} strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const flareStyles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export function CosmicTokenIcon({
  size = 15,
  color = '#F5C451',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polygon
        points="12,1.5 21,7.5 21,16.5 12,22.5 3,16.5 3,7.5"
        fill={color}
        fillOpacity={0.22}
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path
        d="M12 5.2 L13.8 10.2 L18.8 12 L13.8 13.8 L12 18.8 L10.2 13.8 L5.2 12 L10.2 10.2 Z"
        fill="#FDE68A"
      />
      <Circle cx={12} cy={12} r={1.8} fill="#FFFFFF" />
    </Svg>
  );
}

/**
 * Compact Cosmic Token badge: shows `<value>` + token gem icon (`+15 ⬡`, `5 ⬡`, `5/15 ⬡`).
 * Tapping smoothly expands to reveal "Cosmic Token(s)" and auto-closes after 2.2 seconds.
 */
export function CosmicTokenBadge({
  value,
  label = 'Cosmic Token',
  iconSize = 13,
  color = '#F5C451',
  textColor,
  backgroundColor = 'transparent',
  borderColor = 'transparent',
  fontSize = 12,
  pill = false,
}: {
  value?: string | number;
  label?: string;
  iconSize?: number;
  color?: string;
  textColor?: string;
  backgroundColor?: string;
  borderColor?: string;
  fontSize?: number;
  pill?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const labelAnim = useRef(new Animated.Value(0)).current;
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const toggle = () => {
    const next = !expanded;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setExpanded(next);
    Animated.timing(labelAnim, {
      toValue: next ? 1 : 0,
      duration: 240,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: false,
    }).start();
    if (next) {
      closeTimerRef.current = setTimeout(() => {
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

  const expandedLabelSize = Math.max(10.5, Math.min(15, fontSize - 1));
  const expandedMaxWidth = Math.max(
    140,
    Math.ceil(label.length * expandedLabelSize * 0.72) + 24
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${value !== undefined ? `${value} ` : ''}${label} — tap to ${expanded ? 'hide' : 'show'} label`}
      accessibilityState={{ expanded }}
      hitSlop={6}
      onPress={toggle}
    >
      <View
        style={[
          tokenBadgeStyles.row,
          pill && {
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            borderWidth: 1,
            backgroundColor,
            borderColor,
          },
          Platform.OS === 'web' &&
            ({
              transition: 'all 240ms cubic-bezier(0.22, 1, 0.36, 1)',
            } as object),
        ]}
      >
        {value !== undefined ? (
          <Text
            style={[
              tokenBadgeStyles.valueText,
              { color: textColor ?? color, fontSize },
            ]}
          >
            {value}
          </Text>
        ) : null}
        <CosmicTokenIcon size={iconSize} color={color} />
        <Animated.View
          style={{
            overflow: 'hidden',
            opacity: labelAnim,
            maxWidth: labelAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, expandedMaxWidth],
            }),
            marginLeft: labelAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 4],
            }),
          }}
        >
          <Text
            numberOfLines={1}
            style={[
              tokenBadgeStyles.labelText,
              { color: textColor ?? color, fontSize: expandedLabelSize },
              Platform.OS === 'web' && ({ whiteSpace: 'nowrap' } as object),
            ]}
          >
            {label}
          </Text>
        </Animated.View>
      </View>
    </Pressable>
  );
}

const tokenBadgeStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  valueText: {
    fontWeight: '800',
  },
  labelText: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
