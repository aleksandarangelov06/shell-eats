import { campusNow } from './dates.js'

/**
 * Which meal tab to open first. Times are rough cutoffs, not posted hours:
 * before 10:30 the first meal of the day, before 4 pm lunch or brunch,
 * then dinner. Falls back to the closest meal the day actually has.
 */
export function defaultMealIndex(mealNames, now = new Date()) {
  if (!mealNames.length) return 0
  const { hour, minute } = campusNow(now)
  const mins = hour * 60 + minute
  const find = (re) => mealNames.findIndex((n) => re.test(n))

  if (mins < 10 * 60 + 30) return 0
  if (mins < 16 * 60) {
    const i = find(/lunch|brunch/i)
    if (i >= 0) return i
    return Math.min(1, mealNames.length - 1)
  }
  const i = find(/dinner/i)
  return i >= 0 ? i : mealNames.length - 1
}
