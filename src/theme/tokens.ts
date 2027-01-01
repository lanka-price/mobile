// ANON design system tokens — single source of truth.
// Never write a raw hex value or a raw spacing number inside a StyleSheet;
// import from here instead.

export const colors = {
  // Plain daylight surfaces: text must stay readable outdoors.
  white: '#F3F5F0',
  /** True white lists, cards and inputs. */
  paper: '#FFFFFF',
  cultured: '#E4EDE0',
  border: '#D5DACF',

  eerieBlack: '#292A23',
  onyx: '#3D3E34',
  davysGray: '#3D3E34',
  sonicSilver: '#5C5D52',
  spanishGray: '#5C5D52',

  // Forest green from the chart handoff. salmonPink / oceanGreen stay as aliases.
  salmonPink: '#1F7A4D',
  leafGreen: '#1F7A4D',
  primary: '#1F7A4D',
  positive: '#1F7A4D',
  forest: '#174A33',
  forestShade: '#174A33F0',
  /** Turmeric: only for the crop-help entry, so it stands out from prices. */
  turmeric: '#FCE9B8',
  badgeGreen: '#539058',
  badgeTile: '#EDF2DA',
  bittersweet: '#B42318',
  negative: '#B42318',
  oceanGreen: '#1F7A4D',
  sandyBrown: '#C47B17',
  warning: '#C47B17',
} as const;

export const fontFamily = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;

export const fontSize = {
  xs: 14,
  sm: 16,
  md: 18,
  lg: 22,
  xl: 26,
  xxl: 32,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16, // standard horizontal screen padding
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 8, // inputs, small controls, button corners
  md: 10, // cards, list controls
  lg: 12, // large surfaces, primary buttons
} as const;
