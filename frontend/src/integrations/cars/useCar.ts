import { useCallback, useMemo, useRef, useState } from 'react'
import { useHass } from '@hakit/core'
import { useShallow } from 'zustand/react/shallow'
import { haErrorMessage, useHaService } from '@/hooks/useHaService'
import { accordView, santaFeView, type CarView, type Entities } from './car-view'
import { carCommands } from './commands'
import type { ClimateMode, ClimateSettings } from './climate'
import { WATCHED_ENTITIES, type CarId } from './vehicles'

/** The cars' entities, and only those: hakit's store changes with every state
 *  change in the house, and the page shouldn't re-render for a light. */
export function useCarEntities(): Entities {
  return useHass(
    useShallow((store) => {
      const picked: Entities = {}
      for (const id of WATCHED_ENTITIES) picked[id] = store.entities[id]
      return picked
    }),
  )
}

export type CarAction = 'start' | 'stop' | 'lock' | 'unlock' | 'refresh'

const FAILURE: Record<CarAction, string> = {
  start: 'Didn’t start',
  stop: 'Didn’t stop',
  lock: 'Didn’t lock',
  unlock: 'Didn’t unlock',
  refresh: 'Couldn’t refresh',
}

export interface CarControl {
  view: CarView
  /** The command in flight. Each one blocks until the car answers — up to
   *  75 s for Honda — and while one is out the others are refused, so a
   *  second tap can't queue a second start behind the first. */
  pending: CarAction | null
  error: string | null
  /** When the last start from this page went through, and for how long it
   *  asked — the countdown's source until the car reports its own start. */
  lastStart: { at: number; minutes: number } | null
  start: (mode: ClimateMode, settings: ClimateSettings, minutes: number) => void
  stop: () => void
  lock: () => void
  unlock: () => void
  refresh: () => void
}

export function useCar(id: CarId, entities: Entities): CarControl {
  const { callService } = useHaService()
  const commands = useMemo(() => carCommands(id, callService), [id, callService])
  const view = useMemo(
    () => (id === 'santaFe' ? santaFeView(entities) : accordView(entities)),
    [id, entities],
  )
  const [pending, setPending] = useState<CarAction | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [lastStart, setLastStart] = useState<{ at: number; minutes: number } | null>(null)
  // State lags a render behind; the ref refuses a second command sent in the
  // same tick as the first.
  const inFlight = useRef(false)

  const run = useCallback(
    (action: CarAction, command: () => Promise<void>, onDone?: () => void) => {
      if (inFlight.current) return
      inFlight.current = true
      setPending(action)
      setError(null)
      command()
        .then(onDone, (err: unknown) => setError(`${FAILURE[action]} — ${haErrorMessage(err)}`))
        .finally(() => {
          inFlight.current = false
          setPending(null)
        })
    },
    [],
  )

  return {
    view,
    pending,
    error,
    lastStart,
    start: (mode, settings, minutes) =>
      run(
        'start',
        () => commands.start(mode, settings),
        () => setLastStart({ at: Date.now(), minutes }),
      ),
    stop: () => run('stop', commands.stop, () => setLastStart(null)),
    lock: () => run('lock', commands.lock),
    unlock: () => run('unlock', commands.unlock),
    refresh: () => run('refresh', commands.refresh),
  }
}
