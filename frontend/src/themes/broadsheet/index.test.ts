import { describe, expect, it } from 'vitest'
import { broadsheetTheme } from './index'

describe('broadsheetTheme', () => {
  it('is a fixed-scale 1600x900 canvas with an 800px floor', () => {
    expect(broadsheetTheme.canvas).toEqual({
      model: 'fixed-scale',
      designWidth: 1600,
      designHeight: 900,
      minViewportWidth: 800,
    })
  })

  it('ships Home, the Datebook (calendar), Media, The Record, The Profile, the Sporting Page (sports), Cameras, Health, and the Garage (cars) in this phase', () => {
    expect(Object.keys(broadsheetTheme.screens)).toEqual([
      'home',
      'calendar',
      'media',
      'media.album',
      'media.artist',
      'sports',
      'cameras',
      'health',
      'cars',
    ])
  })
})
