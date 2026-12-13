import React from 'react';
import CropBadge from './CropBadge';
import { resolveBadgeSlug } from './badgeSlug';
import { BADGE_XML } from './badgeXml';

export { LeafMark } from './LeafMark';
export { default as CropBadge } from './CropBadge';
export { resolveBadgeSlug } from './badgeSlug';

interface IconProps {
  size?: number;
}

/** Keeps older call sites working: returns a badge component for the crop name. */
export function getCropIconComponent(name: string): { component: React.FC<IconProps>; bg: string } {
  const slug = resolveBadgeSlug(name);
  const Badge: React.FC<IconProps> = ({ size = 40 }) => <CropBadge name={name} size={size} />;
  // Tile color is painted inside the SVG; keep a soft cream fallback for wrappers.
  const bg = BADGE_XML[slug]?.includes('fill="#EDF2DA"') ? 'transparent' : '#EDF2DA';
  return { component: Badge, bg };
}
