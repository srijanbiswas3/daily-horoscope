import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, CosmicTheme, getThemeInk } from '../theme/colors';
import { useLanguage } from '../context/LanguageContext';
import { useCosmicTheme } from '../theme/ThemeContext';
import { formatDisplayDate, parseLocalIsoDate, toLocalIsoDate } from '../utils/date';

interface DobFieldProps {
  valueIso: string;
  onChangeIso: (nextIso: string) => void;
  label?: string;
  placeholder?: string;
  compact?: boolean;
  hasError?: boolean;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

export function DobField({
  valueIso,
  onChangeIso,
  label: customLabel,
  placeholder: customPlaceholder,
  compact = false,
  hasError = false,
}: DobFieldProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const styles = useMemo(() => makeStyles(theme, ink), [theme, ink]);
  const { language, t } = useLanguage();
  const label = customLabel ?? t.profile.dobLabel;
  const placeholder =
    customPlaceholder ??
    (language === 'hi'
      ? 'अपनी जन्म तिथि चुनें'
      : language === 'bn'
      ? 'আপনার জন্মতারিখ নির্বাচন করুন'
      : language === 'mr'
      ? 'तुमची जन्मतारीख निवडा'
      : language === 'ta'
      ? 'உங்கள் பிறந்த தேதியைத் தேர்ந்தெடுக்கவும்'
      : language === 'gu'
      ? 'તમારી જન્મતારીખ પસંદ કરો'
      : 'Select your birth date');
  const [showPicker, setShowPicker] = useState(false);
  const [pickingYear, setPickingYear] = useState(false);

  const maxDate = useMemo(() => new Date(), []);
  const minDate = useMemo(() => new Date(1900, 0, 1), []);
  const hasValue = /^\d{4}-\d{2}-\d{2}$/.test(valueIso);
  const pickerDate = hasValue ? parseLocalIsoDate(valueIso) : new Date(1998, 5, 15);

  const [viewYear, setViewYear] = useState(pickerDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(pickerDate.getMonth());

  const currentYear = maxDate.getFullYear();
  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = currentYear; y >= 1920; y -= 1) {
      list.push(y);
    }
    return list;
  }, [currentYear]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const handleNativeChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    if (event.type === 'dismissed' || !selectedDate) {
      return;
    }
    onChangeIso(toLocalIsoDate(selectedDate));
  };

  const stepMonth = (delta: number) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    if (nextYear < 1900 || nextYear > currentYear) return;
    setViewYear(nextYear);
    setViewMonth(nextMonth);
  };

  const openPicker = () => {
    if (!showPicker) {
      setViewYear(pickerDate.getFullYear());
      setViewMonth(pickerDate.getMonth());
      setPickingYear(false);
    }
    setShowPicker((prev) => !prev);
  };

  const formatCompactDate = (date: Date) =>
    date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  if (Platform.OS === 'web') {
    const isLight = Boolean(theme.isLight);
    const fieldInk = isLight ? '#1E1633' : COLORS.textPrimary;
    const fieldMuted = isLight ? '#5B5272' : COLORS.textMuted;
    const btnInk = isLight ? '#FFFFFF' : theme.bg;
    const calendarContent = (
      <View
        style={[
          styles.webCalendarCard,
          { backgroundColor: ink.modalBg, borderColor: theme.accentBorder },
          compact && styles.webCalendarModalCard,
        ]}
      >
        <View style={styles.calHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            style={[styles.navIconBtn, { borderColor: theme.border }]}
            onPress={() => stepMonth(-1)}
          >
            <Ionicons name="chevron-back" size={16} color={theme.accent} />
          </Pressable>

          <View style={styles.monthYearGroup}>
            <Text style={[styles.monthLabel, { color: fieldInk }]}>{MONTHS[viewMonth]}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Choose birth year"
              style={[
                styles.yearPill,
                { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
                pickingYear && { backgroundColor: theme.accent },
              ]}
              onPress={() => setPickingYear((prev) => !prev)}
            >
              <Text
                style={[
                  styles.yearPillText,
                  { color: pickingYear ? btnInk : theme.accent },
                ]}
              >
                {viewYear}
              </Text>
              <Ionicons
                name={pickingYear ? 'chevron-up' : 'chevron-down'}
                size={13}
                color={pickingYear ? btnInk : theme.accent}
              />
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            style={[styles.navIconBtn, { borderColor: theme.border }]}
            onPress={() => stepMonth(1)}
          >
            <Ionicons name="chevron-forward" size={16} color={theme.accent} />
          </Pressable>
        </View>

        {pickingYear ? (
          <ScrollView
            style={styles.yearScroll}
            contentContainerStyle={styles.yearGrid}
            nestedScrollEnabled
          >
            {years.map((yr) => {
              const selected = yr === viewYear;
              return (
                <Pressable
                  key={yr}
                  accessibilityRole="button"
                  accessibilityLabel={`Select year ${yr}`}
                  style={[
                    styles.yearCell,
                    selected && { backgroundColor: theme.accent, borderColor: theme.accent },
                  ]}
                  onPress={() => {
                    setViewYear(yr);
                    setPickingYear(false);
                  }}
                >
                  <Text
                    style={[
                      styles.yearCellText,
                      isLight && !selected && { color: fieldInk },
                      selected && { color: btnInk, fontWeight: '800' },
                    ]}
                  >
                    {yr}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <>
            <View style={styles.weekdayRow}>
              {WEEKDAYS.map((wd) => (
                <Text key={wd} style={[styles.weekdayText, { color: theme.accent }]}>
                  {wd}
                </Text>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {calendarCells.map((day, idx) => {
                if (!day) {
                  return <View key={`empty-${idx}`} style={styles.dayCellSpacer} />;
                }
                const candidate = new Date(viewYear, viewMonth, day);
                const isFuture = candidate > maxDate;
                const candidateIso = toLocalIsoDate(candidate);
                const isSelected = hasValue && candidateIso === valueIso;

                return (
                  <Pressable
                    key={candidateIso}
                    disabled={isFuture}
                    accessibilityRole="button"
                    accessibilityLabel={`Select ${MONTHS[viewMonth]} ${day}, ${viewYear}`}
                    style={[
                      styles.dayCell,
                      isSelected && { backgroundColor: theme.accent },
                      isFuture && styles.dayCellDisabled,
                    ]}
                    onPress={() => {
                      onChangeIso(candidateIso);
                      setShowPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dayCellText,
                        isLight && !isSelected && !isFuture && { color: fieldInk },
                        isSelected && { color: btnInk, fontWeight: '800' },
                        isFuture && styles.dayCellTextDisabled,
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {compact ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close calendar"
            style={[styles.modalDoneBtn, { borderColor: theme.border, backgroundColor: theme.accentSoft }]}
            onPress={() => setShowPicker(false)}
          >
            <Text style={[styles.modalDoneText, { color: theme.accent }]}>Close</Text>
          </Pressable>
        ) : null}
      </View>
    );

    return (
      <View style={[styles.container, compact && styles.compactWrap]}>
        {!compact ? (
          <Text style={[styles.label, hasError && { color: COLORS.error }]}>{label}</Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${hasValue ? formatDisplayDate(pickerDate) : placeholder}`}
          style={({ pressed }) => [
            compact ? styles.compactButton : styles.button,
            {
              backgroundColor: hasError
                ? 'rgba(239, 68, 68, 0.08)'
                : hasValue
                  ? theme.fieldActiveBg
                  : theme.fieldBg,
              borderColor: hasError
                ? COLORS.error
                : hasValue
                  ? theme.accentBorder
                  : theme.border,
              borderWidth: hasError ? 1.5 : 1,
            },
            pressed && styles.buttonPressed,
          ]}
          onPress={openPicker}
        >
          {compact ? (
            <>
              <View style={styles.compactCol}>
                <Text style={[styles.compactMiniLabel, { color: fieldMuted }]} numberOfLines={1}>
                  {label}
                </Text>
                <View style={styles.compactValueRow}>
                  <Ionicons name="calendar-outline" size={13} color={theme.accent} />
                  <Text
                    style={[
                      styles.compactValueText,
                      { color: hasValue ? fieldInk : fieldMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {hasValue ? formatCompactDate(pickerDate) : 'Select DOB'}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={showPicker ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={theme.accent}
              />
            </>
          ) : (
            <>
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
                ]}
              >
                <Ionicons name="calendar-outline" size={17} color={theme.accent} />
              </View>
              <Text
                style={[
                  styles.valueText,
                  { color: hasValue ? fieldInk : fieldMuted },
                ]}
              >
                {hasValue ? formatDisplayDate(pickerDate) : placeholder}
              </Text>
              <Ionicons
                name={showPicker ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={theme.accent}
              />
            </>
          )}
        </Pressable>

        {showPicker ? (
          compact ? (
            <Modal
              visible
              transparent
              animationType="fade"
              onRequestClose={() => setShowPicker(false)}
            >
              <Pressable
                style={[styles.calendarBackdrop, { backgroundColor: ink.backdrop }]}
                onPress={() => setShowPicker(false)}
              >
                <Pressable style={styles.calendarModalShell} onPress={() => {}}>
                  {calendarContent}
                </Pressable>
              </Pressable>
            </Modal>
          ) : (
            calendarContent
          )
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.container, compact && styles.compactWrap]}>
      {!compact ? (
        <Text style={[styles.label, hasError && { color: COLORS.error }]}>{label}</Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${hasValue ? formatDisplayDate(pickerDate) : placeholder}`}
        style={({ pressed }) => [
          compact ? styles.compactButton : styles.button,
          hasValue && styles.fieldActive,
          hasError && {
            borderColor: COLORS.error,
            borderWidth: 1.5,
            backgroundColor: 'rgba(239, 68, 68, 0.08)',
          },
          pressed && styles.buttonPressed,
        ]}
        onPress={() => setShowPicker((prev) => !prev)}
      >
        {compact ? (
          <>
            <View style={styles.compactCol}>
              <Text style={styles.compactMiniLabel} numberOfLines={1}>
                {label}
              </Text>
              <View style={styles.compactValueRow}>
                <Ionicons name="calendar-outline" size={13} color={theme.accent} />
                <Text
                  style={[styles.compactValueText, !hasValue && styles.placeholderText]}
                  numberOfLines={1}
                >
                  {hasValue ? formatCompactDate(pickerDate) : 'Select DOB'}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-down" size={14} color={theme.accent} />
          </>
        ) : (
          <>
            <View style={[styles.iconBadge, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
              <Ionicons name="calendar-outline" size={17} color={theme.accent} />
            </View>
            <Text style={[styles.valueText, !hasValue && styles.placeholderText]}>
              {hasValue ? formatDisplayDate(pickerDate) : placeholder}
            </Text>
            <Ionicons name="chevron-down" size={16} color={theme.accent} />
          </>
        )}
      </Pressable>

      {showPicker && compact && Platform.OS === 'ios' ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setShowPicker(false)}
        >
          <Pressable
            style={[styles.calendarBackdrop, { backgroundColor: ink.backdrop }]}
            onPress={() => setShowPicker(false)}
          >
            <View style={[styles.pickerContainer, styles.webCalendarModalCard]}>
              <DateTimePicker
                value={pickerDate}
                mode="date"
                display="spinner"
                maximumDate={maxDate}
                minimumDate={minDate}
                themeVariant={theme.isLight ? 'light' : 'dark'}
                onChange={handleNativeChange}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Confirm birth date"
                style={[styles.iosDoneBtn, { backgroundColor: theme.accent }]}
                onPress={() => setShowPicker(false)}
              >
                <Text style={[styles.iosDoneText, { color: theme.isLight ? '#FFFFFF' : theme.bg }]}>
                  Done
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      ) : showPicker ? (
        <View style={styles.pickerContainer}>
          <DateTimePicker
            value={pickerDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            maximumDate={maxDate}
            minimumDate={minDate}
            themeVariant={theme.isLight ? 'light' : 'dark'}
            onChange={handleNativeChange}
          />
          {Platform.OS === 'ios' && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Confirm birth date"
              style={[styles.iosDoneBtn, { backgroundColor: theme.accent }]}
              onPress={() => setShowPicker(false)}
            >
              <Text style={[styles.iosDoneText, { color: theme.isLight ? '#FFFFFF' : theme.bg }]}>Done</Text>
            </Pressable>
          )}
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
    minHeight: 54,
    backgroundColor: theme.fieldBg,
    borderWidth: 1,
    borderColor: theme.accentBorder,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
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
  webCalendarCard: {
    backgroundColor: theme.fieldBg,
    borderWidth: 1,
    borderColor: theme.accentBorder,
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthYearGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: ink.primary,
  },
  yearPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: theme.accentSoft,
    borderWidth: 1,
    borderColor: theme.accentBorder,
  },
  yearPillActive: {
    backgroundColor: theme.accent,
  },
  yearPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.accent,
  },
  yearPillTextActive: {
    color: ink.modalBg,
  },
  yearScroll: {
    maxHeight: 200,
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  yearCell: {
    width: '23%',
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: 'rgba(160, 169, 209, 0.18)',
    alignItems: 'center',
  },
  yearCellActive: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  yearCellText: {
    fontSize: 13,
    fontWeight: '600',
    color: ink.primary,
  },
  yearCellTextActive: {
    color: ink.modalBg,
    fontWeight: '800',
  },
  weekdayRow: {
    flexDirection: 'row',
  },
  weekdayText: {
    width: '14.285%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: theme.accent,
    opacity: 0.85,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 4,
  },
  dayCellSpacer: {
    width: '14.285%',
    height: 36,
  },
  dayCell: {
    width: '14.285%',
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellActive: {
    backgroundColor: theme.accent,
  },
  dayCellDisabled: {
    opacity: 0.28,
  },
  dayCellText: {
    fontSize: 13,
    fontWeight: '600',
    color: ink.primary,
  },
  dayCellTextActive: {
    color: ink.modalBg,
    fontWeight: '800',
  },
  dayCellTextDisabled: {
    color: ink.muted,
  },
  pickerContainer: {
    marginTop: 4,
    backgroundColor: theme.fieldBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.accentBorder,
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
    color: theme.accent,
    fontWeight: '600',
    fontSize: 15,
  },
  compactWrap: {
    flex: 1,
    minWidth: 0,
    gap: 0,
  },
  compactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    minHeight: 54,
    backgroundColor: theme.fieldBg,
    borderWidth: 1,
    borderColor: theme.accentBorder,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  compactCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  compactMiniLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: ink.muted,
    letterSpacing: 0.2,
  },
  compactValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  compactValueText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: ink.primary,
    flexShrink: 1,
  },
  calendarBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  calendarModalShell: {
    width: '100%',
    maxWidth: 360,
  },
  webCalendarModalCard: {
    width: '100%',
    maxWidth: 360,
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  modalDoneBtn: {
    minHeight: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDoneText: {
    fontSize: 13,
    fontWeight: '700',
  },
  });
}
