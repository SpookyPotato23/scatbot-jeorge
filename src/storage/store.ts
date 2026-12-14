import { openDB } from 'idb'
import { z } from 'zod'
import { journalSchema, themes, type Journal, type Mode, type Entry } from '../types'
import { dayOf, now, shift } from '../dates'

export const preferences = z.strictObject({
  theme: z.enum(themes),
  started: z.boolean(),
  demo: z.boolean(),
})
export type Preferences = z.infer<typeof preferences>
const defaults: Preferences = { theme: 'System', started: false, demo: false }
const connect = () =>
  openDB('scatbot-jeorge', 1, {
    upgrade(db) {
      db.createObjectStore('local')
    },
  })
let connection: ReturnType<typeof connect> | undefined
const database = () => (connection ??= connect())
export type Snapshot = Journal & { revision: number }
export async function load() {
  const db = await database()
  const tx = db.transaction('local')
  const [prefs, personal, demo] = await Promise.all(
    ['prefs', 'personal', 'demo'].map((k) => tx.store.get(k)),
  )
  return {
    prefs: preferences.parse(prefs ?? defaults),
    personal: readJournal(personal),
    demo: readJournal(demo),
  }
}
function readJournal(data?: Snapshot): Snapshot {
  if (!data) return { entries: [], emptyDays: [], revision: 0 }
  const { revision, ...journal } = data
  return { ...journalSchema.parse(journal), revision }
}
export async function setPrefs(prefs: Preferences) {
  await (await database()).put('local', preferences.parse(prefs), 'prefs')
}
export function saveEntry(journal: Journal, entry: Entry): Journal {
  return {
    entries: [entry, ...journal.entries.filter((e) => e.id !== entry.id)].sort((a, b) =>
      b.at.localeCompare(a.at),
    ),
    emptyDays: journal.emptyDays.filter((day) => day !== dayOf(entry.at)),
  }
}
export function markEmpty(journal: Journal, day: string): Journal {
  if (journal.entries.some((e) => dayOf(e.at) === day)) throw Error('This day already has entries.')
  return { entries: journal.entries, emptyDays: [...new Set([...journal.emptyDays, day])] }
}
export async function commit(
  mode: Mode,
  revision: number,
  { entries, emptyDays }: Journal,
  prefs?: Preferences,
) {
  const next = { ...journalSchema.parse({ entries, emptyDays }), revision: revision + 1 }
  const settings = prefs && preferences.parse(prefs)
  const tx = (await database()).transaction('local', 'readwrite')
  const previous: Snapshot | undefined = await tx.store.get(mode)
  if ((previous?.revision ?? 0) !== revision)
    throw Error('Records changed in another window. Reload before saving.')
  await tx.store.put(next, mode)
  if (settings) await tx.store.put(settings, 'prefs')
  await tx.done
  return next
}
export function sample(): Journal {
  const entries: Entry[] = [],
    emptyDays: string[] = []
  const today = dayOf(now())
  for (let i = 0; i < 96; i++) {
    const day = shift(today, -i)
    if (i % 13 === 9) {
      emptyDays.push(day)
      continue
    }
    if (i % 17 === 12) continue
    const count = i % 5 === 2 ? 3 : i % 3 === 0 ? 2 : 1
    for (let j = 0; j < count; j++) {
      const seed = i * 13 + j * 17
      const roughness = 2 + (seed % 4) + (i >= 15 ? 3 : 0)
      const bleeding = seed % 8 === 1 ? 1 : roughness >= 7 && i % 3 !== 0 ? (seed % 2) + 1 : 0
      const at = day + 'T' + ['07:24', '11:42', '16:08'][j]
      if (at <= now())
        entries.push({
          id: 'sample-' + i + '-' + j,
          at,
          bleeding,
          roughness,
          pain: bleeding + (seed % 3),
          stool: 2 + (seed % 5),
          strain: seed % 3 === 1,
          wipes: (seed % 6) + 2,
          minutes: 3 + (seed % 9),
        })
    }
  }
  return { entries: entries.reverse().sort((a, b) => b.at.localeCompare(a.at)), emptyDays }
}
