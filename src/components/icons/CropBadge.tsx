import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { BADGE_XML } from './badgeXml';
import { resolveBadgeSlug } from './badgeSlug';

export { resolveBadgeSlug } from './badgeSlug';

type Props = {
  name: string;
  size?: number;
  /** When true the badge is decorative; the product name is announced elsewhere. */
  decorative?: boolean;
};

/** Official Lanka Price market badge (48×48 artwork). */
export default function CropBadge({ name, size = 40, decorative = true }: Props) {
  const slug = useMemo(() => resolveBadgeSlug(name), [name]);
  const xml = BADGE_XML[slug] ?? BADGE_XML['other-products'];
  return (
    <View
      style={[styles.box, { width: size, height: size, borderRadius: (13 * size) / 48 }]}
      accessible={!decorative}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'yes'}
    >
      <SvgXml xml={xml} width={size} height={size} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: 'hidden',
    flexGrow: 0,
    flexShrink: 0,
  },
});
