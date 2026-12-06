import type { ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { formatFinalDate } from '@/integrations/sports'
import type { Game } from '@/integrations/sports'
import { Kicker } from '@/themes/broadsheet/ui/Kicker'
import { TeamCap } from '@/themes/broadsheet/ui/TeamCap'

/**
 * The per-game "no spoilers" switch, at the end of each summary's kicker row.
 * Labelled for what a tap will do; `aria-pressed` carries whether it's on.
 * Padded to a finger-sized target around small type, so it reads as a
 * footnote to the summary rather than a control competing with it.
 */
export function SpoilerToggle({ hidden, onToggle }: { hidden: boolean; onToggle: () => void }) {
  const Icon = hidden ? Eye : EyeOff
  return (
    <button
      type="button"
      aria-pressed={hidden}
      onClick={onToggle}
      className="flex items-center gap-1.5 flex-shrink-0"
      style={{
        // Taller to the finger than it looks, but never wider than the row:
        // the columns clip their overflow, and focusing a button that pokes
        // past the edge scrolls the whole column sideways to reveal it.
        margin: '-10px 0',
        padding: '10px 0 10px 6px',
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        fontFamily: 'var(--font-mono)',
        fontSize: 9,
        fontWeight: 700,
        letterSpacing: '0.16em',
        textTransform: 'uppercase',
        color: hidden ? 'var(--rust)' : 'var(--ink-muted)',
      }}
    >
      <Icon size={12} strokeWidth={1.75} />
      {hidden ? 'Show score' : 'Hide score'}
    </button>
  )
}

/**
 * A live or finished game with its scores hidden: who is playing and that
 * it's on (or over), and nothing that says how it's going — no score, no
 * inning or clock, no headline or recap, and no records, which a final has
 * already updated with the result.
 */
export function SpoilerFreeGame({ game, aside }: { game: Game; aside: ReactNode }) {
  const live = game.state === 'live'
  return (
    <div
      className={live ? undefined : 'pt-2.5 mt-4'}
      style={live ? undefined : { borderTop: '1px solid var(--rule)' }}
    >
      <div className="flex items-center gap-2 mb-1.5">
        {live && (
          <span
            className="rounded-full"
            style={{ width: 8, height: 8, background: 'var(--rust)' }}
          />
        )}
        <Kicker color={live ? undefined : 'var(--ink-muted)'}>
          {live
            ? `Live${game.broadcast ? ` · ${game.broadcast}` : ''}`
            : `Final · ${formatFinalDate(game.startTime)}`}
        </Kicker>
        <span className="flex-1" style={{ height: 1, background: 'var(--rule)' }} />
        {aside}
      </div>
      <div className="flex items-center gap-3 mt-2.5">
        <TeamCap
          short={game.away.abbreviation}
          primary={game.away.color}
          secondary={game.away.altColor}
          size={36}
        />
        <h2
          className="m-0 min-w-0"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 24,
            fontWeight: 600,
            letterSpacing: '-0.01em',
            lineHeight: 1.1,
          }}
        >
          <span style={{ fontStyle: 'italic' }}>{game.away.name}</span> at {game.home.name}
        </h2>
        <TeamCap
          short={game.home.abbreviation}
          primary={game.home.color}
          secondary={game.home.altColor}
          size={36}
        />
      </div>
      <p
        className="m-0 mt-2"
        style={{
          fontFamily: 'var(--font-display)',
          fontStyle: 'italic',
          fontSize: 13,
          color: 'var(--ink-muted)',
          lineHeight: 1.5,
        }}
      >
        {live ? 'Score hidden — no spoilers.' : 'Result hidden — no spoilers.'}
      </p>
    </div>
  )
}
