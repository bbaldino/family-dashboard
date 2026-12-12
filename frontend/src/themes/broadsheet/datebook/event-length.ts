import type { CalendarEvent } from '@/providers/google-calendar'
import { parseLocalDate } from '@/utils/date'

/**
 * How long a timed event runs — "20 min", "1 hr", "1 hr 30 min" — for the day
 * sheet's detail line. `null` when there is nothing true to say: an all-day
 * event, or an end that is missing, unparseable, or not after the start.
 */
export function formatEventLength(event: CalendarEvent): string | null {
  if (!event.start.dateTime || !event.end.dateTime) return null
  const ms = new Date(event.end.dateTime).getTime() - new Date(event.start.dateTime).getTime()
  if (!(ms > 0)) return null
  const minutes = Math.round(ms / 60_000)
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`
}

const CLOCK = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })
const WEEKDAY_CLOCK = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  hour: 'numeric',
  minute: '2-digit',
})
const LAST_DAY = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})

/**
 * When an event ends, for the day sheet: "Until 9:45 AM", "Until Thu 1:00 AM"
 * for one that runs past midnight, "Through Fri, Oct 16" for an all-day event
 * spanning days. `null` for a one-day all-day event (its day is the sheet's)
 * and for an end that's missing or not after the start.
 */
export function formatEventEnd(event: CalendarEvent): string | null {
  if (event.start.date && event.end.date) {
    // Google's all-day end is exclusive: the day after the last one.
    const last = parseLocalDate(event.end.date)
    last.setDate(last.getDate() - 1)
    if (!(last > parseLocalDate(event.start.date))) return null
    return `Through ${LAST_DAY.format(last)}`
  }
  if (!event.start.dateTime || !event.end.dateTime) return null
  const start = new Date(event.start.dateTime)
  const end = new Date(event.end.dateTime)
  if (!(end > start)) return null
  const sameDay = end.toDateString() === start.toDateString()
  return `Until ${(sameDay ? CLOCK : WEEKDAY_CLOCK).format(end).replace(',', '')}`
}
