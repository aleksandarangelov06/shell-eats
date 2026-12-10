import { describe, expect, it } from 'vitest'
import { dayHours, formatTime, hallStatus, hoursForMealName, parseHoursSheet, parseRanges } from './hours.js'

// Same shape as the gviz response behind dining.umd.edu/hours/dining-halls.
const cell = (v) => ({ v })
const sheet = (rows) =>
  `/*O_o*/\ngoogle.visualization.Query.setResponse(${JSON.stringify({
    table: { cols: [], rows: rows.map((r) => ({ c: r.map(cell) })) },
  })});`

const TEXT = sheet([
  ['venue', '12/9/2026', '12/10/2026', '12/12/2026'],
  ['South Campus | Breakfast', '7am-10:30am', '7am-10:30am', '10am-10:30am'],
  ['South Campus | Lunch', '10:30am-4pm', '10:30am-4pm', '10:30am-4pm'],
  ['South Campus | Dinner', '4pm-9pm', 'TBD', '4pm-9pm'],
  ['251 North | Breakfast', 'Closed', 'Closed ', 'Closed'],
  ['251 North | Lunch', 'Closed', 'Closed', 'Closed'],
  ['251 North | Dinner', 'Closed', 'Closed', 'Closed'],
  ['', '', '', ''],
])
const hours = parseHoursSheet(TEXT)
// EST is UTC-5 in December.
const at = (h, m = 0, day = 9) => new Date(Date.UTC(2026, 11, day, h + 5, m))

describe('parseHoursSheet', () => {
  it('reads halls, dates and meals', () => {
    expect(hours['South Campus']['2026-12-09']).toEqual({ breakfast: '7am-10:30am', lunch: '10:30am-4pm', dinner: '4pm-9pm' })
    expect(hours['251 North']['2026-12-10'].breakfast).toBe('Closed')
  })
})

describe('parseRanges', () => {
  it('reads times', () => {
    expect(parseRanges('7am-10:30am')).toEqual([{ start: 420, end: 630 }])
    expect(parseRanges('12pm-1:30pm')).toEqual([{ start: 720, end: 810 }])
    expect(parseRanges('11am-2pm, 5pm-7pm')).toEqual([{ start: 660, end: 840 }, { start: 1020, end: 1140 }])
    expect(parseRanges('8pm-12am')).toEqual([{ start: 1200, end: 1440 }])
  })
  it('knows closed from unknown', () => {
    expect(parseRanges('Closed ')).toEqual([])
    expect(parseRanges('')).toEqual([])
    expect(parseRanges('TBD')).toBeNull()
  })
  it('formats times back', () => {
    expect(formatTime(630)).toBe('10:30am')
    expect(formatTime(720)).toBe('12pm')
    expect(formatTime(0)).toBe('12am')
  })
})

describe('hoursForMealName', () => {
  const day = dayHours(hours, 'South Campus', '2026-12-12')
  it('matches menu tabs, joining brunch', () => {
    expect(hoursForMealName(day, 'Breakfast')).toBe('10am to 10:30am')
    expect(hoursForMealName(day, 'Brunch')).toBe('10am to 4pm')
    expect(hoursForMealName(day, 'Dinner')).toBe('4pm to 9pm')
    expect(hoursForMealName(dayHours(hours, '251 North', '2026-12-12'), 'Lunch')).toBe('Closed')
  })
})

describe('hallStatus', () => {
  const s = (hall, iso, now) => hallStatus(hours, hall, iso, now)
  it('open, closing soon and closed today', () => {
    expect(s('South Campus', '2026-12-09', at(12))).toEqual({ kind: 'open', text: 'Open now · Lunch until 4pm' })
    expect(s('South Campus', '2026-12-09', at(15, 50)).kind).toBe('open') // dinner follows lunch
    expect(s('South Campus', '2026-12-09', at(20, 45))).toEqual({ kind: 'closing', text: 'Might close soon, at 9pm' })
    expect(s('South Campus', '2026-12-09', at(6))).toEqual({ kind: 'closed', text: 'Might be closed now · Breakfast starts at 7am' })
    expect(s('South Campus', '2026-12-09', at(22)).text).toBe('Might be closed for the rest of today')
    expect(s('251 North', '2026-12-09', at(12)).text).toBe('Might be closed all day')
  })
  it('summarizes other days', () => {
    expect(s('South Campus', '2026-12-12', at(12))).toMatchObject({ kind: 'open', text: 'Open 10am to 9pm' })
    expect(s('251 North', '2026-12-10', at(12)).text).toBe('Might be closed all day')
    expect(s('South Campus', '2026-12-11', at(12)).kind).toBe('unknown')
  })
  it('flags unknown hours', () => {
    expect(s('South Campus', '2026-12-10', at(22, 0, 10)).kind).toBe('unknown')
  })
})
