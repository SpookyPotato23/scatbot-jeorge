import { type Day, known, mean } from './daily'
export const factors = {
  roughness: 'Paper roughness',
  count: 'Movements per day',
  strain: 'Straining',
  pain: 'Pain',
  wipes: 'Wipes',
  minutes: 'Time on toilet',
  stool: 'Bristol type',
}
export type Factor = keyof typeof factors
type Pair = [number, number]
// Assign tied observations the average of their occupied ranks.
function ranks(values: number[]) {
  const order = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v)
  const result: number[] = []
  for (let start = 0, end = 0; start < order.length; start = end) {
    while (end < order.length && order[start].v === order[end].v) end++
    for (let j = start; j < end; j++) result[order[j].i] = (start + end + 1) / 2
  }
  return result
}
export function spearman(pairs: Pair[]) {
  const x = ranks(pairs.map((p) => p[0])),
    y = ranks(pairs.map((p) => p[1]))
  const mid = (pairs.length + 1) / 2
  let xx = 0,
    yy = 0,
    xy = 0
  for (let i = 0; i < pairs.length; i++) {
    const a = x[i] - mid,
      b = y[i] - mid
    xx += a * a
    yy += b * b
    xy += a * b
  }
  return xx && yy ? xy / Math.sqrt(xx * yy) : undefined
}
export function association(days: Day[], factor: Factor, outcome: 'any' | 'severity') {
  const pairs: Pair[] = []
  for (const d of days) {
    const x = d[factor],
      y = d[outcome]
    if (x !== undefined && y !== undefined) pairs.push([x, y])
  }
  const n = pairs.length,
    rho = spearman(pairs)
  const events = pairs.filter((p) => p[1] > 0).length
  if (n < 20 || events < 5 || n - events < 5 || rho === undefined) return { n }
  // Reproducible circular block bootstrap retains short runs of adjacent observations.
  let seed = 17
  const sample: number[] = []
  const block = Math.ceil(Math.cbrt(n))
  for (let i = 0; i < 400; i++) {
    const batch: Pair[] = []
    while (batch.length < n) {
      seed = (seed * 16807) % 2147483647
      const start = Math.floor((seed / 2147483647) * n)
      for (let j = 0; j < block && batch.length < n; j++) batch.push(pairs[(start + j) % n])
    }
    const r = spearman(batch)
    if (r !== undefined) sample.push(r)
  }
  if (sample.length < 380) return { n }
  sample.sort((a, b) => a - b)
  const low = sample[Math.floor(0.025 * sample.length)],
    high = sample[Math.floor(0.975 * sample.length)]
  return { n, rho, low, high, direction: low > 0 ? 'higher' : high < 0 ? 'lower' : undefined }
}
export function rate(days: Day[]) {
  const values = known(days.map((d) => d.any))
  const n = values.length
  if (!n) return
  const events = values.reduce((a, b) => a + b, 0),
    p = events / n,
    z = 1.96
  const center = (p + (z * z) / (2 * n)) / (1 + (z * z) / n)
  const delta = (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / (1 + (z * z) / n)
  return {
    n,
    events,
    value: Math.round(p * 100),
    low: Math.round((center - delta) * 100),
    high: Math.round((center + delta) * 100),
  }
}
export function groups(days: Day[], factor: 'roughness' | 'count' | 'strain') {
  const labels = {
    roughness: ['1–3', '>3–6', '>6–10'],
    count: ['1', '2', '3+'],
    strain: ['No', 'Yes'],
  }[factor]
  return labels.flatMap((label, i) => {
    const bucket = days.filter((d) => {
      const v = d[factor]
      return (
        v !== undefined &&
        (factor === 'strain'
          ? v
          : factor === 'count'
            ? Math.min(v, 3) - 1
            : v <= 3
              ? 0
              : v <= 6
                ? 1
                : 2) === i
      )
    })
    const stats = rate(bucket)
    return stats && stats.n >= 5 ? [{ label, ...stats }] : []
  })
}
export function compare(before: Day[], after: Day[], factor: Factor) {
  function period(data: Day[]) {
    const subset = data.filter((d) => d[factor] !== undefined && d.any !== undefined)
    const stats = rate(subset)
    if (!stats || stats.n < 7) return
    return { ...stats, avg: mean(known(subset.map((d) => d[factor])))! }
  }
  const a = period(before),
    b = period(after)
  return a && b ? { a, b } : undefined
}
