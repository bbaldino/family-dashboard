import { describe, expect, it } from 'vitest'
import {
  accordClimateData,
  defaultSettings,
  hondaCelsius,
  nextSeatLevel,
  santaFeStartData,
  seasonMode,
  type ClimateSettings,
} from './climate'

const SETTINGS: ClimateSettings = {
  tempF: 74,
  runMinutes: 15,
  frontDefrost: true,
  rearDefrost: true,
  wheel: true,
  driverSeat: 3,
  passengerSeat: 1,
}

describe('seasonMode', () => {
  it('warms from October through April', () => {
    expect(seasonMode(new Date(2026, 11, 14))).toBe('warm')
    expect(seasonMode(new Date(2026, 3, 30))).toBe('warm')
    expect(seasonMode(new Date(2026, 9, 1))).toBe('warm')
  })

  it('cools from May through September', () => {
    expect(seasonMode(new Date(2026, 4, 1))).toBe('cool')
    expect(seasonMode(new Date(2026, 8, 30))).toBe('cool')
  })
})

describe('nextSeatLevel', () => {
  it('cycles off, low, medium, high, off', () => {
    expect([0, 1, 2, 3].map((l) => nextSeatLevel(l as 0 | 1 | 2 | 3))).toEqual([1, 2, 3, 0])
  })
})

describe('santaFeStartData', () => {
  it('maps the settings onto kia_uvo.start_climate', () => {
    expect(santaFeStartData('warm', SETTINGS)).toEqual({
      climate: true,
      temperature: 74,
      duration: 15,
      defrost: true,
      heating: '4',
      flseat: '8',
      frseat: '6',
    })
  })

  it('uses the cooling seat codes in cool mode', () => {
    const data = santaFeStartData('cool', { ...SETTINGS, driverSeat: 1, passengerSeat: 3 })
    expect(data.flseat).toBe('3')
    expect(data.frseat).toBe('5')
  })

  it('packs rear window and wheel into one heating code', () => {
    const heating = (rearDefrost: boolean, wheel: boolean) =>
      santaFeStartData('warm', { ...SETTINGS, rearDefrost, wheel }).heating
    expect(heating(true, true)).toBe('4')
    expect(heating(true, false)).toBe('2')
    expect(heating(false, true)).toBe('3')
    expect(heating(false, false)).toBe('0')
  })

  it('sends an off seat as 0', () => {
    expect(santaFeStartData('warm', { ...SETTINGS, passengerSeat: 0 }).frseat).toBe('0')
  })
})

describe('hondaCelsius', () => {
  it('converts to whole degrees Celsius', () => {
    expect(hondaCelsius(72)).toBe('22')
    expect(hondaCelsius(68)).toBe('20')
  })

  it("clamps to Honda's 16–28 range", () => {
    expect(hondaCelsius(55)).toBe('16')
    expect(hondaCelsius(90)).toBe('28')
  })
})

describe('accordClimateData', () => {
  it('maps the settings onto hondalink.set_climate', () => {
    expect(accordClimateData('warm', SETTINGS)).toEqual({
      temp: '23',
      seat_dr: 'High Heat',
      seat_as: 'Low Heat',
      wheel: 'HSW ON',
      defrost_f: 'MANUAL DEF ON',
      defrost_r: 'RRDEF ON',
    })
  })

  it('turns everything off that is off, and cools seats in cool mode', () => {
    expect(
      accordClimateData('cool', {
        ...defaultSettings('cool'),
        driverSeat: 2,
        passengerSeat: 0,
      }),
    ).toEqual({
      temp: '20',
      seat_dr: 'Medium Fan/Cooling',
      seat_as: 'OFF',
      wheel: 'HSW OFF',
      defrost_f: 'MANUAL DEF OFF',
      defrost_r: 'RRDEF OFF',
    })
  })
})
