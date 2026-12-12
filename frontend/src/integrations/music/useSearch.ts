import { useQuery } from '@tanstack/react-query'
import { activeScenario } from '@/lib/scenario'
import { musicIntegration } from './config'
import { parseSearchResponse } from './search'
import { musicSearchFixtureFor } from './fixtures'
import type { SearchResults, SearchType } from './types'

/** How many of one type a filtered search asks for: enough to fill the
 *  filtered view (`SEARCH_FILTERED_MAX_ROWS` rows of 4) with some over. */
export const FILTERED_SEARCH_LIMIT = 24

/** Searches Music Assistant for `query` and normalizes the response into
 *  per-media-type buckets — all four types, a few of each, or with `type`
 *  only that one, `FILTERED_SEARCH_LIMIT` of it. Only enabled once `query`
 *  is at least 2 characters — callers debounce `query` themselves.
 *
 *  Typed slowly on the tablet, every letter is its own search (2026-12-12),
 *  so a search typed past is aborted rather than left for Music Assistant to
 *  work through (the backend also runs only the newest; `turn_gate.rs`).
 *
 *  A search with results is cached for a few minutes, so flipping between
 *  the media page's filter buttons fetches each type once, however fast the
 *  taps come. An empty one isn't: "nothing" is worth asking again. Nor is a
 *  failure retried — a timeout means Music Assistant is already busy. */
export function useSearch(query: string, type?: SearchType) {
  return useQuery<SearchResults>({
    queryKey: ['music', 'search', query, type ?? 'all'],
    queryFn: async ({ signal }) => {
      const fixture = musicSearchFixtureFor(activeScenario)
      if (fixture) return fixture
      const filter = type ? `&media_type=${type}&limit=${FILTERED_SEARCH_LIMIT}` : ''
      const raw = await musicIntegration.api.get<unknown>(
        `/search?q=${encodeURIComponent(query)}${filter}`,
        { signal },
      )
      return parseSearchResponse(raw)
    },
    enabled: query.length >= 2,
    staleTime: ({ state }) => (state.data && searchCount(state.data) > 0 ? 5 * 60_000 : 0),
    retry: false,
  })
}

/** How many results a search found, across every type. */
export function searchCount(results: SearchResults): number {
  return (
    results.tracks.length +
    results.albums.length +
    results.artists.length +
    results.playlists.length
  )
}
