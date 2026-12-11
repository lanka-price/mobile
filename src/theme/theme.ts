import { Platform, ViewStyle } from 'react-native';
import { colors, fontSize, fontFamily, spacing, radii } from './tokens';

export const theme = {
  colors,
  fontSize,
  fontFamily,
  spacing,
  radii,

  /** Elevated surface shadow — applies to every card consistently. */
  shadows: {
    card: Platform.select<ViewStyle>({
      ios: {
        shadowColor: colors.eerieBlack,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      android: { elevation: 2 },
      default: {},
    }),
  },
} as const;
