import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { FONTS } from '../theme/fonts';
import { OriginalMemeTemplate } from '../utils/originalMemes';
import { BrandLogo } from './BrandLogo';
import {
  getPlanetCharacterMeta,
  PlanetCharacterSvgGroup,
} from './PlanetCharacters';

const POSTER_THEMES: Record<
  OriginalMemeTemplate['palette'],
  {
    bg: string;
    sceneBg: string;
    border: string;
    accent: string;
    accentSoft: string;
    setupBg: string;
    punchBg: string;
  }
> = {
  violet: {
    bg: '#161133',
    sceneBg: '#1F184B',
    border: 'rgba(167, 139, 250, 0.36)',
    accent: '#C4B5FD',
    accentSoft: 'rgba(196, 181, 253, 0.16)',
    setupBg: '#F8FAFC',
    punchBg: '#EDE9FE',
  },
  gold: {
    bg: '#1B1426',
    sceneBg: '#2A1F3D',
    border: 'rgba(251, 191, 36, 0.38)',
    accent: '#FDE68A',
    accentSoft: 'rgba(253, 230, 138, 0.14)',
    setupBg: '#FFFDF7',
    punchBg: '#FEF3C7',
  },
  teal: {
    bg: '#0C1D2C',
    sceneBg: '#133046',
    border: 'rgba(94, 234, 212, 0.34)',
    accent: '#99F6E4',
    accentSoft: 'rgba(153, 246, 228, 0.14)',
    setupBg: '#F8FFFE',
    punchBg: '#CCFBF1',
  },
  rose: {
    bg: '#201025',
    sceneBg: '#32193A',
    border: 'rgba(244, 114, 182, 0.36)',
    accent: '#FBCFE8',
    accentSoft: 'rgba(251, 207, 232, 0.14)',
    setupBg: '#FFF9FC',
    punchBg: '#FCE7F3',
  },
  indigo: {
    bg: '#0F1530',
    sceneBg: '#1A2654',
    border: 'rgba(129, 140, 248, 0.36)',
    accent: '#C7D2FE',
    accentSoft: 'rgba(199, 210, 254, 0.15)',
    setupBg: '#F8FAFF',
    punchBg: '#E0E7FF',
  },
};

interface CosmicComicPanelProps {
  meme: OriginalMemeTemplate;
  compact?: boolean;
}

export function CosmicComicPanel({ meme, compact = false }: CosmicComicPanelProps) {
  const p = POSTER_THEMES[meme.palette];
  // Always place the FIRST speaker (setup) on the LEFT and the SECOND speaker (punchline)
  // on the RIGHT so comics naturally read LEFT → RIGHT and TOP → BOTTOM.
  const swapSides = meme.layout !== 'pov' && meme.setupSpeaker === 'right';
  const leftPlanet = swapSides ? meme.rightPlanet : meme.leftPlanet;
  const rightPlanet = swapSides ? meme.leftPlanet : meme.rightPlanet;
  const leftMood = swapSides ? meme.rightMood : meme.leftMood;
  const rightMood = swapSides ? meme.leftMood : meme.rightMood;
  const leftPose = swapSides ? meme.rightPose : meme.leftPose;
  const rightPose = swapSides ? meme.leftPose : meme.rightPose;
  const leftLegs = swapSides ? meme.rightLegs : meme.leftLegs;
  const rightLegs = swapSides ? meme.leftLegs : meme.rightLegs;
  const rawLeftLabel = swapSides ? meme.rightLabel : meme.leftLabel;
  const rawRightLabel = swapSides ? meme.leftLabel : meme.rightLabel;

  const leftMeta = getPlanetCharacterMeta(leftPlanet);
  const rightMeta = getPlanetCharacterMeta(rightPlanet);
  const leftLabel =
    rawLeftLabel?.trim() ||
    (leftMeta.id === 'me' ? 'ME' : `${leftMeta.symbol} ${leftMeta.name.toUpperCase()}`);
  const rightLabel =
    rawRightLabel?.trim() ||
    (rightMeta.id === 'me' ? 'ME' : `${rightMeta.symbol} ${rightMeta.name.toUpperCase()}`);
  const isSolo = meme.layout === 'pov';

  // Setup is now always top-left; punchline is always bottom-right.
  const setupMeta = leftMeta;
  const punchMeta = rightMeta;
  const setupLabel = leftLabel;
  const punchLabel = rightLabel;

  if (isSolo) {
    // Classic viral meme format (like top-white caption + big expressive center character + bold bottom text!)
    return (
      <View
        style={[
          styles.poster,
          compact && styles.posterCompact,
          { backgroundColor: p.bg, borderColor: p.border },
        ]}
      >
        <View style={styles.topRow}>
          <View style={[styles.tagPill, { backgroundColor: p.accentSoft }]}>
            <Text style={[styles.tagText, { color: p.accent }]}>{meme.tag}</Text>
          </View>
          <Text style={styles.topEmoji}>{meme.emoji}</Text>
        </View>

        {/* Classic crisp white top meme caption bar */}
        <View style={styles.povTopBar}>
          <Text style={[styles.povTopText, compact && styles.povTopTextCompact]}>
            {meme.setup}
          </Text>
        </View>

        {/* Big expressive solo ruling-planet character */}
        <View style={[styles.povStage, { backgroundColor: p.sceneBg, borderColor: p.border }]}>
          <Svg
            width="100%"
            height={compact ? 136 : 162}
            viewBox="0 0 280 148"
            preserveAspectRatio="xMidYMid meet"
          >
            <Circle cx={140} cy={70} r={62} fill={leftMeta.primaryColor} opacity={0.1} />
            <Circle cx={38} cy={22} r={2} fill="#FFFFFF" opacity={0.45} />
            <Circle cx={242} cy={28} r={2.2} fill={p.accent} opacity={0.55} />
            <Circle cx={62} cy={62} r={1.4} fill={p.accent} opacity={0.45} />
            <Circle cx={218} cy={68} r={1.5} fill="#FFFFFF" opacity={0.4} />
            <Path
              d="M 28 134 Q 140 124 252 134"
              stroke={p.accent}
              strokeWidth={1.3}
              fill="none"
              opacity={0.28}
            />
            <PlanetCharacterSvgGroup
              planet={meme.leftPlanet}
              cx={140}
              baseY={132}
              facing={1}
              mood={meme.leftMood}
              pose={meme.leftPose}
              legs={meme.leftLegs}
              scale={1.22}
            />
          </Svg>

          {/* Clear character nameplate pill right below the character */}
          <View style={styles.soloNameRow}>
            <View
              style={[
                styles.namePill,
                { borderColor: leftMeta.primaryColor, backgroundColor: 'rgba(11,8,28,0.82)' },
              ]}
            >
              <Text style={[styles.namePillText, { color: leftMeta.accentColor }]}>
                {leftLabel}
              </Text>
            </View>
          </View>

          {/* Classic bold outlined bottom meme punchline */}
          <Text
            style={[
              styles.povBottomText,
              compact && styles.povBottomTextCompact,
              Platform.OS === 'web' &&
                ({
                  textShadow:
                    '-1.5px -1.5px 0 #09071A, 1.5px -1.5px 0 #09071A, -1.5px 1.5px 0 #09071A, 1.5px 1.5px 0 #09071A, 0 3px 8px rgba(0,0,0,0.65)',
                } as object),
            ]}
          >
            {meme.punchline.toUpperCase()}
          </Text>
        </View>

        <View style={styles.footerRow}>
          <Text style={styles.footerNote}>{meme.footer}</Text>
          <View style={styles.watermarkRow}>
            <BrandLogo size={compact ? 13 : 14} />
            <Text style={styles.watermarkText}>AstroDrop · astrodrop-app.vercel.app</Text>
          </View>
        </View>
      </View>
    );
  }

  // 2-Character Comic Dialogue format: BOTH speech balloons sit right INSIDE the scene above each labeled character!
  return (
    <View
      style={[
        styles.poster,
        compact && styles.posterCompact,
        { backgroundColor: p.bg, borderColor: p.border },
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.tagPill, { backgroundColor: p.accentSoft }]}>
          <Text style={[styles.tagText, { color: p.accent }]}>{meme.tag}</Text>
        </View>
        <Text style={styles.topEmoji}>{meme.emoji}</Text>
      </View>

      <View style={[styles.comicStage, { backgroundColor: p.sceneBg, borderColor: p.border }]}>
        {/* Staggered comic balloons with long continuous tail from TOP-LEFT speaker down to their head */}
        <View style={styles.balloonsOverlay}>
          {/* Row 1: Top-left setup bubble */}
          <View style={styles.setupRow}>
            <View style={[styles.bubble, styles.setupBubbleBox, { backgroundColor: p.setupBg }]}>
              <Text style={[styles.bubbleSpeakerTag, { color: setupMeta.id === 'me' ? '#475569' : setupMeta.id === 'astrologer' ? '#B45309' : '#6D28D9' }]}>
                {setupLabel}
              </Text>
              <Text style={[styles.bubbleSetupText, compact && styles.bubbleTextCompact]}>
                {meme.setup}
              </Text>
            </View>
          </View>

          {/* Row 2: Right punchline bubble with directly attached tail; left tail spans Row 2 flush with zero kink */}
          <View style={styles.punchRow}>
            <View style={styles.longTailOverlay} pointerEvents="none">
              <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                <Path
                  d="M 52 0 L 76 0 L 90 100 Z"
                  fill={p.setupBg}
                />
              </Svg>
            </View>
            <View style={styles.longTailSpacer} />
            <View style={styles.punchCol}>
              <View style={[styles.bubble, { backgroundColor: p.punchBg }]}>
                <Text style={[styles.bubbleSpeakerTag, { color: punchMeta.id === 'me' ? '#475569' : punchMeta.id === 'astrologer' ? '#B45309' : '#6D28D9' }]}>
                  {punchLabel}
                </Text>
                <Text style={[styles.bubblePunchText, compact && styles.bubblePunchCompact]}>
                  {meme.punchline}
                </Text>
              </View>
              <Svg
                width="100%"
                height={14}
                viewBox="0 0 100 20"
                preserveAspectRatio="none"
                style={styles.attachedTail}
              >
                <Path d="M 55 0 L 67 0 L 61 20 Z" fill={p.punchBg} />
              </Svg>
            </View>
          </View>
        </View>

        {/* Both OG Planet Characters facing each other directly beneath their balloons */}
        <Svg
          width="100%"
          height={compact ? 106 : 122}
          viewBox="0 0 320 116"
          preserveAspectRatio="xMidYMid meet"
        >
          <Circle cx={160} cy={58} r={54} fill={p.accent} opacity={0.07} />
          <Circle cx={42} cy={18} r={1.8} fill="#FFFFFF" opacity={0.4} />
          <Circle cx={160} cy={14} r={1.5} fill={p.accent} opacity={0.55} />
          <Circle cx={278} cy={18} r={2} fill={p.accent} opacity={0.55} />
          <Path
            d="M 10 108 Q 160 97 310 108"
            stroke={p.accent}
            strokeWidth={1.2}
            fill="none"
            opacity={0.28}
          />
          <PlanetCharacterSvgGroup
            planet={leftPlanet}
            cx={88}
            baseY={108}
            facing={1}
            mood={leftMood}
            pose={leftPose}
            legs={leftLegs}
            scale={compact ? 0.92 : 1.0}
          />
          <PlanetCharacterSvgGroup
            planet={rightPlanet}
            cx={232}
            baseY={108}
            facing={-1}
            mood={rightMood}
            pose={rightPose}
            legs={rightLegs}
            scale={compact ? 0.92 : 1.0}
          />
        </Svg>

        {/* Clear nameplate pill right beneath EACH character */}
        <View style={styles.dualNamesRow}>
          <View
            style={[
              styles.namePill,
              { borderColor: leftMeta.primaryColor, backgroundColor: 'rgba(11,8,28,0.82)' },
            ]}
          >
            <Text style={[styles.namePillText, { color: leftMeta.accentColor }]}>
              {leftLabel}
            </Text>
          </View>
          <View
            style={[
              styles.namePill,
              { borderColor: rightMeta.primaryColor, backgroundColor: 'rgba(11,8,28,0.82)' },
            ]}
          >
            <Text style={[styles.namePillText, { color: rightMeta.accentColor }]}>
              {rightLabel}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.footerNote}>{meme.footer}</Text>
        <View style={styles.watermarkRow}>
          <BrandLogo size={compact ? 13 : 14} />
          <Text style={styles.watermarkText}>AstroDrop · astrodrop-app.vercel.app</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  poster: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  posterCompact: {
    padding: 12,
    borderRadius: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  tagPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tagText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  topEmoji: {
    fontSize: 18,
  },
  // Classic POV solo meme styling
  povTopBar: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  povTopText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 15,
    lineHeight: 20,
    color: '#0F172A',
    textAlign: 'center',
  },
  povTopTextCompact: {
    fontSize: 13.5,
    lineHeight: 18.5,
  },
  povStage: {
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    borderWidth: 1,
    borderTopWidth: 0,
    marginTop: -6,
    paddingTop: 6,
    paddingBottom: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
    overflow: 'hidden',
    gap: 4,
  },
  soloNameRow: {
    alignItems: 'center',
    marginTop: -4,
  },
  povBottomText: {
    fontFamily: FONTS.bodyExtraBold ?? FONTS.bodyBold,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 0.4,
    marginTop: 4,
    textShadowColor: '#09071A',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  povBottomTextCompact: {
    fontSize: 14,
    lineHeight: 18.5,
  },
  // 2-character dialogue comic stage
  comicStage: {
    borderRadius: 14,
    borderWidth: 1,
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 10,
    overflow: 'hidden',
    gap: 2,
  },
  balloonsOverlay: {
    gap: 0,
    paddingHorizontal: 2,
  },
  setupRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    zIndex: 1,
  },
  setupBubbleBox: {
    maxWidth: '80%',
  },
  punchRow: {
    position: 'relative',
    flexDirection: 'row',
    marginTop: 0,
    zIndex: 2,
  },
  longTailOverlay: {
    position: 'absolute',
    left: 0,
    top: -6,
    bottom: 0,
    width: '28%',
    zIndex: 3,
  },
  longTailSpacer: {
    width: '28%',
  },
  punchCol: {
    width: '72%',
    paddingTop: 11,
  },
  attachedTail: {
    marginTop: -6,
    zIndex: 3,
  },
  bubble: {
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 7,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  bubbleSetupText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12.8,
    lineHeight: 17.5,
    color: '#111827',
  },
  bubbleSpeakerTag: {
    fontFamily: FONTS.bodyBold,
    fontSize: 9.5,
    letterSpacing: 0.6,
    marginBottom: 1.5,
  },
  bubbleTextCompact: {
    fontSize: 12,
    lineHeight: 16.5,
  },
  bubblePunchText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13.2,
    lineHeight: 18,
    color: '#0F172A',
  },
  bubblePunchCompact: {
    fontSize: 12.2,
    lineHeight: 17,
  },
  tailDown: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
  tailLeft: {
    marginLeft: 56,
  },
  tailRight: {
    alignSelf: 'flex-end',
    marginRight: 56,
  },
  dualNamesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginTop: -2,
    paddingHorizontal: 16,
  },
  namePill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2.5,
  },
  namePillText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 9.5,
    letterSpacing: 0.6,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
    paddingTop: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  footerNote: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: 'rgba(241,245,249,0.72)',
    fontStyle: 'italic',
  },
  watermarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  watermarkText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 10.5,
    color: 'rgba(248,250,252,0.8)',
  },
});
