import React from 'react';
import Svg, { Path } from 'react-native-svg';

/** Compact leaf mark for the brand header — matches the badge ink/green language. */
export function LeafMark({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Path
        d="M8 20C8 12 16 5 26 7C27 16 20 26 10 26C8.5 26 8 23 8 20Z"
        fill="#1F7A4D"
        stroke="#292A23"
        strokeWidth="1.4"
      />
      <Path
        d="M12 21C15 17 20 12 26 7"
        stroke="#EDF2DA"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </Svg>
  );
}
