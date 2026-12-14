import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import {
  House,
  SquarePlus,
  ChartColumn,
  Settings as Cog,
  CheckCircle2,
  ArrowRight,
  X,
} from 'lucide-react'
import { useJournal, useToday } from './hooks/useJournal'
import { daily } from './analysis/daily'
import { type Draft, type Entry, type Journal, type Screen } from './types'
import { dayOf, now } from './dates'
import { markEmpty, saveEntry } from './storage/store'
import { Detail } from './components/Entries'
import { Sheet } from './components/UI'
import { spring } from './animations/Motion'
import { History } from './screens/History'
import { Log } from './screens/Log'
import { PrintSummary, Settings, type Confirmation } from './screens/Settings'
const Home = lazy(() => import('./screens/Home').then((m) => ({ default: m.Home })))
const Insights = lazy(() => import('./screens/Insights'))
const tabs = [
  ['Home', House],
  ['Log', SquarePlus],
  ['Insights', ChartColumn],
  ['Settings', Cog],
] as const
function Navigation({ screen, go }: { screen: Screen; go: (s: Screen) => void }) {
  return (
    <nav>
      <div>
        {tabs.map(([name, Icon]) => {
          const selected = (screen === 'History' ? 'Home' : screen) === name
          return (
            <button
              key={name}
              onClick={() => go(name)}
              aria-current={selected ? 'page' : undefined}
            >
              <span>
                {selected && <motion.span layoutId="current" transition={spring} />}
                <Icon size={23} strokeWidth={selected ? 2.1 : 1.7} />
              </span>
              {name}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
export default function App() {
  const { state, persist, error, report } = useJournal()
  const today = useToday()
  const [screen, setScreen] = useState<Screen>('Home')
  const [draft, prepare] = useState<Draft>({})
  const [entry, show] = useState<Entry>()
  const [confirmation, confirm] = useState<Confirmation>()
  const [message, notify] = useState('')
  const {
    needRefresh: [update, dismiss],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_, registration) {
      if (registration)
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden && navigator.onLine) void registration.update().catch(() => {})
        })
    },
  })
  const prefs = state?.prefs
  const data = state?.[prefs?.demo ? 'demo' : 'personal']
  const days = useMemo(() => (data ? daily(data) : []), [data])
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark =
        prefs?.theme === 'Dark' || ((!prefs || prefs.theme === 'System') && media.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      document
        .querySelector('meta[name=theme-color]')
        ?.setAttribute('content', dark ? '#14121b' : '#fafafc')
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [prefs])
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => notify(''), 2100)
    return () => clearTimeout(timer)
  }, [message])
  if (!state || !prefs || !data)
    return (
      <main className="loading">
        {error ? <p role="alert">{error}</p> : <img src="/logo.svg" alt="Loading" width={68} />}
      </main>
    )
  const editing = !!draft.entry && data.entries.some((e) => e.id === draft.entry?.id)
  function go(next: Screen, nextDraft: Draft = {}) {
    if (next === screen && screen === 'Log') return
    show(undefined)
    prepare(nextDraft)
    setScreen(next)
    window.scrollTo(0, 0)
  }
  async function write(next: Journal, text: string, destination?: Screen) {
    if (await persist({}, next)) {
      if (destination) go(destination)
      notify(text)
    }
  }
  function save(e: Entry) {
    const run = () => write(saveEntry(data!, e), 'Entry saved', 'Home')
    if (data!.emptyDays.includes(dayOf(e.at)))
      confirm({
        title: 'Replace day record?',
        message: 'This day is marked as having no movements. Saving will remove that mark.',
        action: 'Save entry',
        run,
      })
    else void run()
  }
  function empty(day: string) {
    if (data!.entries.some((e) => dayOf(e.at) === day)) {
      report('This day already has movements. Edit the entries in History first.')
      return
    }
    void write(markEmpty(data!, day), 'Day saved', 'Home')
  }
  return (
    <>
      {!prefs.started ? (
        <motion.main className="welcome" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="orb top" />
          <div className="orb bottom" />
          <div className="orb small" />
          <motion.div
            className="identity"
            initial={{ y: 12 }}
            animate={{ y: 0 }}
            transition={spring}
          >
            <img src="/logo.svg" alt="" />
            <h1>Scatbot Jeorge</h1>
          </motion.div>
          <motion.button
            whileTap={{ scale: 0.97 }}
            className="primary"
            onClick={() => persist({ started: true })}
          >
            Get started
            <ArrowRight size={20} />
          </motion.button>
        </motion.main>
      ) : (
        <>
          <main className={'app screen-' + screen}>
            {prefs.demo && (
              <button className="demo" onClick={() => go('Settings')}>
                Demo mode · Sample data
              </button>
            )}
            {update && screen !== 'Log' && (
              <div className="spread update">
                <button className="link" onClick={() => updateServiceWorker(true)}>
                  Update available · Reload
                </button>
                <button
                  className="round"
                  aria-label="Dismiss update"
                  onClick={() => dismiss(false)}
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <motion.div
              key={screen}
              className="stack"
              initial={{ opacity: 0.45, y: 7 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.19 }}
            >
              {screen === 'Home' && (
                <Suspense fallback={<p>Loading overview…</p>}>
                  <Home days={days} entries={data.entries} today={today} go={go} show={show} />
                </Suspense>
              )}
              {screen === 'Log' && (
                <Log
                  draft={draft}
                  editing={editing}
                  save={save}
                  empty={empty}
                  cancel={() => go('Home')}
                  history={() => go('History')}
                />
              )}
              {screen === 'History' && (
                <History
                  days={days}
                  today={today}
                  show={show}
                  back={() => go('Home')}
                  add={(day) => go('Log', { day })}
                  unmark={(day) =>
                    confirm({
                      title: 'Remove day record?',
                      message: 'This date will return to missing data.',
                      action: 'Remove',
                      run: () =>
                        write(
                          { ...data, emptyDays: data.emptyDays.filter((d) => d !== day) },
                          'Day removed',
                        ),
                    })
                  }
                />
              )}
              {screen === 'Insights' && (
                <Suspense fallback={<p>Loading charts…</p>}>
                  <Insights all={days} today={today} />
                </Suspense>
              )}
              {screen === 'Settings' && (
                <Settings
                  prefs={prefs}
                  data={data}
                  persist={persist}
                  confirm={confirm}
                  notify={notify}
                  report={report}
                  newDemo={!state.demo.revision}
                />
              )}
            </motion.div>
          </main>
          <Navigation go={go} screen={screen} />
          {screen === 'Settings' && <PrintSummary data={data} demo={prefs.demo} />}
        </>
      )}
      <AnimatePresence mode="wait">
        {entry ? (
          <Detail
            key={entry.id}
            entry={entry}
            close={() => show(undefined)}
            edit={(duplicate) =>
              go('Log', {
                entry: duplicate ? { ...entry, id: crypto.randomUUID(), at: now() } : entry,
              })
            }
            remove={() => {
              show(undefined)
              confirm({
                title: 'Delete entry?',
                message: 'This entry will be permanently removed.',
                action: 'Delete entry',
                run: () =>
                  write(
                    { ...data, entries: data.entries.filter((e) => e.id !== entry.id) },
                    'Entry deleted',
                  ),
              })
            }}
          />
        ) : confirmation ? (
          <Sheet key="confirm" title={confirmation.title} close={() => confirm(undefined)}>
            <p>{confirmation.message}</p>
            <button
              className="primary"
              onClick={() => {
                confirm(undefined)
                confirmation.run()
              }}
            >
              {confirmation.action}
            </button>
            <button className="secondary" onClick={() => confirm(undefined)}>
              Cancel
            </button>
          </Sheet>
        ) : null}
      </AnimatePresence>
      <AnimatePresence>
        {(error || message) && (
          <motion.button
            key={error || message}
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={spring}
            className="toast"
            onClick={() => {
              report('')
              notify('')
            }}
          >
            {error ? <X /> : <CheckCircle2 />}
            {error || message}
          </motion.button>
        )}
      </AnimatePresence>
    </>
  )
}
