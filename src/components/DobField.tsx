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
}

export function DobField({ valueIso, onChangeIso, label = 'Date of Birth' }: DobFieldProps) {
  const [showPicker, setShowPicker] = useState(false);
  const currentDate = parseLocalIsoDate(valueIso);
  const maxDate = new Date();
  const minDate = new Date(1900, 0, 1);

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
            value={valueIso}
            min="1900-01-01"
            max={toLocalIsoDate(maxDate)}
            onChange={(e) => {
              if (e.target.value) {
                onChangeIso(e.target.value);
              }
            }}
            style={{
              backgroundColor: 'transparent',
              color: COLORS.textPrimary,
              border: 'none',
              outline: 'none',
              fontSize: 16,
              flex: 1,
              fontFamily: 'inherit',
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
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        onPress={() => setShowPicker((prev) => !prev)}
      >
        <Ionicons name="calendar-outline" size={18} color={COLORS.accent} />
        <Text style={styles.valueText}>{formatDisplayDate(currentDate)}</Text>
        <Ionicons name="chevron-down" size={16} color={COLORS.textMuted} />
      </Pressable>

      {showPicker && (
        <View style={styles.pickerContainer}>
          <DateTimePicker
            value={currentDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            maximumDate={maxDate}
            minimumDate={minDate}
            themeVariant="dark"
            onChange={handleChange}
          />
          {Platform.OS === 'ios' && (
            <Pressable style={styles.iosDoneBtn} onPress={() => setShowPicker(false)}>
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
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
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
  webInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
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
  },
  iosDoneText: {
    color: COLORS.accent,
    fontWeight: '600',
    fontSize: 15,
  },
});
