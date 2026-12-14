import { useCallback } from 'react'
import { useHass } from '@hakit/core'
import { callService as sendServiceCall, type HassServiceTarget } from 'home-assistant-js-websocket'

export type CallService = (
  domain: string,
  service: string,
  data?: Record<string, unknown>,
  target?: HassServiceTarget,
) => Promise<unknown>

/** Home Assistant's error message, whatever shape it arrived in — the socket
 *  rejects with `{ code, message }`, not an `Error`. */
export function haErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string')
    return err.message
  return String(err)
}

/**
 * Calls a Home Assistant service and resolves when it has run.
 *
 * Not hakit's own `callService`: without `returnResponse` that one drops the
 * promise, so a failed call vanishes into an unhandled rejection — and with
 * it, Home Assistant rejects any service that doesn't return a response. A
 * remote start or unlock has to say when it failed, so this sends the call on
 * hakit's connection itself.
 */
export function useHaService(): { callService: CallService } {
  const connection = useHass((store) => store.connection)
  const callService = useCallback<CallService>(
    async (domain, service, data, target) => {
      if (!connection) throw new Error('Home Assistant is not connected')
      return sendServiceCall(connection, domain, service, data, target)
    },
    [connection],
  )
  return { callService }
}
