import type { CallService } from '@/hooks/useHaService'
import {
  accordClimateData,
  santaFeStartData,
  type ClimateMode,
  type ClimateSettings,
} from './climate'
import { ACCORD, SANTA_FE, type CarId } from './vehicles'

export interface CarCommands {
  start: (mode: ClimateMode, settings: ClimateSettings) => Promise<void>
  stop: () => Promise<void>
  lock: () => Promise<void>
  unlock: () => Promise<void>
  /** Wakes the car for fresh status. Costs its 12V battery, so the page
   *  only does it when asked — and once after a command, while the car is
   *  awake anyway. */
  refresh: () => Promise<void>
}

const press = (call: CallService, button: string) =>
  call('button', 'press', {}, { entity_id: button }).then(() => undefined)

/**
 * Runs `command`, then refreshes once so the page shows what the car did. A
 * failed refresh doesn't fail the command: the car did act, and the next
 * refresh will say so.
 */
async function thenRefresh(command: Promise<unknown>, refresh: () => Promise<void>) {
  await command
  await refresh().catch(() => undefined)
}

function santaFeCommands(call: CallService): CarCommands {
  const device = { device_id: SANTA_FE.deviceId }
  const refresh = () => press(call, SANTA_FE.forceRefresh)
  return {
    start: (mode, settings) =>
      thenRefresh(
        call('kia_uvo', 'start_climate', { ...device, ...santaFeStartData(mode, settings) }),
        refresh,
      ),
    stop: () => thenRefresh(call('kia_uvo', 'stop_climate', device), refresh),
    lock: () => thenRefresh(call('lock', 'lock', {}, { entity_id: SANTA_FE.lock }), refresh),
    unlock: () => thenRefresh(call('lock', 'unlock', {}, { entity_id: SANTA_FE.lock }), refresh),
    refresh,
  }
}

function accordCommands(call: CallService): CarCommands {
  const refresh = () => press(call, ACCORD.refresh)
  return {
    /**
     * Climate settings, then the start. Honda's climate command may itself
     * start the car (it has never been seen either way), in which case the
     * start that follows can be refused — so neither step's failure stops
     * the other, and the start only counts as failed when both did.
     */
    start: async (mode, settings) => {
      const climate = await call(
        'hondalink',
        'set_climate',
        accordClimateData(mode, settings),
      ).then(
        () => null,
        (err: unknown) => err,
      )
      const engine = await press(call, ACCORD.startEngine).then(
        () => null,
        (err: unknown) => err,
      )
      await refresh().catch(() => undefined)
      if (climate !== null && engine !== null) throw engine
    },
    stop: () => thenRefresh(press(call, ACCORD.stopEngine), refresh),
    lock: () => thenRefresh(call('lock', 'lock', {}, { entity_id: ACCORD.lock }), refresh),
    unlock: () => thenRefresh(call('lock', 'unlock', {}, { entity_id: ACCORD.lock }), refresh),
    refresh,
  }
}

export function carCommands(id: CarId, call: CallService): CarCommands {
  return id === 'santaFe' ? santaFeCommands(call) : accordCommands(call)
}
