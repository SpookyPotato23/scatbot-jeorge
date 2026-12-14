import { useState, useEffect } from 'react'
import { commit, load, setPrefs, type Preferences } from '../storage/store'
import type { Journal, Mode } from '../types'
import { localDate } from '../dates'

export function useToday() {
  const [today, set] = useState(localDate())
  useEffect(() => {
    const tick = () => set(localDate())
    const timer = setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return today
}
export function useJournal() {
  const [state, set] = useState<Awaited<ReturnType<typeof load>>>()
  const [error, report] = useState('')
  useEffect(() => {
    load()
      .then(set)
      .catch(() => report('Unable to read local storage. Check browser permissions and reload.'))
  }, [])
  async function persist(patch: Partial<Preferences>, data?: Journal) {
    if (!state) return false
    const prefs = { ...state.prefs, ...patch }
    const mode: Mode = prefs.demo ? 'demo' : 'personal'
    try {
      if (data) {
        const next = await commit(
          mode,
          state[mode].revision,
          data,
          Object.keys(patch).length ? prefs : undefined,
        )
        set((prev) => ({ ...prev!, prefs, [mode]: next }))
      } else {
        await setPrefs(prefs)
        set((prev) => ({ ...prev!, prefs }))
      }
      return true
    } catch (err) {
      report(
        err instanceof Error && err.message.startsWith('Records changed')
          ? err.message
          : 'Could not save. Check available storage and field values.',
      )
      return false
    }
  }
  return { state, persist, error, report }
}
