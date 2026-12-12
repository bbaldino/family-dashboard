export interface TrackInfo {
  name: string
  artist: string
  album: string | null
  imageUrl: string | null
  duration: number | null // seconds
  elapsed: number | null // seconds
  uri: string | null
  // The backend always sends year/label/trackNumber/source (as `null` when
  // MA didn't have them), but they're typed optional here — rather than
  // `| null` like the fields above — so existing call sites that predate
  // these fields (test fixtures constructing a bare-bones TrackInfo) don't
  // need updating just to add `null`s for fields they don't care about.
  /** Release year, from MA's `album.year`. Absent for providers that don't carry it. */
  year?: number | null
  /** Record label, from MA's `metadata.label`. Frequently absent — only some providers/items carry it. */
  label?: string | null
  /** 1-based track position on its album/disc, from MA's `track_number`. */
  trackNumber?: number | null
  /** MA provider id (e.g. `spotify--yC8brUbw`), raw — not a display name. */
  source?: string | null
}

export interface TopTrack {
  uri: string
  name: string
  artist: string
  artist_uri?: string | null
  album: string | null
  album_uri?: string | null
  image_url: string | null
  play_count: number
  last_played: number
}

export interface QueueState {
  queueId: string
  displayName: string
  state: 'playing' | 'paused' | 'idle'
  currentItem: TrackInfo | null
  volumeLevel: number | null
}

export interface MusicState {
  queues: QueueState[]
  activeQueue: QueueState | null // the queue that's playing or was most recently active
}

export interface Player {
  playerId: string
  displayName: string
  state: string
  available: boolean
  volumeLevel: number | null
  /** Player IDs synced into this player's group (only populated on the leader). */
  groupMembers: string[]
  /** Leader's player ID this player is synced to (only populated on followers). */
  syncedTo: string | null
  /** Other player IDs this player can be grouped with. */
  canGroupWith: string[]
  /** The group's combined volume when this player is a leader. */
  groupVolume: number | null
}

/** The media types a search can be narrowed to (`useSearch`'s `type`). */
export type SearchType = 'track' | 'album' | 'artist' | 'playlist'

export interface SearchResults {
  artists: SearchItem[]
  albums: SearchItem[]
  tracks: SearchItem[]
  playlists: SearchItem[]
}

export interface SearchItem {
  name: string
  uri: string
  image?: { path: string } | string | null
  artist?: string // for tracks/albums
  artist_uri?: string | null
  album?: string | null
  album_uri?: string | null
  media_type: string
}

/** An item pinned to Quick Dials (`usePins`), as the backend stores it. */
export interface PinnedItem {
  uri: string
  media_type: string
  name: string
  artist?: string | null
  album?: string | null
  image_url?: string | null
  artist_uri?: string | null
  album_uri?: string | null
}

export interface RecentItem {
  name: string
  uri: string
  /** Direct image URL from our explicit-play log. */
  image_url?: string | null
  media_type: string // "playlist", "track", "album", "artist"
  artist?: string
  artist_uri?: string | null
  album?: string | null
  album_uri?: string | null
  last_played?: number
}

/** A library playlist for the Media page's Playlists shelf. No track count:
 *  MA's library listing does not carry one (see the backend's `get_playlists`),
 *  so the card shows name and art only. `image_url` is null when MA has no
 *  absolute-URL art for it, and the card falls back to a letter cover. */
export interface Playlist {
  uri: string
  name: string
  image_url: string | null
}
