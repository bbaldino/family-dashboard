import { useGoogleCalendar } from '@/integrations/calendar'
import type { CalendarDay } from '@/integrations/calendar'
import type { CalendarEvent } from '@/providers/google-calendar'
import { useSportsGames, formatUpcomingTime } from '@/integrations/sports'
import { Masthead } from '@/themes/broadsheet/home/Masthead'
import { ScheduleColumn } from '@/themes/broadsheet/home/ScheduleColumn'
import { SportsColumn } from '@/themes/broadsheet/home/SportsColumn'
import { useSpoilerFree } from '@/themes/broadsheet/home/useSpoilerFree'
import { pickFeaturedGame } from '@/themes/broadsheet/home/featured-game'
import { HouseholdColumn } from '@/themes/broadsheet/home/HouseholdColumn'
import { WeatherStrip } from '@/themes/broadsheet/home/WeatherStrip'
import { buildStandfirst, type StandfirstSports } from '@/themes/broadsheet/home/standfirst'
import { useNow } from '@/themes/broadsheet/home/useNow'
import {
  isAllDay,
  nextEventLabel,
  formatEventTime,
  isBirthdayEvent,
} from '@/themes/broadsheet/home/event-format'
import { useWeatherData } from '@/integrations/weather'
import { useHouseStandfirst } from '@/integrations/house'
import { buildStandfirstFacts } from '@/themes/broadsheet/home/standfirst-facts'
import type { SportsFact } from '@/themes/broadsheet/home/standfirst-facts'

/** Off-day/pregame vs. live column ratios for the three-column body — the
 *  sports column widens and the schedule column narrows once a game goes
 *  live, so the page re-proportions around it. Values from the design mock
 *  (`broadsheet-v2.jsx:139`). */
const BODY_COLUMNS_OFFDAY = '1.15fr 1fr 1.2fr'
const BODY_COLUMNS_LIVE = '0.8fr 1.5fr 0.95fr'

/** Today's events that haven't started yet — all-day events always count. */
function upcomingTodayEvents(today: CalendarDay | undefined, now: Date): CalendarEvent[] {
  if (!today) return []
  return (today.events ?? []).filter((event) => {
    if (isAllDay(event) || !event.start.dateTime) return true
    return new Date(event.start.dateTime).getTime() >= now.getTime()
  })
}

/**
 * The broadsheet front page: masthead over a three-column body — schedule,
 * sports, and the household rundown — filling the canvas the shell scales to
 * the viewport (1600 wide by design; its height is fluid so the page fills
 * the screen instead of letterboxing — 900 at the design 16:9). The footer
 * nav (and now-playing) is part of `BroadsheetLayout`, not this screen.
 *
 * Every hook here can boot with no data on a cold cache — the tablet's
 * first second after power-on — so nothing below assumes data has arrived.
 *
 * `useSportsGames()` opens its own SSE connection (on top of react-query's
 * polling), so it's called exactly once here and threaded down as props —
 * `SportsColumn` and, in turn, `OffdayBlock` don't call it themselves. Three
 * independent call sites once meant three permanent EventSource connections
 * to the same endpoint on a tablet that never reloads.
 */
export function Home() {
  const now = useNow()
  const { data: days } = useGoogleCalendar()
  const { data: sportsData, isLoading: sportsLoading } = useSportsGames()

  const today = days?.find((day) => day.isToday)
  // Birthdays are handled separately (a wish, not an errand), so keep them out
  // of the event list the standfirst and "next up" summary read from.
  const birthdays = (today?.events ?? [])
    .filter(isBirthdayEvent)
    .map((e) => e.summary || 'Untitled')
  const upcoming = upcomingTodayEvents(today, now).filter((e) => !isBirthdayEvent(e))
  const nextEvent = upcoming[0]
  // The masthead standfirst's right-hand summary (mock: `broadsheet-v2.jsx:132`)
  // — total events across the whole week the calendar hook already fetched,
  // and a compact "time until" for whatever's next.
  const totalEvents = (days ?? []).reduce((sum, day) => sum + (day.events?.length ?? 0), 0)
  const nextEventSummary = nextEventLabel(nextEvent, now)

  // The same featured-game pick `SportsColumn` dispatches on, so the body's
  // column ratios and the standfirst's sports mention can never disagree
  // with what the sports column actually renders underneath them.
  const games = sportsData?.games ?? []
  const featuredGame = pickFeaturedGame(games)
  const { hiddenIds, toggle: toggleSpoilers } = useSpoilerFree(games)
  // A live game with its scores hidden is cut down to its matchup, so it
  // doesn't get the wide live column — the pregame widths suit it. The
  // standfirst still says the game is on: that it's on is no spoiler.
  const sportsState: 'live' | 'pregame' | 'none' =
    featuredGame?.state === 'live' && !hiddenIds.has(featuredGame.id)
      ? 'live'
      : featuredGame
        ? 'pregame'
        : 'none'
  const standfirstSports: StandfirstSports =
    featuredGame == null
      ? { state: 'none' }
      : { state: featuredGame.state === 'live' ? 'live' : 'pregame', league: featuredGame.league }

  const { data: weather } = useWeatherData()

  const sportsFact: SportsFact =
    featuredGame == null
      ? { kind: 'none' }
      : featuredGame.state === 'live'
        ? { kind: 'live', league: featuredGame.league }
        : featuredGame.state === 'upcoming'
          ? {
              kind: 'pregame',
              league: featuredGame.league,
              away: featuredGame.away.name,
              home: featuredGame.home.name,
              startTime: formatUpcomingTime(featuredGame.startTime),
            }
          : { kind: 'none' }

  // The caas standfirst is generated from the day's coarse facts and cached by
  // the backend; the deterministic line is the instant, never-blank fallback
  // while it loads or if it fails. See `standfirst-facts.ts` / `useHouseStandfirst`.
  const facts = buildStandfirstFacts({
    now,
    birthdays,
    events: upcoming.map((e) => ({ title: e.summary || 'Untitled', time: formatEventTime(e) })),
    sports: sportsFact,
    weather: weather ? { tempF: Math.round(weather.temp), description: weather.description } : null,
  })
  const { data: houseSummary } = useHouseStandfirst(facts)

  const standfirst =
    houseSummary?.summary ||
    buildStandfirst({
      eventCount: upcoming.length,
      nextEventTitle: nextEvent ? nextEvent.summary || 'Untitled' : null,
      sports: standfirstSports,
    })

  return (
    <div data-testid="broadsheet-home" className="broadsheet-root w-[1600px] h-full flex flex-col">
      <Masthead
        standfirst={standfirst}
        nextEventSummary={nextEventSummary}
        totalEvents={totalEvents}
      />
      {/*
       * The canvas never scrolls — content that runs long must clip, never
       * spill under the footer (its height is fluid, 900px at the design
       * 16:9, so a shorter screen simply clips more). `overflow-hidden` here
       * is the structural guarantee; `min-h-0` on both the row and each
       * column lets them actually shrink to fit instead of growing to their
       * content's min-content size (a grid/flex item's default).
       * `ScheduleColumn` and `LiveGame` also budget their own item counts so
       * the common case clips nothing at all — see their source for why.
       *
       * The body is the flex column's only `flex-1` item, so it's what
       * shrinks to make room for `WeatherStrip` below it and the 64px
       * spacer that follows — the footer itself is pinned absolutely by
       * `BroadsheetLayout`, outside this flex column's own height
       * accounting, so the spacer exists purely to keep this column's flow
       * from painting underneath it.
       *
       * Column ratios come straight from the design mock
       * (`broadsheet-v2.jsx:139`): off-day/pregame favours the schedule;
       * live, sports blooms into the wider slot and the schedule narrows to
       * make room, which is why its rows must keep fitting a tighter column.
       */}
      <div
        data-testid="broadsheet-home-body"
        className="flex-1 min-h-0 overflow-hidden grid"
        style={{
          gridTemplateColumns: sportsState === 'live' ? BODY_COLUMNS_LIVE : BODY_COLUMNS_OFFDAY,
          gap: 0,
          paddingTop: 12,
        }}
      >
        <div
          className="min-h-0 overflow-hidden"
          style={{ padding: '0 24px 0 20px', borderRight: '1px solid var(--rule)' }}
        >
          <ScheduleColumn isLive={sportsState === 'live'} />
        </div>
        <div
          className="min-h-0 overflow-hidden"
          style={{ padding: '0 24px', borderRight: '1px solid var(--rule)' }}
        >
          <SportsColumn
            data={sportsData}
            isLoading={sportsLoading}
            hiddenIds={hiddenIds}
            onToggleSpoilers={toggleSpoilers}
          />
        </div>
        <div className="min-h-0 overflow-hidden" style={{ padding: '0 20px 0 24px' }}>
          <HouseholdColumn />
        </div>
      </div>
      <WeatherStrip />
      {/* Reserves the 64px the footer occupies (see `BroadsheetLayout`) — see
       *  the body comment above for why a spacer is needed at all. */}
      <div style={{ flexShrink: 0, height: 64 }} />
    </div>
  )
}
