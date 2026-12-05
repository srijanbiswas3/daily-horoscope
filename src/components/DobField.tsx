import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';
import { formatDisplayDate, parseLocalIsoDate, toLocalIsoDate } from '../utils/date';

interface DobFieldProps {
  valueIso: string;
  onChangeIso: (nextIso: string) => void;
  label?: string;
  placeholder?: string;
}

export function DobField({
  valueIso,
  onChangeIso,
  label = 'Date of Birth',
  placeholder = 'Select your birth date',
}: DobFieldProps) {
  const [showPicker, setShowPicker] = useState(false);
  const maxDate = new Date();
  const minDate = new Date(1900, 0, 1);
  const hasValue = /^\d{4}-\d{2}-\d{2}$/.test(valueIso);
  const pickerDate = hasValue ? parseLocalIsoDate(valueIso) : new Date(1998, 5, 15);

  const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    if (event.type === 'dismissed' || !selectedDate) {
      return;
    }
    onChangeIso(toLocalIsoDate(selectedDate));
  };

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.webInputWrapper}>
          <Ionicons name="calendar-outline" size={18} color={COLORS.accent} />
          <input
            type="date"
            aria-label={label}
            value={valueIso}
            min="1900-01-01"
            max={toLocalIsoDate(maxDate)}
            onChange={(e) => {
              onChangeIso(e.target.value);
            }}
            style={{
              backgroundColor: 'transparent',
              color: hasValue ? COLORS.textPrimary : COLORS.textMuted,
              border: 'none',
              outline: 'none',
              fontSize: 16,
              flex: 1,
              fontFamily: 'inherit',
              minHeight: 24,
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${hasValue ? formatDisplayDate(pickerDate) : placeholder}`}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        onPress={() => setShowPicker((prev) => !prev)}
      >
        <Ionicons name="calendar-outline" size={18} color={COLORS.accent} />
        <Text style={[styles.valueText, !hasValue && styles.placeholderText]}>
          {hasValue ? formatDisplayDate(pickerDate) : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={16} color={COLORS.textMuted} />
      </Pressable>

      {showPicker && (
        <View style={styles.pickerContainer}>
          <DateTimePicker
            value={pickerDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            maximumDate={maxDate}
            minimumDate={minDate}
            themeVariant="dark"
            onChange={handleChange}
          />
          {Platform.OS === 'ios' && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Confirm birth date"
              style={styles.iosDoneBtn}
              onPress={() => setShowPicker(false)}
            >
              <Text style={styles.iosDoneText}>Done</Text>
            </Pressable>
          )}
        </View>
      )}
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
    letterSpacing: 0.4,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  valueText: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  placeholderText: {
    color: COLORS.textMuted,
    fontWeight: '400',
  },
  webInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  pickerContainer: {
    marginTop: 4,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  iosDoneBtn: {
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  iosDoneText: {
    color: COLORS.accent,
    fontWeight: '600',
    fontSize: 15,
  },
});
