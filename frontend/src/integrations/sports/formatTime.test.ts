import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatFinalDate, formatNewsAge, formatUpcomingTime } from './formatTime'

// The suite pins TZ to America/Los_Angeles (`vite.config.ts`), so these
// assertions are about a fixed zone rather than the machine's.
describe('formatFinalDate', () => {
  it('names the weekday and date of the game', () => {
    expect(formatFinalDate('2026-08-09T20:10:00Z')).toBe('Sun, Aug 9')
  })

  // The case that matters on a Pacific evening: 02:10Z on the 11th is 7:10pm
  // on the 10th locally. Rendering the UTC date would file a Monday night
  // game under Tuesday, and saying which day the game was is the whole reason
  // the strip carries a date.
  it('uses the local day, not the UTC one', () => {
    expect(formatFinalDate('2026-08-11T02:10:00Z')).toBe('Mon, Aug 10')
  })

  it('returns an empty string rather than the words "Invalid Date"', () => {
    expect(formatFinalDate('not a date')).toBe('')
  })
})

describe('formatNewsAge', () => {
  const now = new Date('2026-09-28T18:00:00Z')
  it('counts minutes, then hours', () => {
    expect(formatNewsAge('2026-09-28T17:48:00Z', now)).toBe('12M AGO')
    expect(formatNewsAge('2026-09-28T13:00:00Z', now)).toBe('5H AGO')
  })
  it('names yesterday by calendar day, then counts days', () => {
    expect(formatNewsAge('2026-09-27T12:00:00Z', now)).toBe('YESTERDAY')
    expect(formatNewsAge('2026-09-25T12:00:00Z', now)).toBe('3D AGO')
  })
  it('reads nothing for a missing or bad date', () => {
    expect(formatNewsAge('', now)).toBe('')
    expect(formatNewsAge('not a date', now)).toBe('')
  })
})

describe('formatUpcomingTime', () => {
  afterEach(() => vi.useRealTimers())
  const at = (iso: string) => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(iso))
  }

  it('says Today for a game later on the same calendar day', () => {
    at('2026-12-16T17:00:00Z') // 9:00 AM local
    expect(formatUpcomingTime('2026-12-17T01:15:00Z')).toBe('Today 5:15 PM')
  })

  // The bug: a game under 12 hours off read "Today" even across midnight, so
  // an evening look at tomorrow's early kickoff called it today's.
  it('says Tomorrow for a game after midnight, however soon', () => {
    at('2026-12-17T06:00:00Z') // 10:00 PM local, the 16th — 11½ hours out
    expect(formatUpcomingTime('2026-12-17T17:30:00Z')).toBe('Tomorrow 9:30 AM')
  })

  it('names the weekday further out', () => {
    at('2026-12-16T17:00:00Z')
    expect(formatUpcomingTime('2026-12-19T21:25:00Z')).toBe('Sat 1:25 PM')
  })
})
