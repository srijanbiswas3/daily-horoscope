import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

export type PlanetCharacterId =
  | 'sun'
  | 'moon'
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'rahu'
  | 'ketu'
  | 'uranus'
  | 'neptune'
  | 'pluto'
  | 'me'
  | 'astrologer';

export type CharacterMood =
  | 'happy'
  | 'angry'
  | 'sad'
  | 'sarcastic'
  | 'smug'
  | 'panic'
  | 'deadpan'
  | 'shocked'
  | 'sleepy'
  | 'plotting'
  | 'love'
  | 'cool'
  | 'tired';

export type CharacterPose =
  | 'wave'
  | 'shrug'
  | 'point'
  | 'facepalm'
  | 'armsUp'
  | 'sip'
  | 'typing'
  | 'crossed'
  | 'chill';

export type CharacterLegPose =
  | 'stand'
  | 'walk'
  | 'run'
  | 'jump'
  | 'kick'
  | 'lean'
  | 'sit';

export interface PlanetCharacterMeta {
  id: PlanetCharacterId;
  name: string;
  vedicName: string;
  symbol: string;
  primaryColor: string;
  accentColor: string;
  headColor: string;
  signature: string;
  vibe: string;
  group: 'navagraha' | 'outer' | 'human' | 'sage';
  defaultMood: CharacterMood;
  defaultPose: CharacterPose;
}

export const PLANET_CHARACTER_PROFILES: readonly PlanetCharacterMeta[] = [
  {
    id: 'sun',
    name: 'Sun',
    vedicName: 'Surya',
    symbol: '☉',
    primaryColor: '#F5B82E',
    accentColor: '#FFE58F',
    headColor: '#FFF7DF',
    signature: 'Solar ray crown',
    vibe: 'Main-character leader, warm & confident',
    group: 'navagraha',
    defaultMood: 'cool',
    defaultPose: 'wave',
  },
  {
    id: 'moon',
    name: 'Moon',
    vedicName: 'Chandra',
    symbol: '☽',
    primaryColor: '#B8D4F8',
    accentColor: '#E6F1FF',
    headColor: '#F5FAFF',
    signature: 'Crescent moon halo',
    vibe: 'Soft empath, cozy late-night thinker',
    group: 'navagraha',
    defaultMood: 'sleepy',
    defaultPose: 'chill',
  },
  {
    id: 'mercury',
    name: 'Mercury',
    vedicName: 'Budha',
    symbol: '☿',
    primaryColor: '#34D399',
    accentColor: '#A7F3D0',
    headColor: '#ECFDF5',
    signature: 'Winged headset + mini phone',
    vibe: 'Quick wit, fast texter & multitasker',
    group: 'navagraha',
    defaultMood: 'happy',
    defaultPose: 'typing',
  },
  {
    id: 'venus',
    name: 'Venus',
    vedicName: 'Shukra',
    symbol: '♀',
    primaryColor: '#F472B6',
    accentColor: '#FBCFE8',
    headColor: '#FFF1F7',
    signature: 'Heart halo + warm cup',
    vibe: 'Aesthetic romantic, luxury & peace',
    group: 'navagraha',
    defaultMood: 'love',
    defaultPose: 'sip',
  },
  {
    id: 'mars',
    name: 'Mars',
    vedicName: 'Mangal',
    symbol: '♂',
    primaryColor: '#F97316',
    accentColor: '#FDBA74',
    headColor: '#FFF3E6',
    signature: 'Warrior headband + spark',
    vibe: 'Bold starter, high drive & competitive',
    group: 'navagraha',
    defaultMood: 'smug',
    defaultPose: 'armsUp',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    vedicName: 'Guru',
    symbol: '♃',
    primaryColor: '#FBBF24',
    accentColor: '#FDE68A',
    headColor: '#FFFBEF',
    signature: 'Sage halo + wisdom scroll',
    vibe: 'Optimistic mentor, luck & big vision',
    group: 'navagraha',
    defaultMood: 'happy',
    defaultPose: 'point',
  },
  {
    id: 'saturn',
    name: 'Saturn',
    vedicName: 'Shani',
    symbol: '♄',
    primaryColor: '#94A3B8',
    accentColor: '#CBD5E1',
    headColor: '#F1F5F9',
    signature: 'Tilted rings + calm glasses',
    vibe: 'Long-game planner, karma & discipline',
    group: 'navagraha',
    defaultMood: 'deadpan',
    defaultPose: 'crossed',
  },
  {
    id: 'rahu',
    name: 'Rahu',
    vedicName: 'North Node',
    symbol: '☊',
    primaryColor: '#A78BFA',
    accentColor: '#DDD6FE',
    headColor: '#F5F3FF',
    signature: 'Eclipse halo + electric spark',
    vibe: 'Plot-twist chaser, bold curiosity',
    group: 'navagraha',
    defaultMood: 'plotting',
    defaultPose: 'point',
  },
  {
    id: 'ketu',
    name: 'Ketu',
    vedicName: 'South Node',
    symbol: '☋',
    primaryColor: '#2DD4BF',
    accentColor: '#99F6E4',
    headColor: '#F0FDFA',
    signature: 'Mystic comet dot + bindi',
    vibe: 'Quiet minimalist, deep intuition',
    group: 'navagraha',
    defaultMood: 'sleepy',
    defaultPose: 'chill',
  },
  {
    id: 'uranus',
    name: 'Uranus',
    vedicName: 'Harshal',
    symbol: '♅',
    primaryColor: '#38BDF8',
    accentColor: '#BAE6FD',
    headColor: '#F0F9FF',
    signature: 'Vertical ring + lightning bolt',
    vibe: 'Rebel inventor, surprise energy',
    group: 'outer',
    defaultMood: 'shocked',
    defaultPose: 'armsUp',
  },
  {
    id: 'neptune',
    name: 'Neptune',
    vedicName: 'Varuna',
    symbol: '♆',
    primaryColor: '#60A5FA',
    accentColor: '#BFDBFE',
    headColor: '#EFF6FF',
    signature: 'Mini trident crown + wave',
    vibe: 'Dreamy artist, music & imagination',
    group: 'outer',
    defaultMood: 'happy',
    defaultPose: 'wave',
  },
  {
    id: 'pluto',
    name: 'Pluto',
    vedicName: 'Yama',
    symbol: '♇',
    primaryColor: '#C084FC',
    accentColor: '#E9D5FF',
    headColor: '#FAF5FF',
    signature: 'Diamond crown + dark aura',
    vibe: 'Quiet depth, transformation & memory',
    group: 'outer',
    defaultMood: 'sarcastic',
    defaultPose: 'crossed',
  },
  {
    id: 'me',
    name: 'Me',
    vedicName: 'You',
    symbol: '',
    primaryColor: '#93C5FD',
    accentColor: '#E0F2FE',
    headColor: '#FFFBF5',
    signature: 'Messy hair tuft + hoodie collar',
    vibe: 'Normal human just trying to survive the day',
    group: 'human',
    defaultMood: 'tired',
    defaultPose: 'shrug',
  },
  {
    id: 'astrologer',
    name: 'Astrologer',
    vedicName: 'Guruji',
    symbol: '✦',
    primaryColor: '#F59E0B',
    accentColor: '#FEF3C7',
    headColor: '#FFFDF7',
    signature: 'Saffron turban + wise beard + third-eye tilak',
    vibe: 'Dramatic saint astrologer declaring every year is YOUR year',
    group: 'sage',
    defaultMood: 'smug',
    defaultPose: 'point',
  },
] as const;

const SIGN_TO_PLANET: Record<string, PlanetCharacterId> = {
  aries: 'mars',
  taurus: 'venus',
  gemini: 'mercury',
  cancer: 'moon',
  leo: 'sun',
  virgo: 'mercury',
  libra: 'venus',
  scorpio: 'mars',
  sagittarius: 'jupiter',
  capricorn: 'saturn',
  aquarius: 'saturn',
  pisces: 'jupiter',
};

const MULANK_TO_PLANET: Record<number, PlanetCharacterId> = {
  1: 'sun',
  2: 'moon',
  3: 'jupiter',
  4: 'rahu',
  5: 'mercury',
  6: 'venus',
  7: 'ketu',
  8: 'saturn',
  9: 'mars',
};

export function signToPlanetCharacter(signIdOrName: string): PlanetCharacterId {
  return SIGN_TO_PLANET[signIdOrName.trim().toLowerCase()] ?? 'sun';
}

export function mulankToPlanetCharacter(mulank: number): PlanetCharacterId {
  return MULANK_TO_PLANET[Math.min(9, Math.max(1, Math.trunc(mulank)))] ?? 'sun';
}

export function getPlanetCharacterMeta(id: PlanetCharacterId): PlanetCharacterMeta {
  return (
    PLANET_CHARACTER_PROFILES.find((p) => p.id === id) ?? PLANET_CHARACTER_PROFILES[0]
  );
}

function renderCharacterFace(
  cx: number,
  cy: number,
  mood: CharacterMood,
  stroke: string,
  facing: 1 | -1
) {
  const ox = facing * 1.8;
  const lx = cx - 5 + ox;
  const rx = cx + 5 + ox;
  const ey = cy - 1.5;

  switch (mood) {
    case 'angry':
      return (
        <G>
          <Line x1={lx - 3.2} y1={ey - 5.2} x2={lx + 2.8} y2={ey - 1.8} stroke={stroke} strokeWidth={2} strokeLinecap="round" />
          <Line x1={rx + 3.2} y1={ey - 5.2} x2={rx - 2.8} y2={ey - 1.8} stroke={stroke} strokeWidth={2} strokeLinecap="round" />
          <Circle cx={lx} cy={ey + 0.5} r={1.8} fill={stroke} />
          <Circle cx={rx} cy={ey + 0.5} r={1.8} fill={stroke} />
          <Path d={`M ${cx - 5 + ox} ${cy + 7.5} L ${cx - 2 + ox} ${cy + 5.2} L ${cx + 1 + ox} ${cy + 7.5} L ${cx + 4.5 + ox} ${cy + 5.2}`} stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      );
    case 'sad':
      return (
        <G>
          <Line x1={lx - 2.6} y1={ey - 2.5} x2={lx + 2.2} y2={ey - 5} stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={rx - 2.2} y1={ey - 5} x2={rx + 2.6} y2={ey - 2.5} stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />
          <Circle cx={lx} cy={ey + 0.6} r={1.8} fill={stroke} />
          <Circle cx={rx} cy={ey + 0.6} r={1.8} fill={stroke} />
          {/* Blue tear drop */}
          <Path d={`M ${lx - 0.5} ${ey + 3} Q ${lx - 3} ${ey + 6.8} ${lx - 0.5} ${ey + 8.2} Q ${lx + 2} ${ey + 6.8} ${lx - 0.5} ${ey + 3}`} fill="#38BDF8" />
          <Path d={`M ${cx - 4.5 + ox} ${cy + 8.2} Q ${cx + ox} ${cy + 4.5} ${cx + 4.5 + ox} ${cy + 8.2}`} stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </G>
      );
    case 'sarcastic':
      return (
        <G>
          {/* One raised brow, one flat brow = peak side-eye sarcasm */}
          <Line x1={lx - 2.8} y1={ey - 2.2} x2={lx + 2.6} y2={ey - 2.2} stroke={stroke} strokeWidth={1.7} strokeLinecap="round" />
          <Path d={`M ${rx - 2.8} ${ey - 4.6} Q ${rx} ${ey - 6.8} ${rx + 3} ${ey - 4}`} stroke={stroke} strokeWidth={1.7} fill="none" strokeLinecap="round" />
          <Circle cx={lx + 0.8} cy={ey + 0.6} r={1.6} fill={stroke} />
          <Circle cx={rx + 0.8} cy={ey + 0.6} r={1.6} fill={stroke} />
          <Line x1={lx - 2.6} y1={ey - 1.2} x2={lx + 2.6} y2={ey - 1.2} stroke="#FFFDF7" strokeWidth={1.1} />
          <Path d={`M ${cx - 4 + ox} ${cy + 6.4} Q ${cx + 1.5 + ox} ${cy + 7.2} ${cx + 5.5 + ox} ${cy + 4.2}`} stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </G>
      );
    case 'smug':
      return (
        <G>
          <Line x1={lx - 2.6} y1={ey - 2.5} x2={lx + 2.2} y2={ey - 1.5} stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={rx - 2.2} y1={ey - 1.5} x2={rx + 2.6} y2={ey - 3.4} stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />
          <Circle cx={lx} cy={ey + 0.8} r={1.6} fill={stroke} />
          <Circle cx={rx} cy={ey + 0.8} r={1.6} fill={stroke} />
          <Path d={`M ${cx - 4 + ox} ${cy + 6} Q ${cx + 2 + ox} ${cy + 8.2} ${cx + 5.8 + ox} ${cy + 4}`} stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </G>
      );
    case 'panic':
      return (
        <G>
          <Line x1={lx - 3} y1={ey - 4.2} x2={lx + 2} y2={ey - 6.5} stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={rx - 2} y1={ey - 6.5} x2={rx + 3} y2={ey - 4.2} stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />
          <Circle cx={lx} cy={ey} r={2.2} fill={stroke} />
          <Circle cx={rx} cy={ey} r={2.2} fill={stroke} />
          <Ellipse cx={cx + ox} cy={cy + 6.5} rx={3.6} ry={2.7} stroke={stroke} strokeWidth={1.7} fill="#0F172A" />
          <Path d={`M ${cx + facing * -14} ${cy - 9} Q ${cx + facing * -18} ${cy - 3} ${cx + facing * -14} ${cy - 1} Q ${cx + facing * -10} ${cy - 3} ${cx + facing * -14} ${cy - 9}`} fill="#7DD3FC" />
        </G>
      );
    case 'deadpan':
      return (
        <G>
          <Line x1={lx - 2.6} y1={ey} x2={lx + 2.6} y2={ey} stroke={stroke} strokeWidth={2} strokeLinecap="round" />
          <Line x1={rx - 2.6} y1={ey} x2={rx + 2.6} y2={ey} stroke={stroke} strokeWidth={2} strokeLinecap="round" />
          <Line x1={cx - 4.5 + ox} y1={cy + 6.2} x2={cx + 4.5 + ox} y2={cy + 6.2} stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
        </G>
      );
    case 'shocked':
      return (
        <G>
          <Circle cx={lx} cy={ey - 0.5} r={2.6} fill="none" stroke={stroke} strokeWidth={1.6} />
          <Circle cx={rx} cy={ey - 0.5} r={2.6} fill="none" stroke={stroke} strokeWidth={1.6} />
          <Circle cx={lx} cy={ey - 0.5} r={1.1} fill={stroke} />
          <Circle cx={rx} cy={ey - 0.5} r={1.1} fill={stroke} />
          <Circle cx={cx + ox} cy={cy + 6.5} r={2.6} stroke={stroke} strokeWidth={1.7} fill="none" />
        </G>
      );
    case 'sleepy':
      return (
        <G>
          <Path d={`M ${lx - 2.6} ${ey + 0.5} Q ${lx} ${ey + 3.2} ${lx + 2.6} ${ey + 0.5}`} stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" />
          <Path d={`M ${rx - 2.6} ${ey + 0.5} Q ${rx} ${ey + 3.2} ${rx + 2.6} ${ey + 0.5}`} stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" />
          <Ellipse cx={cx + ox} cy={cy + 6.2} rx={2.2} ry={1.4} stroke={stroke} strokeWidth={1.5} fill="none" />
        </G>
      );
    case 'plotting':
      return (
        <G>
          <Line x1={lx - 2.8} y1={ey - 4.2} x2={lx + 2.4} y2={ey - 2} stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
          <Line x1={rx - 2.4} y1={ey - 2} x2={rx + 2.8} y2={ey - 4.2} stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
          <Circle cx={lx} cy={ey + 0.5} r={1.6} fill={stroke} />
          <Circle cx={rx} cy={ey + 0.5} r={1.6} fill={stroke} />
          <Path d={`M ${cx - 5 + ox} ${cy + 5} Q ${cx + ox} ${cy + 8.8} ${cx + 5 + ox} ${cy + 4.2}`} stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </G>
      );
    case 'love':
      return (
        <G>
          <Path d={`M ${lx} ${ey + 2.2} C ${lx - 4} ${ey - 2} ${lx - 2} ${ey - 4.5} ${lx} ${ey - 2} C ${lx + 2} ${ey - 4.5} ${lx + 4} ${ey - 2} ${lx} ${ey + 2.2}`} fill="#F43F5E" />
          <Path d={`M ${rx} ${ey + 2.2} C ${rx - 4} ${ey - 2} ${rx - 2} ${ey - 4.5} ${rx} ${ey - 2} C ${rx + 2} ${ey - 4.5} ${rx + 4} ${ey - 2} ${rx} ${ey + 2.2}`} fill="#F43F5E" />
          <Path d={`M ${cx - 4 + ox} ${cy + 5.2} Q ${cx + ox} ${cy + 9} ${cx + 4 + ox} ${cy + 5.2}`} stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </G>
      );
    case 'cool':
      return (
        <G>
          <Rect x={lx - 4.2} y={ey - 2.6} width={7.2} height={4.8} rx={1.6} fill="#0F172A" stroke={stroke} strokeWidth={0.9} />
          <Rect x={rx - 3} y={ey - 2.6} width={7.2} height={4.8} rx={1.6} fill="#0F172A" stroke={stroke} strokeWidth={0.9} />
          <Line x1={lx + 3} y1={ey - 0.6} x2={rx - 3} y2={ey - 0.6} stroke={stroke} strokeWidth={1.4} />
          <Path d={`M ${cx - 3 + ox} ${cy + 6} Q ${cx + 1.5 + ox} ${cy + 7.5} ${cx + 5 + ox} ${cy + 4.8}`} stroke={stroke} strokeWidth={1.7} fill="none" strokeLinecap="round" />
        </G>
      );
    case 'tired':
      return (
        <G>
          <Circle cx={lx} cy={ey + 1} r={1.6} fill={stroke} />
          <Circle cx={rx} cy={ey + 1} r={1.6} fill={stroke} />
          <Line x1={lx - 2.4} y1={ey + 3.4} x2={lx + 2.4} y2={ey + 3.4} stroke={stroke} strokeWidth={1.1} strokeLinecap="round" opacity={0.55} />
          <Line x1={rx - 2.4} y1={ey + 3.4} x2={rx + 2.4} y2={ey + 3.4} stroke={stroke} strokeWidth={1.1} strokeLinecap="round" opacity={0.55} />
          <Path d={`M ${cx - 4 + ox} ${cy + 7.2} Q ${cx + ox} ${cy + 4.8} ${cx + 4 + ox} ${cy + 7.2}`} stroke={stroke} strokeWidth={1.7} fill="none" strokeLinecap="round" />
        </G>
      );
    default: // happy
      return (
        <G>
          <Circle cx={lx} cy={ey} r={1.9} fill={stroke} />
          <Circle cx={rx} cy={ey} r={1.9} fill={stroke} />
          <Path d={`M ${cx - 5 + ox} ${cy + 4.8} Q ${cx + ox} ${cy + 10} ${cx + 5 + ox} ${cy + 4.8}`} stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" />
        </G>
      );
  }
}

export function PlanetCharacterSvgGroup({
  planet,
  cx,
  baseY,
  facing = 1,
  mood,
  pose,
  legs = 'stand',
  scale = 1,
}: {
  planet: PlanetCharacterId;
  cx: number;
  baseY: number;
  facing?: 1 | -1;
  mood?: CharacterMood;
  pose?: CharacterPose;
  legs?: CharacterLegPose;
  scale?: number;
}) {
  const meta = getPlanetCharacterMeta(planet);
  const activeMood = mood ?? meta.defaultMood;
  const activePose = pose ?? meta.defaultPose;
  const ink = '#120E24';
  const body = meta.headColor;
  const c = meta.primaryColor;
  const acc = meta.accentColor;

  const jumpLift = legs === 'jump' ? -10 : legs === 'sit' ? 10 : 0;
  const lean =
    activeMood === 'panic' || activeMood === 'angry'
      ? -facing * 2.5
      : legs === 'run'
        ? facing * 4.5
        : legs === 'lean'
          ? -facing * 4
          : activePose === 'typing'
            ? facing * 2.5
            : activeMood === 'sleepy'
              ? facing * 1.5
              : 0;
  const headX = lean;
  const headY = -68 + jumpLift;
  const shoulderY = -46 + jumpLift;
  const hipY = -23 + jumpLift;
  const shoulderX = lean * 0.5;
  const shadowScale = legs === 'jump' ? 0.65 : legs === 'sit' ? 1.15 : 1;

  // Dynamic leg kinematics matching mood/energy!
  let leftLegPath = `M 0 ${hipY} L -10 0`;
  let rightLegPath = `M 0 ${hipY} L 10 0`;
  if (legs === 'walk') {
    leftLegPath = `M 0 ${hipY} L ${-13 * facing} 0`;
    rightLegPath = `M 0 ${hipY} L ${7 * facing} -7 L ${15 * facing} 0`;
  } else if (legs === 'run') {
    leftLegPath = `M 0 ${hipY} L ${-16 * facing} -6 L ${-22 * facing} -1`;
    rightLegPath = `M 0 ${hipY} L ${14 * facing} -9 L ${20 * facing} 0`;
  } else if (legs === 'jump') {
    leftLegPath = `M 0 ${hipY} L -12 -15 L -16 -6`;
    rightLegPath = `M 0 ${hipY} L 12 -15 L 16 -6`;
  } else if (legs === 'kick') {
    leftLegPath = `M 0 ${hipY} L ${-8 * facing} 0`;
    rightLegPath = `M 0 ${hipY} L ${18 * facing} ${hipY + 8}`;
  } else if (legs === 'lean') {
    leftLegPath = `M 0 ${hipY} L ${-6 * facing} 0`;
    rightLegPath = `M 0 ${hipY} L ${12 * facing} 0`;
  } else if (legs === 'sit') {
    leftLegPath = `M 0 ${hipY} L ${10 * facing} ${hipY + 2} L ${14 * facing} 0`;
    rightLegPath = `M 0 ${hipY} L ${-10 * facing} ${hipY + 4} L ${-15 * facing} 0`;
  }

  let leftArm = `M ${shoulderX} ${shoulderY} L ${shoulderX - 13} ${shoulderY + 14}`;
  let rightArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + 13} ${shoulderY + 14}`;
  let prop: React.ReactNode = null;

  if (activePose === 'wave') {
    if (facing === 1) {
      rightArm = `M ${shoulderX} ${shoulderY} Q ${shoulderX + 16} ${shoulderY - 8} ${shoulderX + 20} ${shoulderY - 22}`;
      leftArm = `M ${shoulderX} ${shoulderY} L ${shoulderX - 12} ${shoulderY + 15}`;
    } else {
      leftArm = `M ${shoulderX} ${shoulderY} Q ${shoulderX - 16} ${shoulderY - 8} ${shoulderX - 20} ${shoulderY - 22}`;
      rightArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + 12} ${shoulderY + 15}`;
    }
  } else if (activePose === 'shrug') {
    leftArm = `M ${shoulderX} ${shoulderY} L ${shoulderX - 14} ${shoulderY + 4} L ${shoulderX - 18} ${shoulderY - 8}`;
    rightArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + 14} ${shoulderY + 4} L ${shoulderX + 18} ${shoulderY - 8}`;
  } else if (activePose === 'point') {
    if (facing === 1) {
      rightArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + 24} ${shoulderY - 3} L ${shoulderX + 48} ${shoulderY - 5}`;
      leftArm = `M ${shoulderX} ${shoulderY} L ${shoulderX - 11} ${shoulderY + 15}`;
    } else {
      leftArm = `M ${shoulderX} ${shoulderY} L ${shoulderX - 24} ${shoulderY - 3} L ${shoulderX - 48} ${shoulderY - 5}`;
      rightArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + 11} ${shoulderY + 15}`;
    }
    const tipX = shoulderX + facing * 50;
    const tipY = shoulderY - 5;
    prop = (
      <G>
        <Circle cx={tipX} cy={tipY} r={2.2} fill={body} />
        <Line x1={tipX + facing * 4} y1={tipY - 4} x2={tipX + facing * 7.5} y2={tipY - 6} stroke={acc} strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
        <Line x1={tipX + facing * 4.5} y1={tipY + 3.5} x2={tipX + facing * 8} y2={tipY + 5} stroke={acc} strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
      </G>
    );
  } else if (activePose === 'facepalm') {
    const hx = headX + facing * 6;
    const hy = headY + 2;
    if (facing === 1) {
      rightArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + 14} ${shoulderY - 8} L ${hx} ${hy}`;
      leftArm = `M ${shoulderX} ${shoulderY} L ${shoulderX - 11} ${shoulderY + 15}`;
    } else {
      leftArm = `M ${shoulderX} ${shoulderY} L ${shoulderX - 14} ${shoulderY - 8} L ${hx} ${hy}`;
      rightArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + 11} ${shoulderY + 15}`;
    }
  } else if (activePose === 'armsUp') {
    leftArm = `M ${shoulderX} ${shoulderY} L ${shoulderX - 14} ${shoulderY - 11} L ${shoulderX - 18} ${shoulderY - 25}`;
    rightArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + 14} ${shoulderY - 11} L ${shoulderX + 18} ${shoulderY - 25}`;
  } else if (activePose === 'sip') {
    const mugX = headX + facing * 17;
    const mugY = headY + 8;
    if (facing === 1) {
      rightArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + 16} ${shoulderY - 4} L ${mugX - 2} ${mugY}`;
      leftArm = `M ${shoulderX} ${shoulderY} L ${shoulderX - 10} ${shoulderY + 14}`;
    } else {
      leftArm = `M ${shoulderX} ${shoulderY} L ${shoulderX - 16} ${shoulderY - 4} L ${mugX + 2} ${mugY}`;
      rightArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + 10} ${shoulderY + 14}`;
    }
    prop = (
      <G>
        <Rect x={mugX - 4.5} y={mugY - 3} width={9} height={8} rx={2} fill="#FDE68A" />
        <Path d={`M ${mugX - 1.5} ${mugY - 6} Q ${mugX - 3} ${mugY - 10} ${mugX} ${mugY - 12}`} stroke="#E2E8F0" strokeWidth={1.1} fill="none" opacity={0.7} />
      </G>
    );
  } else if (activePose === 'typing') {
    const px = shoulderX + facing * 19;
    const py = shoulderY + 2;
    leftArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + facing * 10} ${shoulderY + 8} L ${px - facing * 2} ${py + 2}`;
    rightArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + facing * 15} ${shoulderY + 5} L ${px} ${py}`;
    prop = (
      <G>
        <Rect x={px - 5} y={py - 9} width={10} height={15} rx={2} fill={c} stroke="#FFFFFF" strokeWidth={1.1} />
        <Circle cx={px} cy={py - 3} r={1.8} fill="#FFFFFF" opacity={0.85} />
      </G>
    );
  } else if (activePose === 'crossed') {
    leftArm = `M ${shoulderX} ${shoulderY} L ${shoulderX - 10} ${shoulderY + 9} L ${shoulderX + 8} ${shoulderY + 7}`;
    rightArm = `M ${shoulderX} ${shoulderY} L ${shoulderX + 10} ${shoulderY + 11} L ${shoulderX - 7} ${shoulderY + 8}`;
  }

  // Expressive floating comic reaction badge (anger vein, tear/Z, heart, !)
  const moodBadge =
    activeMood === 'angry' ? (
      <G transform={`translate(${headX - facing * 19}, ${headY - 16})`}>
        <Path d="M -4 -4 L -1 -1 L -4 2 M 4 -4 L 1 -1 L 4 2" stroke="#EF4444" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </G>
    ) : activeMood === 'panic' ? (
      <Path d={`M ${headX + facing * 17} ${headY - 15} L ${headX + facing * 19} ${headY - 25} M ${headX + facing * 16.5} ${headY - 11} L ${headX + facing * 16.5} ${headY - 10.5}`} stroke="#FDE047" strokeWidth={2.5} strokeLinecap="round" />
    ) : activeMood === 'sleepy' ? (
      <Path d={`M ${headX + facing * 17} ${headY - 18} L ${headX + facing * 23} ${headY - 18} L ${headX + facing * 17} ${headY - 12} L ${headX + facing * 23} ${headY - 12}`} stroke={acc} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ) : activeMood === 'love' ? (
      <Path d={`M ${headX + facing * 19} ${headY - 14} C ${headX + facing * 14} ${headY - 19} ${headX + facing * 17} ${headY - 23} ${headX + facing * 19} ${headY - 19} C ${headX + facing * 21} ${headY - 23} ${headX + facing * 24} ${headY - 19} ${headX + facing * 19} ${headY - 14}`} fill="#FB7185" />
    ) : activeMood === 'sad' ? (
      <Path d={`M ${headX - facing * 19} ${headY - 22} L ${headX - facing * 15} ${headY - 14}`} stroke="#7DD3FC" strokeWidth={1.6} strokeLinecap="round" opacity={0.75} />
    ) : null;

  return (
    <G transform={`translate(${cx}, ${baseY}) scale(${scale})`}>
      {/* Ambient aura */}
      <Circle cx={0} cy={headY + 14} r={38} fill={c} opacity={0.11} />
      {/* Ground shadow */}
      <Ellipse cx={0} cy={2} rx={17 * shadowScale} ry={4 * shadowScale} fill="rgba(0,0,0,0.28)" />

      {/* Back headgear / halos */}
      {planet === 'sun' && (
        <G stroke={c} strokeWidth={2.5} strokeLinecap="round">
          {Array.from({ length: 12 }).map((_, i) => {
            const ang = (i * 30 * Math.PI) / 180;
            return (
              <Line
                key={i}
                x1={headX + Math.cos(ang) * 19.5}
                y1={headY + Math.sin(ang) * 19.5}
                x2={headX + Math.cos(ang) * 26}
                y2={headY + Math.sin(ang) * 26}
              />
            );
          })}
        </G>
      )}
      {planet === 'moon' && (
        <Path
          d={`M ${headX - 10} ${headY - 25} A 21 21 0 1 0 ${headX + 20} ${headY - 8} A 16.5 16.5 0 1 1 ${headX - 10} ${headY - 25}`}
          fill={acc}
          opacity={0.95}
        />
      )}
      {planet === 'jupiter' && (
        <Ellipse cx={headX} cy={headY - 22} rx={16} ry={4} fill="none" stroke={c} strokeWidth={2.3} />
      )}
      {planet === 'rahu' && (
        <G>
          <Circle cx={headX} cy={headY} r={22} fill="none" stroke={c} strokeWidth={2.2} strokeDasharray="8 5" />
          <Path d={`M ${headX + 18} ${headY - 22} L ${headX + 22} ${headY - 14} L ${headX + 19} ${headY - 14} L ${headX + 23} ${headY - 6}`} stroke={acc} strokeWidth={2} fill="none" strokeLinecap="round" />
        </G>
      )}
      {planet === 'uranus' && (
        <Ellipse cx={headX} cy={headY} rx={8} ry={25} fill="none" stroke={c} strokeWidth={2.2} transform={`rotate(14 ${headX} ${headY})`} />
      )}

      {/* Dynamic Legs & Spine */}
      <Path d={leftLegPath} stroke={body} strokeWidth={4.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={rightLegPath} stroke={body} strokeWidth={4.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Line x1={shoulderX} y1={shoulderY} x2={0} y2={hipY} stroke={body} strokeWidth={4.5} strokeLinecap="round" />

      {/* Arms */}
      <Path d={leftArm} stroke={body} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={rightArm} stroke={body} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />

      {/* Colored chest badge dot */}
      <Circle cx={shoulderX} cy={shoulderY + 11} r={3.4} fill={c} />

      {/* Head */}
      <Circle cx={headX} cy={headY} r={16.5} fill={body} stroke={c} strokeWidth={2.2} />

      {/* Front headgear */}
      {planet === 'saturn' && (
        <Ellipse cx={headX} cy={headY + 1} rx={25} ry={5.4} fill="none" stroke={acc} strokeWidth={2.8} transform={`rotate(-14 ${headX} ${headY})`} />
      )}
      {planet === 'mars' && (
        <Path d={`M ${headX - 16} ${headY - 6} Q ${headX} ${headY - 10} ${headX + 16} ${headY - 6}`} stroke={c} strokeWidth={4} fill="none" strokeLinecap="round" />
      )}
      {planet === 'mercury' && (
        <G>
          <Line x1={headX - 16} y1={headY - 2} x2={headX - 24} y2={headY - 11} stroke={c} strokeWidth={2.4} strokeLinecap="round" />
          <Line x1={headX + 16} y1={headY - 2} x2={headX + 24} y2={headY - 11} stroke={c} strokeWidth={2.4} strokeLinecap="round" />
        </G>
      )}
      {planet === 'venus' && (
        <Path d={`M ${headX} ${headY - 21} C ${headX - 5} ${headY - 26} ${headX - 2} ${headY - 30} ${headX} ${headY - 26} C ${headX + 2} ${headY - 30} ${headX + 5} ${headY - 26} ${headX} ${headY - 21}`} fill={c} />
      )}
      {planet === 'ketu' && (
        <G>
          <Circle cx={headX} cy={headY - 7} r={2} fill={c} />
          <Line x1={headX} y1={headY - 16} x2={headX} y2={headY - 24} stroke={c} strokeWidth={1.8} />
          <Circle cx={headX} cy={headY - 26} r={3} fill={acc} />
        </G>
      )}
      {planet === 'neptune' && (
        <Path d={`M ${headX - 10} ${headY - 16} L ${headX - 10} ${headY - 25} M ${headX} ${headY - 16} L ${headX} ${headY - 28} M ${headX + 10} ${headY - 16} L ${headX + 10} ${headY - 25} M ${headX - 10} ${headY - 19} L ${headX + 10} ${headY - 19}`} stroke={c} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      )}
      {planet === 'pluto' && (
        <Path d={`M ${headX} ${headY - 29} L ${headX + 5} ${headY - 22} L ${headX} ${headY - 15} L ${headX - 5} ${headY - 22} Z`} fill={c} />
      )}
      {planet === 'me' && (
        <G>
          {/* Casual messy human hair tuft + tiny side ear marks */}
          <Path
            d={`M ${headX - 13} ${headY - 11} Q ${headX - 7} ${headY - 23} ${headX - 1} ${headY - 17} Q ${headX + 5} ${headY - 26} ${headX + 12} ${headY - 13} Q ${headX + 3} ${headY - 15} ${headX - 13} ${headY - 11}`}
            fill="#1E293B"
            stroke={c}
            strokeWidth={1.1}
            strokeLinejoin="round"
          />
          <Circle cx={headX - 16.5} cy={headY + 1} r={2.2} fill={body} stroke={c} strokeWidth={1.2} />
          <Circle cx={headX + 16.5} cy={headY + 1} r={2.2} fill={body} stroke={c} strokeWidth={1.2} />
        </G>
      )}
      {planet === 'astrologer' && (
        <G>
          {/* Saffron cosmic sage turban + glowing star jewel + tilak + fluffy white beard */}
          <Path
            d={`M ${headX - 17} ${headY - 7} Q ${headX - 14} ${headY - 26} ${headX} ${headY - 28} Q ${headX + 14} ${headY - 26} ${headX + 17} ${headY - 7} Q ${headX} ${headY - 13} ${headX - 17} ${headY - 7}`}
            fill="#D97706"
            stroke={acc}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          <Path
            d={`M ${headX - 13} ${headY - 11} Q ${headX} ${headY - 20} ${headX + 13} ${headY - 11}`}
            fill="none"
            stroke={acc}
            strokeWidth={1.4}
            opacity={0.8}
          />
          {/* Forehead jewel & vertical tilak */}
          <Circle cx={headX} cy={headY - 18} r={2.8} fill="#FEF08A" stroke="#92400E" strokeWidth={0.9} />
          <Line x1={headX} y1={headY - 10.5} x2={headX} y2={headY - 6.8} stroke="#EA580C" strokeWidth={1.8} strokeLinecap="round" />
          {/* Wise flowing white sage beard */}
          <Path
            d={`M ${headX - 9} ${headY + 10} Q ${headX - 6} ${headY + 23} ${headX} ${headY + 25} Q ${headX + 6} ${headY + 23} ${headX + 9} ${headY + 10} Q ${headX} ${headY + 13.5} ${headX - 9} ${headY + 10}`}
            fill="#F8FAFC"
            stroke={acc}
            strokeWidth={1.1}
          />
        </G>
      )}

      {/* Expressive face */}
      {renderCharacterFace(headX, headY, activeMood, ink, facing)}
      {moodBadge}
      {prop}
    </G>
  );
}

interface PlanetCharacterProps {
  planet: PlanetCharacterId;
  size?: number;
  facing?: 1 | -1;
  mood?: CharacterMood;
  pose?: CharacterPose;
  legs?: CharacterLegPose;
}

/**
 * Reusable pure react-native-svg character renderer for all 12 AstroDrop cosmic mascots
 * (9 Vedic Navagraha + 3 outer Western planets). Works identically on Web, Android, and iOS.
 */
export function PlanetCharacter({
  planet,
  size = 120,
  facing = 1,
  mood,
  pose,
  legs,
}: PlanetCharacterProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <PlanetCharacterSvgGroup
        planet={planet}
        cx={60}
        baseY={108}
        facing={facing}
        mood={mood}
        pose={pose}
        legs={legs}
      />
    </Svg>
  );
}
