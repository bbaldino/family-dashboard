import type { ReactNode } from 'react'
import { formatFinalDate, useSportsFinalRecap } from '@/integrations/sports'
import type { Game } from '@/integrations/sports'
import { Kicker } from '@/themes/broadsheet/ui/Kicker'
import { aiSummaryText } from './ai-summary'

/** One team in the score line. The winner carries full ink and weight and the
 *  loser recedes, so the result reads from across the kitchen without anyone
 *  having to compare two numbers. */
function Side({ team, side }: { team: Game['home']; side: 'home' | 'away' }) {
  return (
    <span
      data-testid={`final-side-${side}`}
      style={{
        color: team.winner ? 'var(--ink)' : 'var(--ink-muted)',
        fontWeight: team.winner ? 600 : 400,
      }}
    >
      {team.abbreviation} {team.score ?? '—'}
    </span>
  )
}

/**
 * The last completed game, as one compact ruled strip: when it was, how it
 * ended, and a sentence on how it went.
 *
 * Deliberately the same strip whether it leads the column or sits beneath a
 * pregame block. A second, fuller layout for the leading case was considered
 * and dropped — twice the surface for the same information.
 *
 * The score line renders in every recap state, so a slow or broken LLM never
 * costs you the actual result.
 */
export function FinalReport({ game, aside }: { game: Game; aside?: ReactNode }) {
  // Pending and failure both say so, rather than the strip going quiet — see
  // `aiSummaryText` for why, and for the empty-summary rule it shares with
  // `PregameBlock`'s preview.
  const recap = aiSummaryText(useSportsFinalRecap(game.id), {
    pending: 'Generating recap…',
    unavailable: 'Recap unavailable.',
  })

  return (
    <div className="pt-2.5 mt-4" style={{ borderTop: '1px solid var(--rule)' }}>
      <div className="flex items-center justify-between gap-2">
        <Kicker color="var(--ink-muted)">Final · {formatFinalDate(game.startTime)}</Kicker>
        {aside}
      </div>
      <div
        className="mt-1.5"
        style={{ fontFamily: 'var(--font-display)', fontSize: 17, letterSpacing: '-0.01em' }}
      >
        <Side team={game.away} side="away" />
        <span style={{ color: 'var(--rule)' }}> · </span>
        <Side team={game.home} side="home" />
      </div>
      <p
        className="m-0 mt-1.5"
        style={{
          fontFamily: 'var(--font-display)',
          fontStyle: 'italic',
          fontSize: 13,
          color: 'var(--ink-muted)',
          lineHeight: 1.5,
        }}
      >
        {recap}
      </p>
    </div>
  )
}
