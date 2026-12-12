# Migrations

`sqlx::migrate!` embeds every `<version>_<name>.sql` file here at build time and
runs the new ones on startup (`src/db.rs`). Files without that shape, like this
one, are ignored.

## Rolling back past a migration

A plain re-pin to an older image **does not start**. sqlx validates the
migrations already applied against the ones the binary knows. An image built
before migration N finds N recorded in `_sqlx_migrations` and refuses with
`VersionMissing(N)`, and `db.rs` panics on the error.

Before rolling back to an image older than migration N, remove its record. The
table or columns it made can stay, because the older code never reads them:

```sql
DELETE FROM _sqlx_migrations WHERE version = N;
```

Then re-pin. Rolling forward again re-runs N against what was left behind, so
this is only safe for a migration that can run twice. 10 can, because it uses
`CREATE TABLE IF NOT EXISTS`. Older ones that alter or move data (004, 006,
008, 009) haven't been checked for this. Write new migrations to be
re-runnable, and read an old one before rolling back past it.

| Version         | Release | Leaves behind on rollback                 |
| --------------- | ------- | ----------------------------------------- |
| 10 `music_pins` | 0.28.0  | the `music_pins` table (Quick Dials pins) |

Found on 2026-12-12, when the 0.28.0 notes wrongly said a rollback to 0.27.0
was harmless. Proxmox reproduced the panic on a copy of the prod database.
