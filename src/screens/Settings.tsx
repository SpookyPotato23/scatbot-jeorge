import { useRef } from 'react'
import {
  ChevronRight,
  DatabaseBackup,
  Download,
  FileSpreadsheet,
  FlaskConical,
  Printer,
  Trash2,
  Upload,
  type LucideIcon,
} from 'lucide-react'
import { Disclosure, Header, Icon, Segment } from '../components/UI'
import { themes, type Mode, type Theme, type Journal } from '../types'
import { backup, csv, download, restore } from '../storage/export'
import { sample, type Preferences } from '../storage/store'
import { daily, known, mean } from '../analysis/daily'
import { rate } from '../analysis/statistics'
import { format, localDate } from '../dates'
import { levels } from '../types'
export type Confirmation = { title: string; message: string; action: string; run: () => void }
type Props = {
  prefs: Preferences
  data: Journal
  persist: (patch: Partial<Preferences>, data?: Journal) => Promise<boolean>
  confirm: (c: Confirmation) => void
  report: (v: string) => void
  notify: (v: string) => void
  newDemo: boolean
}
function Row({
  label,
  icon: Mark,
  click,
  danger,
}: {
  label: string
  icon: LucideIcon
  click: () => void
  danger?: boolean
}) {
  return (
    <button className={danger ? 'danger' : ''} onClick={click}>
      <Mark size={20} />
      <span>{label}</span>
      <ChevronRight size={17} />
    </button>
  )
}
export function Settings({ prefs, data, persist, confirm, report, notify, newDemo }: Props) {
  const file = useRef<HTMLInputElement>(null)
  const mode: Mode = prefs.demo ? 'demo' : 'personal'
  async function importFile(f: File) {
    try {
      const incoming = restore(await f.text(), mode)
      confirm({
        title: 'Restore backup?',
        message:
          'Replace all ' +
          mode +
          ' records and appearance with this backup (' +
          incoming.journal.entries.length +
          ' entries, ' +
          incoming.journal.emptyDays.length +
          ' days without movements).',
        action: 'Replace data',
        run: async () => {
          if (await persist({ theme: incoming.theme }, incoming.journal)) notify('Backup restored')
        },
      })
    } catch (e) {
      report(
        e instanceof Error && e.message.startsWith('Switch')
          ? e.message
          : 'Invalid backup. Select a complete Scatbot Jeorge JSON backup.',
      )
    }
  }
  function erase() {
    confirm({
      title: 'Delete all ' + mode + ' data?',
      message:
        'Permanently delete every ' +
        mode +
        ' entry and day record. This cannot be undone. The other mode is unaffected.',
      action: 'Delete all data',
      run: async () => {
        if (await persist({}, { entries: [], emptyDays: [] })) notify('Data deleted')
      },
    })
  }
  return (
    <>
      <Header title="Settings" />
      <section className="card">
        <h2>Appearance</h2>
        <Segment
          label="Appearance"
          value={prefs.theme}
          options={themes}
          onChange={(theme) => persist({ theme: theme as Theme })}
        />
      </section>
      <section className="card">
        <button
          className="spread full"
          role="switch"
          aria-checked={prefs.demo}
          onClick={() =>
            persist({ demo: !prefs.demo }, !prefs.demo && newDemo ? sample() : undefined)
          }
        >
          <span className="row">
            <Icon icon={FlaskConical} />
            <strong>Demo mode</strong>
          </span>
          <span className="switch" />
        </button>
        <p>Explore sample records separately from your personal data.</p>
        {prefs.demo && (
          <button
            className="link"
            onClick={() =>
              confirm({
                title: 'Reset demo?',
                message: 'Replace all demo records with fresh examples.',
                action: 'Reset demo',
                run: () => persist({}, sample()),
              })
            }
          >
            Reset demo data
          </button>
        )}
      </section>
      <section className="card">
        <h2>{prefs.demo ? 'Demo' : 'Personal'} data</h2>
        <div className="list settings">
          <Row
            label="Export CSV"
            icon={FileSpreadsheet}
            click={() => download(csv(data, mode), 'csv', mode)}
          />
          <Row label="Print health summary" icon={Printer} click={() => window.print()} />
          <Row
            label="Export JSON backup"
            icon={Download}
            click={() => download(backup(mode, prefs.theme, data), 'json', mode)}
          />
          <Row label="Restore from backup" icon={Upload} click={() => file.current?.click()} />
          <input
            type="file"
            hidden
            ref={file}
            accept=".json,application/json"
            aria-label="Choose backup"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void importFile(f)
              e.target.value = ''
            }}
          />
          <Row label="Delete all data" icon={Trash2} click={erase} danger />
        </div>
      </section>
      <aside className="safety">
        <DatabaseBackup size={20} />
        <p>
          Clearing website data may delete your records. Back up each mode separately. Exported
          files are unencrypted. Keep them private.
        </p>
      </aside>
      <Disclosure title="Privacy">
        <p>
          Health records stay in IndexedDB in this browser or installed app. There is no account,
          cloud sync or tracking. Anyone with access to this unlocked app can read these records.
          Protect your device and exported files.
        </p>
      </Disclosure>
      <Disclosure title="About Scatbot Jeorge">
        <p>Version 1.0.0 · Personal health log</p>
        <p>
          On iPhone, open in Safari and choose Share → Add to Home Screen. Open online once after
          installing to cache the app. Use a backup to transfer records between installations.
        </p>
      </Disclosure>
    </>
  )
}
export function PrintSummary({ data, demo }: { data: Journal; demo: boolean }) {
  const days = daily(data),
    stats = rate(days)
  return (
    <article className="print">
      <h1>{demo ? 'Demo · ' : ''}Scatbot Jeorge</h1>
      <h2>Health summary · {format(localDate())}</h2>
      <p>
        {days.length} recorded days · {data.entries.length} bowel movements ·{' '}
        {data.emptyDays.length} days with no movement
      </p>
      {stats && (
        <p>
          Bleeding on {stats.events}/{stats.n} movement days ({stats.value}%). Mean paper roughness{' '}
          {mean(known(data.entries.map((e) => e.roughness)))?.toFixed(1) ?? '—'}.
        </p>
      )}
      <p>
        Daily maximum bleeding and pain, average paper roughness. Dashes indicate missing values.
        Unlogged days excluded.
      </p>
      <table>
        <thead>
          <tr>
            {[
              'Date',
              'Movements',
              'With blood',
              'Severity',
              'Paper /10',
              'Pain /10',
              'Straining',
            ].map((s) => (
              <th key={s}>{s}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <td>{d.day}</td>
              <td>{d.count}</td>
              <td>{d.bleeds ?? '—'}</td>
              <td>{d.severity === undefined ? '—' : levels[d.severity]}</td>
              <td>{d.roughness?.toFixed(1) ?? '—'}</td>
              <td>{d.pain ?? '—'}</td>
              <td>{d.strain === undefined ? '—' : d.strain ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  )
}
