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

export type CosmicThemeId =
  | 'nebula_aurora'
  | 'aurora_borealis'
  | 'solar_supernova'
  | 'midnight_gold'
  | 'ivory_dawn'
  | 'sky_opal';

export interface CosmicTheme {
  id: CosmicThemeId;
  name: string;
  tagline: string;
  isFree?: boolean;
  isLight?: boolean;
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
    accent: '#B45309',
    accentSoft: 'rgba(217, 119, 6, 0.14)',
    accentBorder: 'rgba(180, 83, 9, 0.38)',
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
};

export const COSMIC_THEME_LIST: CosmicTheme[] = [
  COSMIC_THEMES.nebula_aurora,
  COSMIC_THEMES.aurora_borealis,
  COSMIC_THEMES.solar_supernova,
  COSMIC_THEMES.midnight_gold,
  COSMIC_THEMES.ivory_dawn,
  COSMIC_THEMES.sky_opal,
];

export function getThemeInk(theme: CosmicTheme) {
  if (theme.isLight) {
    return {
      isLight: true,
      primary: '#1E1633',
      secondary: '#433860',
      muted: '#655A82',
      btnInk: '#FFFFFF',
      chipBg: 'rgba(255, 255, 255, 0.78)',
      chipBorder: theme.border,
      tabBarBg: 'rgba(255, 255, 255, 0.88)',
      tabBarBorder: theme.border,
    };
  }
  return {
    isLight: false,
    primary: COLORS.textPrimary,
    secondary: COLORS.textSecondary,
    muted: COLORS.textMuted,
    btnInk: theme.bg,
    chipBg: COLORS.surface,
    chipBorder: COLORS.border,
    tabBarBg: COLORS.surface,
    tabBarBorder: COLORS.border,
  };
}
