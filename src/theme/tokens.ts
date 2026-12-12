// ANON design system tokens — single source of truth.
// Never write a raw hex value or a raw spacing number inside a StyleSheet;
// import from here instead.

export const colors = {
  // Warm market-day surfaces. High contrast for reading outdoors.
  white: '#FFF8EE',
  cultured: '#F3E6D0',
  border: '#E2D3BC',

  eerieBlack: '#1C140C',
  onyx: '#3D3428',
  davysGray: '#3D3428',
  sonicSilver: '#5C5346',
  spanishGray: '#5C5346',

  // Leaf green is the main action color. salmonPink and oceanGreen keep the same
  // value so existing styles stay valid.
  salmonPink: '#1F7A4D',
  leafGreen: '#1F7A4D',
  primary: '#1F7A4D',
  positive: '#1F7A4D',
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
  sm: 5, // inputs, small controls, button corners
  md: 10, // cards, chips, modals
  lg: 14, // large surfaces, bottom sheets
} as const;
