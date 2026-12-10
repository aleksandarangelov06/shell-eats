// Parses a nutrition label page (nutrition.umd.edu/label.aspx?RecNumAndPort=..)
// from its text, which is steadier than its table layout. Every number is per
// serving. Missing values come back as null; a label with no calories at all
// (UMD hides nutrition outside the school year) gives null.

const num = (text, re) => {
  const m = re.exec(text)
  return m ? Number(m[1]) : null
}

export function parseLabel(html, DOMParserImpl = globalThis.DOMParser) {
  const doc = new DOMParserImpl().parseFromString(html, 'text/html')
  const text = (doc.body?.textContent ?? '').replace(/\s+/g, ' ')

  const calories = num(text, /Calories per serving\s*([\d.]+)/i)
  if (calories == null) return null

  const between = (start, end) => {
    const m = new RegExp(`${start}\\s*(.*?)\\s*${end}`, 'i').exec(text)
    return m ? m[1].trim() : null
  }

  return {
    serving: between('Serving size', 'Calories per serving'),
    calories,
    fat: num(text, /Total Fat\s*([\d.]+)\s*g/i),
    satFat: num(text, /Saturated Fat\s*([\d.]+)\s*g/i),
    transFat: num(text, /Trans Fat\s*([\d.]+)\s*g/i),
    cholesterol: num(text, /Cholesterol\s*([\d.]+)\s*mg/i),
    sodium: num(text, /Sodium\s*([\d.]+)\s*mg/i),
    carbs: num(text, /Total Carbohydrate\.?\s*([\d.]+)\s*g/i),
    fiber: num(text, /Dietary Fiber\s*([\d.]+)\s*g/i),
    sugars: num(text, /Total Sugars\s*([\d.]+)\s*g/i),
    addedSugars: num(text, /Includes\s*([\d.]+)\s*g\s*Added Sugars/i),
    protein: num(text, /Protein\s*([\d.]+)\s*g/i),
    allergens: between('ALLERGENS:', '(?:The nutrient composition|$)'),
    ingredients: between('INGREDIENTS:', '(?:ALLERGENS:|The nutrient composition|$)'),
  }
}

/** The label without the long text, for the long-lived cache. */
export const compactLabel = (label) => label && { ...label, ingredients: undefined }
