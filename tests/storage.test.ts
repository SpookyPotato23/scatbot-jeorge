import 'fake-indexeddb/auto'
import { test, expect } from 'vitest'
import { commit, load, markEmpty, saveEntry } from '../src/storage/store'
import { restore, backup, csv } from '../src/storage/export'
const day = '2026-01-01'
const item = { id: 'abc', at: day + 'T11:00', bleeding: 1, notes: '=SUM(1,2) "test"' }
const data = saveEntry({ entries: [], emptyDays: [day] }, item)
test('replaces day marks, edits by ID and prevents contradictions', () => {
  expect(data.emptyDays).toEqual([])
  expect(saveEntry(data, { ...item, bleeding: 0 }).entries).toHaveLength(1)
  expect(() => markEmpty(data, day)).toThrow()
})
test('round trips backups and rejects incompatible or invalid data', () => {
  const file = backup('personal', 'Dark', data)
  expect(restore(file, 'personal')).toMatchObject({ journal: data, theme: 'Dark' })
  expect(() => restore(file, 'demo')).toThrow()
  expect(() => restore(file.replace('"bleeding": 1', '"bleeding": 8'), 'personal')).toThrow()
  expect(() => backup('demo', 'Light', { ...data, emptyDays: [day] })).toThrow()
  expect(() => backup('demo', 'Light', { ...data, entries: [item, item] })).toThrow()
  expect(csv(data, 'personal')).toContain(`"'=SUM(1,2) ""test"""`)
})
test('isolates datasets and rejects stale writes', async () => {
  await commit('personal', 0, data)
  await commit('demo', 0, markEmpty({ entries: [], emptyDays: [] }, day), {
    theme: 'Light',
    demo: true,
    started: true,
  })
  await expect(commit('personal', 0, { entries: [], emptyDays: [] })).rejects.toThrow(
    /another window/,
  )
  const state = await load()
  expect(state.personal.entries).toEqual([item])
  expect(state.demo.entries).toEqual([])
  expect(state.demo.emptyDays).toEqual([day])
  expect(state.prefs.demo).toBe(true)
})
