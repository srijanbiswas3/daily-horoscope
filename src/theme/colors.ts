export const COLORS = {
  bg: '#09071A',
  surface: 'rgba(22, 16, 48, 0.74)',
  surfaceAlt: 'rgba(34, 24, 70, 0.78)',
  border: 'rgba(186, 162, 242, 0.24)',
  accent: '#E879F9',
  accentSoft: 'rgba(232, 121, 249, 0.16)',
  textPrimary: '#F7F8FC',
  textSecondary: '#D6CEEE',
  textMuted: '#B2A8D8', // >= 4.5:1 contrast on translucent dark surface
  error: '#F87171',
  errorSoft: 'rgba(248, 113, 113, 0.16)',
  success: '#5AD19A',
} as const;

// Glass is now a universal toggle (`glassMode`) in Profile -> Theme rather than a standalone theme slot.
export const ENABLE_EXPERIMENTAL_LIQUID_GLASS = false;

export type CosmicThemeId =
  | 'nebula_aurora'
  | 'aurora_borealis'
  | 'solar_supernova'
  | 'midnight_gold'
  | 'ivory_dawn'
  | 'sky_opal'
  | 'liquid_glass';

export interface CosmicTheme {
  id: CosmicThemeId;
  name: string;
  tagline: string;
  isFree?: boolean;
  isLight?: boolean;
  isGlass?: boolean;
  isExperimental?: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  fieldBg: string;
  fieldActiveBg: string;
  border: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  gradientColors: readonly [string, string, string, string];
  nebulaGlows: readonly [string, string, string];
  starColors: readonly [string, string, string];
}

export const COSMIC_THEMES: Record<CosmicThemeId, CosmicTheme> = {
  nebula_aurora: {
    id: 'nebula_aurora',
    name: 'Cosmic Nebula',
    tagline: 'Magenta, violet & cyan stardust',
    isFree: true,
    bg: '#09071A',
    surface: 'rgba(22, 16, 48, 0.74)',
    surfaceAlt: 'rgba(34, 24, 70, 0.78)',
    fieldBg: 'rgba(26, 17, 58, 0.88)',
    fieldActiveBg: 'rgba(42, 24, 86, 0.92)',
    border: 'rgba(192, 132, 252, 0.26)',
    accent: '#E879F9',
    accentSoft: 'rgba(232, 121, 249, 0.18)',
    accentBorder: 'rgba(232, 121, 249, 0.45)',
    gradientColors: ['#060414', '#1A0B3B', '#331254', '#0B163A'],
    nebulaGlows: ['#D946EF', '#38BDF8', '#8B5CF6'],
    starColors: ['#F0ABFC', '#7DD3FC', '#FDE68A'],
  },
  aurora_borealis: {
    id: 'aurora_borealis',
    name: 'Aurora Borealis',
    tagline: 'Emerald, cyan & deep amethyst',
    bg: '#05111B',
    surface: 'rgba(11, 29, 44, 0.74)',
    surfaceAlt: 'rgba(18, 43, 64, 0.78)',
    fieldBg: 'rgba(11, 31, 48, 0.88)',
    fieldActiveBg: 'rgba(16, 46, 68, 0.92)',
    border: 'rgba(94, 234, 212, 0.24)',
    accent: '#34D399',
    accentSoft: 'rgba(52, 211, 153, 0.16)',
    accentBorder: 'rgba(52, 211, 153, 0.45)',
    gradientColors: ['#030B14', '#082538', '#15204B', '#071628'],
    nebulaGlows: ['#10B981', '#06B6D4', '#8B5CF6'],
    starColors: ['#6EE7B7', '#67E8F9', '#DDD6FE'],
  },
  solar_supernova: {
    id: 'solar_supernova',
    name: 'Solar Supernova',
    tagline: 'Rose, coral & molten amber',
    bg: '#120616',
    surface: 'rgba(34, 15, 39, 0.74)',
    surfaceAlt: 'rgba(52, 22, 54, 0.78)',
    fieldBg: 'rgba(38, 16, 44, 0.88)',
    fieldActiveBg: 'rgba(58, 22, 60, 0.92)',
    border: 'rgba(251, 113, 133, 0.26)',
    accent: '#FB7185',
    accentSoft: 'rgba(251, 113, 133, 0.18)',
    accentBorder: 'rgba(251, 113, 133, 0.45)',
    gradientColors: ['#0B0410', '#270B2E', '#471336', '#160926'],
    nebulaGlows: ['#F43F5E', '#F59E0B', '#A855F7'],
    starColors: ['#FDA4AF', '#FCD34D', '#E9D5FF'],
  },
  midnight_gold: {
    id: 'midnight_gold',
    name: 'Starlight Gold',
    tagline: 'Classic midnight blue & gold',
    bg: '#090D22',
    surface: 'rgba(18, 24, 54, 0.72)',
    surfaceAlt: 'rgba(28, 36, 76, 0.76)',
    fieldBg: '#0D1433',
    fieldActiveBg: '#111B45',
    border: 'rgba(160, 169, 209, 0.22)',
    accent: '#F5C451',
    accentSoft: 'rgba(245, 196, 81, 0.16)',
    accentBorder: 'rgba(245, 196, 81, 0.45)',
    gradientColors: ['#050714', '#0D1333', '#191B4B', '#0B1028'],
    nebulaGlows: ['#6366F1', '#F5C451', '#3B82F6'],
    starColors: ['#F5C451', '#A5B4FC', '#FFE599'],
  },
  ivory_dawn: {
    id: 'ivory_dawn',
    name: 'Ivory Dawn',
    tagline: 'Champagne pearl, rose-gold & glitter',
    isFree: true,
    isLight: true,
    bg: '#FBF7F0',
    surface: 'rgba(255, 255, 255, 0.88)',
    surfaceAlt: 'rgba(247, 239, 228, 0.92)',
    fieldBg: '#FFFFFF',
    fieldActiveBg: '#FFF7ED',
    border: 'rgba(180, 125, 58, 0.24)',
    accent: '#9A3F06',
    accentSoft: 'rgba(180, 83, 9, 0.12)',
    accentBorder: 'rgba(154, 63, 6, 0.36)',
    gradientColors: ['#FFFDF8', '#FCEEE0', '#F8E6F0', '#F1ECFC'],
    nebulaGlows: ['#F59E0B', '#F472B6', '#C084FC'],
    starColors: ['#D97706', '#F43F5E', '#F59E0B'],
  },
  sky_opal: {
    id: 'sky_opal',
    name: 'Sky Opal',
    tagline: 'Pearl mist, opal prism & stardust',
    isLight: true,
    bg: '#F2F7FF',
    surface: 'rgba(255, 255, 255, 0.88)',
    surfaceAlt: 'rgba(232, 241, 253, 0.92)',
    fieldBg: '#FFFFFF',
    fieldActiveBg: '#F0F9FF',
    border: 'rgba(67, 56, 202, 0.2)',
    accent: '#4338CA',
    accentSoft: 'rgba(79, 70, 229, 0.12)',
    accentBorder: 'rgba(67, 56, 202, 0.35)',
    gradientColors: ['#FAFDFF', '#E5F2FF', '#ECE9FF', '#E2F7F4'],
    nebulaGlows: ['#38BDF8', '#818CF8', '#2DD4BF'],
    starColors: ['#0284C7', '#6366F1', '#14B8A6'],
  },
  liquid_glass: {
    id: 'liquid_glass',
    name: 'Liquid Glass',
    tagline: 'Frosted glass, prism & soft blur',
    isLight: true,
    isGlass: true,
    bg: '#C8E0FA',
    surface: 'rgba(255, 255, 255, 0.34)',
    surfaceAlt: 'rgba(255, 255, 255, 0.26)',
    fieldBg: 'rgba(255, 255, 255, 0.44)',
    fieldActiveBg: 'rgba(255, 255, 255, 0.62)',
    border: 'rgba(255, 255, 255, 0.68)',
    accent: '#0A5ED7',
    accentSoft: 'rgba(10, 94, 215, 0.16)',
    accentBorder: 'rgba(255, 255, 255, 0.78)',
    gradientColors: ['#BBDDFB', '#C6C8FF', '#F3CCE9', '#B9F0E7'],
    nebulaGlows: ['#0EA5E9', '#8B5CF6', '#EC4899'],
    starColors: ['#0284C7', '#7C3AED', '#DB2777'],
  },
};

export const COSMIC_THEME_LIST: CosmicTheme[] = [
  COSMIC_THEMES.nebula_aurora,
  COSMIC_THEMES.aurora_borealis,
  COSMIC_THEMES.solar_supernova,
  COSMIC_THEMES.midnight_gold,
  COSMIC_THEMES.ivory_dawn,
  COSMIC_THEMES.sky_opal,
  ...(ENABLE_EXPERIMENTAL_LIQUID_GLASS ? [COSMIC_THEMES.liquid_glass] : []),
];

export function getGlassCardStyle(theme: CosmicTheme, isWeb: boolean): Record<string, unknown> {
  if (!theme.isGlass) return {};
  const isLight = Boolean(theme.isLight);
  if (isWeb) {
    return {
      backgroundColor: isLight ? 'rgba(255, 255, 255, 0.30)' : 'rgba(16, 18, 44, 0.36)',
      borderWidth: 0,
      backdropFilter: 'blur(26px) saturate(200%)',
      WebkitBackdropFilter: 'blur(26px) saturate(200%)',
      boxShadow: isLight
        ? 'inset 0 1px 0 rgba(255,255,255,0.65), 0 14px 36px rgba(15, 30, 68, 0.12)'
        : 'inset 0 1px 0 rgba(255,255,255,0.16), 0 14px 36px rgba(0, 0, 0, 0.34)',
    };
  }
  return {
    backgroundColor: isLight ? 'rgba(255, 255, 255, 0.38)' : 'rgba(16, 18, 44, 0.42)',
    // Android elevation draws a dark halo through semi-transparent glass fills (looks like a thick border).
    borderWidth: 1,
    borderColor: isLight ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.14)',
    elevation: 0,
  };
}

export function getThemeInk(theme: CosmicTheme) {
  if (theme.isGlass && theme.isLight) {
    return {
      isLight: true,
      isGlass: true,
      primary: '#0B1224',
      secondary: '#25324B',
      muted: '#42506A',
      btnInk: '#FFFFFF',
      surface: theme.surface,
      surfaceAlt: theme.surfaceAlt,
      border: theme.border,
      subtleBg: 'rgba(255, 255, 255, 0.28)',
      subtleBorder: 'rgba(255, 255, 255, 0.55)',
      modalBg: theme.id === 'sky_opal' ? '#E4F0FF' : '#F8EFE4',
      backdrop: 'rgba(11, 18, 36, 0.30)',
      cautionBg: 'rgba(245, 158, 11, 0.24)',
      cautionInk: '#78350F',
      positiveInk: '#064E3B',
      positiveBg: 'rgba(209, 250, 229, 0.82)',
      warningInk: '#78350F',
      warningBg: 'rgba(254, 243, 199, 0.86)',
      dangerInk: '#991B1B',
      dangerBg: 'rgba(254, 226, 226, 0.84)',
      chipBg: 'rgba(255, 255, 255, 0.46)',
      chipBorder: 'rgba(255, 255, 255, 0.72)',
      tabBarBg: 'rgba(255, 255, 255, 0.34)',
      tabBarBorder: 'rgba(255, 255, 255, 0.65)',
    };
  }
  if (theme.isGlass && !theme.isLight) {
    const darkNeutrals: Partial<Record<CosmicThemeId, { secondary: string; muted: string }>> = {
      aurora_borealis: { secondary: '#C9E7E5', muted: '#A3CBCB' },
      solar_supernova: { secondary: '#ECD2DC', muted: '#C9A8B6' },
      midnight_gold: { secondary: '#CFD6EE', muted: '#A8B3D8' },
    };
    const matched = darkNeutrals[theme.id];
    const isAurora = theme.id === 'aurora_borealis';
    return {
      isLight: false,
      isGlass: true,
      primary: COLORS.textPrimary,
      secondary: matched?.secondary ?? COLORS.textSecondary,
      muted: matched?.muted ?? COLORS.textMuted,
      btnInk: theme.bg,
      surface: theme.surface,
      surfaceAlt: theme.surfaceAlt,
      border: theme.border,
      subtleBg: 'rgba(255, 255, 255, 0.08)',
      subtleBorder: 'rgba(255, 255, 255, 0.16)',
      modalBg: theme.bg,
      backdrop: 'rgba(4, 3, 14, 0.68)',
      cautionBg: 'rgba(251, 191, 36, 0.20)',
      cautionInk: '#FDE68A',
      positiveInk: isAurora ? '#D1FAE5' : '#A7F3D0',
      positiveBg: isAurora ? 'rgba(6, 78, 59, 0.62)' : 'rgba(16, 185, 129, 0.22)',
      warningInk: '#FDE68A',
      warningBg: 'rgba(120, 53, 15, 0.50)',
      dangerInk: '#FECACA',
      dangerBg: 'rgba(127, 29, 29, 0.48)',
      chipBg: 'rgba(255, 255, 255, 0.12)',
      chipBorder: 'rgba(255, 255, 255, 0.22)',
      tabBarBg: 'rgba(16, 18, 44, 0.42)',
      tabBarBorder: 'rgba(255, 255, 255, 0.18)',
    };
  }
  if (theme.isLight) {
    return {
      isLight: true,
      isGlass: false,
      primary: '#1E1633',
      secondary: '#433860',
      muted: '#5F547C',
      btnInk: '#FFFFFF',
      surface: theme.surface,
      surfaceAlt: theme.surfaceAlt,
      border: theme.border,
      subtleBg: 'rgba(30, 22, 51, 0.06)',
      subtleBorder: 'rgba(30, 22, 51, 0.12)',
      modalBg: theme.id === 'sky_opal' ? '#F6FAFF' : '#FFFDF8',
      backdrop: 'rgba(30, 22, 51, 0.42)',
      cautionBg: 'rgba(245, 158, 11, 0.16)',
      cautionInk: '#78350F',
      positiveInk: '#065F46',
      positiveBg: 'rgba(16, 185, 129, 0.16)',
      warningInk: '#78350F',
      warningBg: 'rgba(245, 158, 11, 0.18)',
      dangerInk: '#991B1B',
      dangerBg: 'rgba(239, 68, 68, 0.14)',
      chipBg: 'rgba(255, 255, 255, 0.85)',
      chipBorder: theme.border,
      tabBarBg: 'rgba(255, 255, 255, 0.92)',
      tabBarBorder: theme.border,
    };
  }
  const darkNeutrals: Partial<Record<CosmicThemeId, { secondary: string; muted: string }>> = {
    aurora_borealis: { secondary: '#C9E7E5', muted: '#A3CBCB' },
    solar_supernova: { secondary: '#ECD2DC', muted: '#C9A8B6' },
    midnight_gold: { secondary: '#CFD6EE', muted: '#A8B3D8' },
  };
  const matched = darkNeutrals[theme.id];
  const isAurora = theme.id === 'aurora_borealis';
  return {
    isLight: false,
    isGlass: false,
    primary: COLORS.textPrimary,
    secondary: matched?.secondary ?? COLORS.textSecondary,
    muted: matched?.muted ?? COLORS.textMuted,
    btnInk: theme.bg,
    surface: theme.surface,
    surfaceAlt: theme.surfaceAlt,
    border: theme.border,
    subtleBg: 'rgba(255, 255, 255, 0.05)',
    subtleBorder: 'rgba(255, 255, 255, 0.12)',
    modalBg: '#0F1028',
    backdrop: 'rgba(4, 3, 14, 0.72)',
    cautionBg: 'rgba(251, 191, 36, 0.18)',
    cautionInk: '#FDE68A',
    positiveInk: isAurora ? '#D1FAE5' : '#A7F3D0',
    positiveBg: isAurora ? 'rgba(6, 78, 59, 0.56)' : 'rgba(16, 185, 129, 0.20)',
    warningInk: '#FDE68A',
    warningBg: 'rgba(120, 53, 15, 0.44)',
    dangerInk: '#FECACA',
    dangerBg: 'rgba(127, 29, 29, 0.42)',
    chipBg: COLORS.surface,
    chipBorder: COLORS.border,
    tabBarBg: COLORS.surface,
    tabBarBorder: COLORS.border,
  };
}
