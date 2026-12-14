import { describe, it, expect } from 'vitest'
import { daily, clearDays, moving, week, summarize } from '../src/analysis/daily'
import { association, compare, groups, spearman, rate } from '../src/analysis/statistics'
import { shift } from '../src/dates'

const first = '2026-01-01'
function row(i: number, bleeding: number, roughness?: number) {
  const day = shift(first, i)
  return summarize(day, [{ id: String(i), at: day + 'T10:00', roughness, bleeding }])
}
describe('daily summaries', () => {
  it('distinguishes missing days and missing symptoms from explicit zeros', () => {
    const data = daily({
      entries: [...row(0, 0).entries, ...row(0, 2, 8).entries],
      emptyDays: [shift(first, 2)],
    })
    expect(data[0]).toMatchObject({
      count: 2,
      any: 1,
      bleeds: 1,
      severity: 2,
      roughness: 8,
      pain: undefined,
    })
    expect(data[1]).toMatchObject({ count: 0, any: undefined })
    expect(week(data, shift(first, 2))[5].count).toBeUndefined()
    expect(rate(data)).toMatchObject({ events: 1, n: 1 })
    expect(clearDays(data, shift(first, 2))).toBe(1)
    expect(clearDays(data, shift(first, 1))).toBe(0)
  })
  it('uses calendar windows and available values', () => {
    const trend = moving([
      row(0, 1),
      row(1, 0),
      row(6, 1),
      summarize(shift(first, 7), []),
      row(15, 1),
    ])
    expect(trend[2].bleedingMean).toBeCloseTo(200 / 3)
    expect(trend[3].countMean).toBeCloseTo(2 / 3)
    expect(trend[3].bleedingMean).toBeUndefined()
    expect(trend[4].countMean).toBeUndefined()
  })
})
describe('association estimates', () => {
  it('handles ties and constant ranks', () => {
    expect(
      spearman([
        [1, 2],
        [1, 3],
        [2, 1],
      ]),
    ).toBeCloseTo(-Math.sqrt(0.75))
    expect(
      spearman([
        [1, 1],
        [2, 2],
        [5, 9],
      ]),
    ).toBe(1)
    expect(
      spearman([
        [1, 1],
        [1, 2],
      ]),
    ).toBeUndefined()
  })
  const data = Array.from({ length: 40 }, (_, i) => row(i, i % 2, i % 2 ? 9 : 2))
  it('suppresses small samples and missing pairs', () => {
    expect(association(data.slice(0, 19), 'roughness', 'any')).toEqual({ n: 19 })
    expect(association(data, 'pain', 'severity')).toEqual({ n: 0 })
    expect(groups(data.slice(0, 8), 'roughness')).toHaveLength(0)
    expect(compare(data.slice(0, 6), data, 'roughness')).toBeUndefined()
  })
  it('reports uncertainty for paired days and group rates', () => {
    expect(association(data, 'roughness', 'severity')).toMatchObject({
      n: 40,
      direction: 'higher',
      rho: 1,
      low: 1,
      high: 1,
    })
    expect(groups(data, 'roughness')[1]).toMatchObject({ value: 100, n: 20, low: 84 })
    expect(compare(data.slice(0, 10), data.slice(10), 'roughness')?.b).toMatchObject({
      value: 50,
      n: 30,
      avg: 5.5,
    })
  })
})
