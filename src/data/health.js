// A rough healthiness grade, A (best) to E, from one item's nutrition label.
//
// Nutrients are compared per 100 calories, so a small serving of butter
// doesn't look healthy just because the serving is small. Saturated fat,
// sodium and sugar count against an item, and so does a very large serving;
// fiber and protein count for it. Sugar counts less in high-fiber foods,
// so whole fruit isn't graded like candy. It's a guide, not dietary advice.

const band = (value, cuts) => cuts.filter((c) => value > c).length

export function healthGrade(label) {
  if (!label || label.calories == null) return null
  const cal = label.calories
  if (cal < 10) return { grade: null, score: null, reasons: ['Too few calories to grade'] }

  const per100 = (v) => ((v ?? 0) * 100) / cal
  const sat = per100(label.satFat)
  const sodium = per100(label.sodium)
  const sugar = per100(label.sugars)
  const fiber = per100(label.fiber)
  const protein = per100(label.protein)

  const satPts = band(sat, [1, 2, 3, 4.5])
  const sodiumPts = band(sodium, [150, 300, 500, 800])
  let sugarPts = band(sugar, [3, 6, 10, 15])
  if (fiber >= 2.5) sugarPts = Math.min(sugarPts, 1)
  const sizePts = band(cal, [500, 700])
  const fiberPts = band(fiber, [1.2, 2.5, 4])
  const proteinPts = band(protein, [3, 5, 8])

  const score = fiberPts + proteinPts - satPts - sodiumPts - sugarPts - sizePts
  const grade = score >= 2 ? 'A' : score >= 1 ? 'B' : score >= -1 ? 'C' : score >= -3 ? 'D' : 'E'

  const reasons = []
  if (proteinPts >= 2) reasons.push('Good source of protein')
  if (fiberPts >= 2) reasons.push('Good source of fiber')
  if (satPts >= 2) reasons.push('High in saturated fat')
  if (sodiumPts >= 2) reasons.push('High in sodium')
  if (sugarPts >= 2) reasons.push('High in sugar')
  if (sizePts >= 1) reasons.push(`Large serving (${Math.round(cal)} calories)`)
  if (!reasons.length) reasons.push(score >= 0 ? 'Nothing stands out, good or bad' : 'Low in protein and fiber')

  return { grade, score, reasons }
}

export const GRADE_TEXT = {
  A: 'Great choice',
  B: 'Good choice',
  C: 'Okay in moderation',
  D: 'Treat',
  E: 'Occasional treat',
}
