// ANON design system tokens — single source of truth.
// Never write a raw hex value or a raw spacing number inside a StyleSheet;
// import from here instead.

export const colors = {
  // Surfaces
  white: '#ffffff', // screen bg, card bg, modal bg — the canvas
  cultured: '#ededed', // section fills, chip bg, icon boxes, subtle surfaces
  border: '#e8e8e8', // card borders, input borders, dividers

  // Text hierarchy
  eerieBlack: '#212121', // headings, primary text, icon tint
  onyx: '#454545', // dark text variant
  davysGray: '#545454', // body text, form labels
  sonicSilver: '#787878', // muted text, secondary labels, inactive tab tint
  spanishGray: '#999999', // placeholder, disabled, struck-through values

  // Accent and status
  salmonPink: '#ff9aad', // ★ THE ACCENT — CTA fill, active tab tint,
  //   links, key value text, highlights
  bittersweet: '#ff6666', // alerts, errors, warning indicators
  oceanGreen: '#3cb878', // success, confirmation
  sandyBrown: '#f4a261', // warm secondary, use sparingly
} as const;

export const fontFamily = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;

export const fontSize = {
  xs: 11, // smallest — tab labels, badge text, tiny annotations
  sm: 13, // secondary labels, body in compact contexts
  md: 15, // input text, button text, standard body
  lg: 18, // section titles, emphasized content
  xl: 22, // screen / page headings
  xxl: 26, // display, hero moments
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
