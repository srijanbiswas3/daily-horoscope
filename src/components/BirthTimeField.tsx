import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import React, { useState, useMemo } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, CosmicTheme, getThemeInk } from '../theme/colors';
import { useLanguage } from '../context/LanguageContext';
import { useCosmicTheme } from '../theme/ThemeContext';
import { parseBirthTime } from '../utils/birthTime';

interface BirthTimeFieldProps {
  value: string;
  onChange: (nextTime: string) => void;
  label?: string;
  placeholder?: string;
}

const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => i);

function format12Hour(hours24: number, minutes: number): string {
  const meridiem = hours24 >= 12 ? 'PM' : 'AM';
  const hour12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${String(hour12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${meridiem}`;
}

function to24Hour(hour12: number, meridiem: 'AM' | 'PM'): number {
  if (meridiem === 'AM') return hour12 === 12 ? 0 : hour12;
  return hour12 === 12 ? 12 : hour12 + 12;
}

export function BirthTimeField({
  value,
  onChange,
  label: customLabel,
  placeholder: customPlaceholder,
}: BirthTimeFieldProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const styles = useMemo(() => makeStyles(theme, ink), [theme, ink]);
  const { language, t } = useLanguage();
  const label = customLabel ?? t.profile.birthTimeLabel;
  const placeholder =
    customPlaceholder ??
    (language === 'hi'
      ? 'सटीक समय जोड़ें (वैकल्पिक)'
      : language === 'bn'
      ? 'সঠিক সময় যোগ করুন (ঐচ্ছিক)'
      : language === 'mr'
      ? 'अचूक वेळ जोडा (ऐच्छिक)'
      : language === 'ta'
      ? 'துல்லியமான நேரத்தைச் சேர்க்கவும்'
      : language === 'gu'
      ? 'સચોટ સમય ઉમેરો (વૈકલ્પિક)'
      : 'Tap to add exact time');
  const [showPicker, setShowPicker] = useState(false);

  const parsed = parseBirthTime(value);
  const hasValue = parsed !== null;
  const currentHours24 = parsed?.hours ?? 8;
  const currentMinutes = parsed?.minutes ?? 0;
  const currentMeridiem: 'AM' | 'PM' = currentHours24 >= 12 ? 'PM' : 'AM';
  const currentHour12 = currentHours24 % 12 === 0 ? 12 : currentHours24 % 12;

  const display12 = parsed ? format12Hour(parsed.hours, parsed.minutes) : '';
  const pickerDate = new Date(2000, 0, 1, currentHours24, currentMinutes, 0);

  const handleNativeChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    if (event.type === 'dismissed' || !selectedDate) {
      return;
    }
    onChange(format12Hour(selectedDate.getHours(), selectedDate.getMinutes()));
  };

  const updateWebTime = (
    nextHour12: number,
    nextMinute: number,
    nextMeridiem: 'AM' | 'PM'
  ) => {
    onChange(format12Hour(to24Hour(nextHour12, nextMeridiem), nextMinute));
  };

  if (Platform.OS === 'web') {
    const isLight = Boolean(theme.isLight);
    const fieldInk = isLight ? '#1E1633' : COLORS.textPrimary;
    const fieldMuted = isLight ? '#5B5272' : COLORS.textMuted;
    const btnInk = isLight ? '#FFFFFF' : theme.bg;
    return (
      <View style={styles.container}>
        <Text style={[styles.label, { color: ink.secondary }]}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${hasValue ? display12 : placeholder}`}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: hasValue ? theme.fieldActiveBg : theme.fieldBg,
              borderColor: hasValue ? theme.accentBorder : theme.border,
            },
            pressed && styles.buttonPressed,
          ]}
          onPress={() => setShowPicker((prev) => !prev)}
        >
          <View
            style={[
              styles.iconBadge,
              { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
            ]}
          >
            <Ionicons name="time-outline" size={17} color={theme.accent} />
          </View>
          <Text
            numberOfLines={1}
            style={[
              styles.valueText,
              { color: hasValue ? fieldInk : fieldMuted, fontWeight: hasValue ? '600' : '400' },
            ]}
          >
            {hasValue ? display12 : placeholder}
          </Text>
          {hasValue ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear birth time"
              hitSlop={8}
              onPress={(e) => {
                e.stopPropagation();
                onChange('');
                setShowPicker(false);
              }}
              style={[
                styles.clearChip,
                { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
              ]}
            >
              <Text style={[styles.clearChipText, { color: theme.accent }]}>Clear</Text>
            </Pressable>
          ) : (
            <View
              style={[
                styles.optionalPill,
                { backgroundColor: isLight ? 'rgba(30, 22, 51, 0.06)' : 'rgba(255, 255, 255, 0.08)' },
              ]}
            >
              <Text style={[styles.optionalPillText, { color: fieldMuted }]}>Optional</Text>
            </View>
          )}
          <Ionicons
            name={showPicker ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={theme.accent}
          />
        </Pressable>

        {showPicker ? (
          <View
            style={[
              styles.webTimeCard,
              { backgroundColor: theme.fieldBg, borderColor: theme.accentBorder },
            ]}
          >
            <View style={[styles.timePreviewRow, { borderBottomColor: theme.border }]}>
              <View style={styles.timePreviewDigits}>
                <Text style={[styles.timePreviewText, { color: fieldInk }]}>
                  {String(currentHour12).padStart(2, '0')} :{' '}
                  {String(currentMinutes).padStart(2, '0')}
                </Text>
                <Text style={[styles.timePreviewMeridiem, { color: theme.accent }]}>
                  {currentMeridiem}
                </Text>
              </View>

              <View style={styles.meridiemToggle}>
                {(['AM', 'PM'] as const).map((period) => {
                  const active = period === currentMeridiem;
                  return (
                    <Pressable
                      key={period}
                      accessibilityRole="button"
                      accessibilityLabel={`Select ${period}`}
                      style={[
                        styles.meridiemBtn,
                        active && { backgroundColor: theme.accent },
                      ]}
                      onPress={() =>
                        updateWebTime(currentHour12, currentMinutes, period)
                      }
                    >
                      <Text
                        style={[
                          styles.meridiemBtnText,
                          isLight && !active && { color: fieldMuted },
                          active && { color: btnInk, fontWeight: '800' },
                        ]}
                      >
                        {period}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.columnsRow}>
              <View style={styles.columnWrap}>
                <Text style={[styles.columnHeader, { color: theme.accent }]}>Hour</Text>
                <ScrollView
                  style={styles.wheelScroll}
                  contentContainerStyle={styles.wheelContent}
                  nestedScrollEnabled
                >
                  {HOURS_12.map((h) => {
                    const active = h === currentHour12;
                    return (
                      <Pressable
                        key={h}
                        accessibilityRole="button"
                        accessibilityLabel={`Hour ${h}`}
                        style={[
                          styles.wheelItem,
                          active && { backgroundColor: theme.accent },
                        ]}
                        onPress={() =>
                          updateWebTime(h, currentMinutes, currentMeridiem)
                        }
                      >
                        <Text
                          style={[
                            styles.wheelItemText,
                            isLight && !active && { color: fieldInk },
                            active && { color: btnInk, fontWeight: '800' },
                          ]}
                        >
                          {String(h).padStart(2, '0')}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.columnWrap}>
                <Text style={[styles.columnHeader, { color: theme.accent }]}>Minute</Text>
                <ScrollView
                  style={styles.wheelScroll}
                  contentContainerStyle={styles.wheelContent}
                  nestedScrollEnabled
                >
                  {MINUTES_60.map((m) => {
                    const active = m === currentMinutes;
                    return (
                      <Pressable
                        key={m}
                        accessibilityRole="button"
                        accessibilityLabel={`Minute ${m}`}
                        style={[
                          styles.wheelItem,
                          active && { backgroundColor: theme.accent },
                        ]}
                        onPress={() =>
                          updateWebTime(currentHour12, m, currentMeridiem)
                        }
                      >
                        <Text
                          style={[
                            styles.wheelItemText,
                            isLight && !active && { color: fieldInk },
                            active && { color: btnInk, fontWeight: '800' },
                          ]}
                        >
                          {String(m).padStart(2, '0')}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </View>

            <View style={styles.footerRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear birth time"
                style={styles.footerSecondaryBtn}
                onPress={() => {
                  onChange('');
                  setShowPicker(false);
                }}
              >
                <Text style={[styles.footerSecondaryText, isLight && { color: fieldMuted }]}>Unknown / Clear</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Done selecting birth time"
                style={[styles.footerPrimaryBtn, { backgroundColor: theme.accent }]}
                onPress={() => {
                  updateWebTime(currentHour12, currentMinutes, currentMeridiem);
                  setShowPicker(false);
                }}
              >
                <Text style={[styles.footerPrimaryText, { color: btnInk }]}>Done</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: ink.secondary }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${hasValue ? display12 : placeholder}`}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: hasValue ? theme.fieldActiveBg : theme.fieldBg,
            borderColor: hasValue ? theme.accentBorder : theme.border,
          },
          pressed && styles.buttonPressed,
        ]}
        onPress={() => setShowPicker((prev) => !prev)}
      >
        <View style={[styles.iconBadge, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
          <Ionicons name="time-outline" size={17} color={theme.accent} />
        </View>
        <Text
          numberOfLines={1}
          style={[
            styles.valueText,
            { color: hasValue ? ink.primary : ink.muted, fontWeight: hasValue ? '600' : '400' },
          ]}
        >
          {hasValue ? display12 : placeholder}
        </Text>
        {hasValue ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear birth time"
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              onChange('');
              setShowPicker(false);
            }}
            style={[styles.clearChip, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}
          >
            <Text style={[styles.clearChipText, { color: theme.accent }]}>Clear</Text>
          </Pressable>
        ) : (
          <View
            style={[
              styles.optionalPill,
              { backgroundColor: ink.isLight ? 'rgba(30, 22, 51, 0.06)' : 'rgba(255, 255, 255, 0.08)' },
            ]}
          >
            <Text style={[styles.optionalPillText, { color: ink.muted }]}>Optional</Text>
          </View>
        )}
        <Ionicons name={showPicker ? 'chevron-up' : 'chevron-down'} size={16} color={theme.accent} />
      </Pressable>

      {showPicker ? (
        <View
          style={[
            styles.pickerContainer,
            { backgroundColor: theme.fieldBg, borderColor: theme.accentBorder },
          ]}
        >
          <DateTimePicker
            value={pickerDate}
            mode="time"
            is24Hour={false}
            display={Platform.OS === 'ios' ? 'spinner' : 'clock'}
            themeVariant={ink.isLight ? 'light' : 'dark'}
            onChange={handleNativeChange}
          />
          {Platform.OS === 'ios' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Done selecting birth time"
              style={[styles.doneBtn, { backgroundColor: theme.accent }]}
              onPress={() => setShowPicker(false)}
            >
              <Text style={[styles.doneText, { color: ink.btnInk }]}>Done</Text>
            </Pressable>
          ) : null}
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
    letterSpacing: 0.4,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.fieldBg,
    borderWidth: 1,
    borderColor: theme.accentBorder,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 54,
  },
  fieldActive: {
    backgroundColor: theme.fieldActiveBg,
    borderColor: theme.accentBorder,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: theme.accentSoft,
    borderWidth: 1,
    borderColor: theme.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  valueText: {
    flex: 1,
    fontSize: 15,
    color: ink.primary,
    fontWeight: '600',
  },
  placeholderText: {
    color: ink.muted,
    fontWeight: '400',
  },
  clearChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: theme.accentSoft,
    borderWidth: 1,
    borderColor: theme.accentBorder,
  },
  clearChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.accent,
  },
  optionalPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: ink.surfaceAlt,
  },
  optionalPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: ink.muted,
  },
  webTimeCard: {
    backgroundColor: theme.fieldBg,
    borderWidth: 1,
    borderColor: theme.accentBorder,
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  timePreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.accentBorder,
  },
  timePreviewDigits: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  timePreviewText: {
    fontSize: 22,
    fontWeight: '800',
    color: ink.primary,
    letterSpacing: 1,
  },
  timePreviewMeridiem: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.accent,
  },
  meridiemToggle: {
    flexDirection: 'row',
    backgroundColor: ink.surfaceAlt,
    borderRadius: 10,
    padding: 3,
    gap: 4,
  },
  meridiemBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  meridiemBtnActive: {
    backgroundColor: theme.accent,
  },
  meridiemBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: ink.secondary,
  },
  meridiemBtnTextActive: {
    color: ink.modalBg,
  },
  columnsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  columnWrap: {
    flex: 1,
    gap: 6,
  },
  columnHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    textAlign: 'center',
  },
  wheelScroll: {
    maxHeight: 170,
    backgroundColor: ink.modalBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(160, 169, 209, 0.16)',
  },
  wheelContent: {
    padding: 6,
    gap: 4,
  },
  wheelItem: {
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  wheelItemActive: {
    backgroundColor: theme.accent,
  },
  wheelItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: ink.secondary,
  },
  wheelItemTextActive: {
    color: ink.modalBg,
    fontWeight: '800',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 8,
  },
  footerSecondaryBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(160, 169, 209, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerSecondaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: ink.secondary,
  },
  footerPrimaryBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerPrimaryText: {
    fontSize: 13,
    fontWeight: '800',
    color: ink.modalBg,
  },
  pickerContainer: {
    backgroundColor: theme.fieldBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.accentBorder,
    overflow: 'hidden',
    paddingBottom: 6,
  },
  doneBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
  },
  doneText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.accent,
  },
  });
}
