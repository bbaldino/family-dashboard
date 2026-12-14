/**
 * The two cars, as Home Assistant names them. The Santa Fe is on `kia_uvo`
 * (Hyundai Blue Link), the Accord on `hondalink`; the two expose different
 * things, so each car names its own entities rather than sharing a shape.
 */

export type CarId = 'santaFe' | 'accord'

const SF = '2025_santa_fe_hybrid'

export const SANTA_FE = {
  /** kia_uvo's services take the device, not an entity. */
  deviceId: 'ca78b61553dc574fc8a8f4653f8aa2dc',
  fuelLevel: `sensor.${SF}_fuel_level`,
  /** The fuel range, not `ev_range`: this is a regular hybrid, and kia_uvo's
   *  EV entities just echo the total. */
  fuelRange: `sensor.${SF}_fuel_driving_range`,
  odometer: `sensor.${SF}_odometer`,
  updatedAt: `sensor.${SF}_last_updated_at`,
  battery12v: `sensor.${SF}_car_battery_level`,
  /** The lock state, from the binary sensor. The `lock` entity has been seen
   *  reading "unlocked" while this read locked; the sensor is the one that
   *  agrees with the car. The lock entity still carries the commands. */
  locked: `binary_sensor.${SF}_locked`,
  lock: `lock.${SF}_door_lock`,
  engine: `binary_sensor.${SF}_engine`,
  climate: `switch.${SF}_climate`,
  climateControl: `climate.${SF}_climate_control`,
  forceRefresh: `button.${SF}_force_refresh`,
  doors: [
    `binary_sensor.${SF}_front_left_door`,
    `binary_sensor.${SF}_front_right_door`,
    `binary_sensor.${SF}_back_left_door`,
    `binary_sensor.${SF}_back_right_door`,
  ],
  trunk: `binary_sensor.${SF}_trunk`,
  hood: `binary_sensor.${SF}_hood`,
  windows: [
    `binary_sensor.${SF}_front_left_window`,
    `binary_sensor.${SF}_front_right_window`,
    `binary_sensor.${SF}_back_left_window`,
    `binary_sensor.${SF}_back_right_window`,
  ],
  tires: [
    `sensor.${SF}_tire_pressure_front_left`,
    `sensor.${SF}_tire_pressure_front_right`,
    `sensor.${SF}_tire_pressure_rear_left`,
    `sensor.${SF}_tire_pressure_rear_right`,
  ],
  tireWarning: `binary_sensor.${SF}_tire_pressure_all`,
} as const

const AC = '2026_accord_sedan'

export const ACCORD = {
  fuelLevel: `sensor.${AC}_fuel_level`,
  range: `sensor.${AC}_range`,
  odometer: `sensor.${AC}_odometer`,
  updatedAt: `sensor.${AC}_last_update`,
  cabin: `sensor.${AC}_cabin_temperature`,
  oilLife: `sensor.${AC}_oil_life`,
  lock: `lock.${AC}_doors`,
  /** Honda's own phrase for the remote start: "OFF" idle, "ENGINE START IG
   *  RUN" once started. hondalink's `remote_engine_running` binary sensor
   *  compares this same field to "ON", so it never turns on. */
  engineStatus: `sensor.${AC}_remote_engine_status`,
  climate: `climate.${AC}_climate`,
  startEngine: `button.${AC}_start_engine`,
  stopEngine: `button.${AC}_stop_engine`,
  refresh: `button.${AC}_refresh`,
  anyDoor: `binary_sensor.${AC}_any_door_open`,
  trunk: `binary_sensor.${AC}_trunk_open`,
  hood: `binary_sensor.${AC}_hood_open`,
  anyWindow: `binary_sensor.${AC}_any_window_open`,
} as const

/** Honda runs a remote start for 10 minutes and doesn't report how long is
 *  left, so the Accord's countdown assumes it. */
export const ACCORD_RUN_MINUTES = 10

/** Every entity the page reads, for one subscription. */
export const WATCHED_ENTITIES: string[] = [SANTA_FE, ACCORD].flatMap((car) =>
  Object.entries(car)
    .filter(([key]) => key !== 'deviceId')
    .flatMap(([, value]) => value),
)
