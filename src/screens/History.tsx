import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, ArrowLeft } from 'lucide-react'
import { type Day } from '../analysis/daily'
import { dateOf, format, shift } from '../dates'
import type { Entry } from '../types'
import { Entries } from '../components/Entries'
import { Header, Segment, Severity } from '../components/UI'
import { Fade } from '../animations/Motion'
export function History({
  days,
  today,
  show,
  add,
  unmark,
  back,
}: {
  days: Day[]
  today: string
  show: (e: Entry) => void
  add: (day: string) => void
  unmark: (day: string) => void
  back: () => void
}) {
  const [mode, setMode] = useState('Calendar')
  const [selected, select] = useState(today)
  const [start, from] = useState(shift(today, -29))
  const [end, to] = useState(today)
  const month = selected.slice(0, 7) + '-01'
  const next = shift(month, 32).slice(0, 7) + '-01'
  const map = new Map(days.map((d) => [d.day, d]))
  const calendar = mode === 'Calendar'
  const rows = calendar
    ? [map.get(selected)].filter((d) => d !== undefined)
    : days.filter((d) => d.day >= start && d.day <= end).reverse()
  return (
    <>
      <Header title="History">
        <button className="link" onClick={back}>
          <ArrowLeft size={16} />
          Home
        </button>
      </Header>
      <Segment
        label="History view"
        options={['Calendar', 'Date range']}
        value={mode}
        onChange={setMode}
      />
      {calendar ? (
        <section className="card">
          <div className="spread">
            <button
              className="round"
              aria-label="Previous month"
              disabled={month === '1900-01-01'}
              onClick={() => select(shift(month, -1))}
            >
              <ChevronLeft />
            </button>
            <h2>{format(month, { month: 'long', year: 'numeric' })}</h2>
            <button
              className="round"
              aria-label="Next month"
              disabled={next > today}
              onClick={() => select(next)}
            >
              <ChevronRight />
            </button>
          </div>
          <Fade key={month}>
            <div className="calendar">
              {Array.from('SMTWTFS').map((v, i) => (
                <small key={i}>{v}</small>
              ))}
              {Array.from({ length: dateOf(shift(next, -1)).getDate() }, (_, i) => {
                const day = shift(month, i),
                  d = map.get(day)
                return (
                  <button
                    key={day}
                    style={i === 0 ? { gridColumnStart: dateOf(day).getDay() + 1 } : undefined}
                    disabled={day > today}
                    onClick={() => select(day)}
                    aria-label={
                      format(day) + (d ? (d.count ? ' · Logged' : ' · No movements') : ' · No data')
                    }
                    aria-pressed={selected === day}
                  >
                    {i + 1}
                    {d && <i className={'dot level' + (d.severity ?? 'empty')} />}
                  </button>
                )
              })}
            </div>
          </Fade>
          <div className="spread legend">
            <span>
              <i className="dot level0" />
              Logged
            </span>
            <span>
              <i className="dot level2" />
              Bleeding
            </span>
            <span>
              <i className="dot levelempty" />
              No movements
            </span>
            <button className="link" onClick={() => select(today)}>
              Today
            </button>
          </div>
        </section>
      ) : (
        <section className="card">
          <div className="actions">
            <label>
              From
              <input
                type="date"
                value={start}
                min="1900-01-01"
                max={today}
                onChange={(e) => from(e.target.value)}
              />
            </label>
            <label>
              Through
              <input
                type="date"
                value={end}
                min="1900-01-01"
                max={today}
                onChange={(e) => to(e.target.value)}
              />
            </label>
          </div>
          <button
            className="link"
            onClick={() => {
              from(days[0]?.day ?? today)
              to(today)
            }}
          >
            All time
          </button>
          {(!start || !end || start > end || end > today) && (
            <p role="alert">Select a valid date range ending by today.</p>
          )}
        </section>
      )}
      {!rows.length && (
        <Fade>
          <section className="card">
            <h2>{calendar ? format(selected) : 'Selected dates'}</h2>
            <p>No data recorded.</p>
          </section>
        </Fade>
      )}
      {rows.map((d) => (
        <section className="card" key={d.day}>
          <div className="spread">
            <h2>{format(d.day)}</h2>
            {d.severity !== undefined && <Severity value={d.severity} />}
          </div>
          {d.count ? (
            <>
              <p>
                {d.count} movement{d.count === 1 ? '' : 's'} · {d.bleeds} with bleeding
              </p>
              <Entries entries={d.entries} show={show} />
            </>
          ) : (
            <div className="spread">
              <p>No bowel movements</p>
              <button className="link danger" onClick={() => unmark(d.day)}>
                Remove
              </button>
            </div>
          )}
        </section>
      ))}
      {calendar && (
        <button className="primary" onClick={() => add(selected)}>
          <Plus />
          Log for {format(selected, { month: 'short', day: 'numeric' })}
        </button>
      )}
    </>
  )
}
