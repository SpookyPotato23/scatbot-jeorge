const pad = (value: number) => String(value).padStart(2, '0')
export const localDate = (date = new Date()) =>
  [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
export function now() {
  const time = new Date()
  return localDate(time) + 'T' + pad(time.getHours()) + ':' + pad(time.getMinutes())
}
export const dateOf = (day: string) => new Date(day + 'T12:00')
export function shift(day: string, n: number) {
  const date = dateOf(day)
  date.setDate(date.getDate() + n)
  return localDate(date)
}
export function format(
  day: string,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' },
) {
  return dateOf(day).toLocaleDateString('en-US', options)
}
export const clock = (at: string) =>
  new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
export const dayOf = (at: string) => at.slice(0, 10)
export const distance = (start: string, end: string) =>
  Math.round((+dateOf(end) - +dateOf(start)) / 86400000)
