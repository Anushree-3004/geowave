export const colors = {
  // Primary — single restrained blue accent
  primary: '#1A73E8',
  primaryDark: '#1557B0',
  primaryLight: '#E8F0FE',
  primaryText: '#1557B0',

  // Accent — same blue family, no purple
  accent: '#1A73E8',
  accentLight: '#E8F0FE',

  // Status — muted, practical tones
  success: '#34A853',
  successLight: '#E6F4EA',
  warning: '#EA8600',
  warningLight: '#FEF7E0',
  error: '#D93025',
  errorLight: '#FCE8E6',
  info: '#1A73E8',
  infoLight: '#E8F0FE',

  // Neutrals
  background: '#F5F5F5',
  surface: '#FFFFFF',
  surfaceSecondary: '#F0F0F0',
  border: '#E0E0E0',
  borderLight: '#F0F0F0',
  divider: '#E0E0E0',

  // Text
  textPrimary: '#202124',
  textSecondary: '#5F6368',
  textTertiary: '#9AA0A6',
  textInverse: '#FFFFFF',
  textLink: '#1A73E8',

  // Attendance status — muted
  tracking: '#EA8600',
  trackingBg: '#FEF7E0',
  present: '#34A853',
  presentBg: '#E6F4EA',
  partial: '#EA8600',
  partialBg: '#FEF7E0',
  ignored: '#9AA0A6',
  ignoredBg: '#F0F0F0',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const typography = {
  h1: {fontSize: 24, fontWeight: '600' as const, color: colors.textPrimary, letterSpacing: -0.3},
  h2: {fontSize: 20, fontWeight: '600' as const, color: colors.textPrimary},
  h3: {fontSize: 16, fontWeight: '600' as const, color: colors.textPrimary},
  body: {fontSize: 14, fontWeight: '400' as const, color: colors.textSecondary},
  bodyBold: {fontSize: 14, fontWeight: '600' as const, color: colors.textPrimary},
  caption: {fontSize: 12, fontWeight: '400' as const, color: colors.textTertiary},
  captionBold: {fontSize: 12, fontWeight: '600' as const, color: colors.textSecondary},
  label: {fontSize: 11, fontWeight: '600' as const, color: colors.textTertiary, letterSpacing: 0.5, textTransform: 'uppercase' as const},
  stat: {fontSize: 22, fontWeight: '700' as const, color: colors.textPrimary},
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
};
