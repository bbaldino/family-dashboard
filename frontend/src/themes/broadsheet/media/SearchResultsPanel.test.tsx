import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ApiError } from '@/platform'
import { SearchResultsPanel } from './SearchResultsPanel'

const useSearch = vi.hoisted(() => vi.fn())
const useMusic = vi.hoisted(() => vi.fn())
const getImageUrl = vi.hoisted(() => vi.fn(() => null))
const togglePin = vi.hoisted(() => vi.fn())
vi.mock('@/integrations/music', () => ({
  useSearch,
  useMusic,
  getImageUrl,
  usePinToggle: () => ({ isPinned: (uri: string) => uri === 'pinned-uri', togglePin }),
}))

const play = vi.fn()
const emptyResults = { tracks: [], artists: [], albums: [], playlists: [] }
const noopMenu = { openMenuUri: null, onToggleMenu: vi.fn(), onCloseMenu: vi.fn() }

function renderPanel(props: Partial<Parameters<typeof SearchResultsPanel>[0]> & { query: string }) {
  return render(
    <MemoryRouter>
      <SearchResultsPanel {...noopMenu} {...props} />
    </MemoryRouter>,
  )
}

describe('SearchResultsPanel', () => {
  beforeEach(() => {
    play.mockClear()
    useMusic.mockReturnValue({ play })
  })

  it('shows a searching indicator while the first fetch is in flight', () => {
    useSearch.mockReturnValue({ data: undefined, isFetching: true })
    renderPanel({ query: 'amber' })
    expect(screen.getByText(/searching/i)).toBeInTheDocument()
  })

  it('shows a written no-results line when the query matches nothing', () => {
    useSearch.mockReturnValue({ data: emptyResults, isFetching: false })
    renderPanel({ query: 'zzz' })
    expect(screen.getByText(/no results for/i)).toBeInTheDocument()
  })

  it('shows each type in its own section, songs first, and plays a track with a radio continuation on tap', () => {
    useSearch.mockReturnValue({
      data: {
        tracks: [
          {
            name: 'Amber Hours',
            uri: 't1',
            media_type: 'track',
            artist: 'The Night Shift',
            image: null,
          },
        ],
        albums: [
          {
            name: 'Late Bloom',
            uri: 'al1',
            media_type: 'album',
            artist: 'The Night Shift',
            image: null,
          },
        ],
        artists: [{ name: 'The Night Shift', uri: 'ar1', media_type: 'artist', image: null }],
        playlists: [{ name: 'Late Night Drive', uri: 'p1', media_type: 'playlist', image: null }],
      },
      isFetching: false,
    })
    renderPanel({ query: 'night' })
    expect(screen.getAllByTestId('search-section').map((el) => el.dataset.type)).toEqual([
      'track',
      'album',
      'artist',
      'playlist',
    ])
    expect(screen.getByText('Amber Hours')).toBeInTheDocument()
    expect(screen.getByText('Late Bloom')).toBeInTheDocument()
    // The artist result has no artist field of its own, so its secondary
    // line falls back to a media-type label.
    expect(screen.getByText('Artist')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Amber Hours'))
    expect(play).toHaveBeenCalledWith('t1', expect.objectContaining({ radio: true }))
  })

  it('gives every result a track-actions trigger, one per row', () => {
    useSearch.mockReturnValue({
      data: {
        tracks: [
          {
            name: 'Amber Hours',
            uri: 't1',
            media_type: 'track',
            artist: 'The Night Shift',
            image: null,
          },
        ],
        albums: [
          {
            name: 'Late Bloom',
            uri: 'al1',
            media_type: 'album',
            artist: 'The Night Shift',
            artist_uri: 'ar1',
            image: null,
          },
        ],
        artists: [{ name: 'The Night Shift', uri: 'ar1', media_type: 'artist', image: null }],
        playlists: [{ name: 'Late Night Drive', uri: 'p1', media_type: 'playlist', image: null }],
      },
      isFetching: false,
    })
    renderPanel({ query: 'night' })
    expect(screen.getAllByLabelText('Track actions')).toHaveLength(4)
  })

  it('omits "Go to album" from an album result\'s menu (meaningless on its own row) but keeps "Go to artist"', () => {
    useSearch.mockReturnValue({
      data: {
        tracks: [],
        albums: [
          {
            name: 'Late Bloom',
            uri: 'al1',
            media_type: 'album',
            artist: 'The Night Shift',
            artist_uri: 'ar1',
            image: null,
          },
        ],
        artists: [],
        playlists: [],
      },
      isFetching: false,
    })
    renderPanel({ query: 'bloom', openMenuUri: 'al1' })
    expect(screen.getByText('Go to artist')).toBeInTheDocument()
    expect(screen.queryByText('Go to album')).not.toBeInTheDocument()
    // An album's own tap already plays it start-to-finish, so the menu
    // doesn't repeat that as "Play track".
    expect(screen.queryByText('Play track')).not.toBeInTheDocument()
  })

  it('gives an artist result no "Go to" group at all', () => {
    useSearch.mockReturnValue({
      data: {
        tracks: [],
        albums: [],
        artists: [{ name: 'The Night Shift', uri: 'ar1', media_type: 'artist', image: null }],
        playlists: [],
      },
      isFetching: false,
    })
    renderPanel({ query: 'night', openMenuUri: 'ar1' })
    expect(screen.getByText('Start radio')).toBeInTheDocument()
    expect(screen.queryByText(/^Go to/)).not.toBeInTheDocument()
  })

  describe('by type', () => {
    const many = (type: string, n: number) =>
      Array.from({ length: n }, (_, i) => ({
        name: `${type} ${i}`,
        uri: `${type}-${i}`,
        media_type: type,
        image: null,
      }))
    const full = {
      tracks: many('track', 5),
      albums: many('album', 5),
      artists: many('artist', 5),
      playlists: many('playlist', 5),
    }

    beforeEach(() => {
      useSearch.mockReset()
      useSearch.mockImplementation((_q: string, type?: string) => ({
        data: type ? { ...emptyResults, playlists: many('playlist', 24) } : full,
        isFetching: false,
      }))
    })

    it('always gives playlists a row, however many songs, albums and artists match', () => {
      // Brian, 2026-12-12: Spotify's own playlists never showed, because the
      // grid filled with tracks, albums and artists first.
      renderPanel({ query: 'christmas' })
      expect(screen.getByText('playlist 0')).toBeInTheDocument()
      expect(screen.getByText('playlist 3')).toBeInTheDocument()
      expect(screen.queryByText('playlist 4')).not.toBeInTheDocument()
      expect(screen.getByText('track 3')).toBeInTheDocument()
    })

    it('shows many more of one type from its filter button, fetched for that type', () => {
      renderPanel({ query: 'christmas' })
      const all = screen.getByRole('button', { name: 'All' })
      expect(all).toHaveAttribute('aria-pressed', 'true')

      fireEvent.click(screen.getByRole('button', { name: 'Playlists' }))
      expect(useSearch).toHaveBeenLastCalledWith('christmas', 'playlist')
      expect(screen.getByRole('button', { name: 'Playlists' })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      expect(screen.getByText('playlist 20')).toBeInTheDocument()
      expect(screen.queryByText('track 0')).not.toBeInTheDocument()

      fireEvent.click(all)
      expect(useSearch).toHaveBeenLastCalledWith('christmas', undefined)
      expect(screen.getByText('track 0')).toBeInTheDocument()
    })

    it('opens a type from its section\'s "More" too', () => {
      renderPanel({ query: 'christmas' })
      fireEvent.click(screen.getByRole('button', { name: 'More playlists' }))
      expect(useSearch).toHaveBeenLastCalledWith('christmas', 'playlist')
    })

    it('leaves out a section with nothing in it', () => {
      useSearch.mockImplementation(() => ({
        data: { ...emptyResults, playlists: many('playlist', 2) },
        isFetching: false,
      }))
      renderPanel({ query: 'christmas' })
      expect(screen.getAllByTestId('search-section').map((el) => el.dataset.type)).toEqual([
        'playlist',
      ])
    })

    it('says so when a type has nothing, rather than an empty page', () => {
      useSearch.mockImplementation((_q: string, type?: string) => ({
        data: type ? emptyResults : full,
        isFetching: false,
      }))
      renderPanel({ query: 'christmas' })
      fireEvent.click(screen.getByRole('button', { name: 'Artists' }))
      expect(screen.getByText(/no artists for/i)).toBeInTheDocument()
    })
  })

  describe('when the search fails', () => {
    it('says it took too long on a timeout, and asks again from Try again', () => {
      const refetch = vi.fn()
      useSearch.mockReturnValue({
        data: undefined,
        isFetching: false,
        error: new ApiError('timed out', 504),
        refetch,
      })
      renderPanel({ query: 'classic christmas' })
      expect(screen.getByText('Search took too long.')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
      expect(refetch).toHaveBeenCalledWith({ cancelRefetch: false })
    })

    it('says it didn’t work on any other failure', () => {
      useSearch.mockReturnValue({
        data: undefined,
        isFetching: false,
        error: new ApiError('boom', 500),
        refetch: vi.fn(),
      })
      renderPanel({ query: 'classic christmas' })
      expect(screen.getByText('Search didn’t work.')).toBeInTheDocument()
    })
  })

  it('pins a result to Quick Dials from its menu, and offers to unpin one already pinned', () => {
    useSearch.mockReturnValue({
      data: {
        ...emptyResults,
        playlists: [
          { name: 'Christmas Hits', uri: 'p1', media_type: 'playlist', image: null },
          { name: 'Chill Vibes', uri: 'pinned-uri', media_type: 'playlist', image: null },
        ],
      },
      isFetching: false,
    })
    const { unmount } = renderPanel({ query: 'christmas', openMenuUri: 'p1' })
    fireEvent.click(screen.getByText('Pin to Quick Dials'))
    expect(togglePin).toHaveBeenCalledWith(
      expect.objectContaining({ uri: 'p1', media_type: 'playlist', name: 'Christmas Hits' }),
    )
    unmount()
    renderPanel({ query: 'christmas', openMenuUri: 'pinned-uri' })
    expect(screen.getByText('Unpin from Quick Dials')).toBeInTheDocument()
  })
})
