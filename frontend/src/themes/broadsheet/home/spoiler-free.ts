/**
 * The games whose scores Home keeps hidden — "no spoilers", per game, for a
 * game being saved to watch later (2026-12-06).
 *
 * Stored server-side in `/api/config` under this key, as a JSON array of game
 * ids, so it survives the kiosk reloading after every deploy and every screen
 * showing Home agrees on it. The list only ever holds games still on the
 * page: each write drops the rest (`toggleSpoilerFree`), so it can't grow.
 */
export const SPOILER_FREE_KEY = 'sports.spoiler_free_games'

/** The stored list as a set. Anything unreadable hides nothing — failing open
 *  shows a score, where failing closed would hide every game for good. */
export function parseSpoilerFree(raw: string | undefined): Set<string> {
  if (!raw) return new Set()
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return new Set()
    return new Set(parsed.filter((id): id is string => typeof id === 'string'))
  } catch {
    return new Set()
  }
}

/** The list to store after toggling `id`, keeping only `currentIds`. */
export function toggleSpoilerFree(
  hidden: ReadonlySet<string>,
  id: string,
  currentIds: readonly string[],
): string[] {
  const next = new Set(hidden)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return currentIds.filter((current) => next.has(current))
}
