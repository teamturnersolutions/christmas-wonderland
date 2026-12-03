# Roadmap & Status

| Phase | Status |
|---|---|
| 0 Architecture | ✅ [ARCHITECTURE.md](ARCHITECTURE.md) |
| 1 Foundation | ✅ FastAPI + SQLite + Alembic, React/TS/Vite/Tailwind PWA, Caddy HTTPS, Compose, admin PIN, live config over SSE |
| 1.5 Elfis MVP | ✅ `/elfis`: countdown, YES / NOT YET, camera + photo-picker fallback, preview/retake, caption/name, upload with duplicate protection, celebration, today's hints, arrival banner |
| 2 3D Plaza slice | ✅ `/wonderland`: isometric 3D village, all 9 districts, giant tree, snow, day/night, aurora, elves + Elfis walking, tap-to-explore |
| 3 Elf population | ⏭ next: GPU instancing for crowds, more animations, events (parade, snowball fight) |
| 4–8 | planned (see architecture §10) |

## Done in Phase 1 / 1.5
- Backend: all 13 entities, initial migration, season logic in the household timezone, admin-only hiding location, discovery records (one active per day, idempotent retries, admin void/replace), photos re-encoded and EXIF stripped, media served only through the API.
- Studio (PIN): hiding spot, status/difficulty, hints (day, order, type, release time), discovery corrections, village modes (Panic auto-expires and restores), atmosphere presets.
- Memories: per-season Polaroid gallery, full-screen viewer, download single photo, offline cache of viewed photos.
- Tests: 6 backend (dates, auth, location leak, discovery/duplicates/void, bad uploads, panic expiry) + 4 countdown unit tests.

## Known gaps / next up
- Elves are individual meshes (~25 parts each), fine for 14–40 elves; Phase 3 moves them to GPU instancing for bigger crowds.
- Wind/fog/snow/lighting presets and modes are live in the 3D world; sliders for every parameter come with the full Studio (Phase 6).
- No ambient audio yet.
- Wish lists, traditions, events, ops board, kid console: models exist, no UI/API yet.
- Zip download of a season, Memory Tree in 3D: later phases.
- Hint release times are entered in the admin device's local time (fine while every device is set to New York time).
- Backup/restore scripts are written but the restore drill hasn't been run (Phase 8).

## Phase 2: 3D Christmas Plaza (done 2026-11-27)
- **Stack:** three 0.187, @react-three/fiber 9.8, @react-three/drei 10.7. The 3D chunk (~980 KB, 260 KB gzip) only loads on `/wonderland`.
- **Art:** all geometry and textures are procedural (no downloaded assets): toy-like low-poly look matching the concept art.
- **Districts:** plaza + giant tree, Santa's Workshop (sled, presents), Toy Factory (smoking chimneys, spinning gear, conveyor), Christmas Market (cocoa/cookies/gifts stalls), Residential cottages, Winter Forest (snowman), Frozen Pond, Elfis's Hideout (mushroom house with bell), Family Memory Tree (one ornament per scrapbook photo; grows with memories).
- **World engine:** reads Studio config live: village mode → elf speed/activity/population; atmosphere → snowfall, wind, fog, light level, time of day (sky + window glow), Christmas light brightness, northern lights.
- **Simulation:** `world/simulation` (pure TS, unit-tested): path graph from the district registry, 8 archetypes with jobs (gift runners really carry presents from workshop/factory to cottages), idle/social/celebrate/play states, seeded randomness.
- **Elves:** procedural, varied by archetype + seed (skin, hair, colours, hat length/tilt, aprons, scarves, glasses, beards, tools). Elfis: green pigtails with gold bells, tall red hat, red/green outfit, big green eyes, golden sparkle.
- **Navigation:** drag/pinch/scroll/arrow keys, district chips, zoom buttons, back-to-plaza, tap buildings/elves for info panels with links into Where's Elfis?, Memories and Studio. Drags never count as taps.
- **Performance:** quality tiers (auto-detected, user override, auto-downgrade on low FPS), instanced forest/bulbs, shared materials, GPU snow, zoom-based detail hiding, renders pause when the tab is hidden.
- **Resilience:** no WebGL / renderer crash / lost GPU context → 2D district map with the same links.
- **Verified:** headless Chromium (software WebGL) screenshots on desktop and mobile; 10 frontend unit tests.
- Not yet: loading character GLBs (needs rigged elves, Phase 3).
## Blender pipeline (done 2026-11-28)
- GLB export of the built-in world (`scripts/export-procedural.ps1`), Blender source files + previews (`scripts/blender-setup.ps1`), Wonderland Tools add-on (Export to Wonderland), live `/models` folder with manifest and `?live=1` auto-refresh, per-district/ground overrides with built-in fallback. See [ASSETS.md](ASSETS.md).
- Verified: 20 assets exported, 19 .blend files + layout built in Blender 5.3, Blender export -> app round trip (Elfis's Hideout).
## Phase 2 / Side-Game Plugins: Jingle Keys Cottage (2026-12-03)
- **Games container & JSON schema:** `games/` service (`caddy:2-alpine` on `:8080`, proxied at `/games/*`), `games/schema/experience.schema.json`, `games/manifest.json`, and `games/sdk/wonderland-bridge.js` (`postMessage` bridge for exit, audio sync, progress, pause/resume). See [PLUGINS.md](PLUGINS.md).
- **Village Experience Manager:** `frontend/src/experiences/` discovers plugins from `/games/manifest.json`, connects them to matching districts in `WonderlandPage` and `WorldFallback`, and hosts them at `/play/:id`.
- **Jingle Keys Cottage:** added as a 10th district (`jingle_keys`) with an oversized piano-key porch and animated gingerbread mascot, launching **Jingle Keys** (`games/jingle-keys/`: 5 character lanes, 3 modes, *Snowflake Hop* melody, Free Play, Web Audio synth, touch/mouse/keyboard).
- **Tests:** 14 frontend unit tests pass (including 4 Jingle Keys rhythm engine tests), TypeScript + Vite build pass, plugin JSON manifest validated. Docker Compose build/start pending Docker Desktop running.
