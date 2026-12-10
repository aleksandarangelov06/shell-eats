import { describe, expect, it } from 'vitest'
import { campusIsoDate, dayLabel, toUmdDate, upcomingDates } from './dates.js'
import { defaultMealIndex } from './currentMeal.js'

// 2026-12-10 02:45 UTC is still Dec 9 (9:45 pm) in College Park.
const lateEvening = new Date('2026-12-10T02:45:00Z')

describe('dates', () => {
  it('uses the College Park calendar day', () => {
    expect(campusIsoDate(0, lateEvening)).toBe('2026-12-09')
  })

  it('lists seven days across a year boundary', () => {
    const days = upcomingDates(7, new Date('2026-12-29T15:00:00Z'))
    expect(days).toEqual(['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'])
  })

  it('formats dates the way the menu site wants', () => {
    expect(toUmdDate('2027-01-05')).toBe('1/5/2027')
  })

  it('labels days', () => {
    expect(dayLabel('2026-12-09', lateEvening)).toBe('Today')
    expect(dayLabel('2026-12-10', lateEvening)).toBe('Tomorrow')
    expect(dayLabel('2026-12-11', lateEvening)).toBe('Fri 11')
  })
})

describe('defaultMealIndex', () => {
  const at = (h, m = 0) => new Date(Date.UTC(2026, 11, 9, h + 5, m)) // EST is UTC-5
  const bld = ['Breakfast', 'Lunch', 'Dinner']
  const bd = ['Brunch', 'Dinner']

  it('picks by time of day', () => {
    expect(defaultMealIndex(bld, at(8))).toBe(0)
    expect(defaultMealIndex(bld, at(12))).toBe(1)
    expect(defaultMealIndex(bld, at(18))).toBe(2)
  })

  it('handles brunch days', () => {
    expect(defaultMealIndex(bd, at(8))).toBe(0)
    expect(defaultMealIndex(bd, at(13))).toBe(0)
    expect(defaultMealIndex(bd, at(19))).toBe(1)
  })

  it('copes with empty or odd days', () => {
    expect(defaultMealIndex([], at(12))).toBe(0)
    expect(defaultMealIndex(['Breakfast'], at(19))).toBe(0)
  })
})
