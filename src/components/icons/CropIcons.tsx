import React from 'react';
import Svg, { Path, Circle, G, Rect } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

export function TomatoIcon({ size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Tomato body */}
      <Circle cx="16" cy="18" r="11" fill="#EF4444" />
      {/* Highlight */}
      <Circle cx="13" cy="14" r="3" fill="#FCA5A5" opacity={0.6} />
      {/* Stem & Leaves */}
      <Path
        d="M16 8C16 8 14 5 11 6C13 8 15 10 16 10C17 10 19 8 21 6C18 5 16 8 16 8Z"
        fill="#22C55E"
      />
      <Path
        d="M16 8V4"
        stroke="#15803D"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function BeanIcon({ size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Bean pod */}
      <Path
        d="M6 24C10 26 22 28 26 12C28 4 20 6 20 6C16 14 8 18 6 24Z"
        fill="#22C55E"
      />
      <Circle cx="12" cy="19" r="2" fill="#15803D" opacity={0.5} />
      <Circle cx="17" cy="15" r="2" fill="#15803D" opacity={0.5} />
      <Circle cx="21" cy="10" r="2" fill="#15803D" opacity={0.5} />
    </Svg>
  );
}

export function CarrotIcon({ size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Carrot body */}
      <Path
        d="M10 12L20 28C21 29 23 28 23 26L21 11C21 11 16 9 10 12Z"
        fill="#F97316"
      />
      {/* Texture lines */}
      <Path d="M14 15L17 16" stroke="#EA580C" strokeWidth="1.5" strokeLinecap="round" />
      <Path d="M16 20L19 21" stroke="#EA580C" strokeWidth="1.5" strokeLinecap="round" />
      {/* Leaves */}
      <Path
        d="M10 12C10 12 7 6 4 6C7 9 9 11 10 12Z"
        fill="#16A34A"
      />
      <Path
        d="M12 10C12 10 12 4 10 3C11 6 11 9 12 10Z"
        fill="#22C55E"
      />
      <Path
        d="M13 11C13 11 18 7 19 5C17 8 15 10 13 11Z"
        fill="#15803D"
      />
    </Svg>
  );
}

export function CabbageIcon({ size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Outer leaves */}
      <Circle cx="16" cy="17" r="11" fill="#10B981" />
      {/* Leaf layers */}
      <Path
        d="M8 12C12 16 20 16 24 12C20 22 12 22 8 12Z"
        fill="#34D399"
      />
      <Path
        d="M10 17C14 19 18 19 22 17C19 23 13 23 10 17Z"
        fill="#6EE7B7"
      />
      <Circle cx="16" cy="16" r="4" fill="#A7F3D0" />
    </Svg>
  );
}

export function BrinjalIcon({ size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Eggplant body */}
      <Path
        d="M14 10C10 14 8 20 12 26C16 30 24 28 25 22C26 16 20 10 14 10Z"
        fill="#8B5CF6"
      />
      {/* Highlight */}
      <Path
        d="M14 14C12 17 11 20 13 23"
        stroke="#C4B5FD"
        strokeWidth="2"
        strokeLinecap="round"
        opacity={0.6}
      />
      {/* Calyx / Stem */}
      <Path
        d="M14 10C14 10 13 6 16 4C16 6 17 9 17 9C17 9 20 8 21 9C19 10 17 11 17 11"
        fill="#15803D"
      />
    </Svg>
  );
}

export function ChilliIcon({ size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Chilli body */}
      <Path
        d="M22 6C18 8 10 14 8 22C7 26 10 27 11 25C13 21 19 13 24 9L22 6Z"
        fill="#DC2626"
      />
      {/* Stem */}
      <Path
        d="M24 9L27 5C26 4 23 5 22 6L24 9Z"
        fill="#16A34A"
      />
    </Svg>
  );
}

export function OnionIcon({ size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Onion bulb */}
      <Path
        d="M16 6C10 10 7 16 8 22C9 27 23 27 24 22C25 16 22 10 16 6Z"
        fill="#D97706"
      />
      {/* Layers */}
      <Path
        d="M16 9C13 13 11 17 12 21"
        stroke="#F59E0B"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <Path
        d="M16 9C19 13 21 17 20 21"
        stroke="#F59E0B"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Root/Stem top */}
      <Path d="M16 6V3" stroke="#65A30D" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

export function PotatoIcon({ size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Potato oval shape */}
      <Path
        d="M8 16C7 11 12 7 18 8C24 9 26 14 25 19C24 24 18 26 12 24C8 22 9 19 8 16Z"
        fill="#B45309"
      />
      {/* Spots/Dots */}
      <Circle cx="12" cy="14" r="1.5" fill="#78350F" />
      <Circle cx="18" cy="13" r="1.5" fill="#78350F" />
      <Circle cx="21" cy="18" r="1.5" fill="#78350F" />
      <Circle cx="14" cy="20" r="1.5" fill="#78350F" />
    </Svg>
  );
}

export function LimeIcon({ size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Lime circle */}
      <Circle cx="16" cy="17" r="10" fill="#84CC16" />
      <Circle cx="14" cy="14" r="3" fill="#BEF264" opacity={0.6} />
      <Path d="M16 7C16 7 15 4 13 4C15 5 16 6 16 7Z" fill="#15803D" />
    </Svg>
  );
}

export function PumpkinIcon({ size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Pumpkin lobes */}
      <Circle cx="11" cy="18" r="7" fill="#F97316" />
      <Circle cx="21" cy="18" r="7" fill="#F97316" />
      <Circle cx="16" cy="18" r="8" fill="#EA580C" />
      {/* Stem */}
      <Path d="M16 10C16 10 17 6 19 5C18 7 17 9 16 10Z" fill="#15803D" />
    </Svg>
  );
}

export function GenericVegIcon({ size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Path
        d="M8 20C8 12 16 6 24 8C26 16 20 24 12 24C10 24 8 22 8 20Z"
        fill="#10B981"
      />
      <Path
        d="M12 20C14 16 18 12 24 8"
        stroke="#047857"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function getCropIconComponent(name: string): { component: React.FC<IconProps>; bg: string } {
  const lower = name.toLowerCase();
  if (lower.includes('tomato')) return { component: TomatoIcon, bg: '#FEE2E2' };
  if (lower.includes('bean')) return { component: BeanIcon, bg: '#DCFCE7' };
  if (lower.includes('carrot')) return { component: CarrotIcon, bg: '#FFEDD5' };
  if (lower.includes('cabbage')) return { component: CabbageIcon, bg: '#ECFDF5' };
  if (lower.includes('brinjal') || lower.includes('eggplant')) return { component: BrinjalIcon, bg: '#F3E8FF' };
  if (lower.includes('chilli') || lower.includes('capsicum')) return { component: ChilliIcon, bg: '#FFE4E6' };
  if (lower.includes('onion')) return { component: OnionIcon, bg: '#FEF3C7' };
  if (lower.includes('potato')) return { component: PotatoIcon, bg: '#FEF3C7' };
  if (lower.includes('lime')) return { component: LimeIcon, bg: '#ECFCCB' };
  if (lower.includes('pumpkin')) return { component: PumpkinIcon, bg: '#FFEDD5' };
  return { component: GenericVegIcon, bg: '#E0E7FF' };
}
