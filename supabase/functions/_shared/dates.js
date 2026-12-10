// Dining runs on campus time, so "today" is today in College Park.
export const TIME_ZONE = 'America/New_York'

const partsFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
})

/** The date and time in College Park as numbers. */
export function campusNow(now = new Date()) {
  const p = Object.fromEntries(partsFmt.formatToParts(now).map((x) => [x.type, x.value]))
  return { year: +p.year, month: +p.month, day: +p.day, hour: +p.hour, minute: +p.minute }
}

const pad = (n) => String(n).padStart(2, '0')

/** ISO date (YYYY-MM-DD) in College Park, offset by whole days. */
export function campusIsoDate(offsetDays = 0, now = new Date()) {
  const { year, month, day } = campusNow(now)
  const d = new Date(Date.UTC(year, month - 1, day + offsetDays))
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** Today plus the next six days, the range nutrition.umd.edu offers. */
export function upcomingDates(count = 7, now = new Date()) {
  return Array.from({ length: count }, (_, i) => campusIsoDate(i, now))
}

/** 2026-12-09 -> 12/9/2026, the dtdate format nutrition.umd.edu expects. */
export function toUmdDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return `${m}/${d}/${y}`
}

const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' })

/** Chip label: Today, Tomorrow, then "Fri 11". */
export function dayLabel(iso, now = new Date()) {
  if (iso === campusIsoDate(0, now)) return 'Today'
  if (iso === campusIsoDate(1, now)) return 'Tomorrow'
  const [y, m, d] = iso.split('-').map(Number)
  return `${weekday.format(new Date(Date.UTC(y, m - 1, d)))} ${d}`
}
