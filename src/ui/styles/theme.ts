export const Colors = {
  background: {
    main: '#F4F4F4',        // light gray background
    card: '#FFFFFF',        // clean white card
    darkCard: '#000000',    // solid black card for highlights
  },
  text: {
    primary: '#000000',     // dominant bold black
    secondary: '#707070',   // medium gray for UTC, dates, subtitles
    muted: '#B0B0B0',       // light gray secondary indicators
    inverse: '#FFFFFF',     // white text inside black components
  },
  accent: {
    solid: '#000000',       // monochromatic main action button
    inverse: '#FFFFFF',
  },
  border: {
    light: '#EBEBEB',
  },
  // Functional colors used only inside the map
  zones: {
    safe: '#27AE60',        // Green (safe)
    caution: '#F1C40F',     // Yellow (caution)
    danger: '#E74C3C',      // Red (danger)
    tourist: '#2980B9',      // Blue (tourist)
    sponsored: '#D4AF37',    // Gold (sponsored place)
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

export const BorderRadius = {
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  full: 9999,
};

export const Typography = {
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 28,
    xxl: 48,
    giant: 72,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    bold: '700' as const,
    black: '900' as const,
  },
};

export const Shadows = {
  // Minimal shadow to prevent heavy look, using spacing and borders instead
  clean: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
};
export default { Colors, Spacing, BorderRadius, Typography, Shadows };
