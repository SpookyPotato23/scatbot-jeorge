import { z } from 'zod'
import { journalSchema, levels, themes, type Mode, type Journal, type Theme } from '../types'
import { localDate } from '../dates'
const backupSchema = z.strictObject({
  app: z.literal('scatbot-jeorge'),
  version: z.literal(1),
  mode: z.enum(['personal', 'demo']),
  theme: z.enum(themes),
  journal: journalSchema,
})
export function backup(mode: Mode, theme: Theme, { entries, emptyDays }: Journal) {
  return JSON.stringify(
    backupSchema.parse({
      app: 'scatbot-jeorge',
      version: 1,
      mode,
      theme,
      journal: { entries, emptyDays },
    }),
    null,
    2,
  )
}
export function restore(data: string, mode: Mode) {
  const parsed = backupSchema.parse(JSON.parse(data))
  if (parsed.mode !== mode) throw Error('Switch to the matching data mode before restoring.')
  parsed.journal.entries.sort((a, b) => b.at.localeCompare(a.at))
  return parsed
}
function cell(value: unknown) {
  const str = String(value ?? '')
  return '"' + (/^\s*[=+@-]/.test(str) ? "'" : '') + str.replaceAll('"', '""') + '"'
}
export function csv({ entries, emptyDays }: Journal, mode: Mode) {
  const rows: unknown[][] = entries.map((e) => [
    e.at,
    mode,
    'Movement',
    levels[e.bleeding],
    e.appearance,
    e.location,
    e.roughness,
    e.stool,
    e.pain,
    e.strain,
    e.wipes,
    e.minutes,
    e.notes,
  ])
  for (const day of emptyDays) rows.push([day, mode, 'No bowel movements', ...Array(10).fill('')])
  return [
    'Local time,Mode,Record,Bleeding,Appearance,Location,Roughness,Bristol type,Pain,Straining,Wipes,Minutes,Notes',
    ...rows.map((row) => row.map(cell).join(',')),
  ].join('\r\n')
}
export function download(text: string, extension: 'csv' | 'json', mode: Mode) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([text], { type: extension === 'csv' ? 'text/csv;charset=utf-8' : 'application/json' }),
  )
  a.download = 'scatbot-' + mode + '-' + localDate() + '.' + extension
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
