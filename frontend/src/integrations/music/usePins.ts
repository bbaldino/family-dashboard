import { useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { musicIntegration } from './config'
import type { PinnedItem } from './types'

const PINS_KEY = ['music', 'pins']
const PIN_MUTATION_KEY = ['music', 'pin']

/** The items pinned to the Media page's Quick Dials, newest first — kept
 *  server-side (`pins.rs`) so every screen shows the same ones. */
export function usePins() {
  return useQuery({
    queryKey: PINS_KEY,
    queryFn: () => musicIntegration.api.get<PinnedItem[]>('/pins'),
  })
}

/**
 * Pin or unpin an item from any card's menu.
 *
 * The change shows at once (written to the cache first), and the writes go
 * out one at a time in tap order (a shared mutation `scope`), so pinning
 * then quickly unpinning can't reach the server reversed. Only once the last
 * pending write settles does the list refetch: refetching after each one
 * would briefly put back what a later tap had already changed.
 */
export function usePinToggle() {
  const queryClient = useQueryClient()
  const { data: pins } = usePins()

  const { mutate } = useMutation({
    mutationKey: PIN_MUTATION_KEY,
    scope: { id: 'music-pins' },
    mutationFn: ({ item, pinned }: { item: PinnedItem; pinned: boolean }) =>
      pinned
        ? musicIntegration.api.put('/pins', item)
        : musicIntegration.api.del(`/pins?uri=${encodeURIComponent(item.uri)}`),
    onMutate: async ({ item, pinned }) => {
      await queryClient.cancelQueries({ queryKey: PINS_KEY })
      queryClient.setQueryData<PinnedItem[]>(PINS_KEY, (old = []) => {
        const rest = old.filter((p) => p.uri !== item.uri)
        return pinned ? [item, ...rest] : rest
      })
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: PIN_MUTATION_KEY }) === 1) {
        void queryClient.invalidateQueries({ queryKey: PINS_KEY })
      }
    },
  })

  const isPinned = useCallback((uri: string) => (pins ?? []).some((p) => p.uri === uri), [pins])

  const togglePin = useCallback(
    (item: PinnedItem) => mutate({ item, pinned: !isPinned(item.uri) }),
    [mutate, isPinned],
  )

  return { isPinned, togglePin }
}
