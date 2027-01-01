import React from 'react';
import Svg, { Path } from 'react-native-svg';

/** Compact leaf mark for the brand header — the same leaf as the app icon. */
export function LeafMark({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Path
        d="M8 20C8 12 16 5 26 7C27 16 20 26 10 26C8.5 26 8 23 8 20Z"
        fill="#9CCB5E"
      />
      <Path d="M6.5 27.5C11 20.5 16 15 22 11" stroke="#F3F5F0" strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  );
}
