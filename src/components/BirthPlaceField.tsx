import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { GeocodedPlace, searchBirthPlaces } from '../api/geocodingService';
import { COLORS } from '../theme/colors';

interface BirthPlaceFieldProps {
  value: string;
  latitude?: number;
  longitude?: number;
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
  onSelectPlace,
}: BirthPlaceFieldProps) {
  const [query, setQuery] = useState(value);
  const [latText, setLatText] = useState(
    typeof latitude === 'number' ? String(latitude) : ''
  );
  const [lngText, setLngText] = useState(
    typeof longitude === 'number' ? String(longitude) : ''
  );
  const [results, setResults] = useState<GeocodedPlace[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    setLatText(typeof latitude === 'number' ? String(latitude) : '');
  }, [latitude]);

  useEffect(() => {
    setLngText(typeof longitude === 'number' ? String(longitude) : '');
  }, [longitude]);

  const handleSearch = async (text: string) => {
    setQuery(text);
    onSelectPlace({
      label: text,
      latitude: parseCoord(latText, -90, 90),
      longitude: parseCoord(lngText, -180, 180),
    });
    if (text.trim().length < 2) {
      setResults([]);
      return;
    }

    setSearching(true);
    try {
      const found = await searchBirthPlaces(text);
      setResults(found);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const pickPlace = (item: GeocodedPlace) => {
    const latRounded = Number(item.latitude.toFixed(4));
    const lngRounded = Number(item.longitude.toFixed(4));
    setQuery(item.label);
    setLatText(String(latRounded));
    setLngText(String(lngRounded));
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
      <Text style={styles.label}>Birth Place (optional, unlocks Rising Sign)</Text>
      <View style={styles.inputWrap}>
        <Ionicons name="location-outline" size={17} color={COLORS.accent} />
        <TextInput
          style={styles.input}
          accessibilityLabel="Birth Place"
          placeholder="Search city (e.g. Mumbai, London)"
          placeholderTextColor={COLORS.textMuted}
          value={query}
          onChangeText={handleSearch}
        />
        {searching ? <ActivityIndicator size="small" color={COLORS.accent} /> : null}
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
      ) : null}

      <View style={styles.coordsRow}>
        <View style={styles.coordField}>
          <Text style={styles.coordLabel}>Latitude (optional)</Text>
          <TextInput
            style={styles.coordInput}
            accessibilityLabel="Birth Latitude"
            placeholder="e.g. 19.0760"
            placeholderTextColor={COLORS.textMuted}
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
            placeholderTextColor={COLORS.textMuted}
            keyboardType="numbers-and-punctuation"
            value={lngText}
            onChangeText={handleLngChange}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingVertical: 11,
  },
  dropdown: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    overflow: 'hidden',
  },
  option: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  optionText: {
    fontSize: 14,
    color: COLORS.textPrimary,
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
    color: COLORS.textMuted,
  },
  coordInput: {
    minHeight: 44,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
});
