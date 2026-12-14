import {
  Activity,
  ArrowUpRight,
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  Droplet,
  Layers,
  Plus,
} from 'lucide-react'
import { useState } from 'react'
import { Count, Fade } from '../animations/Motion'
import { clearDays, known, mean, week, type Day } from '../analysis/daily'
import { format } from '../dates'
import { levels, type Entry, type Screen } from '../types'
import { Entries, urgentEntry } from '../components/Entries'
import { Icon, Safety, Segment } from '../components/UI'
import { Plot } from '../charts/Plot'
const metrics = { Movements: 'count', Bleeding: 'bleeds', Pain: 'pain' } as const
export function Home({
  days,
  today,
  entries,
  go,
  show,
}: {
  days: Day[]
  today: string
  entries: Entry[]
  go: (s: Screen) => void
  show: (e: Entry) => void
}) {
  const [metric, select] = useState<keyof typeof metrics>('Movements')
  const current = days.find((d) => d.day === today)
  const recent = week(days, today)
  const latest = entries[0]
  const avg = mean(known(recent.flatMap((d) => d.entries?.map((e) => e.roughness) ?? [])))
  const points = recent.map((d) => ({
    label: format(d.day, { weekday: 'short' }),
    value: d[metrics[metric]],
    detail: format(d.day),
  }))
  const streak = clearDays(days, today)
  const stats = [
    {
      icon: Activity,
      label: 'Movements',
      value: current ? <Count value={current.count} /> : '—',
      hint: 'Today',
    },
    {
      icon: Droplet,
      label: 'Bleeding',
      value: latest ? levels[latest.bleeding] : '—',
      hint: 'Latest entry',
    },
    {
      icon: Layers,
      label: 'Paper roughness',
      value:
        avg === undefined ? (
          '—'
        ) : (
          <>
            {avg.toFixed(1)} <small>/ 10</small>
          </>
        ),
      hint: '7-day average',
    },
    {
      icon: CalendarCheck,
      label: 'Bleed-free days',
      value: current ? <Count value={streak} /> : '—',
      hint: 'Consecutive logged days',
    },
  ]
  return (
    <>
      <header>
        <div className="brand">
          <img src="/logo.svg" width="34" alt="" />
          Scatbot Jeorge
        </div>
        <button className="round" onClick={() => go('History')} aria-label="History">
          <CalendarDays size={21} />
        </button>
      </header>
      <div className="spread intro">
        <div>
          <h1>Overview</h1>
          <p>{format(today, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        <button className="primary compact" onClick={() => go('Log')}>
          <Plus />
          Log entry
        </button>
      </div>
      {latest && urgentEntry(latest) && <Safety urgent />}
      <div className="columns">
        <div className="stats">
          {stats.map(({ icon, label, value, hint }) => (
            <section key={label} className="card stat">
              <div className="row">
                <Icon icon={icon} />
                {label}
              </div>
              <b>{value}</b>
              <small>{hint}</small>
            </section>
          ))}
        </div>
        <section className="card chart overview">
          <div className="spread">
            <h2>Last 7 days</h2>
            <button className="link" onClick={() => go('Insights')}>
              Insights
              <ArrowUpRight size={16} />
            </button>
          </div>
          <Segment
            label="Weekly metric"
            value={metric}
            options={Object.keys(metrics)}
            onChange={(v) => select(v as keyof typeof metrics)}
          />
          <Fade key={metric}>
            <Plot
              compact
              points={points}
              name={metric}
              limit={metric === 'Pain' ? 10 : undefined}
            />
          </Fade>
          <small>
            {points.every((p) => p.value === undefined)
              ? 'No data recorded'
              : metric === 'Pain'
                ? 'Highest recorded pain per day'
                : metric === 'Bleeding'
                  ? 'Entries with bleeding per day'
                  : 'Recorded bowel movements per day'}
          </small>
        </section>
      </div>
      <section className="card recent">
        <div className="spread">
          <h2>Recent entries</h2>
          <button className="link" onClick={() => go('History')}>
            History
            <ChevronRight size={16} />
          </button>
        </div>
        <Entries entries={entries.slice(0, 3)} show={show} />
      </section>
      {(!latest || !urgentEntry(latest)) && <Safety />}
    </>
  )
}
