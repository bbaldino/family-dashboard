import { ACCORD, ACCORD_RUN_MINUTES, SANTA_FE, type CarId } from './vehicles'

/** The slice of a Home Assistant state object the page reads. */
export interface EntityState {
  state: string
  attributes?: Record<string, unknown>
  last_changed?: string
}

export type Entities = Record<string, EntityState | undefined>

/** One cell of a car's status line. `value` is null when the car hasn't
 *  reported it — shown as a dash, never guessed. */
export interface Reading {
  label: string
  value: string | null
  unit?: string
  tone?: 'ok' | 'warn'
}

export type RunTime =
  { adjustable: true; min: number; max: number } | { adjustable: false; minutes: number }

export interface CarView {
  id: CarId
  maker: string
  name: string
  /** What the buttons call it: "Hold to start Santa Fe". */
  shortName: string
  year: number
  odometerMiles: number | null
  updatedAt: Date | null
  fuelPercent: number | null
  rangeMiles: number | null
  locked: boolean | null
  readings: Reading[]
  running: boolean
  runningSince: Date | null
  tempRange: { min: number; max: number }
  runTime: RunTime
}

function num(e: EntityState | undefined): number | null {
  if (!e) return null
  const n = Number.parseFloat(e.state)
  return Number.isFinite(n) ? n : null
}

/** A binary sensor as true/false, or null while it's unknown/unavailable. */
function on(e: EntityState | undefined): boolean | null {
  if (e?.state === 'on') return true
  if (e?.state === 'off') return false
  return null
}

function timestamp(e: EntityState | undefined): Date | null {
  if (!e) return null
  const t = new Date(e.state)
  return Number.isNaN(t.getTime()) ? null : t
}

function attrNumber(e: EntityState | undefined, key: string): number | null {
  const v = e?.attributes?.[key]
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

function tempRange(e: EntityState | undefined, fallback: { min: number; max: number }) {
  return {
    min: attrNumber(e, 'min_temp') ?? fallback.min,
    max: attrNumber(e, 'max_temp') ?? fallback.max,
  }
}

/** Doors, trunk and hood as one cell: "All shut", the one thing that's open,
 *  or how many are. */
function doorsReading(parts: [string, boolean | null][]): Reading {
  const open = parts.filter(([, v]) => v === true).map(([name]) => name)
  if (open.length === 1) return { label: 'Doors', value: `${open[0]} open`, tone: 'warn' }
  if (open.length > 1) return { label: 'Doors', value: `${open.length} open`, tone: 'warn' }
  if (parts.some(([, v]) => v === null)) return { label: 'Doors', value: null }
  return { label: 'Doors', value: 'All shut', tone: 'ok' }
}

function windowsReading(values: (boolean | null)[]): Reading {
  if (values.some((v) => v === true)) return { label: 'Windows', value: 'Open', tone: 'warn' }
  if (values.some((v) => v === null)) return { label: 'Windows', value: null }
  return { label: 'Windows', value: 'All up', tone: 'ok' }
}

/** Honda's remote-start status as running or not. Only "OFF" has been seen
 *  idle and "ENGINE START IG RUN" running, so any start or run phrase counts
 *  and anything else — a stop, unknown — doesn't. */
function hondaRunning(e: EntityState | undefined): boolean {
  const status = e?.state.toUpperCase() ?? ''
  return /\b(START|RUN)\b/.test(status) && !/\b(STOP|OFF)\b/.test(status)
}

/** When a running engine started: the entity's last change, which was into
 *  its running state. */
function since(e: EntityState | undefined, running: boolean): Date | null {
  if (!running || !e?.last_changed) return null
  const t = new Date(e.last_changed)
  return Number.isNaN(t.getTime()) ? null : t
}

export function santaFeView(entities: Entities): CarView {
  const e = (id: string) => entities[id]
  const psi = SANTA_FE.tires.map((id) => num(e(id))).filter((v): v is number => v !== null)
  const low = Math.min(...psi)
  const high = Math.max(...psi)
  const engine = e(SANTA_FE.engine)
  const climate = e(SANTA_FE.climate)
  const battery = num(e(SANTA_FE.battery12v))

  return {
    id: 'santaFe',
    maker: 'The Hyundai',
    name: 'Santa Fe Hybrid',
    shortName: 'Santa Fe',
    year: 2025,
    odometerMiles: num(e(SANTA_FE.odometer)),
    updatedAt: timestamp(e(SANTA_FE.updatedAt)),
    fuelPercent: num(e(SANTA_FE.fuelLevel)),
    rangeMiles: num(e(SANTA_FE.fuelRange)),
    locked: on(e(SANTA_FE.locked)),
    readings: [
      doorsReading([
        ...SANTA_FE.doors.map((id): [string, boolean | null] => ['Door', on(e(id))]),
        ['Trunk', on(e(SANTA_FE.trunk))],
        ['Hood', on(e(SANTA_FE.hood))],
      ]),
      windowsReading(SANTA_FE.windows.map((id) => on(e(id)))),
      {
        label: 'Tires',
        value: psi.length === 0 ? null : low === high ? `${low}` : `${low}–${high}`,
        unit: 'PSI',
        tone: on(e(SANTA_FE.tireWarning)) ? 'warn' : 'ok',
      },
      { label: '12V battery', value: battery === null ? null : `${battery}`, unit: '%' },
    ],
    // Blue Link runs the climate off the engine; either reading on means the
    // remote start is running.
    running: on(engine) === true || on(climate) === true,
    runningSince: since(engine, on(engine) === true) ?? since(climate, on(climate) === true),
    tempRange: tempRange(e(SANTA_FE.climateControl), { min: 62, max: 82 }),
    runTime: { adjustable: true, min: 1, max: 30 },
  }
}

export function accordView(entities: Entities): CarView {
  const e = (id: string) => entities[id]
  const lock = e(ACCORD.lock)?.state
  const cabin = num(e(ACCORD.cabin))
  const oil = num(e(ACCORD.oilLife))
  const engine = e(ACCORD.engineStatus)
  const running = hondaRunning(engine)

  return {
    id: 'accord',
    maker: 'The Honda',
    name: 'Accord Hybrid',
    shortName: 'Accord',
    year: 2026,
    odometerMiles: num(e(ACCORD.odometer)),
    updatedAt: timestamp(e(ACCORD.updatedAt)),
    fuelPercent: num(e(ACCORD.fuelLevel)),
    rangeMiles: num(e(ACCORD.range)),
    locked: lock === 'locked' ? true : lock === 'unlocked' ? false : null,
    readings: [
      doorsReading([
        ['Door', on(e(ACCORD.anyDoor))],
        ['Trunk', on(e(ACCORD.trunk))],
        ['Hood', on(e(ACCORD.hood))],
      ]),
      windowsReading([on(e(ACCORD.anyWindow))]),
      { label: 'Cabin', value: cabin === null ? null : `${Math.round(cabin)}°`, unit: 'F' },
      {
        label: 'Oil life',
        value: oil === null ? null : `${oil}`,
        unit: '%',
        tone: oil !== null && oil <= 15 ? 'warn' : undefined,
      },
    ],
    running,
    runningSince: since(engine, running),
    tempRange: tempRange(e(ACCORD.climate), { min: 61, max: 82 }),
    runTime: { adjustable: false, minutes: ACCORD_RUN_MINUTES },
  }
}
