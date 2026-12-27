import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { GeocodedPlace, searchBirthPlaces } from '../api/geocodingService';
import { useLanguage } from '../context/LanguageContext';
import { COLORS, CosmicTheme, getThemeInk } from '../theme/colors';
import { useCosmicTheme } from '../theme/ThemeContext';
import { ConstellationLoader } from './ConstellationLoader';

interface BirthPlaceFieldProps {
  value: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  onSelectPlace: (place: {
    label: string;
    latitude?: number;
    longitude?: number;
    timezone?: string;
  }) => void;
}

function parseCoord(raw: string, min: number, max: number): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < min || num > max) return undefined;
  return num;
}

export function BirthPlaceField({
  value,
  latitude,
  longitude,
  timezone,
  onSelectPlace,
}: BirthPlaceFieldProps) {
  const { language, t } = useLanguage();
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const styles = useMemo(() => makeStyles(theme, ink), [theme, ink]);
  const [query, setQuery] = useState(value);
  const [latText, setLatText] = useState(
    typeof latitude === 'number' ? String(latitude) : ''
  );
  const [lngText, setLngText] = useState(
    typeof longitude === 'number' ? String(longitude) : ''
  );
  const [showAdvancedCoords, setShowAdvancedCoords] = useState(false);
  const [resolvedTimezone, setResolvedTimezone] = useState<string | undefined>(timezone);
  const [results, setResults] = useState<GeocodedPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchNotice, setSearchNotice] = useState<string | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    setLatText(typeof latitude === 'number' ? String(latitude) : '');
  }, [latitude]);

  useEffect(() => {
    setLngText(typeof longitude === 'number' ? String(longitude) : '');
  }, [longitude]);

  useEffect(() => {
    setResolvedTimezone(timezone);
  }, [timezone]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  const handleSearch = (text: string) => {
    setQuery(text);
    setSearchNotice(null);
    onSelectPlace({
      label: text,
      latitude: parseCoord(latText, -90, 90),
      longitude: parseCoord(lngText, -180, 180),
    });

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    abortRef.current?.abort();

    const trimmed = text.trim();
    if (trimmed.length < 2) {
      requestSeqRef.current += 1;
      setSearching(false);
      setResults([]);
      return;
    }

    const seq = ++requestSeqRef.current;
    setSearching(true);

    debounceTimerRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const found = await searchBirthPlaces(trimmed, controller.signal);
        if (seq !== requestSeqRef.current) return;
        setResults(found);
        if (found.length === 0) {
          setSearchNotice('No matching cities found — try another spelling or enter coordinates.');
        }
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        setResults([]);
        setSearchNotice('City search timed out — check your internet or enter coordinates below.');
      } finally {
        if (seq === requestSeqRef.current) {
          setSearching(false);
        }
      }
    }, 350);
  };

  const pickPlace = (item: GeocodedPlace) => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    abortRef.current?.abort();
    requestSeqRef.current += 1;
    const latRounded = Number(item.latitude.toFixed(4));
    const lngRounded = Number(item.longitude.toFixed(4));
    setQuery(item.label);
    setLatText(String(latRounded));
    setLngText(String(lngRounded));
    setResolvedTimezone(item.timezone);
    setSearching(false);
    setSearchNotice(null);
    setResults([]);
    onSelectPlace({
      label: item.label,
      latitude: latRounded,
      longitude: lngRounded,
      timezone: item.timezone,
    });
  };

  const handleLatChange = (nextLat: string) => {
    setLatText(nextLat);
    onSelectPlace({
      label: query,
      latitude: parseCoord(nextLat, -90, 90),
      longitude: parseCoord(lngText, -180, 180),
    });
  };

  const handleLngChange = (nextLng: string) => {
    setLngText(nextLng);
    onSelectPlace({
      label: query,
      latitude: parseCoord(latText, -90, 90),
      longitude: parseCoord(nextLng, -180, 180),
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t.profile.birthCityLabel}</Text>
      <View style={styles.inputWrap}>
        <Ionicons name="location-outline" size={17} color={theme.accent} />
        <TextInput
          style={styles.input}
          accessibilityLabel="Birth Place"
          placeholder={
            language === 'hi'
              ? 'शहर खोजें (जैसे Mumbai, London)'
              : language === 'bn'
              ? 'শহর খুঁজুন (যেমন Kolkata, Mumbai)'
              : language === 'mr'
              ? 'शहर शोधा (उदा. Pune, Mumbai)'
              : language === 'ta'
              ? 'நகரத்தைத் தேடு (எ.கா. Chennai, Madurai)'
              : language === 'gu'
              ? 'શહેર શોધો (દા.ત. Ahmedabad, Surat)'
              : 'Search city (e.g. Mumbai, London)'
          }
          placeholderTextColor={ink.muted}
          value={query}
          onChangeText={handleSearch}
        />
        {searching ? <ConstellationLoader size="small" /> : null}
      </View>

      {results.length > 0 ? (
        <View style={styles.dropdown}>
          {results.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`Select ${item.label}`}
              style={styles.option}
              onPress={() => pickPlace(item)}
            >
              <Text style={styles.optionText}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : searchNotice ? (
        <Text style={styles.noticeText}>{searchNotice}</Text>
      ) : null}

      {typeof latitude === 'number' && typeof longitude === 'number' && query.trim().length > 0 ? (
        <View style={styles.resolvedRow}>
          <Ionicons name="checkmark-circle" size={14} color={theme.accent} />
          <Text style={[styles.resolvedText, { color: theme.accent }]}>
            {query.trim()}
            {resolvedTimezone ? ` · ${resolvedTimezone}` : ''}
          </Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Toggle advanced manual coordinates"
        style={styles.advancedToggle}
        onPress={() => setShowAdvancedCoords((prev) => !prev)}
      >
        <Text style={styles.advancedToggleText}>
          {showAdvancedCoords ? 'Hide advanced coordinates' : 'Advanced: Manual coordinates'}
        </Text>
        <Ionicons
          name={showAdvancedCoords ? 'chevron-up' : 'chevron-down'}
          size={14}
          color={ink.muted}
        />
      </Pressable>

      {showAdvancedCoords ? (
        <View style={styles.coordsRow}>
          <View style={styles.coordField}>
            <Text style={styles.coordLabel}>Latitude (optional)</Text>
            <TextInput
              style={styles.coordInput}
              accessibilityLabel="Birth Latitude"
              placeholder="e.g. 19.0760"
              placeholderTextColor={ink.muted}
              keyboardType="numbers-and-punctuation"
              value={latText}
              onChangeText={handleLatChange}
            />
          </View>

          <View style={styles.coordField}>
            <Text style={styles.coordLabel}>Longitude (optional)</Text>
            <TextInput
              style={styles.coordInput}
              accessibilityLabel="Birth Longitude"
              placeholder="e.g. 72.8777"
              placeholderTextColor={ink.muted}
              keyboardType="numbers-and-punctuation"
              value={lngText}
              onChangeText={handleLngChange}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function makeStyles(theme: CosmicTheme, ink: ReturnType<typeof getThemeInk>) {
  return StyleSheet.create({
  container: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: ink.secondary,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: ink.primary,
    paddingVertical: 11,
  },
  dropdown: {
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 12,
    overflow: 'hidden',
  },
  option: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: ink.border,
  },
  optionText: {
    fontSize: 14,
    color: ink.primary,
  },
  noticeText: {
    fontSize: 12,
    color: ink.muted,
    paddingHorizontal: 4,
  },
  resolvedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  resolvedText: {
    fontSize: 12,
    color: theme.accent,
    fontWeight: '600',
  },
  advancedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  advancedToggleText: {
    fontSize: 12,
    color: ink.muted,
    fontWeight: '500',
  },
  coordsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  coordField: {
    flex: 1,
    gap: 4,
  },
  coordLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: ink.muted,
  },
  coordInput: {
    minHeight: 44,
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: ink.primary,
  },
  });
}
