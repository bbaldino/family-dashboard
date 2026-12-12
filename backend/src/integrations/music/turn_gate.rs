//! Requests to MA that take turns, the newest winning: plays per queue
//! (`routes::play`), and searches (`routes::search`).
//!
//! A play is one to three `play_media` calls (`routes::play_plan`), and a tap
//! answered only when they've all landed. Several quick taps on the media page
//! (2026-12-09) ran as overlapping requests: each `replace` restarted the
//! player mid-way through the last one's, an older tap's station could land
//! behind a newer tap's track, and MA answered some calls with 500s.
//!
//! So plays to a queue take turns, and a fresh pick (a `replace`) that arrives
//! while an older one waits or runs makes that older one stale: it skips
//! whatever steps it hasn't sent yet. Enqueueing (`next`/`add`) only takes
//! turns — adding three songs quickly is meant to add all three.
//!
//! MA's Spotify provider streams one source at a time across *every* player
//! (`ProviderStreamLimitError`, "reached its limit of 1 concurrent source
//! streams", seen alongside those 500s), so a Spotify play also waits for any
//! other Spotify play still starting, on any queue. Only plays to the same
//! queue supersede each other: a tap on another speaker is someone else's
//! pick, and waits rather than being dropped.
//!
//! Searches share one key and are all fresh picks: typed slowly on the
//! tablet, every letter was its own search (2026-12-12), MA answered them one
//! after another, and the waits grew until MA gave up on each with nothing.
//! Now a search still waiting when a newer one arrives is dropped unsent.

use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};

use tokio::sync::OwnedMutexGuard;

#[derive(Default)]
pub struct TurnGate {
    queues: Mutex<HashMap<String, Arc<QueueGate>>>,
    sources: Mutex<HashMap<String, Arc<tokio::sync::Mutex<()>>>>,
}

#[derive(Default)]
struct QueueGate {
    turn: Arc<tokio::sync::Mutex<()>>,
    latest_pick: AtomicU64,
}

/// A play's turn on its queue; the next play waits until this is dropped.
pub struct Turn {
    gate: Arc<QueueGate>,
    pick: Option<u64>,
    _turn: OwnedMutexGuard<()>,
    _source_turn: Option<OwnedMutexGuard<()>>,
}

impl TurnGate {
    /// Wait for `queue_id`'s turn. A `fresh_pick` claims its place as the
    /// newest pick on arrival, before waiting, so older plays still queued
    /// behind the current one see it at once. A play from a
    /// `single_stream_source` also waits its turn on that source.
    pub async fn enter(
        &self,
        queue_id: &str,
        fresh_pick: bool,
        single_stream_source: Option<&str>,
    ) -> Turn {
        let gate = Arc::clone(
            self.queues
                .lock()
                .unwrap()
                .entry(queue_id.to_string())
                .or_default(),
        );
        let pick = fresh_pick.then(|| gate.latest_pick.fetch_add(1, Ordering::SeqCst) + 1);
        // Always the queue's turn first, then the source's, so two plays can
        // never each hold the turn the other waits on.
        let turn = Arc::clone(&gate.turn).lock_owned().await;
        let source_turn = match single_stream_source {
            Some(source) => {
                let lock = Arc::clone(
                    self.sources
                        .lock()
                        .unwrap()
                        .entry(source.to_string())
                        .or_default(),
                );
                Some(lock.lock_owned().await)
            }
            None => None,
        };
        Turn {
            gate,
            pick,
            _turn: turn,
            _source_turn: source_turn,
        }
    }
}

impl Turn {
    /// False once a newer fresh pick has arrived for this queue. Always true
    /// for an enqueue, which nothing supersedes.
    pub fn is_current(&self) -> bool {
        self.pick
            .is_none_or(|pick| self.gate.latest_pick.load(Ordering::SeqCst) == pick)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Duration;

    #[tokio::test]
    async fn plays_to_a_queue_take_turns() {
        let gate = Arc::new(TurnGate::default());
        let first = gate.enter("kitchen", true, None).await;

        let waiting = tokio::spawn({
            let gate = Arc::clone(&gate);
            async move { gate.enter("kitchen", false, None).await.is_current() }
        });
        tokio::time::sleep(Duration::from_millis(20)).await;
        assert!(!waiting.is_finished(), "second play ran during the first");

        drop(first);
        assert!(waiting.await.unwrap());
    }

    #[tokio::test]
    async fn other_queues_do_not_wait() {
        let gate = TurnGate::default();
        let _kitchen = gate.enter("kitchen", true, None).await;
        let deck =
            tokio::time::timeout(Duration::from_millis(100), gate.enter("deck", true, None)).await;
        assert!(deck.is_ok());
    }

    #[tokio::test]
    async fn a_newer_fresh_pick_makes_the_older_one_stale_even_while_it_waits() {
        let gate = Arc::new(TurnGate::default());
        let first = gate.enter("kitchen", true, None).await;
        assert!(first.is_current());

        let second = tokio::spawn({
            let gate = Arc::clone(&gate);
            async move { gate.enter("kitchen", true, None).await.is_current() }
        });
        tokio::time::sleep(Duration::from_millis(20)).await;
        // The second pick is still waiting for its turn, yet already newest.
        assert!(!first.is_current());

        let third = tokio::spawn({
            let gate = Arc::clone(&gate);
            async move { gate.enter("kitchen", true, None).await.is_current() }
        });
        tokio::time::sleep(Duration::from_millis(20)).await;
        drop(first);
        assert!(!second.await.unwrap(), "a pick overtaken while waiting");
        assert!(third.await.unwrap());
    }

    #[tokio::test]
    async fn enqueueing_neither_supersedes_nor_is_superseded() {
        let gate = Arc::new(TurnGate::default());
        let pick = gate.enter("kitchen", true, None).await;
        let add = tokio::spawn({
            let gate = Arc::clone(&gate);
            async move {
                let turn = gate.enter("kitchen", false, None).await;
                // A fresh pick arriving afterwards doesn't cancel the add.
                let _later = tokio::spawn(async move { gate.enter("kitchen", true, None).await });
                tokio::time::sleep(Duration::from_millis(20)).await;
                turn.is_current()
            }
        });
        tokio::time::sleep(Duration::from_millis(20)).await;
        assert!(pick.is_current());
        drop(pick);
        assert!(add.await.unwrap());
    }

    #[tokio::test]
    async fn a_single_stream_source_takes_turns_across_queues() {
        let gate = Arc::new(TurnGate::default());
        let kitchen = gate.enter("kitchen", true, Some("spotify")).await;

        let deck = tokio::spawn({
            let gate = Arc::clone(&gate);
            async move { gate.enter("deck", true, Some("spotify")).await.is_current() }
        });
        tokio::time::sleep(Duration::from_millis(20)).await;
        assert!(!deck.is_finished(), "two spotify plays started at once");
        // A pick on another speaker doesn't supersede this one.
        assert!(kitchen.is_current());

        // Another source on the deck isn't held up.
        let radio = tokio::time::timeout(
            Duration::from_millis(100),
            gate.enter("patio", true, Some("tunein")),
        )
        .await;
        assert!(radio.is_ok());

        drop(kitchen);
        assert!(deck.await.unwrap());
    }
}
