// The diet and allergen icons nutrition.umd.edu puts next to items, keyed by
// the word in the icon's filename (LegendImages/icons_2016_dairy.gif -> dairy).
// "diet" tags say what an item is; "allergen" tags say what it contains.
export const TAGS = {
  vegetarian: { label: 'Vegetarian', short: 'VG', kind: 'diet' },
  vegan: { label: 'Vegan', short: 'V', kind: 'diet' },
  halal: { label: 'Halal friendly', short: 'H', kind: 'diet' },
  local: { label: 'Locally grown', short: 'L', kind: 'diet' },
  dairy: { label: 'Dairy', kind: 'allergen' },
  egg: { label: 'Egg', kind: 'allergen' },
  gluten: { label: 'Gluten', kind: 'allergen' },
  nuts: { label: 'Nuts', kind: 'allergen' },
  soy: { label: 'Soy', kind: 'allergen' },
  fish: { label: 'Fish', kind: 'allergen' },
  shellfish: { label: 'Shellfish', kind: 'allergen' },
  sesame: { label: 'Sesame', kind: 'allergen' },
  pork: { label: 'Pork', kind: 'allergen' },
  alcohol: { label: 'Alcohol', kind: 'allergen' },
  coconut: { label: 'Coconut', kind: 'allergen' },
  pea_protein: { label: 'Pea protein', kind: 'allergen' },
}

const ALIASES = { halalfriendly: 'halal' }

/**
 * Turns an icon's src and alt into a tag key. An icon we don't know yet still
 * gets a key (from its filename or alt text) so new icons never break parsing.
 */
export function tagKeyFromIcon(src = '', alt = '') {
  const m = /icons_\d+_([a-z0-9_]+)\.(?:gif|png|jpe?g|svg)/i.exec(src)
  let key = m ? m[1].toLowerCase() : alt.toLowerCase().replace(/^contains\s+/, '').trim().replace(/\s+/g, '_')
  key = ALIASES[key] ?? key
  return key || null
}

export function tagInfo(key) {
  if (TAGS[key]) return TAGS[key]
  const label = key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
  return { label, kind: 'allergen' }
}

export const DIET_FILTERS = ['vegetarian', 'vegan', 'halal']
export const ALLERGEN_FILTERS = ['dairy', 'egg', 'gluten', 'nuts', 'soy', 'fish', 'shellfish', 'sesame', 'pork']
