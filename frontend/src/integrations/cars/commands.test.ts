import { describe, expect, it, vi } from 'vitest'
import { carCommands } from './commands'
import { defaultSettings } from './climate'

const recorder = (
  fail: (domain: string, service: string, target?: unknown) => boolean = () => false,
) => {
  const calls: unknown[][] = []
  const call = vi.fn(async (domain: string, service: string, data?: unknown, target?: unknown) => {
    calls.push(target === undefined ? [domain, service, data] : [domain, service, data, target])
    if (fail(domain, service, target)) throw { code: 'home_assistant_error', message: 'Honda 503' }
  })
  return { call, calls }
}

const button = (id: string) => ({ entity_id: id })

describe('Santa Fe commands', () => {
  it('starts with kia_uvo.start_climate on its device, then refreshes', async () => {
    const { call, calls } = recorder()
    await carCommands('santaFe', call).start('warm', defaultSettings('warm'))
    expect(calls).toEqual([
      [
        'kia_uvo',
        'start_climate',
        {
          device_id: 'ca78b61553dc574fc8a8f4653f8aa2dc',
          climate: true,
          temperature: 72,
          duration: 10,
          defrost: true,
          heating: '3',
          flseat: '7',
          frseat: '0',
        },
      ],
      ['button', 'press', {}, button('button.2025_santa_fe_hybrid_force_refresh')],
    ])
  })

  it('stops with kia_uvo.stop_climate', async () => {
    const { call, calls } = recorder()
    await carCommands('santaFe', call).stop()
    expect(calls[0]).toEqual([
      'kia_uvo',
      'stop_climate',
      { device_id: 'ca78b61553dc574fc8a8f4653f8aa2dc' },
    ])
  })

  it('locks and unlocks through the lock entity', async () => {
    const { call, calls } = recorder()
    await carCommands('santaFe', call).unlock()
    expect(calls[0]).toEqual([
      'lock',
      'unlock',
      {},
      { entity_id: 'lock.2025_santa_fe_hybrid_door_lock' },
    ])
  })

  it('fails when the start fails, without refreshing', async () => {
    const { call, calls } = recorder((_d, service) => service === 'start_climate')
    await expect(
      carCommands('santaFe', call).start('warm', defaultSettings('warm')),
    ).rejects.toEqual(expect.objectContaining({ message: 'Honda 503' }))
    expect(calls).toHaveLength(1)
  })

  it('does not fail a command because the refresh after it failed', async () => {
    const { call } = recorder((_d, _s, target) =>
      JSON.stringify(target ?? {}).includes('force_refresh'),
    )
    await expect(carCommands('santaFe', call).lock()).resolves.toBeUndefined()
  })
})

describe('Accord commands', () => {
  it('sets the climate in Celsius, presses start, then refreshes', async () => {
    const { call, calls } = recorder()
    await carCommands('accord', call).start('warm', defaultSettings('warm'))
    expect(calls).toEqual([
      [
        'hondalink',
        'set_climate',
        {
          temp: '22',
          seat_dr: 'Medium Heat',
          seat_as: 'OFF',
          wheel: 'HSW ON',
          defrost_f: 'MANUAL DEF ON',
          defrost_r: 'RRDEF OFF',
        },
      ],
      ['button', 'press', {}, button('button.2026_accord_sedan_start_engine')],
      ['button', 'press', {}, button('button.2026_accord_sedan_refresh')],
    ])
  })

  /** The climate command may already have started the car. */
  it('still presses start when the climate step fails, and succeeds if the start did', async () => {
    const { call, calls } = recorder((domain) => domain === 'hondalink')
    await expect(
      carCommands('accord', call).start('cool', defaultSettings('cool')),
    ).resolves.toBeUndefined()
    expect(calls).toHaveLength(3)
  })

  it('succeeds when only the start was refused', async () => {
    const { call } = recorder((_d, _s, target) =>
      JSON.stringify(target ?? {}).includes('start_engine'),
    )
    await expect(
      carCommands('accord', call).start('warm', defaultSettings('warm')),
    ).resolves.toBeUndefined()
  })

  it('fails when both steps failed', async () => {
    const { call } = recorder(
      (domain, _s, target) =>
        domain === 'hondalink' || JSON.stringify(target ?? {}).includes('start_engine'),
    )
    await expect(
      carCommands('accord', call).start('warm', defaultSettings('warm')),
    ).rejects.toEqual(expect.objectContaining({ message: 'Honda 503' }))
  })

  it('stops with its stop button and locks through its lock entity', async () => {
    const { call, calls } = recorder()
    const commands = carCommands('accord', call)
    await commands.stop()
    await commands.lock()
    expect(calls).toEqual([
      ['button', 'press', {}, button('button.2026_accord_sedan_stop_engine')],
      ['button', 'press', {}, button('button.2026_accord_sedan_refresh')],
      ['lock', 'lock', {}, { entity_id: 'lock.2026_accord_sedan_doors' }],
      ['button', 'press', {}, button('button.2026_accord_sedan_refresh')],
    ])
  })
})
