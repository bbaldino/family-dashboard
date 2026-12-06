import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { Game } from '@/integrations/sports'
import { CONFIG_QUERY_KEY } from '@/platform/useAllConfig'
import { SPOILER_FREE_KEY } from './spoiler-free'
import { useSpoilerFree } from './useSpoilerFree'

const games = [{ id: 'g1' }, { id: 'g2' }] as Game[]

function setup(stored: string | undefined) {
  const config: Record<string, string> = stored === undefined ? {} : { [SPOILER_FREE_KEY]: stored }
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'PUT') {
      config[decodeURIComponent(url.split('/').pop()!)] = JSON.parse(String(init.body)).value
      return new Response('{}')
    }
    return new Response(JSON.stringify(config))
  })
  vi.stubGlobal('fetch', fetchMock)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, fetchMock, ...renderHook(() => useSpoilerFree(games), { wrapper }) }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useSpoilerFree', () => {
  it('reads the hidden games from config', async () => {
    const { result } = setup('["g2"]')
    await waitFor(() => expect(result.current.hiddenIds.has('g2')).toBe(true))
    expect(result.current.hiddenIds.has('g1')).toBe(false)
  })

  it('hides a game at once, and stores the list pruned to the games on the page', async () => {
    const { result, client, fetchMock } = setup('["gone"]')
    await waitFor(() => expect(result.current.hiddenIds.has('gone')).toBe(true))

    act(() => result.current.toggle('g1'))
    // In the cache before any request goes out; react-query tells the hook a
    // tick later.
    expect(client.getQueryData<Record<string, string>>(CONFIG_QUERY_KEY)?.[SPOILER_FREE_KEY]).toBe(
      '["g1"]',
    )
    await waitFor(() => expect(result.current.hiddenIds.has('g1')).toBe(true))
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        `/api/config/${SPOILER_FREE_KEY}`,
        expect.objectContaining({ method: 'PUT', body: JSON.stringify({ value: '["g1"]' }) }),
      ),
    )
  })
})
