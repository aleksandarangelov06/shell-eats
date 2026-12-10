import { describe, expect, it, vi } from 'vitest'
import { getLabelEntry, seedLabels, subscribeLabels } from './labelSource.js'
import { healthGrade } from './health.js'

describe('seedLabels', () => {
  it('stores grade numbers from the cache as ready but not full', () => {
    const listener = vi.fn()
    const off = subscribeLabels(listener)
    seedLabels({ 'X1*1': { calories: 95, satFat: 0, sodium: 2, sugars: 19, fiber: 4.4, protein: 0.5 }, 'X2*1': null })
    off()
    expect(listener).toHaveBeenCalledTimes(1)
    const e = getLabelEntry('X1*1')
    expect(e).toMatchObject({ status: 'ready', full: false })
    expect(healthGrade(e.label).grade).toBe('A')
    expect(getLabelEntry('X2*1')).toBeNull()
  })

  it('accepts a missing map', () => {
    expect(() => seedLabels(undefined)).not.toThrow()
  })
})
