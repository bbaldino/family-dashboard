//! Items pinned to the Media page's Quick Dials (Brian, 2026-12-12): any song,
//! album, artist or playlist, kept server-side so every screen shows the same
//! pins. Pinning is idempotent (re-pinning refreshes the item and moves it to
//! the front) and so is unpinning, so a repeated tap can't fail or duplicate.

use axum::Json;
use axum::extract::{Query, State};
use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

use crate::error::AppError;

#[derive(Debug, Clone, PartialEq, Deserialize, Serialize, sqlx::FromRow)]
pub struct Pin {
    pub uri: String,
    pub media_type: String,
    pub name: String,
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
pub struct UnpinQuery {
    pub uri: String,
}

/// Newest pin first. `rowid` breaks ties within the same second.
async fn list(pool: &SqlitePool) -> Result<Vec<Pin>, AppError> {
    Ok(sqlx::query_as::<_, Pin>(
        "SELECT uri, media_type, name, artist, album, image_url, artist_uri, album_uri \
         FROM music_pins ORDER BY pinned_at DESC, rowid DESC",
    )
    .fetch_all(pool)
    .await?)
}

async fn pin(pool: &SqlitePool, item: &Pin) -> Result<(), AppError> {
    if item.uri.is_empty() {
        return Err(AppError::BadRequest("a pin needs a uri".to_string()));
    }
    // Delete then insert, not an upsert: the fresh row takes a new rowid, so a
    // re-pin moves to the front even within the same second.
    let mut tx = pool.begin().await?;
    sqlx::query("DELETE FROM music_pins WHERE uri = ?")
        .bind(&item.uri)
        .execute(&mut *tx)
        .await?;
    sqlx::query(
        "INSERT INTO music_pins \
         (uri, media_type, name, artist, album, image_url, artist_uri, album_uri) \
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(&item.uri)
    .bind(&item.media_type)
    .bind(&item.name)
    .bind(&item.artist)
    .bind(&item.album)
    .bind(&item.image_url)
    .bind(&item.artist_uri)
    .bind(&item.album_uri)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(())
}

async fn unpin(pool: &SqlitePool, uri: &str) -> Result<(), AppError> {
    sqlx::query("DELETE FROM music_pins WHERE uri = ?")
        .bind(uri)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn get_pins(State(pool): State<SqlitePool>) -> Result<Json<Vec<Pin>>, AppError> {
    Ok(Json(list(&pool).await?))
}

pub async fn put_pin(
    State(pool): State<SqlitePool>,
    Json(item): Json<Pin>,
) -> Result<Json<Vec<Pin>>, AppError> {
    pin(&pool, &item).await?;
    Ok(Json(list(&pool).await?))
}

pub async fn delete_pin(
    State(pool): State<SqlitePool>,
    Query(q): Query<UnpinQuery>,
) -> Result<Json<Vec<Pin>>, AppError> {
    unpin(&pool, &q.uri).await?;
    Ok(Json(list(&pool).await?))
}

#[cfg(test)]
mod tests {
    use super::*;
    use sqlx::sqlite::SqlitePoolOptions;

    async fn pool() -> SqlitePool {
        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();
        sqlx::migrate!("./migrations").run(&pool).await.unwrap();
        pool
    }

    fn item(uri: &str, name: &str) -> Pin {
        Pin {
            uri: uri.to_string(),
            media_type: "playlist".to_string(),
            name: name.to_string(),
            artist: None,
            album: None,
            image_url: Some("https://i.scdn.co/x".to_string()),
            artist_uri: None,
            album_uri: None,
        }
    }

    fn uris(pins: &[Pin]) -> Vec<&str> {
        pins.iter().map(|p| p.uri.as_str()).collect()
    }

    #[tokio::test]
    async fn pins_list_newest_first_with_their_display_fields() {
        let pool = pool().await;
        pin(&pool, &item("a", "Christmas Hits")).await.unwrap();
        pin(&pool, &item("b", "Chill Vibes")).await.unwrap();
        let pins = list(&pool).await.unwrap();
        assert_eq!(uris(&pins), vec!["b", "a"]);
        assert_eq!(pins[1], item("a", "Christmas Hits"));
    }

    #[tokio::test]
    async fn pinning_again_neither_duplicates_nor_fails_and_moves_it_to_the_front() {
        let pool = pool().await;
        pin(&pool, &item("a", "Old name")).await.unwrap();
        pin(&pool, &item("b", "B")).await.unwrap();
        pin(&pool, &item("a", "New name")).await.unwrap();
        let pins = list(&pool).await.unwrap();
        assert_eq!(uris(&pins), vec!["a", "b"]);
        assert_eq!(pins[0].name, "New name");
    }

    #[tokio::test]
    async fn unpinning_is_idempotent() {
        let pool = pool().await;
        pin(&pool, &item("a", "A")).await.unwrap();
        unpin(&pool, "a").await.unwrap();
        unpin(&pool, "a").await.unwrap();
        assert!(list(&pool).await.unwrap().is_empty());
    }

    #[tokio::test]
    async fn a_pin_needs_a_uri() {
        let pool = pool().await;
        assert!(pin(&pool, &item("", "Nothing")).await.is_err());
    }
}
