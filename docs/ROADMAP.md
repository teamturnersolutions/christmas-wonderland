# Roadmap & Status

| Phase | Status |
|---|---|
| 0 Architecture | ✅ [ARCHITECTURE.md](ARCHITECTURE.md) |
| 1 Foundation | ✅ FastAPI + SQLite + Alembic, React/TS/Vite/Tailwind PWA, Caddy HTTPS, Compose, admin PIN, live config over SSE |
| 1.5 Elfis MVP | ✅ `/elfis`: countdown, YES / NOT YET, camera + photo-picker fallback, preview/retake, caption/name, upload with duplicate protection, celebration, today's hints, arrival banner |
| 2 3D Plaza slice | ⏭ next |
| 3–8 | planned (see architecture §10) |

## Done in Phase 1 / 1.5
- Backend: all 13 entities, initial migration, season logic in the household timezone, admin-only hiding location, discovery records (one active per day, idempotent retries, admin void/replace), photos re-encoded and EXIF stripped, media served only through the API.
- Studio (PIN): hiding spot, status/difficulty, hints (day, order, type, release time), discovery corrections, village modes (Panic auto-expires and restores), atmosphere presets.
- Memories: per-season Polaroid gallery, full-screen viewer, download single photo, offline cache of viewed photos.
- Tests: 6 backend (dates, auth, location leak, discovery/duplicates/void, bad uploads, panic expiry) + 4 countdown unit tests.

## Known gaps / next up
- 3D world (Phase 2) not started; `/wonderland` shows live village status only.
- Wish lists, traditions, events, ops board, kid console: models exist, no UI/API yet.
- Zip download of a season, Memory Tree in 3D: later phases.
- Hint release times are entered in the admin device's local time (fine while every device is set to New York time).
- Backup/restore scripts are written but the restore drill hasn't been run (Phase 8).
