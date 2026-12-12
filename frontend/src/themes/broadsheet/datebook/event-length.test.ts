import { describe, expect, it } from 'vitest'
import type { CalendarEvent } from '@/providers/google-calendar'
import { formatEventEnd, formatEventLength } from './event-length'

const timed = (start: string, end?: string): CalendarEvent => ({
  id: 'e',
  start: { dateTime: start },
  end: end ? { dateTime: end } : {},
})

describe('formatEventLength', () => {
  it('reads minutes under an hour', () => {
    expect(formatEventLength(timed('2026-10-14T07:15:00', '2026-10-14T07:35:00'))).toBe('20 min')
  })

  it('reads whole hours without a minutes part', () => {
    expect(formatEventLength(timed('2026-10-14T16:00:00', '2026-10-14T17:00:00'))).toBe('1 hr')
    expect(formatEventLength(timed('2026-10-14T09:00:00', '2026-10-14T12:00:00'))).toBe('3 hr')
  })

  it('reads hours and minutes together', () => {
    expect(formatEventLength(timed('2026-10-14T19:00:00', '2026-10-14T20:30:00'))).toBe(
      '1 hr 30 min',
    )
  })

  it('has nothing to say about an all-day event', () => {
    const event: CalendarEvent = {
      id: 'e',
      start: { date: '2026-10-14' },
      end: { date: '2026-10-15' },
    }
    expect(formatEventLength(event)).toBeNull()
  })

  it('has nothing to say when the end is missing, unparseable, or not after the start', () => {
    expect(formatEventLength(timed('2026-10-14T09:00:00'))).toBeNull()
    expect(formatEventLength(timed('2026-10-14T09:00:00', 'nonsense'))).toBeNull()
    expect(formatEventLength(timed('2026-10-14T09:00:00', '2026-10-14T09:00:00'))).toBeNull()
  })
})

describe('formatEventEnd', () => {
  it('gives a timed event its end time', () => {
    expect(formatEventEnd(timed('2026-10-14T09:00:00', '2026-10-14T09:45:00'))).toBe(
      'Until 9:45 AM',
    )
  })

  it('names the day when a timed event ends on another', () => {
    expect(formatEventEnd(timed('2026-10-14T22:00:00', '2026-10-15T01:00:00'))).toBe(
      'Until Thu 1:00 AM',
    )
  })

  it('gives a multi-day all-day event its last day — Google’s end date is the day after', () => {
    const event: CalendarEvent = {
      id: 'e',
      start: { date: '2026-10-14' },
      end: { date: '2026-10-17' },
    }
    expect(formatEventEnd(event)).toBe('Through Fri, Oct 16')
  })

  it('has nothing to say about a one-day all-day event, or a missing end', () => {
    const oneDay: CalendarEvent = {
      id: 'e',
      start: { date: '2026-10-14' },
      end: { date: '2026-10-15' },
    }
    expect(formatEventEnd(oneDay)).toBeNull()
    expect(formatEventEnd(timed('2026-10-14T09:00:00'))).toBeNull()
    expect(formatEventEnd(timed('2026-10-14T09:00:00', '2026-10-14T09:00:00'))).toBeNull()
  })
})
