import type { TrackActionsMenuGroup } from './TrackActionsMenu'

/** Whether an item is pinned to Quick Dials, and the toggle (`usePinToggle`). */
export interface PinToggle {
  pinned: boolean
  onToggle: () => void
}

/** The menu group that pins or unpins an item, shared by every card and track
 *  row menu (`build-shelf-action-groups.ts`, `build-track-action-groups.ts`).
 *  Empty, and so hidden, when the caller offers no pinning. `run` closes the
 *  menu after the toggle, as every other menu item does. */
export function pinGroup(
  pin: PinToggle | undefined,
  run: (fn: () => void) => void,
): TrackActionsMenuGroup {
  return {
    label: 'Quick Dials',
    items: pin
      ? [
          {
            label: pin.pinned ? 'Unpin from Quick Dials' : 'Pin to Quick Dials',
            onSelect: () => run(pin.onToggle),
          },
        ]
      : [],
  }
}
