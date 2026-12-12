import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/platform'
import { useMusic, useSearch, getImageUrl, usePinToggle } from '@/integrations/music'
import type { SearchItem, SearchResults, SearchType } from '@/integrations/music'
import { Kicker } from '@/themes/broadsheet/ui/Kicker'
import { ShelfGrid } from './ShelfGrid'
import type { ShelfCardItem } from './ShelfCard'
import { playOptionsFor, toPinnedItem } from './play'
import { buildShelfActionGroups } from './build-shelf-action-groups'
import { typeLabel } from './labels'
import { SEARCH_FILTERED_MAX_ROWS } from './shelf-capacity'

/** The four kinds of result, in the order the all-types view stacks them. */
const SECTIONS: { type: SearchType; bucket: keyof SearchResults; label: string }[] = [
  { type: 'track', bucket: 'tracks', label: 'Songs' },
  { type: 'album', bucket: 'albums', label: 'Albums' },
  { type: 'artist', bucket: 'artists', label: 'Artists' },
  { type: 'playlist', bucket: 'playlists', label: 'Playlists' },
]

const filterStyle = {
  all: 'unset' as const,
  cursor: 'pointer',
  textTransform: 'uppercase' as const,
  color: 'var(--ink-muted)',
  paddingBottom: 4,
}

const activeFilterStyle = {
  ...filterStyle,
  color: 'var(--ink)',
  fontWeight: 700,
  borderBottom: '2px solid var(--rust)',
}

const noteStyle = {
  fontFamily: 'var(--font-display)',
  fontStyle: 'italic' as const,
  fontSize: 15,
  color: 'var(--ink-muted)',
}

/** Takes over the shelf column while a search query is active
 * (`Media.tsx` decides when — two-plus characters, debounced), reusing the
 * shelves' card-grid language.
 *
 * By default each type gets its own one-row section — songs, albums,
 * artists, playlists — so every type is seen. It used to be one flat grid
 * capped at 12 cards, filled in that order: five songs, five albums and two
 * artists used it all, and the playlists Music Assistant found (Spotify's own
 * included) never showed (Brian, 2026-12-12). A filter button above, or a
 * section's "More", shows one type alone, fetched afresh with many more of
 * it (`useSearch`'s `type`). Switching filters only changes which cached
 * search is read, so quick taps fetch each type at most once. A search that
 * failed — Music Assistant giving up on a busy search comes back as a 504 —
 * says so, with a way to ask again, rather than leaving the column blank.
 *
 * Each card's menu is built per-item by `build-shelf-action-groups.ts`,
 * which is what keeps "Go to album" off an album's own row and drops the
 * whole "Go to" group for an artist or playlist result — see that module's
 * header comment for the full rule. */
export function SearchResultsPanel({
  query,
  openMenuUri,
  onToggleMenu,
  onCloseMenu,
}: {
  query: string
  openMenuUri: string | null
  onToggleMenu: (uri: string) => void
  onCloseMenu: () => void
}) {
  const { play } = useMusic()
  const { isPinned, togglePin } = usePinToggle()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<SearchType | null>(null)
  const { data: results, isFetching, error, refetch } = useSearch(query, filter ?? undefined)

  const toCard = (item: SearchItem): ShelfCardItem => {
    const imageUrl = getImageUrl(item.image)
    const playable = {
      uri: item.uri,
      mediaType: item.media_type,
      name: item.name,
      artist: item.artist,
      artistUri: item.artist_uri,
      album: item.album,
      albumUri: item.album_uri,
      imageUrl,
    }
    return {
      key: item.uri,
      name: item.name,
      secondary: item.artist ?? typeLabel(item.media_type),
      imageUrl,
      onTap: () => play(item.uri, playOptionsFor(playable)),
      menu: {
        isOpen: openMenuUri === item.uri,
        onToggle: () => onToggleMenu(item.uri),
        kicker: typeLabel(item.media_type),
        title: item.name,
        groups: buildShelfActionGroups({
          item: playable,
          play,
          navigate,
          onClose: onCloseMenu,
          pin: {
            pinned: isPinned(playable.uri),
            onToggle: () => togglePin(toPinnedItem(playable)),
          },
        }),
      },
    }
  }

  const choose = (next: SearchType | null) => {
    setFilter(next)
    onCloseMenu()
  }

  return (
    <div className="flex flex-col" style={{ gap: 14 }}>
      <div
        className="flex"
        style={{ gap: 18, fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.22em' }}
      >
        {[{ type: null, label: 'All' }, ...SECTIONS].map(({ type, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={filter === type}
            onClick={() => choose(type)}
            style={filter === type ? activeFilterStyle : filterStyle}
          >
            {label}
          </button>
        ))}
      </div>
      {!results && error && !isFetching ? (
        <div className="flex items-baseline" style={{ gap: 14 }}>
          <span style={noteStyle}>
            {error instanceof ApiError && error.status === 504
              ? 'Search took too long.'
              : 'Search didn’t work.'}
          </span>
          <button
            type="button"
            // Not cancelling: a second tap while it runs joins that search.
            onClick={() => void refetch({ cancelRefetch: false })}
            style={{
              ...filterStyle,
              fontFamily: 'var(--font-mono)',
              fontSize: 10,
              letterSpacing: '0.22em',
              color: 'var(--rust)',
              paddingBottom: 0,
            }}
          >
            Try again
          </button>
        </div>
      ) : !results ? (
        isFetching && (
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              color: 'var(--ink-muted)',
              letterSpacing: '0.1em',
            }}
          >
            Searching…
          </div>
        )
      ) : filter ? (
        <FilteredResults
          section={SECTIONS.find((s) => s.type === filter)!}
          items={results[SECTIONS.find((s) => s.type === filter)!.bucket].map(toCard)}
          query={query}
        />
      ) : (
        <AllResults results={results} toCard={toCard} query={query} onMore={choose} />
      )}
    </div>
  )
}

function AllResults({
  results,
  toCard,
  query,
  onMore,
}: {
  results: SearchResults
  toCard: (item: SearchItem) => ShelfCardItem
  query: string
  onMore: (type: SearchType) => void
}) {
  const sections = SECTIONS.filter(({ bucket }) => results[bucket].length > 0)
  if (sections.length === 0) {
    return <div style={noteStyle}>No results for &ldquo;{query}&rdquo;.</div>
  }
  return (
    <>
      {sections.map(({ type, bucket, label }) => (
        <section key={type} data-testid="search-section" data-type={type}>
          <div className="flex justify-between items-baseline">
            <Kicker>{label}</Kicker>
            <button
              type="button"
              aria-label={`More ${label.toLowerCase()}`}
              onClick={() => onMore(type)}
              style={{
                ...filterStyle,
                paddingBottom: 0,
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                letterSpacing: '0.22em',
              }}
            >
              More ›
            </button>
          </div>
          <div style={{ marginTop: 8 }}>
            <ShelfGrid items={results[bucket].map(toCard)} maxRows={1} />
          </div>
        </section>
      ))}
    </>
  )
}

function FilteredResults({
  section,
  items,
  query,
}: {
  section: (typeof SECTIONS)[number]
  items: ShelfCardItem[]
  query: string
}) {
  if (items.length === 0) {
    return (
      <div style={noteStyle}>
        No {section.label.toLowerCase()} for &ldquo;{query}&rdquo;.
      </div>
    )
  }
  return (
    <section data-testid="search-section" data-type={section.type}>
      <Kicker>{section.label}</Kicker>
      <div style={{ marginTop: 8 }}>
        <ShelfGrid items={items} maxRows={SEARCH_FILTERED_MAX_ROWS} />
      </div>
    </section>
  )
}
