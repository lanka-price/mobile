/**
 * One product printed under two names by CBSL, the HARTI bulletin and the HARTI dashboard: [other name]: name shown.
 * Only spellings of one product. Varieties and grades (Samba 1, Red Onions Sinnan, dried fish) stay apart.
 * CBSL's plain "Potato", "Big Onion", "Dried Chilli" and "Egg" are its imported and white-egg quotes.
 */
export const SAME_CROP: Record<string, string> = {
  'Ash Plantains': 'Ash Plantain', Brinjals: 'Brinjal', 'Green Beans': 'Beans', 'Green Chillies': 'Green Chilli',
  'Knol-Khol': 'Knolkhol', Raddish: 'Radish', Drumstic: 'Drumstick', Tomatoes: 'Tomato', Ambul: 'Banana (Embul)',
  'Big Onions Imported': 'Big Onion', 'Potatoes Imported': 'Potato', 'Red Onion Imported': 'Imported Red Onion',
  'Dried Chillies Imported': 'Dried Chilli', 'Eggs White': 'Egg',
  'Raw (Red)': 'Kekulu Red Rice', 'Raw (White)': 'Kekulu White Rice',
  'Balaya(Fresh Fish)': 'Balaya Fish', 'Hurulla(Fresh Fish)': 'Hurulla Fish', 'Kelawalla(Fresh Fish)': 'Kelawalla Fish',
  'Paraw(Fresh Fish)': 'Paraw Fish', 'Salaya(Fresh Fish)': 'Salaya Fish', 'Talapath(Fresh Fish)': 'Thalapath',
  'Katta (Imported Dried Fish)': 'Katta (Imp)', 'Sprats (Imported)': 'Dried Sprats',
};

/** Crops to show, and for each database id the id of the crop it is shown as. */
export function mergeSameCrops<T extends { id: number; name: string }>(rows: T[]): { crops: T[]; shownAs: Map<number, number> } {
  const byName = new Map(rows.map((row) => [row.name, row.id]));
  const shownAs = new Map(rows.map((row) => [row.id, byName.get(SAME_CROP[row.name]) ?? row.id]));
  return { crops: rows.filter((row) => shownAs.get(row.id) === row.id), shownAs };
}
