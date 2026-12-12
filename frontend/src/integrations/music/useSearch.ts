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
 *  Each query and type is cached for a few minutes, so flipping between the
 *  media page's filter buttons fetches each type once, however fast the
 *  taps come. */
export function useSearch(query: string, type?: SearchType) {
  return useQuery<SearchResults>({
    queryKey: ['music', 'search', query, type ?? 'all'],
    queryFn: async () => {
      const fixture = musicSearchFixtureFor(activeScenario)
      if (fixture) return fixture
      const filter = type ? `&media_type=${type}&limit=${FILTERED_SEARCH_LIMIT}` : ''
      const raw = await musicIntegration.api.get<unknown>(
        `/search?q=${encodeURIComponent(query)}${filter}`,
      )
      return parseSearchResponse(raw)
    },
    enabled: query.length >= 2,
    staleTime: 5 * 60_000,
  })
}
