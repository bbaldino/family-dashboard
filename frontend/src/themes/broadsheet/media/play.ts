import type { ArtistTrack, PinnedItem, PlayOptions } from '@/integrations/music'

/** The subset of a playable item's fields `useMusic().play` needs — a
 *  common shape `QuickDialsShelves`, `ForYouShelf`, and `SearchResultsPanel`
 *  each map their own source type (`TopTrack`, `RecentItem`, `SearchItem`,
 *  `CuratedPlaylist`) down to before calling `play`. */
export interface PlayableItem {
  uri: string
  mediaType: string
  name: string
  artist?: string | null
  artistUri?: string | null
  album?: string | null
  albumUri?: string | null
  imageUrl?: string | null
}

/** Tap-to-play options for any item this screen can play — the same
 *  convention grid's `QuickDials`/`SearchResults` use
 *  (`src/themes/grid/screens/media`, read for reference only, nothing
 *  imported from it): a track's tap plays it and continues with a radio
 *  station seeded from it; anything else (already a whole
 *  playlist/album/artist) just plays as-is. */
export function playOptionsFor(item: PlayableItem): PlayOptions {
  return {
    radio: item.mediaType === 'track',
    enqueueMode: 'play',
    mediaType: item.mediaType,
    name: item.name,
    artist: item.artist ?? undefined,
    artistUri: item.artistUri ?? undefined,
    album: item.album ?? undefined,
    albumUri: item.albumUri ?? undefined,
    imageUrl: item.imageUrl ?? undefined,
  }
}

/** The item as Quick Dials stores a pin of it (`usePinToggle`). */
export function toPinnedItem(item: PlayableItem): PinnedItem {
  return {
    uri: item.uri,
    media_type: item.mediaType,
    name: item.name,
    artist: item.artist ?? null,
    album: item.album ?? null,
    image_url: item.imageUrl ?? null,
    artist_uri: item.artistUri ?? null,
    album_uri: item.albumUri ?? null,
  }
}

/** A track row on an album or artist page as a pin. An album's own tracks
 *  often carry no art of their own, so the page passes the album's. */
export function trackPinnedItem(track: ArtistTrack, fallbackImageUrl?: string | null): PinnedItem {
  return {
    uri: track.uri,
    media_type: 'track',
    name: track.name,
    artist: track.artist,
    album: track.album,
    image_url: track.image_url ?? fallbackImageUrl ?? null,
    artist_uri: track.artist_uri,
    album_uri: track.album_uri,
  }
}
