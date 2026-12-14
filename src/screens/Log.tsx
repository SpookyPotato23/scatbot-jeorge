import { useState } from 'react'
import { CalendarDays, Check, ChevronDown, MinusCircle, X } from 'lucide-react'
import { motion } from 'motion/react'
import { Expand } from '../animations/Motion'
import { dayOf, format, now } from '../dates'
import {
  appearances,
  bristol,
  entrySchema,
  levels,
  locations,
  type Draft,
  type Entry,
} from '../types'
import { Header, Safety, Segment, Icon } from '../components/UI'
import { urgentEntry } from '../components/Entries'

function Scale({
  label,
  value,
  onChange,
  low,
  high,
  min = 0,
}: {
  label: string
  value?: number
  onChange: (n?: number) => void
  low: string
  high: string
  min?: number
}) {
  const current = value ?? 5
  return (
    <div className="scale">
      <div className="spread">
        <strong>{label}</strong>
        <span className="row">
          {value !== undefined && (
            <button
              type="button"
              className="clear"
              aria-label={'Clear ' + label}
              onClick={() => onChange()}
            >
              <X size={14} />
            </button>
          )}
          <motion.b key={value} initial={{ scale: 0.9 }} animate={{ scale: 1 }}>
            {value ?? '—'} <span>/ 10</span>
          </motion.b>
        </span>
      </div>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={10}
        value={current}
        aria-valuetext={value === undefined ? 'Not recorded' : String(value)}
        onChange={(e) => onChange(+e.target.value)}
        onClick={(e) => onChange(+e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === ' ') {
            e.preventDefault()
            onChange(current)
          }
        }}
        style={{
          backgroundImage:
            'linear-gradient(to right,var(--mid) ' +
            (value === undefined ? 0 : ((current - min) / (10 - min)) * 100) +
            '%,var(--line) 0)',
        }}
      />
      <div className="spread">
        <small>{low}</small>
        <small>{high}</small>
      </div>
    </div>
  )
}
type Props = {
  draft: Draft
  save: (e: Entry) => void
  empty: (day: string) => void
  history: () => void
  cancel: () => void
  editing: boolean
}
export function Log({ draft, save, empty, history, cancel, editing }: Props) {
  const [entry, set] = useState<Entry>(
    () =>
      draft.entry ?? {
        id: crypto.randomUUID(),
        at: draft.day ? draft.day + 'T' + now().slice(11) : now(),
        bleeding: 0,
      },
  )
  const [expanded, toggle] = useState(
    entry.strain !== undefined || entry.wipes !== undefined || entry.minutes !== undefined,
  )
  const [error, report] = useState('')
  const update = (patch: Partial<Entry>) => {
    set({ ...entry, ...patch })
    report('')
  }
  const day = entry.at.split('T')[0]
  const [kind, choose] = useState('Movement')
  const movement = kind === 'Movement'
  const dateValid = day.length === 10 && day >= '1900-01-01' && day <= dayOf(now())
  function submit() {
    if (!dateValid) {
      report('Select a valid date up to today.')
      return
    }
    if (!movement) {
      empty(day)
      return
    }
    if (entry.at > now()) {
      report('Select a time that has already passed.')
      return
    }
    const result = entrySchema.safeParse(entry)
    if (!result.success) {
      report('Check the date, time and numerical fields.')
      return
    }
    save(result.data)
  }
  return (
    <>
      <Header
        title={editing ? 'Edit entry' : draft.entry ? 'Duplicate entry' : 'Log'}
        history={history}
      >
        {draft.entry && (
          <button className="link" onClick={cancel}>
            Cancel
          </button>
        )}
      </Header>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        {!draft.entry && (
          <Segment
            label="Record type"
            options={['Movement', 'No movements']}
            value={kind}
            onChange={(v) => {
              choose(v)
              report('')
            }}
          />
        )}
        <section className="card fields">
          <div className="spread date-row">
            <label className="row date-picker">
              <Icon icon={CalendarDays} />
              <span>
                <strong>
                  {day === dayOf(now())
                    ? 'Today'
                    : dateValid
                      ? format(day, { weekday: 'long' })
                      : 'Date'}
                </strong>
                <small>{dateValid ? format(day) : 'Choose a date'}</small>
              </span>
              <input
                aria-label="Entry date"
                type="date"
                required
                value={day}
                min="1900-01-01"
                max={dayOf(now())}
                onChange={(e) =>
                  update({ at: e.target.value + 'T' + (entry.at.split('T')[1] || now().slice(11)) })
                }
              />
            </label>
            {movement && (
              <input
                aria-label="Time"
                type="time"
                required
                value={entry.at.split('T')[1]}
                onChange={(e) => update({ at: day + 'T' + e.target.value })}
              />
            )}
          </div>
          {movement && (
            <>
              <div>
                <strong>Bleeding amount</strong>
                <Segment
                  label="Bleeding amount"
                  options={levels}
                  value={levels[entry.bleeding]}
                  onChange={(v) =>
                    update({
                      bleeding: levels.findIndex((s) => s === v),
                      ...(v === 'None' ? { appearance: undefined, location: undefined } : {}),
                    })
                  }
                />
                <Expand open={entry.bleeding > 0}>
                  <div className="stack inset">
                    <Safety urgent={urgentEntry(entry)} />
                    <label>
                      Blood appearance
                      <select
                        value={entry.appearance ?? ''}
                        onChange={(e) =>
                          update({ appearance: appearances.find((s) => s === e.target.value) })
                        }
                      >
                        <option value="">Not recorded</option>
                        {appearances.map((a) => (
                          <option key={a}>{a}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Blood location
                      <select
                        value={entry.location ?? ''}
                        onChange={(e) =>
                          update({ location: locations.find((s) => s === e.target.value) })
                        }
                      >
                        <option value="">Not recorded</option>
                        {locations.map((a) => (
                          <option key={a}>{a}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                </Expand>
              </div>
              <Scale
                label="Toilet paper roughness"
                min={1}
                low="Very soft"
                high="Very rough"
                value={entry.roughness}
                onChange={(roughness) => update({ roughness })}
              />
              <label>
                Stool consistency
                <select
                  value={entry.stool ?? ''}
                  onChange={(e) => update({ stool: +e.target.value || undefined })}
                >
                  <option value="">Bristol Stool Scale · Optional</option>
                  {bristol.map((s, i) => (
                    <option value={i + 1} key={s}>
                      Type {i + 1} – {s}
                    </option>
                  ))}
                </select>
              </label>
              <Scale
                label="Pain"
                low="None"
                high="Severe"
                value={entry.pain}
                onChange={(pain) => update({ pain })}
              />
              <div>
                <div className="spread">
                  <label htmlFor="notes">
                    Notes <small>(optional)</small>
                  </label>
                  <button
                    type="button"
                    className="link more"
                    aria-expanded={expanded}
                    onClick={() => toggle(!expanded)}
                  >
                    Additional details
                    <ChevronDown
                      size={15}
                      style={{ transform: expanded ? 'rotate(180deg)' : '' }}
                    />
                  </button>
                </div>
                <textarea
                  id="notes"
                  rows={2}
                  maxLength={5000}
                  placeholder="Discomfort, other symptoms…"
                  value={entry.notes ?? ''}
                  onChange={(e) => update({ notes: e.target.value || undefined })}
                />
                <Expand open={expanded}>
                  <div className="fields inset">
                    <div>
                      <strong>Straining</strong>
                      <Segment
                        label="Straining"
                        options={['Unrecorded', 'No', 'Yes']}
                        value={
                          entry.strain === undefined ? 'Unrecorded' : entry.strain ? 'Yes' : 'No'
                        }
                        onChange={(v) =>
                          update({ strain: v === 'Unrecorded' ? undefined : v === 'Yes' })
                        }
                      />
                    </div>
                    {(['wipes', 'minutes'] as const).map((field) => (
                      <label className="spread" key={field}>
                        {field === 'wipes' ? 'Number of wipes' : 'Minutes on toilet'}
                        <input
                          type="number"
                          inputMode="numeric"
                          placeholder="—"
                          min={0}
                          max={field === 'wipes' ? 999 : 1440}
                          value={entry[field] ?? ''}
                          onChange={(e) =>
                            update({ [field]: e.target.value === '' ? undefined : +e.target.value })
                          }
                        />
                      </label>
                    ))}
                  </div>
                </Expand>
              </div>
            </>
          )}
          {!movement && (
            <p className="row">
              <MinusCircle size={20} />
              Record a day with no bowel movements. Unlogged days stay blank.
            </p>
          )}
        </section>

        {error && (
          <p className="danger" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="primary">
          <Check />
          {editing ? 'Save changes' : movement ? 'Save entry' : 'Save day'}
        </button>
        {(!movement || !entry.bleeding) && <Safety />}
      </form>
    </>
  )
}
