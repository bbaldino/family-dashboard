/**
 * One play request in flight at a time; the newest pick wins.
 *
 * Tapping songs in quick succession (2026-12-09) sent a `/play` per tap, all
 * at once: each one restarted the player over the last, and Music Assistant's
 * Spotify provider — one stream at a time across the whole house — answered
 * with errors. The first tap still goes out at once, so a single tap costs
 * nothing. Taps made while it's in flight wait; a fresh pick replaces
 * everything waiting (it would replace the queue anyway), while an enqueue
 * (`next`/`add`) joins the line, since adding three songs means all three.
 *
 * The backend holds the same rule per speaker (`play_gate.rs`); this side
 * keeps the dropped taps off the network at all.
 */
export function createPlayLine<T>(send: (item: T) => Promise<void>, onIdle: () => void) {
  let waiting: { item: T; settle: () => void }[] = []
  let busy = false

  async function drain() {
    busy = true
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      await send(next.item)
      next.settle()
    }
    busy = false
    onIdle()
  }

  return {
    /** Resolves once `item` has been sent and answered, or dropped for a
     *  newer pick. Never rejects: `send` is expected to handle its own. */
    submit(item: T, freshPick: boolean): Promise<void> {
      return new Promise<void>((settle) => {
        if (freshPick) {
          for (const dropped of waiting) dropped.settle()
          waiting = []
        }
        waiting.push({ item, settle })
        if (!busy) void drain()
      })
    },
  }
}
