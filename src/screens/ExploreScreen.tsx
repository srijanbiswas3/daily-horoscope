import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CompatibilityMemeCard } from '../components/CompatibilityMemeCard';
import {
  mulankToPlanetCharacter,
  signToPlanetCharacter,
} from '../components/PlanetCharacters';
import { CosmicTokenIcon } from '../components/CosmicIcons';
import { DobField } from '../components/DobField';
import { InfoTooltipButton } from '../components/InfoTooltipButton';
import { CosmicFadeView, CosmicPressable } from '../components/MotionPrimitives';
import {
  ShareCompatibilityData,
  ShareCompatibilityModal,
} from '../components/ShareCompatibilityModal';
import { SlidingSegmentedToggle } from '../components/SlidingSegmentedToggle';
import { trackFeatureClick } from '../services/analyticsService';
import { ZodiacGlyph } from '../components/ZodiacGlyph';
import {
  loadUnlockedTargets,
  TokenUnlockFeature,
} from '../services/subscriptionService';
import { useAstrologySystem } from '../context/AstrologyContext';
import { useLanguage } from '../context/LanguageContext';
import { TourTarget, useTour } from '../context/TourContext';
import { COLORS, CosmicTheme, getGlassCardStyle, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';
import { getAstrologyLabels } from '../utils/astrologyI18n';
import {
  getMulankCompatibility,
  getSignCompatibility,
  SignGender,
} from '../utils/compatibility';
import { calculateKundliMatch } from '../utils/kundliMatch';
import { getMulankNumber } from '../utils/numerology';
import {
  AnyRelationshipStatus,
  DEFAULT_STATUS_BY_TYPE,
  getContextVerdict,
  getFourDimensions,
  getRelationshipStrings,
  getScoreTier,
  RELATIONSHIP_SUBOPTIONS,
  RELATIONSHIP_TYPES,
  RelationshipType,
} from '../utils/relationshipContext';
import { getContextDetails, getContextScore } from '../utils/relationshipDetails';
import { animateLayoutTransition } from '../utils/motion';
import { toLocalIsoDate } from '../utils/date';
import { ORDERED_ZODIAC_SIGNS, ZodiacSignId } from '../utils/zodiac';

const FREE_GUEST_COMPAT_KEY = 'astrodrop_free_compat_day_v1';

// Keep the 6-card cross-bond grid dormant in UI while keeping `compatibility.bondScores`
// computed for context-specific scoring via `getContextScore()`.
const SHOW_ALL_BOND_GRID = false;

interface ExploreScreenProps {
  userId?: string | null;
  userDob?: string;
  isPremium?: boolean;
  tokensBalance?: number;
  onSpendToken?: (
    cost?: number,
    feature?: TokenUnlockFeature,
    targetKey?: string
  ) => Promise<boolean>;
  onOpenUpgrade: () => void;
}

export function ExploreScreen({
  userId,
  userDob,
  isPremium = false,
  tokensBalance = 0,
  onSpendToken,
  onOpenUpgrade,
}: ExploreScreenProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const styles = useMemo(() => makeStyles(theme, ink), [theme, ink]);
  const { system } = useAstrologySystem();
  const { language, t } = useLanguage();
  const { registerScrollView, reportScrollOffset } = useTour();
  const labels = getAstrologyLabels(language);
  const [unlockedPairs, setUnlockedPairs] = useState<string[]>([]);
  const [freeCompatDayUsed, setFreeCompatDayUsed] = useState<string | null>(null);
  const [freeCompatPair, setFreeCompatPair] = useState<string | null>(null);
  const [checkingMatch, setCheckingMatch] = useState(false);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [compatMode, setCompatMode] = useState<'zodiac' | 'mulank' | 'kundli'>('zodiac');
  const [relType, setRelType] = useState<RelationshipType>('love');
  const [relStatus, setRelStatus] = useState<AnyRelationshipStatus>(DEFAULT_STATUS_BY_TYPE.love);
  const [signA, setSignA] = useState<ZodiacSignId>('aries');
  const [signB, setSignB] = useState<ZodiacSignId>('leo');
  const [dobA, setDobA] = useState<string>(userDob || '1998-05-15');
  const [dobB, setDobB] = useState<string>('1999-08-24');
  const [genderA, setGenderA] = useState<SignGender>('male');
  const [genderB, setGenderB] = useState<SignGender>('female');
  const [pickingSlot, setPickingSlot] = useState<'A' | 'B' | null>(null);
  const [shareCompat, setShareCompat] = useState<ShareCompatibilityData | null>(null);

  useEffect(() => {
    if (userDob) setDobA(userDob);
  }, [userDob]);

  const mulankAInfo = getMulankNumber(dobA);
  const mulankBInfo = getMulankNumber(dobB);
  const kundliMatch =
    compatMode === 'kundli'
      ? calculateKundliMatch({ dobA, dobB, genderA, genderB })
      : null;

  const compatibility =
    compatMode === 'zodiac'
      ? getSignCompatibility(signA, signB, genderA, genderB, language)
      : getMulankCompatibility(
          mulankAInfo.number,
          mulankBInfo.number,
          genderA,
          genderB,
          system,
          language
        );
  const currentPairKey =
    compatMode === 'zodiac'
      ? `${signA}|${signB}`
      : compatMode === 'kundli'
      ? `kundli:${dobA}|${dobB}`
      : `mulank:${mulankAInfo.number}|${mulankBInfo.number}`;
  const todayIso = toLocalIsoDate(new Date());
  const hasDailyFreeReveal = !isPremium && freeCompatDayUsed !== todayIso;
  const isCurrentPairUnlocked =
    isPremium ||
    unlockedPairs.includes(currentPairKey) ||
    (freeCompatDayUsed === todayIso && freeCompatPair === currentPairKey);
  const relStrings = getRelationshipStrings(language);
  const baseActiveScore =
    compatMode === 'kundli' && kundliMatch ? kundliMatch.percentage : compatibility.score;
  const effectiveRelType: RelationshipType =
    compatMode === 'kundli'
      ? 'marriage'
      : compatMode === 'mulank'
      ? 'love'
      : relType;
  const effectiveRelStatus: AnyRelationshipStatus =
    compatMode === 'kundli'
      ? 'planning'
      : compatMode === 'mulank'
      ? 'dating'
      : relStatus;
  const activeSelectionKey = `${currentPairKey}:${effectiveRelType}:${effectiveRelStatus}:${genderA}:${genderB}`;
  const showMatchResult = isCurrentPairUnlocked && revealedKey === activeSelectionKey;
  const activeScore =
    compatMode === 'kundli'
      ? baseActiveScore
      : getContextScore({
          baseScore: baseActiveScore,
          bondScores: compatibility.bondScores,
          relType: effectiveRelType,
          status: effectiveRelStatus,
          pairSeed: currentPairKey,
        });
  const activeTier = getScoreTier(activeScore, language);
  const contextDetails = getContextDetails({
    relType: effectiveRelType,
    status: effectiveRelStatus,
    language,
  });
  const activeLabelA =
    compatMode === 'zodiac'
      ? ORDERED_ZODIAC_SIGNS.find((s) => s.id === signA)?.name ?? signA
      : compatMode === 'kundli' && kundliMatch
      ? kundliMatch.personA.rashi
      : `${system === 'western' ? 'Birth No.' : 'Mulank'} ${mulankAInfo.number}`;
  const activeLabelB =
    compatMode === 'zodiac'
      ? ORDERED_ZODIAC_SIGNS.find((s) => s.id === signB)?.name ?? signB
      : compatMode === 'kundli' && kundliMatch
      ? kundliMatch.personB.rashi
      : `${system === 'western' ? 'Birth No.' : 'Mulank'} ${mulankBInfo.number}`;
  const contextVerdict = getContextVerdict({
    relType: effectiveRelType,
    status: effectiveRelStatus,
    labelA: activeLabelA,
    labelB: activeLabelB,
    language,
  });
  const [personALabel, personBLabel] =
    compatMode === 'kundli'
      ? relStrings.personLabels.marriage
      : compatMode === 'mulank'
      ? ['Person 1', 'Person 2']
      : relStrings.personLabels[relType];
  const subOptions = RELATIONSHIP_SUBOPTIONS[relType];
  const fourDimensions = getFourDimensions(
    activeScore,
    currentPairKey,
    effectiveRelType,
    language,
    compatMode === 'kundli' && kundliMatch
      ? { mode: 'kundli', kootas: kundliMatch.kootas }
      : compatMode === 'mulank'
      ? {
          mode: 'mulank',
          mulankA: mulankAInfo.number,
          mulankB: mulankBInfo.number,
        }
      : { mode: 'zodiac', signA, signB }
  );

  useEffect(() => {
    if (isPremium) return;
    loadUnlockedTargets('compatibility_match', userId, 24)
      .then((list) => setUnlockedPairs(list))
      .catch(() => { });
    AsyncStorage.getItem(FREE_GUEST_COMPAT_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as { date?: string; pairKey?: string };
        if (parsed?.date === toLocalIsoDate(new Date())) {
          setFreeCompatDayUsed(parsed.date);
          setFreeCompatPair(parsed.pairKey ?? null);
        }
      })
      .catch(() => { });
  }, [userId, isPremium]);

  const activeSlotSign = pickingSlot === 'A' ? signA : signB;

  const handleSelectCompatibilitySign = (id: ZodiacSignId) => {
    if (pickingSlot === 'A') {
      setSignA(id);
    } else if (pickingSlot === 'B') {
      setSignB(id);
    }
    setPickingSlot(null);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={(node) => registerScrollView('explore', node)}
        onScroll={(e) => reportScrollOffset('explore', e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: ink.primary }]}>{t.explore.title}</Text>
          <Text style={[styles.subtitle, { color: ink.secondary }]}>
            {t.explore.subtitle}
          </Text>
        </View>

        <TourTarget id="compatibility">
        <View style={styles.compatCard}>
          <View style={styles.compatHeader}>
            <View style={styles.compatTitleRow}>
              <Text style={styles.compatTitle}>
                {compatMode === 'zodiac'
                  ? t.explore.signCompat
                  : compatMode === 'kundli'
                  ? labels.explore.kundliGunaMilan
                  : system === 'western'
                  ? t.explore.birthNoCompat
                  : t.explore.mulankCompat}
              </Text>
              <InfoTooltipButton
                title={labels.explore.compatModesTitle}
                message={
                  system === 'western'
                    ? labels.explore.compatModesWestern
                    : labels.explore.compatModesVedic
                }
              />
            </View>
            {showMatchResult ? (
              <Text
                style={[
                  styles.compatScore,
                  { color: theme.accent, backgroundColor: theme.accentSoft },
                ]}
              >
                {compatMode === 'kundli' && kundliMatch
                  ? `${kundliMatch.totalScore}/36 Gunas`
                  : `${activeScore}${t.explore.matchSuffix}`}
              </Text>
            ) : (
              <View
                style={[
                  styles.compatScorePill,
                  { backgroundColor: theme.accentSoft },
                ]}
              >
                <CosmicTokenIcon size={12} color={theme.accent} />
                <Text style={[styles.compatScoreText, { color: theme.accent }]}>
                  5
                </Text>
              </View>
            )}
          </View>

          <SlidingSegmentedToggle
            value={compatMode}
            onChange={(next) => {
              setCompatMode(next);
              setPickingSlot(null);
            }}
            options={[
              {
                value: 'zodiac',
                label: t.explore.zodiacTab,
                accessibilityLabel: 'Zodiac Sign Compatibility',
              },
              {
                value: 'mulank',
                label: system === 'western' ? t.explore.birthNumberTab : t.explore.mulankTab,
                accessibilityLabel: 'Vedic Mulank Compatibility',
              },
              {
                value: 'kundli',
                label: 'Kundli (36)',
                accessibilityLabel: 'Kundli 36-Guna Matching',
              },
            ]}
          />

          <View style={styles.relContextWrap}>
            {compatMode === 'zodiac' ? (
              <>
                <View style={styles.stepHeaderRow}>
                  <View style={[styles.stepCircle, { borderColor: theme.accentBorder, backgroundColor: theme.accentSoft }]}>
                    <Text style={[styles.stepCircleText, { color: theme.accent }]}>1</Text>
                  </View>
                  <Text style={styles.relSectionLabel}>{relStrings.whatToCheck}</Text>
                </View>
                <View style={styles.relTileRow}>
                  {RELATIONSHIP_TYPES.map((rt) => {
                    const active = relType === rt.id;
                    const iconName: keyof typeof Ionicons.glyphMap =
                      rt.id === 'love'
                        ? 'heart'
                        : rt.id === 'marriage'
                        ? 'diamond-outline'
                        : rt.id === 'work'
                        ? 'briefcase-outline'
                        : rt.id === 'friendship'
                        ? 'people-outline'
                        : 'home-outline';
                    return (
                      <Pressable
                        key={rt.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Check ${relStrings.types[rt.id]} compatibility`}
                        accessibilityState={{ selected: active }}
                        style={[
                          styles.relTile,
                          {
                            flex: active ? 2.15 : 1,
                            paddingHorizontal: active ? 10 : 3,
                          },
                          Platform.OS === 'web' &&
                            ({
                              transition:
                                'flex 220ms cubic-bezier(0.22, 1, 0.36, 1), background-color 200ms ease, border-color 200ms ease',
                            } as object),
                          active && {
                            backgroundColor: theme.accentSoft,
                            borderColor: theme.accent,
                          },
                        ]}
                        onPress={() => {
                          animateLayoutTransition();
                          setRelType(rt.id);
                          setRelStatus(DEFAULT_STATUS_BY_TYPE[rt.id]);
                        }}
                      >
                        <Ionicons
                          name={iconName}
                          size={18}
                          color={active ? theme.accent : COLORS.textSecondary}
                        />
                        <Text
                          style={[
                            styles.relTileText,
                            active
                              ? { color: theme.accent, fontWeight: '800', fontSize: 12 }
                              : { fontSize: 10.5 },
                          ]}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.78}
                        >
                          {relStrings.types[rt.id]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.loveStatusWrap}>
                  <View style={styles.stepHeaderRow}>
                    <View style={[styles.stepCircle, { borderColor: theme.accentBorder, backgroundColor: theme.accentSoft }]}>
                      <Text style={[styles.stepCircleText, { color: theme.accent }]}>2</Text>
                    </View>
                    <Text style={styles.relSectionLabel}>{relStrings.step2Headings[relType]}</Text>
                  </View>
                  <View style={[styles.segmentedBar, { borderColor: theme.accentBorder }]}>
                    {subOptions.map((statusId, idx) => {
                      const active = relStatus === statusId;
                      return (
                        <Pressable
                          key={statusId}
                          accessibilityRole="button"
                          accessibilityLabel={`${relStrings.types[relType]} status ${relStrings.statusLabels[statusId]}`}
                          accessibilityState={{ selected: active }}
                          style={[
                            styles.segmentedItem,
                            {
                              flex: active ? (subOptions.length >= 4 ? 2.2 : subOptions.length === 3 ? 1.8 : 1.4) : 1,
                              paddingHorizontal: active ? 10 : 4,
                            },
                            Platform.OS === 'web' &&
                              ({
                                transition:
                                  'flex 220ms cubic-bezier(0.22, 1, 0.36, 1), background-color 200ms ease',
                              } as object),
                            idx > 0 && { borderLeftWidth: 1, borderLeftColor: COLORS.border },
                            active && { backgroundColor: theme.accent },
                          ]}
                          onPress={() => {
                            animateLayoutTransition();
                            setRelStatus(statusId);
                          }}
                        >
                          <Text
                            style={[
                              styles.segmentedText,
                              active
                                ? {
                                    color: ink.btnInk,
                                    fontWeight: '800',
                                    fontSize: 12,
                                  }
                                : { fontSize: 11 },
                            ]}
                            numberOfLines={active ? 2 : 1}
                            ellipsizeMode="tail"
                          >
                            {relStrings.statusLabels[statusId]}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Text style={styles.relWordingNote}>
                    {language === 'hi'
                      ? 'इस रिश्ते के प्रकार के अनुसार स्कोर और सुझाव अलग-अलग होते हैं।'
                      : language === 'bn'
                      ? 'প্রতিটি সম্পর্কের ধরন অনুযায়ী স্কোর ও পরামর্শ আলাদা হয়।'
                      : language === 'mr'
                      ? 'प्रत्येक नात्याच्या प्रकारानुसार गुण आणि सल्ला वेगळा असतो.'
                      : language === 'ta'
                      ? 'ஒவ்வொரு உறவு வகைக்கும் மதிப்பெண்ணும் வழிகாட்டுதலும் தனித்தனியாக மாறும்.'
                      : language === 'gu'
                      ? 'દરેક સંબંધના પ્રકાર મુજબ સ્કોર અને સલાહ અલગ હોય છે.'
                      : 'Score, flags, and advice adapt uniquely to this exact match.'}
                  </Text>
                </View>
              </>
            ) : null}

            <View style={styles.stepHeaderRow}>
              {compatMode === 'zodiac' ? (
                <View style={[styles.stepCircle, { borderColor: theme.accentBorder, backgroundColor: theme.accentSoft }]}>
                  <Text style={[styles.stepCircleText, { color: theme.accent }]}>3</Text>
                </View>
              ) : null}
              <Text style={styles.relSectionLabel}>
                {`${personALabel} & ${personBLabel}`}
              </Text>
            </View>
          </View>

          {compatMode === 'zodiac' ? (
            <View style={styles.compatPickers}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Choose ${personALabel} sign for compatibility`}
                style={[
                  styles.signPickerBtn,
                  pickingSlot === 'A' && {
                    borderColor: theme.accent,
                    backgroundColor: theme.accentSoft,
                  },
                ]}
                onPress={() => setPickingSlot((prev) => (prev === 'A' ? null : 'A'))}
              >
                <View style={styles.signPickerCol}>
                  <Text style={styles.signPickerMiniLabel} numberOfLines={1}>
                    {personALabel}
                  </Text>
                  <View style={styles.signPickerValueRow}>
                    <ZodiacGlyph signId={signA} size={14} color={theme.accent} />
                    <Text style={styles.signPickerText} numberOfLines={1}>
                      {ORDERED_ZODIAC_SIGNS.find((s) => s.id === signA)?.name}
                    </Text>
                  </View>
                </View>
                <Ionicons
                  name={pickingSlot === 'A' ? 'chevron-up' : 'chevron-down'}
                  size={14}
                  color={theme.accent}
                />
              </Pressable>

              <Text style={styles.plusSign}>×</Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Choose ${personBLabel} sign for compatibility`}
                style={[
                  styles.signPickerBtn,
                  pickingSlot === 'B' && {
                    borderColor: theme.accent,
                    backgroundColor: theme.accentSoft,
                  },
                ]}
                onPress={() => setPickingSlot((prev) => (prev === 'B' ? null : 'B'))}
              >
                <View style={styles.signPickerCol}>
                  <Text style={styles.signPickerMiniLabel} numberOfLines={1}>
                    {personBLabel}
                  </Text>
                  <View style={styles.signPickerValueRow}>
                    <ZodiacGlyph signId={signB} size={14} color={theme.accent} />
                    <Text style={styles.signPickerText} numberOfLines={1}>
                      {ORDERED_ZODIAC_SIGNS.find((s) => s.id === signB)?.name}
                    </Text>
                  </View>
                </View>
                <Ionicons
                  name={pickingSlot === 'B' ? 'chevron-up' : 'chevron-down'}
                  size={14}
                  color={theme.accent}
                />
              </Pressable>
            </View>
          ) : compatMode === 'kundli' ? (
            <View style={styles.mulankDobWrap}>
              <View style={styles.compatPickers}>
                <DobField
                  compact
                  label={personALabel}
                  valueIso={dobA}
                  onChangeIso={setDobA}
                />
                <Text style={styles.plusSign}>×</Text>
                <DobField
                  compact
                  label={personBLabel}
                  valueIso={dobB}
                  onChangeIso={setDobB}
                />
              </View>
              {kundliMatch ? (
                <View style={styles.pairMetaRow}>
                  <Text style={styles.pairMetaText} numberOfLines={2}>
                    {`${kundliMatch.personA.rashi} · ${kundliMatch.personA.nakshatra} (P${kundliMatch.personA.pada})`}
                  </Text>
                  <View style={styles.pairMetaSpacer} />
                  <Text style={styles.pairMetaText} numberOfLines={2}>
                    {`${kundliMatch.personB.rashi} · ${kundliMatch.personB.nakshatra} (P${kundliMatch.personB.pada})`}
                  </Text>
                </View>
              ) : null}
              <Text style={styles.kundliNoteText}>
                Uses sidereal Lahiri Moon (approx. noon). For exact Nakshatra boundaries, verify with birth time.
              </Text>
            </View>
          ) : (
            <View style={styles.mulankDobWrap}>
              <View style={styles.compatPickers}>
                <DobField
                  compact
                  label={personALabel}
                  valueIso={dobA}
                  onChangeIso={setDobA}
                />
                <Text style={styles.plusSign}>×</Text>
                <DobField
                  compact
                  label={personBLabel}
                  valueIso={dobB}
                  onChangeIso={setDobB}
                />
              </View>
              <View style={styles.pairMetaRow}>
                <Text style={styles.pairMetaText} numberOfLines={1}>
                  {system === 'western'
                    ? `Birth No. ${mulankAInfo.number} (${mulankAInfo.title})`
                    : `Mulank ${mulankAInfo.number} (${mulankAInfo.planet})`}
                </Text>
                <View style={styles.pairMetaSpacer} />
                <Text style={styles.pairMetaText} numberOfLines={1}>
                  {system === 'western'
                    ? `Birth No. ${mulankBInfo.number} (${mulankBInfo.title})`
                    : `Mulank ${mulankBInfo.number} (${mulankBInfo.planet})`}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.genderRow}>
            <View style={styles.genderGroup}>
              {(['male', 'female', 'nonbinary'] as const).map((g) => {
                const active = genderA === g;
                const iconName: keyof typeof Ionicons.glyphMap =
                  g === 'male' ? 'male' : g === 'female' ? 'female' : 'transgender';
                const fg = active ? (ink.btnInk) : ink.secondary;
                return (
                  <Pressable
                    key={`ga-${g}`}
                    accessibilityRole="button"
                    accessibilityLabel={`First person gender ${g}`}
                    style={[
                      styles.genderPill,
                      active && { backgroundColor: theme.accent, borderColor: theme.accent },
                    ]}
                    onPress={() => setGenderA(g)}
                  >
                    <Ionicons name={iconName} size={13} color={fg} />
                    <Text
                      style={[
                        styles.genderPillText,
                        { color: fg },
                        active && { fontWeight: '800' },
                      ]}
                      numberOfLines={1}
                    >
                      {g === 'male' ? 'M' : g === 'female' ? 'F' : 'NB'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.genderSpacer} />

            <View style={styles.genderGroup}>
              {(['male', 'female', 'nonbinary'] as const).map((g) => {
                const active = genderB === g;
                const iconName: keyof typeof Ionicons.glyphMap =
                  g === 'male' ? 'male' : g === 'female' ? 'female' : 'transgender';
                const fg = active ? (ink.btnInk) : ink.secondary;
                return (
                  <Pressable
                    key={`gb-${g}`}
                    accessibilityRole="button"
                    accessibilityLabel={`Second person gender ${g}`}
                    style={[
                      styles.genderPill,
                      active && { backgroundColor: theme.accent, borderColor: theme.accent },
                    ]}
                    onPress={() => setGenderB(g)}
                  >
                    <Ionicons name={iconName} size={13} color={fg} />
                    <Text
                      style={[
                        styles.genderPillText,
                        { color: fg },
                        active && { fontWeight: '800' },
                      ]}
                      numberOfLines={1}
                    >
                      {g === 'male' ? 'M' : g === 'female' ? 'F' : 'NB'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {compatMode === 'zodiac' && pickingSlot ? (
            <View style={[styles.signDropdownGrid, { borderColor: theme.accentBorder }]}>
              <Text style={[styles.signDropdownTitle, { color: theme.accent }]}>
                {language === 'hi'
                  ? pickingSlot === 'A'
                    ? 'पहली राशि चुनें'
                    : 'दूसरी राशि चुनें'
                  : language === 'bn'
                  ? pickingSlot === 'A'
                    ? 'প্রথম রাশি বেছে নিন'
                    : 'দ্বিতীয় রাশি বেছে নিন'
                  : language === 'mr'
                  ? pickingSlot === 'A'
                    ? 'पहिली रास निवडा'
                    : 'दुसरी रास निवडा'
                  : language === 'ta'
                  ? pickingSlot === 'A'
                    ? 'முதல் ராசியைத் தேர்ந்தெடுக்கவும்'
                    : 'இரண்டாவது ராசியைத் தேர்ந்தெடுக்கவும்'
                  : language === 'gu'
                  ? pickingSlot === 'A'
                    ? 'પ્રથમ રાશિ પસંદ કરો'
                    : 'બીજી રાશિ પસંદ કરો'
                  : `Choose ${pickingSlot === 'A' ? 'First' : 'Second'} Sign`}
              </Text>
              <View style={styles.signDropdownWrap}>
                {ORDERED_ZODIAC_SIGNS.map((item) => {
                  const selected = item.id === activeSlotSign;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Select ${item.name}`}
                      style={[
                        styles.signDropdownChip,
                        selected && {
                          backgroundColor: theme.accent,
                          borderColor: theme.accent,
                        },
                      ]}
                      onPress={() => handleSelectCompatibilitySign(item.id)}
                    >
                      <ZodiacGlyph
                        signId={item.id}
                        size={13}
                        color={selected ? ink.btnInk : theme.accent}
                      />
                      <Text
                        style={[
                          styles.signDropdownChipText,
                          selected && { color: ink.btnInk, fontWeight: '800' },
                        ]}
                      >
                        {item.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {showMatchResult ? (
            <>
              <CosmicFadeView triggerKey={`${revealedKey ?? ''}:${effectiveRelType}:${effectiveRelStatus}`}>
                <View
                  style={[
                    styles.contextVerdictBox,
                    {
                      backgroundColor: theme.accentSoft,
                      borderColor: theme.accentBorder,
                    },
                  ]}
                >
                  <View style={styles.contextVerdictTop}>
                    <Text style={[styles.contextTierTitle, { color: theme.accent }]}>
                      {activeTier.label}
                    </Text>
                    <Text style={styles.contextBadge}>
                      {compatMode === 'zodiac'
                        ? `${relStrings.types[effectiveRelType]} · ${relStrings.statusLabels[effectiveRelStatus]}`
                        : compatMode === 'mulank'
                          ? `${system === 'western' ? 'Birth No.' : 'Mulank'} Match`
                          : '36-Guna Ashtakoota'}
                    </Text>
                  </View>
                  <Text style={styles.contextTierDesc}>{activeTier.description}</Text>
                  <Text style={styles.contextVerdictText}>{contextVerdict}</Text>
                </View>
              </CosmicFadeView>

              <View style={styles.dimBox}>
                <Text style={styles.dimBoxTitle}>{relStrings.dimensionsTitle}</Text>
                <View style={styles.dimGrid}>
                  {fourDimensions.map((dim) => {
                    const barColor =
                      dim.score >= 78
                        ? ink.positiveInk
                        : dim.score <= 52
                        ? ink.dangerInk
                        : theme.accent;
                    return (
                      <View key={dim.key} style={styles.dimRow}>
                        <View style={styles.dimRowTop}>
                          <Text style={styles.dimLabel}>
                            {dim.label}{' '}
                            <Text style={styles.dimHint}>({dim.planetHint})</Text>
                          </Text>
                          <Text style={[styles.dimScore, { color: barColor }]}>
                            {dim.score}%
                          </Text>
                        </View>
                        <View style={styles.bondTrack}>
                          <View
                            style={[
                              styles.bondFill,
                              { width: `${dim.score}%`, backgroundColor: barColor },
                            ]}
                          />
                        </View>
                        {dim.basis ? (
                          <Text style={styles.dimBasis}>{dim.basis}</Text>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </View>

            {compatMode === 'kundli' && kundliMatch ? (
              <>
                <Text style={[styles.compatHeadline, { color: theme.accent }]}>
                  {kundliMatch.verdict} · {kundliMatch.totalScore}/36 Gunas
                </Text>
                <Text style={styles.compatBody}>{kundliMatch.summary}</Text>

                <View style={styles.kootaTable}>
                  {kundliMatch.kootas.map((k) => {
                    const pct = k.max > 0 ? Math.round((k.score / k.max) * 100) : 0;
                    const toneColor =
                      pct >= 70 ? ink.positiveInk : pct <= 25 ? ink.dangerInk : theme.accent;
                    return (
                      <View key={k.key} style={styles.kootaRow}>
                        <View style={styles.kootaRowTop}>
                          <Text style={styles.kootaName}>{k.name}</Text>
                          <Text style={styles.kootaMeaning} numberOfLines={1}>
                            {k.meaning}
                          </Text>
                          <Text style={[styles.kootaScore, { color: toneColor }]}>
                            {k.score}/{k.max}
                          </Text>
                        </View>
                        <View style={styles.bondTrack}>
                          <View
                            style={[
                              styles.bondFill,
                              { width: `${pct}%`, backgroundColor: toneColor },
                            ]}
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>

                {kundliMatch.doshas.length > 0 ? (
                  <View style={styles.redFlagBox}>
                    <View style={styles.flagHeader}>
                      <Ionicons name="information-circle" size={14} color={ink.dangerInk} />
                      <Text style={styles.redFlagTitle}>Koota Notes</Text>
                    </View>
                    {kundliMatch.doshas.map((d) => (
                      <Text key={d} style={styles.flagItemText}>
                        • {d}
                      </Text>
                    ))}
                  </View>
                ) : null}

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Share Kundli match as a social card"
                  style={[
                    styles.shareCompatBtn,
                    {
                      borderColor: theme.accentBorder,
                      backgroundColor: theme.accentSoft,
                    },
                  ]}
                  onPress={() =>
                    setShareCompat({
                      pairKey: currentPairKey,
                      labelA: `${kundliMatch.personA.rashi} (${kundliMatch.personA.nakshatra})`,
                      labelB: `${kundliMatch.personB.rashi} (${kundliMatch.personB.nakshatra})`,
                      score: kundliMatch.percentage,
                      headline: `${kundliMatch.totalScore}/36 Gunas · ${kundliMatch.verdict}`,
                      strengths: kundliMatch.summary,
                      modeLabel: 'KUNDLI MILAN',
                      kootas: kundliMatch.kootas.map((k) => ({
                        name: k.name,
                        score: k.score,
                        max: k.max,
                      })),
                      doshaSummary:
                        kundliMatch.doshas.length > 0
                          ? `Dosha alert: ${kundliMatch.doshas.join(', ')}`
                          : 'No major Ashtakoot doshas detected',
                      greenFlags: kundliMatch.greenFlags,
                      redFlags: kundliMatch.redFlags,
                      bestDateIdea: kundliMatch.bestDateIdea,
                      tipLabel: '✨ Best next step',
                    })
                  }
                >
                  <Ionicons name="share-social-outline" size={17} color={theme.accent} />
                </Pressable>
              </>
            ) : (
            <>
              <Text style={[styles.compatHeadline, { color: theme.accent }]}>{compatibility.headline}</Text>
              <Text style={styles.compatBody}>{compatibility.strengths}</Text>
              {compatibility.genderDynamic ? (
                <Text style={styles.compatBody}>{compatibility.genderDynamic}</Text>
              ) : null}

              {SHOW_ALL_BOND_GRID ? (
                <View style={styles.bondGrid}>
                  {compatibility.bondScores.map((bond) => (
                    <View key={bond.key} style={styles.bondTile}>
                      <View style={styles.bondTileTop}>
                        <Text style={styles.bondLabel}>
                          {bond.emoji} {bond.label}
                        </Text>
                        <Text style={[styles.bondScore, { color: theme.accent }]}>
                          {bond.score}%
                        </Text>
                      </View>
                      <View style={styles.bondTrack}>
                        <View
                          style={[
                            styles.bondFill,
                            {
                              width: `${bond.score}%`,
                              backgroundColor: theme.accent,
                            },
                          ]}
                        />
                      </View>
                      {bond.note ? (
                        <Text style={styles.bondNote} numberOfLines={2}>
                          {bond.note}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : null}

              <View style={styles.flagsGrid}>
                <View style={styles.greenFlagBox}>
                  <View style={styles.flagHeader}>
                    <Ionicons name="checkmark-circle" size={14} color={ink.positiveInk} />
                    <Text style={styles.greenFlagTitle}>
                      {language === 'hi'
                        ? 'ग्रीन फ्लैग'
                        : language === 'bn'
                        ? 'গ্রিন ফ্ল্যাগ'
                        : language === 'mr'
                        ? 'ग्रीन फ्लॅग'
                        : language === 'ta'
                        ? 'கிரீன் ஃபிளாக்'
                        : language === 'gu'
                        ? 'ગ્રીન ફ્લેગ'
                        : 'Green Flags'}
                    </Text>
                  </View>
                  {contextDetails.greenFlags.map((flag) => (
                    <Text key={flag} style={styles.flagItemText}>
                      • {flag}
                    </Text>
                  ))}
                </View>

                <View style={styles.redFlagBox}>
                  <View style={styles.flagHeader}>
                    <Ionicons name="warning" size={14} color={ink.dangerInk} />
                    <Text style={styles.redFlagTitle}>
                      {language === 'hi'
                        ? 'रेड फ्लैग'
                        : language === 'bn'
                        ? 'রেড ফ্ল্যাগ'
                        : language === 'mr'
                        ? 'रेड फ्लॅग'
                        : language === 'ta'
                        ? 'ரெட் ஃபிளாக்'
                        : language === 'gu'
                        ? 'રેડ ફ્લેગ'
                        : 'Red Flags'}
                    </Text>
                  </View>
                  {contextDetails.redFlags.map((flag) => (
                    <Text key={flag} style={styles.flagItemText}>
                      • {flag}
                    </Text>
                  ))}
                </View>
              </View>

              <View style={styles.compatExtraBox}>
                <View style={styles.compatExtraRow}>
                  <Ionicons name="sparkles-outline" size={14} color={theme.accent} />
                  <Text style={styles.compatExtraText}>
                    <Text style={styles.compatExtraLabel}>
                      {contextDetails.tipLabel}
                    </Text>
                    {contextDetails.tipText}
                  </Text>
                </View>
                <View style={styles.compatExtraRow}>
                  <Ionicons name="chatbubble-ellipses-outline" size={14} color={theme.accent} />
                  <Text style={styles.compatExtraText}>
                    <Text style={styles.compatExtraLabel}>
                      {contextDetails.clashLabel}
                    </Text>
                    {contextDetails.clashText}
                  </Text>
                </View>
              </View>

              <Text style={styles.compatWatch}>
                {language === 'hi'
                  ? 'सावधानी: '
                  : language === 'bn'
                  ? 'সতর্কতা: '
                  : language === 'mr'
                  ? 'काळजी: '
                  : language === 'ta'
                  ? 'கவனம்: '
                  : language === 'gu'
                  ? 'સાવચેતી: '
                  : 'Watch out: '}
                {contextDetails.watchOut}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share compatibility match as a social card"
                style={[
                  styles.shareCompatBtn,
                  {
                    borderColor: theme.accentBorder,
                    backgroundColor: theme.accentSoft,
                  },
                ]}
                onPress={() => {
                  const signObjA = ORDERED_ZODIAC_SIGNS.find((s) => s.id === signA);
                  const signObjB = ORDERED_ZODIAC_SIGNS.find((s) => s.id === signB);
                  const labelPrefix = system === 'western' ? 'Birth No.' : 'Mulank';
                  setShareCompat({
                    pairKey: currentPairKey,
                    labelA:
                      compatMode === 'zodiac'
                        ? signObjA?.name ?? signA
                        : `${labelPrefix} ${mulankAInfo.number}`,
                    labelB:
                      compatMode === 'zodiac'
                        ? signObjB?.name ?? signB
                        : `${labelPrefix} ${mulankBInfo.number}`,
                    signIdA: compatMode === 'zodiac' ? signA : undefined,
                    signIdB: compatMode === 'zodiac' ? signB : undefined,
                    score: activeScore,
                    modeLabel:
                      compatMode === 'zodiac'
                        ? `ZODIAC · ${relStrings.types[effectiveRelType].toUpperCase()}`
                        : `${labelPrefix.toUpperCase()} MATCH`,
                    headline:
                      compatMode === 'zodiac'
                        ? `${relStrings.types[effectiveRelType]} · ${relStrings.statusLabels[effectiveRelStatus]}`
                        : `${activeTier.label} · ${labelPrefix} Compatibility`,
                    strengths: contextVerdict,
                    dimensions: fourDimensions.map((d) => ({
                      label: d.label,
                      score: d.score,
                    })),
                    greenFlags: contextDetails.greenFlags,
                    redFlags: contextDetails.redFlags,
                    bestDateIdea: contextDetails.tipText,
                    tipLabel: contextDetails.tipLabel,
                    clashLabel: contextDetails.clashLabel,
                    clashText: contextDetails.clashText,
                    watchOut: contextDetails.watchOut,
                    bondScores: SHOW_ALL_BOND_GRID ? compatibility.bondScores : undefined,
                  });
                }}
              >
                <Ionicons name="share-social-outline" size={17} color={theme.accent} />
              </Pressable>

              <CompatibilityMemeCard
                category={effectiveRelType}
                pairKey={currentPairKey}
                score={activeScore}
                planetA={
                  compatMode === 'zodiac'
                    ? signToPlanetCharacter(signA)
                    : compatMode === 'kundli' && kundliMatch
                      ? signToPlanetCharacter(kundliMatch.personA.rashi)
                      : mulankToPlanetCharacter(mulankAInfo.number)
                }
                planetB={
                  compatMode === 'zodiac'
                    ? signToPlanetCharacter(signB)
                    : compatMode === 'kundli' && kundliMatch
                      ? signToPlanetCharacter(kundliMatch.personB.rashi)
                      : mulankToPlanetCharacter(mulankBInfo.number)
                }
              />
            </>
            )}
            </>
          ) : (
            <View style={styles.compatGateActions}>
              <Text style={styles.compatGateHint}>
                {isCurrentPairUnlocked
                  ? language === 'hi'
                    ? 'चयन तैयार है — परिणाम और मीम देखने के लिए नीचे बटन दबाएं।'
                    : language === 'bn'
                    ? 'বাছাই সম্পন্ন — ফলাফল ও মিম দেখতে নিচের বোতামে ট্যাপ করুন।'
                    : language === 'mr'
                    ? 'निवड तयार आहे — निकाल आणि मीम पाहण्यासाठी खालील बटण दाबा.'
                    : language === 'ta'
                    ? 'தேர்வு தயாராக உள்ளது — முடிவு மற்றும் மீமைப் பார்க்க கீழே தட்டவும்.'
                    : language === 'gu'
                    ? 'પસંદગી તૈયાર છે — પરિણામ અને મીમ જોવા નીચેનું બટન દબાવો.'
                    : 'Selection ready — tap below to view compatibility & meme.'
                  : compatMode === 'kundli'
                  ? language === 'hi'
                    ? 'ऊपर दो जन्मतिथियाँ चुनें, फिर 5 Cosmic Tokens से 24 घंटे के लिए 36-गुण कुंडली मिलान खोलें (Plus में असीमित)।'
                    : language === 'bn'
                    ? 'উপরে দুটি জন্মতারিখ বেছে নিন, তারপর 5 Cosmic Tokens দিয়ে ২৪ ঘণ্টার জন্য ৩৬-গুণ কুষ্ঠি মিলন দেখুন (Plus-এ সীমাহীন)।'
                    : language === 'mr'
                    ? 'वर दोन जन्मतारखा निवडा आणि 5 Cosmic Tokens ने २४ तासांसाठी ३६-गुण कुंडली मिलन उघडा (Plus मध्ये अमर्याद).'
                    : language === 'ta'
                    ? 'மேலே இரண்டு பிறந்த தேதிகளைத் தேர்ந்தெடுத்து 5 Cosmic Tokens மூலம் 36-குண குண்டலி பொருத்தம் காண்க (Plus-இல் வரம்பற்றது).'
                    : language === 'gu'
                    ? 'ઉપર બે જન્મતારીખ પસંદ કરી 5 Cosmic Tokens થી 36-ગુણ કુંડળી મિલન ખોલો (Plus માં અમર્યાદિત).'
                    : 'Pick two birthdates above, then unlock your 36-Guna Kundli match for 24 hours using 5 Cosmic Tokens (unlimited with Plus).'
                  : compatMode === 'mulank'
                  ? language === 'hi'
                    ? 'ऊपर दो जन्मतिथियाँ चुनें, फिर 5 Cosmic Tokens से 24 घंटे के लिए Mulank मिलान खोलें (Plus में असीमित)।'
                    : language === 'bn'
                    ? 'উপরে দুটি জন্মতারিখ বেছে নিন, তারপর 5 Cosmic Tokens দিয়ে ২৪ ঘণ্টার জন্য Mulank মিলন দেখুন (Plus-এ সীমাহীন)।'
                    : language === 'mr'
                    ? 'वर दोन जन्मतारखा निवडा आणि 5 Cosmic Tokens ने २४ तासांसाठी Mulank जुळवणी उघडा (Plus मध्ये अमर्याद).'
                    : language === 'ta'
                    ? 'மேலே இரண்டு பிறந்த தேதிகளைத் தேர்ந்தெடுத்து 5 Cosmic Tokens மூலம் 24 மணி நேரம் Mulank பொருத்தம் காண்க (Plus-இல் வரம்பற்றது).'
                    : language === 'gu'
                    ? 'ઉપર બે જન્મતારીખ પસંદ કરી 5 Cosmic Tokens થી 24 કલાક માટે Mulank મિલન ખોલો (Plus માં અમર્યાદિત).'
                    : system === 'western'
                      ? 'Pick two birthdates above, then unlock their Birth Number match for 24 hours using 5 Cosmic Tokens (unlimited with Plus).'
                      : 'Pick two birthdates above, then unlock their Mulank match for 24 hours using 5 Cosmic Tokens (unlimited with Plus).'
                  : language === 'hi'
                    ? 'ऊपर कोई भी दो राशियाँ चुनें, फिर 5 Cosmic Tokens से 24 घंटे के लिए मिलान खोलें (Plus में असीमित)।'
                    : language === 'bn'
                    ? 'উপরে যেকোনো দুটি রাশি বেছে নিন, তারপর 5 Cosmic Tokens দিয়ে ২৪ ঘণ্টার জন্য মিলন দেখুন (Plus-এ সীমাহীন)।'
                    : language === 'mr'
                    ? 'वर कोणतीही दोन राशी निवडा आणि 5 Cosmic Tokens ने २४ तासांसाठी जुळवणी उघडा (Plus मध्ये अमर्याद).'
                    : language === 'ta'
                    ? 'மேலே இரண்டு ராசிகளைத் தேர்ந்தெடுத்து 5 Cosmic Tokens மூலம் 24 மணி நேரம் பொருத்தம் காண்க (Plus-இல் வரம்பற்றது).'
                    : language === 'gu'
                    ? 'ઉપર કોઈપણ બે રાશિ પસંદ કરી 5 Cosmic Tokens થી 24 કલાક માટે મિલન ખોલો (Plus માં અમર્યાદિત).'
                    : 'Pick any two signs above, then unlock their match for 24 hours using 5 Cosmic Tokens (unlimited with Plus).'}
              </Text>
              <CosmicPressable
                accessibilityRole="button"
                accessibilityLabel={
                  isCurrentPairUnlocked
                    ? 'Find compatibility match'
                    : 'Check compatibility match for 5 tokens'
                }
                activeScale={0.96}
                style={[styles.checkMatchBtn, { backgroundColor: theme.accent }]}
                disabled={checkingMatch}
                onPress={async () => {
                  trackFeatureClick('compat_check', {
                    mode: compatMode,
                    rel_type: relType,
                    unlocked: isCurrentPairUnlocked,
                    free_guest: hasDailyFreeReveal,
                  });
                  if (isCurrentPairUnlocked) {
                    setRevealedKey(activeSelectionKey);
                    return;
                  }
                  if (hasDailyFreeReveal) {
                    setFreeCompatDayUsed(todayIso);
                    setFreeCompatPair(currentPairKey);
                    setRevealedKey(activeSelectionKey);
                    AsyncStorage.setItem(
                      FREE_GUEST_COMPAT_KEY,
                      JSON.stringify({ date: todayIso, pairKey: currentPairKey })
                    ).catch(() => {});
                    return;
                  }
                  if (!onSpendToken || tokensBalance < 5) {
                    onOpenUpgrade();
                    return;
                  }
                  setCheckingMatch(true);
                  try {
                    const ok = await onSpendToken(5, 'compatibility_match', currentPairKey);
                    if (ok) {
                      setUnlockedPairs((prev) =>
                        prev.includes(currentPairKey) ? prev : [...prev, currentPairKey]
                      );
                      setRevealedKey(activeSelectionKey);
                    } else {
                      onOpenUpgrade();
                    }
                  } finally {
                    setCheckingMatch(false);
                  }
                }}
              >
                {isCurrentPairUnlocked || hasDailyFreeReveal ? (
                  <Ionicons
                    name="sparkles"
                    size={15}
                    color={ink.btnInk}
                  />
                ) : (
                  <CosmicTokenIcon size={14} color={ink.btnInk} />
                )}
                <Text style={[styles.checkMatchBtnText, { color: ink.btnInk }]}>
                  {checkingMatch
                    ? '...'
                    : isCurrentPairUnlocked
                      ? language === 'en'
                        ? compatMode === 'zodiac'
                          ? `Find ${relStrings.types[effectiveRelType].toLowerCase()} compatibility`
                          : compatMode === 'mulank'
                            ? `Find ${system === 'western' ? 'birth number' : 'Mulank'} compatibility`
                            : 'Find Kundli compatibility'
                        : t.explore.checkMatch
                      : hasDailyFreeReveal
                        ? language === 'hi'
                          ? 'आज की 1 मुफ्त मिलान रिपोर्ट देखें'
                          : language === 'bn'
                          ? 'আজকের ১টি ফ্রি মিলন দেখুন'
                          : language === 'mr'
                          ? 'आजची १ मोफत जुळवणी पहा'
                          : language === 'ta'
                          ? 'இன்றைய 1 இலவச பொருத்தம் காண்க'
                          : language === 'gu'
                          ? 'આજનું 1 મફત મિલન જુઓ'
                          : 'Try 1 free match today'
                        : tokensBalance >= 5
                          ? `${
                              language === 'en'
                                ? compatMode === 'zodiac'
                                  ? `See ${relStrings.types[effectiveRelType].toLowerCase()} match`
                                  : compatMode === 'mulank'
                                    ? `See ${system === 'western' ? 'birth number' : 'Mulank'} match`
                                    : 'See Kundli match'
                                : t.explore.checkMatch
                            } · 5/${tokensBalance}`
                          : `${t.chart.needTokensPrefix} (${tokensBalance})`}
                </Text>
              </CosmicPressable>
              {!isCurrentPairUnlocked ? (
                <CosmicPressable
                  accessibilityRole="button"
                  accessibilityLabel="Unlock unlimited compatibility with Plus"
                  activeScale={0.96}
                  style={[
                    styles.plusMatchBtn,
                    { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
                  ]}
                  onPress={onOpenUpgrade}
                >
                  <Text style={[styles.plusMatchBtnText, { color: theme.accent }]}>
                    {language === 'hi'
                      ? 'Plus के साथ असीमित अनलॉक करें'
                      : language === 'bn'
                      ? 'Plus দিয়ে সীমাহীন আনলক করুন'
                      : language === 'mr'
                      ? 'Plus सह अमर्याद अनलॉक करा'
                      : language === 'ta'
                      ? 'Plus மூலம் வரம்பற்று திறக்கவும்'
                      : language === 'gu'
                      ? 'Plus સાથે અમર્યાદિત અનલોક કરો'
                      : 'Unlock Unlimited with Plus'}
                  </Text>
                </CosmicPressable>
              ) : null}
            </View>
          )}
        </View>
        </TourTarget>
      </ScrollView>

      <ShareCompatibilityModal
        visible={Boolean(shareCompat)}
        data={shareCompat}
        onClose={() => setShareCompat(null)}
      />
    </View>
  );
}

function makeStyles(theme: CosmicTheme, ink: ReturnType<typeof getThemeInk>) {
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 104,
    gap: 18,
  },
  header: {
    gap: 4,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 25,
    lineHeight: 32,
    color: ink.primary,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 14,
    color: ink.secondary,
  },
  compatCard: {
    backgroundColor: ink.surface,
    borderRadius: 18,
    padding: 18,
    gap: 14,
    ...(ink.isGlass ? getGlassCardStyle(theme, Platform.OS === 'web') : null),
  },
  compatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compatTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: ink.primary,
  },
  compatScore: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.accent,
    backgroundColor: theme.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  compatTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  compatScorePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  compatScoreText: {
    fontSize: 13,
    fontWeight: '700',
  },
  compatPickers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  signPickerBtn: {
    flex: 1,
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  signPickerCol: {
    flex: 1,
    gap: 2,
  },
  signPickerMiniLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: ink.muted,
  },
  signPickerValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  signPickerText: {
    fontSize: 14,
    fontWeight: '700',
    color: ink.primary,
    flexShrink: 1,
  },
  plusSign: {
    fontSize: 16,
    color: ink.muted,
    fontWeight: '700',
  },
  signDropdownGrid: {
    backgroundColor: ink.surfaceAlt,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  signDropdownTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  signDropdownWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  signDropdownChip: {
    width: '31.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: ink.surface,
    borderWidth: 1,
    borderColor: ink.border,
  },
  signDropdownChipText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    fontWeight: '600',
    color: ink.primary,
  },
  compatGateActions: {
    gap: 8,
    marginTop: 4,
  },
  compatGateHint: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 19,
    color: ink.secondary,
  },
  checkMatchBtn: {
    flexDirection: 'row',
    gap: 7,
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMatchBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    fontWeight: '700',
  },
  plusMatchBtn: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusMatchBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    fontWeight: '700',
  },
  genderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  genderGroup: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
  },
  genderSpacer: {
    width: 10,
  },
  genderPill: {
    flex: 1,
    minWidth: 0,
    minHeight: 36,
    borderRadius: 8,
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    flexDirection: 'row',
    gap: 2,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderPillText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11.5,
    fontWeight: '600',
    color: ink.secondary,
  },
  genderLockedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  genderLockedText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    fontWeight: '600',
  },
  signNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  compatModeRow: {
    flexDirection: 'row',
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 999,
    padding: 3,
    gap: 4,
  },
  compatModePill: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compatModeText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    fontWeight: '600',
    color: ink.secondary,
  },
  mulankDobWrap: {
    gap: 8,
  },
  pairMetaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  pairMetaText: {
    flex: 1,
    minWidth: 0,
    fontSize: 11,
    lineHeight: 15,
    color: theme.accent,
    fontWeight: '600',
    textAlign: 'center',
  },
  pairMetaSpacer: {
    width: 18,
  },
  compatHeadline: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.accent,
  },
  compatBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: ink.secondary,
  },
  compatWatch: {
    fontSize: 12.5,
    lineHeight: 19,
    color: ink.muted,
  },
  flagsGrid: {
    gap: 10,
    marginTop: 4,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ink.subtleBorder,
  },
  bondGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ink.subtleBorder,
  },
  bondTile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: ink.subtleBg,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 10,
    gap: 6,
  },
  bondTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  bondLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: ink.primary,
  },
  bondScore: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  bondTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: ink.subtleBorder,
    overflow: 'hidden',
  },
  bondFill: {
    height: '100%',
    borderRadius: 999,
  },
  bondNote: {
    fontSize: 11,
    lineHeight: 15,
    color: ink.muted,
  },
  relContextWrap: {
    gap: 10,
  },
  stepHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  loveStatusWrap: {
    gap: 7,
  },
  relSectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: ink.primary,
  },
  relTileRow: {
    flexDirection: 'row',
    gap: 6,
  },
  relTile: {
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ink.border,
    backgroundColor: ink.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 3,
    paddingVertical: 8,
    overflow: 'hidden',
  },
  relTileText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: ink.secondary,
    textAlign: 'center',
  },
  segmentedBar: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: ink.surfaceAlt,
    overflow: 'hidden',
  },
  segmentedItem: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  segmentedText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: ink.secondary,
    textAlign: 'center',
    lineHeight: 15,
  },
  relWordingNote: {
    fontSize: 11,
    color: ink.muted,
    fontStyle: 'italic',
  },
  contextVerdictBox: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 6,
    marginTop: 4,
  },
  contextVerdictTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  contextTierTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  contextBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: ink.secondary,
  },
  contextTierDesc: {
    fontSize: 12,
    color: ink.muted,
    lineHeight: 17,
  },
  contextVerdictText: {
    fontSize: 13,
    color: ink.primary,
    lineHeight: 19,
    marginTop: 2,
  },
  dimBox: {
    paddingTop: 14,
    marginTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ink.subtleBorder,
    gap: 10,
  },
  dimBoxTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: ink.primary,
  },
  dimGrid: {
    gap: 9,
  },
  dimRow: {
    gap: 4,
  },
  dimBasis: {
    fontSize: 10.5,
    color: ink.muted,
    lineHeight: 14,
  },
  dimRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dimLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: ink.primary,
  },
  dimHint: {
    fontSize: 11,
    fontWeight: '400',
    color: ink.muted,
  },
  dimScore: {
    fontSize: 12,
    fontWeight: '800',
  },
  kundliNoteText: {
    fontSize: 11.5,
    lineHeight: 16,
    color: ink.muted,
    fontStyle: 'italic',
  },
  kootaTable: {
    paddingTop: 14,
    marginTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ink.subtleBorder,
    gap: 12,
  },
  kootaRow: {
    gap: 4,
  },
  kootaRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kootaName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: ink.primary,
    minWidth: 82,
  },
  kootaMeaning: {
    flex: 1,
    fontSize: 11,
    color: ink.muted,
  },
  kootaScore: {
    fontSize: 12,
    fontWeight: '800',
    minWidth: 32,
    textAlign: 'right',
  },
  greenFlagBox: {
    backgroundColor: ink.isLight ? 'rgba(16, 185, 129, 0.12)' : 'rgba(52, 211, 153, 0.08)',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 5,
  },
  redFlagBox: {
    backgroundColor: ink.isLight ? 'rgba(239, 68, 68, 0.10)' : 'rgba(248, 113, 113, 0.08)',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 5,
  },
  flagHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  greenFlagTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: ink.positiveInk,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  redFlagTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: ink.dangerInk,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  flagItemText: {
    fontSize: 13,
    lineHeight: 18,
    color: ink.primary,
  },
  compatExtraBox: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ink.subtleBorder,
    paddingTop: 14,
    marginTop: 2,
    gap: 8,
  },
  compatExtraRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  compatExtraText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: ink.secondary,
  },
  compatExtraLabel: {
    fontWeight: '700',
    color: ink.primary,
  },
  shareCompatBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
    marginTop: 2,
  },
  shareCompatText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: ink.secondary,
    marginTop: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '48%',
    flexGrow: 1,
    minHeight: 112,
    backgroundColor: ink.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cardPressed: {
    opacity: 0.85,
    borderColor: theme.accent,
  },
  symbol: {
    fontSize: 28,
    color: theme.accent,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: ink.primary,
  },
  range: {
    fontSize: 12,
    color: ink.muted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: ink.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '85%',
    backgroundColor: ink.modalBg,
    borderRadius: 22,
    padding: 20,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ink.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScrollContent: {
    gap: 14,
    paddingBottom: 8,
  },
  modalMeta: {
    fontSize: 13,
    color: ink.secondary,
  },
  modalTimeframeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modalTimeframePill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: ink.surface,
    borderWidth: 1,
    borderColor: ink.border,
  },
  modalTimeframeText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: ink.secondary,
  },
  });
}
