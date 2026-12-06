import { describe, expect, it } from 'vitest'
import { parseSpoilerFree, toggleSpoilerFree } from './spoiler-free'

describe('parseSpoilerFree', () => {
  it('reads the stored list of game ids', () => {
    expect([...parseSpoilerFree('["g1","g2"]')]).toEqual(['g1', 'g2'])
  })

  it('treats a missing, unparseable or wrongly shaped value as nothing hidden', () => {
    expect(parseSpoilerFree(undefined).size).toBe(0)
    expect(parseSpoilerFree('').size).toBe(0)
    expect(parseSpoilerFree('not json').size).toBe(0)
    expect(parseSpoilerFree('{"g1":true}').size).toBe(0)
    expect([...parseSpoilerFree('["g1",2,null]')]).toEqual(['g1'])
  })
})

describe('toggleSpoilerFree', () => {
  it('hides a game that was showing, and shows one that was hidden', () => {
    expect(toggleSpoilerFree(new Set(), 'g1', ['g1', 'g2'])).toEqual(['g1'])
    expect(toggleSpoilerFree(new Set(['g1', 'g2']), 'g1', ['g1', 'g2'])).toEqual(['g2'])
  })

  it('forgets games no longer on the page, so the list never grows', () => {
    expect(toggleSpoilerFree(new Set(['old', 'g1']), 'g2', ['g1', 'g2'])).toEqual(['g1', 'g2'])
  })
})
