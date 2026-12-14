import { z } from 'zod'
import { dayOf } from './dates'
export const levels = ['None', 'Light', 'Moderate', 'Heavy'] as const
export const appearances = [
  'Bright red',
  'Dark red',
  'Black or tarry stool',
  'Not observed',
  'Unsure',
] as const
export const locations = [
  'Toilet paper',
  'Stool surface',
  'Mixed with stool',
  'Toilet water',
  'Unsure',
] as const
export const bristol = [
  'Separate hard lumps',
  'Lumpy sausage',
  'Sausage with cracks',
  'Smooth, soft sausage',
  'Soft blobs with clear edges',
  'Fluffy, mushy pieces',
  'Watery, no solid pieces',
]
export const themes = ['Light', 'Dark', 'System'] as const
const integer = (min: number, max: number) => z.number().int().min(min).max(max)
export const entrySchema = z.strictObject({
  id: z.string().min(1).max(100),
  at: z.iso.datetime({ local: true, precision: -1 }).refine((s) => s.length === 16 && s >= '1900'),
  bleeding: integer(0, 3),
  appearance: z.enum(appearances).optional(),
  location: z.enum(locations).optional(),
  roughness: integer(1, 10).optional(),
  pain: integer(0, 10).optional(),
  stool: integer(1, 7).optional(),
  strain: z.boolean().optional(),
  wipes: integer(0, 999).optional(),
  minutes: integer(0, 1440).optional(),
  notes: z.string().max(5000).optional(),
})
export const journalSchema = z
  .strictObject({
    entries: z.array(entrySchema),
    emptyDays: z.array(z.iso.date().refine((s) => s >= '1900')),
  })
  .refine(({ entries, emptyDays }) => {
    const empty = new Set(emptyDays)
    return (
      empty.size === emptyDays.length &&
      new Set(entries.map((e) => e.id)).size === entries.length &&
      !entries.some((e) => empty.has(dayOf(e.at)))
    )
  })
export type Entry = z.infer<typeof entrySchema>
export type Journal = z.infer<typeof journalSchema>
export type Theme = (typeof themes)[number]
export type Mode = 'personal' | 'demo'
export type Screen = 'Home' | 'Log' | 'History' | 'Insights' | 'Settings'
export type Draft = { entry?: Entry; day?: string }
