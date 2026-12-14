import { ChevronRight, Copy, Pencil, Trash2, ClipboardList } from 'lucide-react'
import { clock, dayOf, format } from '../dates'
import { type Entry, bristol } from '../types'
import { Fade } from '../animations/Motion'
import { Safety, Severity, Sheet } from './UI'
export function Entries({ entries, show }: { entries: Entry[]; show: (e: Entry) => void }) {
  if (!entries.length)
    return (
      <Fade>
        <div className="empty">
          <ClipboardList />
          No entries yet
        </div>
      </Fade>
    )
  return (
    <div className="list">
      {entries.map((e) => (
        <button key={e.id} onClick={() => show(e)}>
          <span>
            <strong>
              {format(dayOf(e.at), { month: 'short', day: 'numeric' })} · {clock(e.at)}
            </strong>
            <small>
              Roughness {e.roughness ?? '—'} · Pain {e.pain ?? '—'}
            </small>
          </span>
          <Severity value={e.bleeding} />
          <ChevronRight size={17} />
        </button>
      ))}
    </div>
  )
}
export const urgentEntry = (e: Entry) => e.bleeding === 3 || e.appearance === 'Black or tarry stool'
export function Detail({
  entry: e,
  close,
  edit,
  remove,
}: {
  entry: Entry
  close: () => void
  edit: (duplicate: boolean) => void
  remove: () => void
}) {
  const fields = {
    Appearance: e.appearance,
    'Blood location': e.location,
    'Paper roughness': e.roughness === undefined ? undefined : e.roughness + ' / 10',
    'Bristol type': e.stool && e.stool + ' · ' + bristol[e.stool - 1],
    Pain: e.pain === undefined ? undefined : e.pain + ' / 10',
    Straining: e.strain === undefined ? undefined : e.strain ? 'Yes' : 'No',
    Wipes: e.wipes,
    'Minutes on toilet': e.minutes,
    Notes: e.notes,
  }
  return (
    <Sheet title="Entry details" close={close}>
      <p>
        {format(dayOf(e.at))} · {clock(e.at)}
      </p>
      <dl>
        <div>
          <dt>Bleeding</dt>
          <dd>
            <Severity value={e.bleeding} />
          </dd>
        </div>
        {Object.entries(fields).map(
          ([key, v]) =>
            v !== undefined && (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{v}</dd>
              </div>
            ),
        )}
      </dl>
      {(e.bleeding > 0 || urgentEntry(e)) && <Safety urgent={urgentEntry(e)} />}
      <div className="actions">
        <button className="primary" onClick={() => edit(false)}>
          <Pencil />
          Edit
        </button>
        <button className="secondary" onClick={() => edit(true)}>
          <Copy />
          Duplicate
        </button>
      </div>
      <button className="danger full" onClick={remove}>
        <Trash2 />
        Delete entry
      </button>
    </Sheet>
  )
}
