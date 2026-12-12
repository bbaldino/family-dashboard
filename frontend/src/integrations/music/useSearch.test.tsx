import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useSearch } from './useSearch'

const found = { tracks: [{ name: 'Go', uri: 't1', media_type: 'track' }] }

function setup(respond: () => Response | Promise<Response>) {
  const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
    void init
    return Promise.resolve(respond())
  })
  vi.stubGlobal('fetch', fetchMock)
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { fetchMock, client, wrapper }
}

afterEach(() => vi.unstubAllGlobals())

describe('useSearch', () => {
  it('aborts a search once it has been typed past', async () => {
    const signals: AbortSignal[] = []
    const { wrapper } = setup(() => new Response(JSON.stringify(found)))
    vi.mocked(fetch).mockImplementation((_url, init) => {
      signals.push(init!.signal!)
      return new Promise(() => {})
    })
    const { rerender } = renderHook(({ q }) => useSearch(q), {
      wrapper,
      initialProps: { q: 'cla' },
    })
    await waitFor(() => expect(signals).toHaveLength(1))
    rerender({ q: 'clas' })
    await waitFor(() => expect(signals).toHaveLength(2))
    expect(signals[0].aborted).toBe(true)
    expect(signals[1].aborted).toBe(false)
  })

  it('keeps a search with results, but asks again for one that found nothing', async () => {
    let body: object = {}
    const { fetchMock, wrapper } = setup(() => new Response(JSON.stringify(body)))
    const empty = renderHook(() => useSearch('zzz'), { wrapper })
    await waitFor(() => expect(empty.result.current.isSuccess).toBe(true))
    empty.unmount()
    renderHook(() => useSearch('zzz'), { wrapper })
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))

    body = found
    const hit = renderHook(() => useSearch('go'), { wrapper })
    await waitFor(() => expect(hit.result.current.data?.tracks).toHaveLength(1))
    hit.unmount()
    const again = renderHook(() => useSearch('go'), { wrapper })
    expect(again.result.current.data?.tracks).toHaveLength(1)
    await new Promise((r) => setTimeout(r, 20))
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('does not retry a failed search', async () => {
    const { fetchMock, wrapper } = setup(
      () => new Response(JSON.stringify({ error: 'timed out' }), { status: 504 }),
    )
    const { result } = renderHook(() => useSearch('christmas'), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toMatchObject({ status: 504 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
