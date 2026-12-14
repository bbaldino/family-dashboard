/** What a remote start asks the cabin for: warming it in winter, cooling it
 *  in summer. Each car keeps its own settings per mode. */
export type ClimateMode = 'warm' | 'cool'

/** A seat heater/ventilator level: off, low, medium, high. The mode decides
 *  whether a level heats or cools. */
export type SeatLevel = 0 | 1 | 2 | 3

export interface ClimateSettings {
  tempF: number
  /** Only the Santa Fe takes a run time; the Accord runs for as long as
   *  Honda decides (10 minutes). */
  runMinutes: number
  frontDefrost: boolean
  rearDefrost: boolean
  wheel: boolean
  driverSeat: SeatLevel
  passengerSeat: SeatLevel
}

export function defaultSettings(mode: ClimateMode): ClimateSettings {
  return mode === 'warm'
    ? {
        tempF: 72,
        runMinutes: 10,
        frontDefrost: true,
        rearDefrost: false,
        wheel: true,
        driverSeat: 2,
        passengerSeat: 0,
      }
    : {
        tempF: 68,
        runMinutes: 10,
        frontDefrost: false,
        rearDefrost: false,
        wheel: false,
        driverSeat: 2,
        passengerSeat: 0,
      }
}

/** Cooling from May through September, warming the rest of the year — the
 *  mode the page opens in, so the usual start is just a hold. */
export function seasonMode(now: Date): ClimateMode {
  const month = now.getMonth()
  return month >= 4 && month <= 8 ? 'cool' : 'warm'
}

export function nextSeatLevel(level: SeatLevel): SeatLevel {
  return ((level + 1) % 4) as SeatLevel
}

/** kia_uvo's seat codes: 3–5 cool low→high, 6–8 heat low→high. Strings,
 *  as Home Assistant's own service form sends them. */
function santaFeSeat(mode: ClimateMode, level: SeatLevel): string {
  if (level === 0) return '0'
  return String((mode === 'cool' ? 2 : 5) + level)
}

/** kia_uvo's `heating` packs the rear window and the steering wheel into one
 *  code: 4 both, 2 rear window only, 3 wheel only, 0 neither. */
function santaFeHeating(s: ClimateSettings): string {
  if (s.rearDefrost && s.wheel) return '4'
  if (s.rearDefrost) return '2'
  if (s.wheel) return '3'
  return '0'
}

/** The data for `kia_uvo.start_climate`, less the `device_id`. Blue Link
 *  starts the engine to run the climate, so this is the remote start. */
export function santaFeStartData(mode: ClimateMode, s: ClimateSettings): Record<string, unknown> {
  return {
    climate: true,
    temperature: s.tempF,
    duration: s.runMinutes,
    defrost: s.frontDefrost,
    heating: santaFeHeating(s),
    flseat: santaFeSeat(mode, s.driverSeat),
    frseat: santaFeSeat(mode, s.passengerSeat),
  }
}

const ACCORD_SEAT_LEVELS = ['Low', 'Medium', 'High'] as const

function accordSeat(mode: ClimateMode, level: SeatLevel): string {
  if (level === 0) return 'OFF'
  const strength = ACCORD_SEAT_LEVELS[level - 1]
  return mode === 'cool' ? `${strength} Fan/Cooling` : `${strength} Heat`
}

/** Honda takes the cabin target in whole degrees Celsius, 16–28, as a
 *  string — even on a US car, whose Fahrenheit is Home Assistant's display
 *  conversion. */
export function hondaCelsius(tempF: number): string {
  const celsius = Math.round(((tempF - 32) * 5) / 9)
  return String(Math.min(28, Math.max(16, celsius)))
}

/** The data for `hondalink.set_climate`. */
export function accordClimateData(mode: ClimateMode, s: ClimateSettings): Record<string, string> {
  return {
    temp: hondaCelsius(s.tempF),
    seat_dr: accordSeat(mode, s.driverSeat),
    seat_as: accordSeat(mode, s.passengerSeat),
    wheel: s.wheel ? 'HSW ON' : 'HSW OFF',
    defrost_f: s.frontDefrost ? 'MANUAL DEF ON' : 'MANUAL DEF OFF',
    defrost_r: s.rearDefrost ? 'RRDEF ON' : 'RRDEF OFF',
  }
}
