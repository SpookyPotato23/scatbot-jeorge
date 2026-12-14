import type { Entry, Journal } from '../types'
import { dayOf, shift } from '../dates'
export const known = (values: (number | undefined)[]) => values.filter((v) => v !== undefined)
export const mean = (values: number[]) =>
  values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : undefined
const peak = (values: number[]) => (values.length ? Math.max(...values) : undefined)
export function summarize(day: string, entries: Entry[]) {
  const severity = peak(entries.map((e) => e.bleeding))
  const strain = peak(
    known(entries.map((e) => (e.strain === undefined ? undefined : Number(e.strain)))),
  )
  return {
    day,
    entries,
    count: entries.length,
    severity,
    bleeds: entries.length ? entries.filter((e) => e.bleeding > 0).length : undefined,
    any: severity === undefined ? undefined : Number(severity > 0),
    roughness: mean(known(entries.map((e) => e.roughness))),
    pain: peak(known(entries.map((e) => e.pain))),
    strain,
    wipes: mean(known(entries.map((e) => e.wipes))),
    minutes: mean(known(entries.map((e) => e.minutes))),
    stool: mean(known(entries.map((e) => e.stool))),
  }
}
export type Day = ReturnType<typeof summarize>
export function daily({ entries, emptyDays }: Journal) {
  const groups = new Map<string, Entry[]>(emptyDays.map((day) => [day, []]))
  for (const e of entries) {
    const day = dayOf(e.at)
    if (!groups.has(day)) groups.set(day, [])
    groups.get(day)!.push(e)
  }
  return [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, list]) => summarize(day, list))
}
export function week(days: Day[], end: string) {
  const map = new Map(days.map((d) => [d.day, d]))
  return Array.from({ length: 7 }, (_, i) => {
    const day = shift(end, i - 6)
    return { day, ...map.get(day) }
  })
}
export function moving(days: Day[]) {
  let first = 0
  return days.map((day, i) => {
    const start = shift(day.day, -6)
    while (days[first].day < start) first++
    const slice = days.slice(first, i + 1)
    const values = known(slice.map((d) => d.any))
    return {
      ...day,
      countMean: slice.length >= 3 ? mean(slice.map((d) => d.count)) : undefined,
      bleedingMean: values.length >= 3 ? 100 * mean(values)! : undefined,
    }
  })
}
export function clearDays(days: Day[], today: string) {
  let end = today
  let n = 0
  for (const d of [...days].reverse()) {
    if (d.day > today) continue
    if (d.day !== end || d.any) break
    n++
    end = shift(end, -1)
  }
  return n
}
