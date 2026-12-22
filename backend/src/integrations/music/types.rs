use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize)]
pub struct MaCommand {
    pub message_id: String,
    pub command: String,
    pub args: serde_json::Value,
}

#[derive(Debug, Deserialize)]
pub struct PlayRequest {
    pub uri: String,
    pub queue_id: Option<String>,
    pub radio: Option<bool>,
    /// Play it shuffled. Only a pick that replaces the queue touches MA's
    /// shuffle setting — on when asked, off otherwise (`queue_shuffle`).
    #[serde(default)]
    pub shuffle: Option<bool>,
    /// MA queue enqueue option:
    ///   - `"play"` (default) — replace the queue and start immediately.
    ///   - `"next"` — keep the queue, insert this as the next track.
    ///   - `"add"` — append to the end of the queue.
    #[serde(default)]
    pub enqueue_mode: Option<String>,
    /// Optional display metadata so the explicit-play log can render in
    /// Recently Played without re-querying MA for the URI's details.
    #[serde(default)]
    pub media_type: Option<String>,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default)]
    pub artist: Option<String>,
    #[serde(default)]
    pub album: Option<String>,
    #[serde(default)]
    pub image_url: Option<String>,
    #[serde(default)]
    pub artist_uri: Option<String>,
    #[serde(default)]
    pub album_uri: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct QueueCommand {
    pub queue_id: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct VolumeRequest {
    pub player_id: String,
    pub level: i32,
}

#[derive(Debug, Deserialize)]
pub struct GroupRequest {
    /// Player being grouped into the leader.
    pub player_id: String,
    /// The leader / target player (whoever is already playing or designated).
    pub target_player: String,
}

#[derive(Debug, Deserialize)]
pub struct UngroupRequest {
    pub player_id: String,
}

#[derive(Debug, Deserialize)]
pub struct SearchQuery {
    pub q: String,
    /// One of `track`/`album`/`artist`/`playlist` to search that type alone;
    /// absent searches all four.
    pub media_type: Option<String>,
    /// Results per type; absent is the all-types view's 5.
    pub limit: Option<u32>,
}

#[derive(Debug, Deserialize)]
pub struct ImageProxyQuery {
    pub url: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct QueueState {
    pub queue_id: String,
    pub display_name: String,
    pub state: String, // "playing", "paused", "idle"
    pub current_item: Option<TrackInfo>,
    pub volume_level: Option<i32>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TrackInfo {
    pub name: String,
    pub artist: String,
    pub album: Option<String>,
    pub image_url: Option<String>,
    pub duration: Option<i64>,
    pub elapsed: Option<i64>,
    pub uri: Option<String>,
    /// Release year, from `media_item.album.year`. Absent for providers that
    /// don't carry it (e.g. some local files).
    pub year: Option<i64>,
    /// Record label, from `media_item.metadata.label`. Frequently absent —
    /// MA only populates it for a subset of providers/items.
    pub label: Option<String>,
    /// 1-based track position on its album/disc, from `media_item.track_number`.
    pub track_number: Option<i64>,
    /// MA provider id (e.g. `spotify--yC8brUbw`), from `media_item.provider`.
    /// Raw provider id, not a display name — the frontend prettifies it.
    pub source: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum SseEvent {
    State {
        queues: Vec<QueueState>,
    },
    /// Boxed to keep the enum small: a bare `QueueState` here is 312 bytes
    /// against `State`'s 24, so every event paid for the largest variant.
    /// `Box` is transparent to serde, so the wire format is unchanged.
    ///
    /// Note this variant is currently never constructed on the backend, while
    /// the frontend does handle a `queueUpdated` event
    /// (`data/music/MusicProvider.tsx`). That mismatch predates this change and
    /// is left alone here rather than resolved as part of a lint pass.
    QueueUpdated {
        queue: Box<QueueState>,
    },
}
