import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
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
  onSelectPlace: (place: {
    label: string;
    latitude?: number;
    longitude?: number;
    timezone?: string;
  }) => void;
}

export function BirthPlaceField({ value, onSelectPlace }: BirthPlaceFieldProps) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<GeocodedPlace[]>([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = async (text: string) => {
    setQuery(text);
    onSelectPlace({ label: text });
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
    setQuery(item.label);
    setResults([]);
    onSelectPlace({
      label: item.label,
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone,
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
});
