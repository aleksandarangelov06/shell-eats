import { campusIsoDate, campusNow } from './dates.js'

// Dining hall hours. dining.umd.edu/hours/dining-halls draws its table from
// this public Google Sheet, and Google lets any site read it, so no relay is
// needed. Rows are "Hall | Meal", columns are dates (M/D/YYYY), and cells
// look like "7am-10:30am", "Closed" or "TBD".
export const HOURS_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1vdWskGO2-aJfKLSW8-3zMaj_nx4SBJHF3OvMEy4-ZNo/gviz/tq?gid=479022338'
export const HOURS_PAGE_URL = 'https://dining.umd.edu/hours/dining-halls'

const MEALS = ['breakfast', 'lunch', 'dinner']
export const MEAL_LABEL = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner' }

const umdToIso = (s) => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s).trim())
  return m ? `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : null
}

/**
 * The sheet's gviz response -> { [hallName]: { [isoDate]: { breakfast, lunch, dinner } } },
 * keeping the cell text as is.
 */
export function parseHoursSheet(text) {
  const json = JSON.parse(text.slice(text.indexOf('(') + 1, text.lastIndexOf(')')))
  const rows = json.table.rows.map((r) => (r.c ?? []).map((c) => (c ? String(c.v ?? '') : '')))
  const header = rows.find((r) => r.slice(1).some(umdToIso)) ?? []
  const dates = header.map(umdToIso)
  const out = {}
  for (const row of rows) {
    const [hall, meal] = (row[0] ?? '').split('|').map((x) => x.trim())
    const key = meal?.toLowerCase()
    if (!hall || !MEALS.includes(key)) continue
    out[hall] ??= {}
    row.forEach((cell, i) => {
      if (i === 0 || !dates[i]) return
      out[hall][dates[i]] ??= {}
      out[hall][dates[i]][key] = cell.trim()
    })
  }
  return out
}

const toMinutes = (t) => {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i.exec(t.trim())
  if (!m) return null
  let h = Number(m[1]) % 12
  if (m[3].toLowerCase() === 'pm') h += 12
  return h * 60 + Number(m[2] ?? 0)
}

/**
 * "7am-10:30am" -> [{ start: 420, end: 630 }]. Several ranges may be joined
 * by commas or "&". "Closed" or blank -> []. Anything unreadable (like "TBD")
 * -> null, meaning unknown.
 */
export function parseRanges(cell) {
  const s = (cell ?? '').trim()
  if (!s || /^closed$/i.test(s)) return []
  const ranges = []
  for (const part of s.split(/\s*(?:,|&|\band\b)\s*/i)) {
    const [a, b] = part.split(/\s*[-–]\s*/)
    const start = a && toMinutes(a)
    let end = b && toMinutes(b)
    if (start == null || end == null) return null
    if (end <= start) end += 24 * 60
    ranges.push({ start, end })
  }
  return ranges
}

export function formatTime(mins) {
  const m = ((mins % 1440) + 1440) % 1440
  const h = Math.floor(m / 60)
  const mm = m % 60
  const suffix = h < 12 ? 'am' : 'pm'
  const h12 = h % 12 || 12
  return mm ? `${h12}:${String(mm).padStart(2, '0')}${suffix}` : `${h12}${suffix}`
}

/** One day's meals for a hall: [{ meal, label, text, ranges }] in serving order. */
export function dayHours(hours, hallName, iso) {
  const day = hours?.[hallName]?.[iso]
  if (!day) return null
  return MEALS.map((meal) => ({ meal, label: MEAL_LABEL[meal], text: day[meal] ?? '', ranges: parseRanges(day[meal]) }))
}

/** Hours text for a menu tab name ("Brunch" spans breakfast and lunch). */
export function hoursForMealName(day, mealName) {
  if (!day) return null
  const n = mealName.toLowerCase()
  const pick = (k) => day.find((d) => d.meal === k)
  let parts
  if (n.includes('brunch')) parts = [pick('breakfast'), pick('lunch')]
  else if (n.includes('breakfast')) parts = [pick('breakfast')]
  else if (n.includes('lunch')) parts = [pick('lunch')]
  else if (n.includes('dinner')) parts = [pick('dinner')]
  else return null
  if (parts.some((p) => !p || p.ranges == null)) return null
  const ranges = parts.flatMap((p) => p.ranges).sort((a, b) => a.start - b.start)
  if (!ranges.length) return 'Closed'
  // Join back-to-back ranges: brunch 10am-10:30am + 10:30am-4pm -> 10am-4pm.
  const merged = []
  for (const r of ranges) {
    const last = merged[merged.length - 1]
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end)
    else merged.push({ ...r })
  }
  return merged.map((r) => `${formatTime(r.start)} to ${formatTime(r.end)}`).join(', ')
}

const flat = (day) =>
  day
    .filter((d) => d.ranges)
    .flatMap((d) => d.ranges.map((r) => ({ ...r, label: d.label })))
    .sort((a, b) => a.start - b.start)

/**
 * Where a hall stands, for the indicator above the menu.
 * kind: 'open' | 'closing' | 'closed' | 'unknown'.
 * For today it's based on the current time; for another day, on the whole day.
 */
export function hallStatus(hours, hallName, iso, now = new Date()) {
  const day = dayHours(hours, hallName, iso)
  if (!day) return { kind: 'unknown', text: 'Hours aren’t posted for this day' }
  const unknown = day.some((d) => d.ranges == null)
  const ranges = flat(day)

  if (iso !== campusIsoDate(0, now)) {
    if (!ranges.length) {
      return unknown
        ? { kind: 'unknown', text: 'Hours for this day are still to be announced' }
        : { kind: 'closed', text: 'Might be closed all day' }
    }
    const first = ranges[0]
    const last = ranges.reduce((a, r) => (r.end > a.end ? r : a))
    return { kind: 'open', text: `Open ${formatTime(first.start)} to ${formatTime(last.end)}`, quiet: true }
  }

  const { hour, minute } = campusNow(now)
  const t = hour * 60 + minute
  const current = ranges.find((r) => r.start <= t && t < r.end)
  if (current) {
    // Meals that run back to back (lunch until 4, dinner from 4) keep it open.
    let end = current.end
    for (const r of ranges) if (r.start <= end && r.end > end) end = r.end
    if (end - t <= 30) return { kind: 'closing', text: `Might close soon, at ${formatTime(end)}` }
    return { kind: 'open', text: `Open now · ${current.label} until ${formatTime(current.end)}` }
  }
  const upcoming = ranges.find((r) => r.start > t)
  if (upcoming) return { kind: 'closed', text: `Might be closed now · ${upcoming.label} starts at ${formatTime(upcoming.start)}` }
  if (unknown) return { kind: 'unknown', text: 'Some of today’s hours are still to be announced' }
  return { kind: 'closed', text: ranges.length ? 'Might be closed for the rest of today' : 'Might be closed all day' }
}

// Fetching, cached for three hours (memory and localStorage).
const STORE_KEY = 'shelleats.hours.v1'
const FRESH_MS = 3 * 3600 * 1000
let memory = null
let inflight = null

export function peekHours() {
  if (memory) return memory
  try {
    memory = JSON.parse(localStorage.getItem(STORE_KEY))
  } catch {
    memory = null
  }
  return memory
}

/** Resolves to { hours, fetchedAt }, or the last copy if the sheet can't be reached. */
export async function getHours() {
  const cached = peekHours()
  if (cached && Date.now() - cached.fetchedAt < FRESH_MS) return cached
  inflight ??= (async () => {
    const res = await fetch(HOURS_SHEET_URL)
    if (!res.ok) throw new Error(`Hours sheet answered ${res.status}`)
    const all = parseHoursSheet(await res.text())
    // Keep only from a few days ago to two weeks ahead.
    const from = campusIsoDate(-2)
    const to = campusIsoDate(14)
    const hours = {}
    for (const [hall, days] of Object.entries(all)) {
      hours[hall] = Object.fromEntries(Object.entries(days).filter(([d]) => d >= from && d <= to))
    }
    return { hours, fetchedAt: Date.now() }
  })().finally(() => {
    inflight = null
  })
  try {
    memory = await inflight
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(memory))
    } catch {
      // Storage full or blocked: memory copy still works.
    }
    return memory
  } catch (err) {
    if (cached) return cached
    throw err
  }
}
