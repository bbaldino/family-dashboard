import { describe, expect, it } from 'vitest'
import { isStale, minutesLeft, updatedText } from './car-text'

const NOW = new Date(2026, 11, 14, 7, 45)
const at = (h: number, m: number, day = 14) => new Date(2026, 11, day, h, m)

describe('updatedText', () => {
  it('reads like a person would say it', () => {
    expect(updatedText(at(7, 45), NOW)).toBe('just now')
    expect(updatedText(at(7, 7), NOW)).toBe('38 min ago')
    expect(updatedText(at(5, 30), NOW)).toBe('2 h ago')
    expect(updatedText(at(13, 10, 13), NOW)).toBe('yesterday, 1:10 PM')
    expect(updatedText(at(13, 10, 10), NOW)).toBe('Thu, 1:10 PM')
  })
})

describe('isStale', () => {
  it('turns stale after three hours', () => {
    expect(isStale(at(4, 46), NOW)).toBe(false)
    expect(isStale(at(4, 44), NOW)).toBe(true)
  })
})

describe('minutesLeft', () => {
  it('counts down whole minutes, then stops', () => {
    expect(minutesLeft(at(7, 42), 10, NOW)).toBe(7)
    expect(minutesLeft(at(7, 35), 10, NOW)).toBeNull()
  })
})
