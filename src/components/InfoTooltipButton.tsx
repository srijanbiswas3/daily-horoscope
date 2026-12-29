import { Ionicons } from '@expo/vector-icons';
import React, { useState, useMemo } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, CosmicTheme, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useCosmicTheme } from '../theme/ThemeContext';

interface InfoTooltipButtonProps {
  title: string;
  message: string;
  size?: number;
}

export function InfoTooltipButton({ title, message, size = 16 }: InfoTooltipButtonProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const styles = useMemo(() => makeStyles(theme, ink), [theme, ink]);
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`More info about ${title}`}
        hitSlop={10}
        onPress={() => setOpen(true)}
        style={styles.iconBtn}
      >
        <Ionicons name="information-circle-outline" size={size} color={theme.accent} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        accessibilityLabel="Info details"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.dialog} onPress={(e) => e.stopPropagation()}>
            <View style={styles.header}>
              <View style={styles.titleRow}>
                <Ionicons name="information-circle" size={18} color={theme.accent} />
                <Text style={styles.title}>{title}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close info dialog"
                hitSlop={10}
                onPress={() => setOpen(false)}
              >
                <Ionicons name="close" size={20} color={ink.secondary} />
              </Pressable>
            </View>
            <Text style={styles.message}>{message}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Got it"
              style={[styles.okBtn, { backgroundColor: theme.accent }]}
              onPress={() => setOpen(false)}
            >
              <Text style={[styles.okText, { color: ink.btnInk }]}>Got it</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function makeStyles(theme: CosmicTheme, ink: ReturnType<typeof getThemeInk>) {
  return StyleSheet.create({
  iconBtn: {
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 4, 15, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: ink.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: ink.border,
    padding: 18,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 16,
    lineHeight: 22,
    color: ink.primary,
  },
  message: {
    fontSize: 13.5,
    lineHeight: 20,
    color: ink.secondary,
  },
  okBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 4,
  },
  okText: {
    fontSize: 13,
    fontWeight: '700',
  },
  });
}
