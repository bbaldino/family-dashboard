import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'

type Entity = { state: string; attributes?: Record<string, unknown>; last_changed?: string }

const store = vi.hoisted(() => ({
  entities: {} as Record<string, Entity>,
  connection: {} as object | null,
}))

vi.mock('@hakit/core', () => ({
  useHass: (selector: (s: typeof store) => unknown) => selector(store),
}))

const callService = vi.hoisted(() => vi.fn())
vi.mock('home-assistant-js-websocket', () => ({
  callService: (_conn: unknown, ...args: unknown[]) => callService(...args),
}))

import { Cars } from './Cars'
import { HOLD_MS } from '@/themes/broadsheet/cars/HoldButton'

const s = (state: string, extra: Partial<Entity> = {}): Entity => ({ state, ...extra })

function seed() {
  store.entities = {
    'sensor.2025_santa_fe_hybrid_fuel_level': s('100'),
    'sensor.2025_santa_fe_hybrid_fuel_driving_range': s('539'),
    'sensor.2025_santa_fe_hybrid_last_updated_at': s('2026-12-14T15:07:02Z'),
    'binary_sensor.2025_santa_fe_hybrid_locked': s('on'),
    'lock.2025_santa_fe_hybrid_door_lock': s('unlocked'),
    'binary_sensor.2025_santa_fe_hybrid_engine': s('off'),
    'switch.2025_santa_fe_hybrid_climate': s('off'),
    'sensor.2026_accord_sedan_fuel_level': s('66'),
    'sensor.2026_accord_sedan_range': s('372'),
    'sensor.2026_accord_sedan_last_update': s('2026-12-13T21:10:02Z'),
    'lock.2026_accord_sedan_doors': s('unlocked'),
    'sensor.2026_accord_sedan_remote_engine_status': s('ENGINE START IG RUN', {
      last_changed: '2026-12-14T15:52:00Z',
    }),
  }
}

const column = (name: string) => within(screen.getByRole('region', { name }))

function hold(button: HTMLElement) {
  fireEvent.pointerDown(button)
  act(() => vi.advanceTimersByTime(HOLD_MS))
}

describe('Cars', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'Date'] })
    vi.setSystemTime(new Date('2026-12-14T15:55:00Z'))
    seed()
    store.connection = {}
    callService.mockReset()
    callService.mockResolvedValue(undefined)
    localStorage.clear()
  })
  afterEach(() => vi.useRealTimers())

  it('shows both cars with their fuel', () => {
    render(<Cars />)
    expect(screen.getByRole('heading', { name: 'The Garage' })).toBeInTheDocument()
    expect(column('Santa Fe Hybrid').getByText('539 miles of range')).toBeInTheDocument()
    expect(column('Accord Hybrid').getByText('372 miles of range')).toBeInTheDocument()
  })

  it('shows the Santa Fe’s doors locked, from its sensor, behind a hold to unlock', () => {
    render(<Cars />)
    const unlock = column('Santa Fe Hybrid').getByRole('button', {
      name: 'Hold to unlock the Santa Fe’s doors',
    })
    expect(unlock).toHaveTextContent('Doors locked')
  })

  it('starts the Santa Fe on a hold, and not on a tap', async () => {
    render(<Cars />)
    const start = column('Santa Fe Hybrid').getByRole('button', {
      name: 'Hold to start the Santa Fe',
    })

    fireEvent.pointerDown(start)
    fireEvent.pointerUp(start)
    act(() => vi.advanceTimersByTime(HOLD_MS * 2))
    expect(callService).not.toHaveBeenCalled()

    hold(start)
    await act(async () => {})
    expect(callService).toHaveBeenCalledWith(
      'kia_uvo',
      'start_climate',
      expect.objectContaining({ device_id: 'ca78b61553dc574fc8a8f4653f8aa2dc', climate: true }),
      undefined,
    )
  })

  it('says it is waiting on the car while the start is out, and refuses another', async () => {
    let finish: () => void = () => {}
    callService.mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)))
    render(<Cars />)
    hold(column('Santa Fe Hybrid').getByRole('button', { name: 'Hold to start the Santa Fe' }))
    await act(async () => {})

    expect(column('Santa Fe Hybrid').getByText(/Starting the Santa Fe/)).toBeInTheDocument()
    fireEvent.click(column('Santa Fe Hybrid').getByRole('button', { name: 'refresh' }))
    expect(callService).toHaveBeenCalledOnce()

    await act(async () => finish())
    expect(column('Santa Fe Hybrid').queryByText(/Starting the Santa Fe/)).toBeNull()
  })

  it('confirms a start that went through, before the car reports it running', async () => {
    render(<Cars />)
    hold(column('Santa Fe Hybrid').getByRole('button', { name: 'Hold to start the Santa Fe' }))
    await act(async () => {})
    const band = column('Santa Fe Hybrid').getByRole('status')
    expect(band).toHaveTextContent('Started · 7:55')
    expect(band).toHaveTextContent('waiting for the car to say it’s running')
    expect(column('Santa Fe Hybrid').getByRole('button', { name: 'Stop' })).toBeInTheDocument()
  })

  it('says a run should be over once its time is up, rather than counting on', () => {
    vi.setSystemTime(new Date('2026-12-14T16:30:00Z'))
    render(<Cars />)
    expect(column('Accord Hybrid').getByRole('status')).toHaveTextContent(
      'should have shut off by now',
    )
  })

  it('says when a start failed, in the car’s own words', async () => {
    callService.mockRejectedValueOnce({ code: 'home_assistant_error', message: 'Vehicle asleep' })
    render(<Cars />)
    hold(column('Santa Fe Hybrid').getByRole('button', { name: 'Hold to start the Santa Fe' }))
    await act(async () => {})
    expect(column('Santa Fe Hybrid').getByRole('alert')).toHaveTextContent(
      'Didn’t start — Vehicle asleep',
    )
  })

  it('shows a running car with its time left and a Stop that is a tap', async () => {
    render(<Cars />)
    const accord = column('Accord Hybrid')
    expect(accord.getByRole('status')).toHaveTextContent(/Running · started/)
    expect(accord.getByText(/about 7 min left/)).toBeInTheDocument()
    fireEvent.click(accord.getByRole('button', { name: 'Stop' }))
    await act(async () => {})
    expect(callService).toHaveBeenCalledWith(
      'button',
      'press',
      {},
      {
        entity_id: 'button.2026_accord_sedan_stop_engine',
      },
    )
  })

  it('locks an unlocked car on a tap', async () => {
    render(<Cars />)
    const lock = column('Accord Hybrid').getByRole('button', { name: 'Lock the Accord’s doors' })
    expect(lock).toHaveTextContent('Doors unlocked')
    fireEvent.click(lock)
    await act(async () => {})
    expect(callService).toHaveBeenCalledWith(
      'lock',
      'lock',
      {},
      {
        entity_id: 'lock.2026_accord_sedan_doors',
      },
    )
  })

  it('marks old numbers stale and refreshes both on request', async () => {
    render(<Cars />)
    expect(column('Accord Hybrid').getByText(/updated yesterday/)).toHaveStyle({
      color: 'var(--rust)',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Refresh both' }))
    await act(async () => {})
    expect(callService).toHaveBeenCalledWith(
      'button',
      'press',
      {},
      {
        entity_id: 'button.2025_santa_fe_hybrid_force_refresh',
      },
    )
    expect(callService).toHaveBeenCalledWith(
      'button',
      'press',
      {},
      {
        entity_id: 'button.2026_accord_sedan_refresh',
      },
    )
  })

  it('changes a seat by cycling its level', () => {
    render(<Cars />)
    const driver = column('Santa Fe Hybrid').getByRole('button', { name: 'Driver' })
    expect(driver).toHaveTextContent('Heat')
    fireEvent.click(driver)
    fireEvent.click(driver)
    expect(driver).toHaveTextContent('Off')
    expect(driver).toHaveAttribute('aria-pressed', 'false')
  })
})
