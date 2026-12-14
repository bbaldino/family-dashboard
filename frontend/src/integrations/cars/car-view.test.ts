import { describe, expect, it } from 'vitest'
import { accordView, santaFeView, type Entities } from './car-view'

const s = (state: string, extra: Record<string, unknown> = {}) => ({ state, ...extra })

/** Both cars as Home Assistant reported them on 2026-12-14. */
const SANTA_FE: Entities = {
  'sensor.2025_santa_fe_hybrid_fuel_level': s('100'),
  'sensor.2025_santa_fe_hybrid_fuel_driving_range': s('539'),
  'sensor.2025_santa_fe_hybrid_odometer': s('11778.0'),
  'sensor.2025_santa_fe_hybrid_last_updated_at': s('2026-12-14T15:07:02+00:00'),
  'sensor.2025_santa_fe_hybrid_car_battery_level': s('80'),
  'binary_sensor.2025_santa_fe_hybrid_locked': s('on'),
  'lock.2025_santa_fe_hybrid_door_lock': s('unlocked'),
  'binary_sensor.2025_santa_fe_hybrid_engine': s('off'),
  'switch.2025_santa_fe_hybrid_climate': s('off'),
  'climate.2025_santa_fe_hybrid_climate_control': s('off', {
    attributes: { min_temp: 62, max_temp: 82 },
  }),
  'binary_sensor.2025_santa_fe_hybrid_front_left_door': s('off'),
  'binary_sensor.2025_santa_fe_hybrid_front_right_door': s('off'),
  'binary_sensor.2025_santa_fe_hybrid_back_left_door': s('off'),
  'binary_sensor.2025_santa_fe_hybrid_back_right_door': s('off'),
  'binary_sensor.2025_santa_fe_hybrid_trunk': s('off'),
  'binary_sensor.2025_santa_fe_hybrid_hood': s('off'),
  'binary_sensor.2025_santa_fe_hybrid_front_left_window': s('off'),
  'binary_sensor.2025_santa_fe_hybrid_front_right_window': s('off'),
  'binary_sensor.2025_santa_fe_hybrid_back_left_window': s('off'),
  'binary_sensor.2025_santa_fe_hybrid_back_right_window': s('off'),
  'sensor.2025_santa_fe_hybrid_tire_pressure_front_left': s('31.0'),
  'sensor.2025_santa_fe_hybrid_tire_pressure_front_right': s('31.0'),
  'sensor.2025_santa_fe_hybrid_tire_pressure_rear_left': s('30.0'),
  'sensor.2025_santa_fe_hybrid_tire_pressure_rear_right': s('31.0'),
  'binary_sensor.2025_santa_fe_hybrid_tire_pressure_all': s('off'),
}

const ACCORD: Entities = {
  'sensor.2026_accord_sedan_fuel_level': s('66'),
  'sensor.2026_accord_sedan_range': s('372'),
  'sensor.2026_accord_sedan_odometer': s('156'),
  'sensor.2026_accord_sedan_last_update': s('2026-12-13T21:10:02+00:00'),
  'sensor.2026_accord_sedan_cabin_temperature': s('82.4'),
  'sensor.2026_accord_sedan_oil_life': s('100'),
  'lock.2026_accord_sedan_doors': s('locked'),
  'sensor.2026_accord_sedan_remote_engine_status': s('OFF'),
  'climate.2026_accord_sedan_climate': s('off', { attributes: { min_temp: 61, max_temp: 82 } }),
  'binary_sensor.2026_accord_sedan_any_door_open': s('off'),
  'binary_sensor.2026_accord_sedan_trunk_open': s('off'),
  'binary_sensor.2026_accord_sedan_hood_open': s('off'),
  'binary_sensor.2026_accord_sedan_any_window_open': s('off'),
}

describe('santaFeView', () => {
  it('reads the car as reported', () => {
    const view = santaFeView(SANTA_FE)
    expect(view).toMatchObject({
      fuelPercent: 100,
      rangeMiles: 539,
      odometerMiles: 11778,
      updatedAt: new Date('2026-12-14T15:07:02Z'),
      running: false,
      runningSince: null,
      tempRange: { min: 62, max: 82 },
      runTime: { adjustable: true, min: 1, max: 30 },
    })
    expect(view.readings).toEqual([
      { label: 'Doors', value: 'All shut', tone: 'ok' },
      { label: 'Windows', value: 'All up', tone: 'ok' },
      { label: 'Tires', value: '30–31', unit: 'PSI', tone: 'ok' },
      { label: '12V battery', value: '80', unit: '%' },
    ])
  })

  /** The lock entity said "unlocked" while the car was locked. */
  it('takes the lock state from the binary sensor, not the lock entity', () => {
    expect(santaFeView(SANTA_FE).locked).toBe(true)
    expect(
      santaFeView({ ...SANTA_FE, 'binary_sensor.2025_santa_fe_hybrid_locked': s('off') }).locked,
    ).toBe(false)
  })

  it('names the one thing that is open', () => {
    const view = santaFeView({ ...SANTA_FE, 'binary_sensor.2025_santa_fe_hybrid_trunk': s('on') })
    expect(view.readings[0]).toEqual({ label: 'Doors', value: 'Trunk open', tone: 'warn' })
  })

  it('counts several open', () => {
    const view = santaFeView({
      ...SANTA_FE,
      'binary_sensor.2025_santa_fe_hybrid_trunk': s('on'),
      'binary_sensor.2025_santa_fe_hybrid_front_left_door': s('on'),
    })
    expect(view.readings[0].value).toBe('2 open')
  })

  it('flags tires when the car warns about them', () => {
    const view = santaFeView({
      ...SANTA_FE,
      'binary_sensor.2025_santa_fe_hybrid_tire_pressure_all': s('on'),
    })
    expect(view.readings[2].tone).toBe('warn')
  })

  it('shows nothing it was not told', () => {
    const view = santaFeView({})
    expect(view.fuelPercent).toBeNull()
    expect(view.locked).toBeNull()
    expect(view.readings.map((r) => r.value)).toEqual([null, null, null, null])
    expect(view.tempRange).toEqual({ min: 62, max: 82 })
  })

  it('is running when the engine or the climate is on, since the engine started', () => {
    const view = santaFeView({
      ...SANTA_FE,
      'binary_sensor.2025_santa_fe_hybrid_engine': s('on', {
        last_changed: '2026-12-14T15:52:00Z',
      }),
    })
    expect(view.running).toBe(true)
    expect(view.runningSince).toEqual(new Date('2026-12-14T15:52:00Z'))
    expect(
      santaFeView({ ...SANTA_FE, 'switch.2025_santa_fe_hybrid_climate': s('on') }).running,
    ).toBe(true)
  })
})

describe('accordView', () => {
  it('reads the car as reported', () => {
    const view = accordView(ACCORD)
    expect(view).toMatchObject({
      fuelPercent: 66,
      rangeMiles: 372,
      odometerMiles: 156,
      locked: true,
      running: false,
      tempRange: { min: 61, max: 82 },
      runTime: { adjustable: false, minutes: 10 },
    })
    expect(view.readings).toEqual([
      { label: 'Doors', value: 'All shut', tone: 'ok' },
      { label: 'Windows', value: 'All up', tone: 'ok' },
      { label: 'Cabin', value: '82°', unit: 'F' },
      { label: 'Oil life', value: '100', unit: '%', tone: undefined },
    ])
  })

  it('is running once Honda reports the remote start, since it started', () => {
    // As the Accord reported its first remote start, 2026-12-14.
    const view = accordView({
      ...ACCORD,
      'sensor.2026_accord_sedan_remote_engine_status': s('ENGINE START IG RUN', {
        last_changed: '2026-12-14T18:55:25Z',
      }),
    })
    expect(view.running).toBe(true)
    expect(view.runningSince).toEqual(new Date('2026-12-14T18:55:25Z'))
  })

  it('is not running when Honda reports it off, stopped or not at all', () => {
    for (const state of ['OFF', 'ENGINE STOP', 'unknown', 'unavailable']) {
      const view = accordView({
        ...ACCORD,
        'sensor.2026_accord_sedan_remote_engine_status': s(state, {
          last_changed: '2026-12-14T18:55:25Z',
        }),
      })
      expect(view.running, state).toBe(false)
      expect(view.runningSince, state).toBeNull()
    }
  })

  it('treats an unknown lock as unknown', () => {
    expect(accordView({ ...ACCORD, 'lock.2026_accord_sedan_doors': s('unavailable') }).locked).toBe(
      null,
    )
  })

  it('warns when oil life is low', () => {
    const view = accordView({ ...ACCORD, 'sensor.2026_accord_sedan_oil_life': s('10') })
    expect(view.readings[3].tone).toBe('warn')
  })
})
