import { useMemo, useState } from 'react'
import { ChartColumn, TrendingUp } from 'lucide-react'
import { known, mean, moving, type Day } from '../analysis/daily'
import { type Factor, association, compare, factors, groups, rate } from '../analysis/statistics'
import { distance, format, shift } from '../dates'
import { levels } from '../types'
import { ChartCard } from '../charts/Plot'
import { Disclosure, Header, Icon, Safety, Segment } from '../components/UI'
import { Fade } from '../animations/Motion'

function FactorSelect({ value, set }: { value: Factor; set: (v: Factor) => void }) {
  return (
    <label>
      Compare by
      <select value={value} onChange={(e) => set(e.target.value as Factor)}>
        {Object.entries(factors).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </label>
  )
}
function Patterns({ days, weekly }: { days: Day[]; weekly: Day[] }) {
  const [factor, set] = useState<Factor>('roughness')
  const results = useMemo(
    () => [association(days, factor, 'any'), association(days, factor, 'severity')],
    [days, factor],
  )
  const stats = rate(days),
    weekRate = rate(weekly)
  return (
    <section className="card patterns stack">
      <div className="row">
        <Icon icon={TrendingUp} />
        <h2>Possible patterns</h2>
      </div>
      {stats && (
        <div>
          <strong>
            Bleeding on {stats.events} of {stats.n} movement days
          </strong>
          <small>
            {stats.value}% · Approx. 95% interval {stats.low}–{stats.high}%
          </small>
        </div>
      )}
      {weekRate && weekRate.n >= 3 && days.length > weekly.length && (
        <small>
          Last 7 days · Bleeding on {weekRate.events}/{weekRate.n} movement days ({weekRate.value}%,
          95% interval {weekRate.low}–{weekRate.high}%)
        </small>
      )}
      <FactorSelect value={factor} set={set} />
      {results[0].rho === undefined && results[1].rho === undefined ? (
        <p>
          Insufficient data ({results[0].n} paired days). At least 20 paired days, 5 with and 5
          without bleeding, and variation in the selected factor are needed.
        </p>
      ) : (
        results.map(({ n, rho, low, high, direction }, i) => (
          <div key={i}>
            <strong>Bleeding {i ? 'severity' : 'frequency'}</strong>
            <p>
              {rho === undefined
                ? 'Insufficient data.'
                : direction
                  ? 'Higher values were associated with ' +
                    direction +
                    (i ? ' maximum severity.' : ' bleeding frequency.')
                  : 'No clear association was observed.'}
            </p>
            <small>
              {n} days{' '}
              {rho !== undefined &&
                ' · Spearman ρ ' +
                  rho.toFixed(2) +
                  ' · Approx. 95% interval ' +
                  low?.toFixed(2) +
                  ' to ' +
                  high?.toFixed(2)}
            </small>
          </div>
        ))
      )}
      <small>
        Associations do not establish cause. Estimates can vary with incomplete logging, other
        factors and repeated comparisons.
      </small>
    </section>
  )
}
function Comparison({
  all,
  days,
  start,
  today,
  allTime,
}: {
  allTime: boolean
  all: Day[]
  days: Day[]
  start: string
  today: string
}) {
  const [factor, set] = useState<Factor>('roughness')
  const [mode, change] = useState('Before & after')
  const [split, choose] = useState(shift(start, Math.ceil(distance(start, today) / 2)))
  const previous = mode === 'Previous period'
  const first = previous ? shift(start, -distance(start, today) - 1) : start
  const cut = previous ? start : split
  const result =
    cut > first && cut <= today
      ? compare(
          all.filter((d) => d.day >= first && d.day < cut),
          days.filter((d) => d.day >= cut),
          factor,
        )
      : undefined
  const { a, b } = result ?? {}
  return (
    <section className="card stack">
      <h2>Changes over time</h2>
      {!allTime && (
        <Segment
          options={['Before & after', 'Previous period']}
          label="Comparison"
          value={mode}
          onChange={change}
        />
      )}
      {previous ? (
        <small>Comparing this range with the preceding {distance(start, today) + 1} days.</small>
      ) : (
        <label>
          Change date
          <input
            type="date"
            min={shift(start, 1)}
            max={today}
            value={split}
            onChange={(e) => choose(e.target.value)}
          />
        </label>
      )}
      <FactorSelect value={factor} set={set} />
      {a && b ? (
        <Fade>
          {[a, b].map((p, i) => (
            <div key={i} className="period">
              <strong>
                {format(i ? cut : first)} – {format(i ? today : shift(cut, -1))}
              </strong>
              <p>
                {factors[factor]} ·{' '}
                {factor === 'strain'
                  ? Math.round(p.avg * 100) + '% of days'
                  : p.avg.toFixed(2) + ' avg.'}
              </p>
              <small>
                Bleeding {p.value}% ({p.events}/{p.n} days) · 95% interval {p.low}–{p.high}%
              </small>
            </div>
          ))}
          <p>
            {a.value === b.value
              ? 'The rounded bleeding rate was unchanged.'
              : 'The bleeding rate was ' +
                Math.abs(b.value - a.value) +
                ' percentage points ' +
                (b.value > a.value ? 'higher' : 'lower') +
                ' in the later period.'}{' '}
            This comparison cannot show cause.
          </p>
        </Fade>
      ) : (
        <p>
          Insufficient data. Record the selected factor on at least 7 movement days in each period.
        </p>
      )}
    </section>
  )
}
const ranges = { '7 days': 7, '30 days': 30, '90 days': 90, 'All time': 0 }
const series = [
  ['count', 'Bowel movements', 'Daily count', undefined],
  ['bleeds', 'Bleeding frequency', 'Entries with bleeding per day', undefined],
  ['severity', 'Bleeding severity', 'Daily maximum · 0 none to 3 heavy', 3],
  ['roughness', 'Paper roughness', 'Daily average · 1 to 10', 10],
  ['pain', 'Pain severity', 'Daily maximum · 0 to 10', 10],
] as const
export default function Insights({ all, today }: { all: Day[]; today: string }) {
  const [range, set] = useState<keyof typeof ranges>('7 days')
  const length = ranges[range]
  const start = length ? shift(today, 1 - length) : (all.find((d) => d.day <= today)?.day ?? today)
  const days = useMemo(
    () => all.filter((d) => d.day >= start && d.day <= today),
    [all, start, today],
  )
  const observations = moving(days)
  const calendar = new Map(observations.map((d) => [d.day, d]))
  const timeline = Array.from({ length: distance(start, today) + 1 }, (_, i) => {
    const day = shift(start, i)
    return {
      day,
      label: format(
        day,
        length === 7 ? { weekday: 'short' } : { month: 'numeric', day: 'numeric' },
      ),
      date: format(day),
    }
  })
  const stool = known(days.flatMap((d) => d.entries.map((e) => e.stool)))

  const plots = series.map(([key, title, subtitle, limit], i) => {
    const values = known(days.map((d) => d[key]))
    if (values.length < 2) return null
    const points = timeline.map(({ day, label, date }) => {
      const d = calendar.get(day)
      return {
        label,
        detail:
          date +
          (d?.severity !== undefined && key === 'severity' ? ' · ' + levels[d.severity] : ''),
        value: d?.[key],
        average: key === 'count' ? d?.countMean : undefined,
      }
    })
    return (
      <ChartCard
        key={key}
        title={title}
        name={title}
        points={points}
        line={i > 1}
        limit={limit}
        average={!i}
        subtitle={
          subtitle +
          ' · ' +
          values.length +
          ' days' +
          (!i && observations.some((d) => d.countMean !== undefined) ? ' · 7-day mean line' : '')
        }
      >
        {!i && (
          <span className="average">
            Avg. <b>{mean(values)?.toFixed(1)}</b> / day
          </span>
        )}
      </ChartCard>
    )
  })
  return (
    <>
      <Header title="Insights" />
      <Segment
        label="Time range"
        options={Object.keys(ranges)}
        value={range}
        onChange={(v) => set(v as keyof typeof ranges)}
      />
      <Fade key={range}>
        {days.length < 2 ? (
          <section className="card empty">
            <ChartColumn />
            <h2>Insufficient data</h2>
            <p>Log at least two days in this range to see trends.</p>
          </section>
        ) : (
          <div className="charts">
            {plots[0]}
            <Patterns days={days} weekly={days.filter((d) => d.day >= shift(today, -6))} />
            {plots.slice(1)}
            {stool.length >= 2 && (
              <ChartCard
                title="Stool consistency"
                name="Bristol type distribution"
                subtitle={'Bristol type · ' + stool.length + ' entries'}
                points={Array.from({ length: 7 }, (_, i) => ({
                  label: String(i + 1),
                  value: stool.filter((s) => s === i + 1).length,
                }))}
              />
            )}
            {(['roughness', 'count', 'strain'] as const).map((key) => {
              const data = groups(days, key)
              if (data.length < 2) return null
              return (
                <ChartCard
                  key={key}
                  title={factors[key] + ' vs. bleeding'}
                  name={factors[key]}
                  subtitle="Days with bleeding · Tap for sample and 95% interval"
                  unit="%"
                  limit={100}
                  points={data.map((d) => ({
                    ...d,
                    detail: d.events + '/' + d.n + ' days · ' + d.low + '–' + d.high + '%',
                  }))}
                />
              )
            })}
            {length !== 7 && (
              <Comparison allTime={!length} all={all} days={days} start={start} today={today} />
            )}
          </div>
        )}
      </Fade>
      <Disclosure title="How calculations work">
        <div className="inset stack">
          <p>
            Blank days are missing. Only explicit no-movement days count as zero movements. Bleeding
            rates use days with movements. Each day counts once.
          </p>
          <p>
            Daily values use the highest pain and bleeding scores, any recorded straining, and
            averages for other measurements. Unrecorded fields are omitted. Seven-day averages need
            at least three recorded days within the range.
          </p>
          <p>
            Groups need five days each. Rates use approximate Wilson intervals. Rank correlations
            use 400 block bootstrap samples. Repeated observations can make intervals too narrow.
            These exploratory estimates are not diagnoses.
          </p>
        </div>
      </Disclosure>
      <Safety />
    </>
  )
}
