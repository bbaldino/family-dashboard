/** Older than this, a car's numbers are shown as stale — they're whatever it
 *  last said, and the page doesn't wake it on its own. */
export const STALE_AFTER_MS = 3 * 60 * 60 * 1000

const time = (d: Date) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

function sameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString()
}

/** "just now", "38 min ago", "2 h ago", "yesterday, 1:10 PM", "Thu, 1:10 PM". */
export function updatedText(updated: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - updated.getTime()) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (sameDay(updated, now)) return `${Math.floor(minutes / 60)} h ago`
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (sameDay(updated, yesterday)) return `yesterday, ${time(updated)}`
  return `${updated.toLocaleDateString('en-US', { weekday: 'short' })}, ${time(updated)}`
}

export function isStale(updated: Date, now: Date): boolean {
  return now.getTime() - updated.getTime() > STALE_AFTER_MS
}

/** Whole minutes left of a run that started at `start` and asked for
 *  `minutes`, or null once it should be over. */
export function minutesLeft(start: Date, minutes: number, now: Date): number | null {
  const left = Math.ceil(minutes - (now.getTime() - start.getTime()) / 60_000)
  return left > 0 ? left : null
}

export { time as clockTime }
