import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { usePinToggle, usePins } from './usePins'
import type { PinnedItem } from './types'

const hits: PinnedItem = { uri: 'p1', media_type: 'playlist', name: 'Christmas Hits' }

/** A fake backend holding the pins, whose writes each stay open until
 *  released, so their order and overlap can be checked. */
function backend() {
  let stored: PinnedItem[] = []
  const writes: string[] = []
  const releases: (() => void)[] = []
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    if (method === 'GET') return new Response(JSON.stringify(stored))
    writes.push(method)
    await new Promise<void>((r) => releases.push(r))
    if (method === 'PUT') {
      const item = JSON.parse(String(init!.body))
      stored = [item, ...stored.filter((p) => p.uri !== item.uri)]
    } else {
      const uri = new URL(url, 'http://x').searchParams.get('uri')
      stored = stored.filter((p) => p.uri !== uri)
    }
    return new Response(JSON.stringify(stored))
  })
  vi.stubGlobal('fetch', fetchMock)
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const releaseNext = async () => {
    await waitFor(() => expect(releases.length).toBeGreaterThan(0))
    await act(async () => releases.shift()!())
  }
  return { wrapper, writes, releaseNext, stored: () => stored }
}

afterEach(() => vi.unstubAllGlobals())

describe('usePinToggle', () => {
  function setup() {
    const b = backend()
    const hook = renderHook(() => ({ ...usePinToggle(), pins: usePins().data }), {
      wrapper: b.wrapper,
    })
    return { ...b, hook }
  }

  it('pins at once, before the server answers', async () => {
    const { hook, releaseNext, stored } = setup()
    await waitFor(() => expect(hook.result.current.pins).toEqual([]))
    act(() => hook.result.current.togglePin(hits))
    await waitFor(() => expect(hook.result.current.isPinned('p1')).toBe(true))
    expect(stored()).toEqual([])
    await releaseNext()
    await waitFor(() => expect(stored()).toEqual([hits]))
  })

  it('sends a pin and a quick unpin one after the other, ending unpinned', async () => {
    const { hook, writes, releaseNext, stored } = setup()
    await waitFor(() => expect(hook.result.current.pins).toEqual([]))
    act(() => hook.result.current.togglePin(hits))
    await waitFor(() => expect(hook.result.current.isPinned('p1')).toBe(true))
    act(() => hook.result.current.togglePin(hits))
    await waitFor(() => expect(hook.result.current.isPinned('p1')).toBe(false))

    // The unpin waits for the pin: only one write is open at a time.
    await waitFor(() => expect(writes).toEqual(['PUT']))
    await releaseNext()
    await waitFor(() => expect(writes).toEqual(['PUT', 'DELETE']))
    // The pin's answer doesn't bring it back on screen while the unpin runs.
    expect(hook.result.current.isPinned('p1')).toBe(false)
    await releaseNext()
    await waitFor(() => expect(stored()).toEqual([]))
    expect(hook.result.current.isPinned('p1')).toBe(false)
  })
})
