import { useCallback, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { Game } from '@/integrations/sports'
import { CONFIG_QUERY_KEY, useAllConfig } from '@/platform/useAllConfig'
import { useSaveConfig } from '@/platform/useSaveConfig'
import { SPOILER_FREE_KEY, parseSpoilerFree, toggleSpoilerFree } from './spoiler-free'

/**
 * Which of `games` have their scores hidden, and a toggle for one of them.
 *
 * The toggle writes the config cache before the `PUT` goes out, so a tap
 * changes the screen at once rather than when the write and refetch land;
 * `useSaveConfig` refetches on success, and on failure the refetch here puts
 * the screen back to what the server holds.
 */
export function useSpoilerFree(games: readonly Game[]) {
  const { data: config } = useAllConfig()
  const queryClient = useQueryClient()
  const { mutate } = useSaveConfig()
  const raw = config?.[SPOILER_FREE_KEY]
  const hiddenIds = useMemo(() => parseSpoilerFree(raw), [raw])

  const toggle = useCallback(
    (id: string) => {
      const value = JSON.stringify(
        toggleSpoilerFree(
          hiddenIds,
          id,
          games.map((g) => g.id),
        ),
      )
      void queryClient.cancelQueries({ queryKey: CONFIG_QUERY_KEY })
      queryClient.setQueryData<Record<string, string>>(CONFIG_QUERY_KEY, (old) => ({
        ...old,
        [SPOILER_FREE_KEY]: value,
      }))
      mutate(
        { key: SPOILER_FREE_KEY, value },
        {
          onError: () => void queryClient.invalidateQueries({ queryKey: CONFIG_QUERY_KEY }),
        },
      )
    },
    [hiddenIds, games, queryClient, mutate],
  )

  return { hiddenIds, toggle }
}
