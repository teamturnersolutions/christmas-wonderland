# Christmas Wonderland — Phase 0 Architecture

Status: **Draft for review** · Season: 2026 · Date: 2026-11-27

## 0. Environment findings

| Item | Finding | Impact |
|---|---|---|
| Repo | Greenfield: only `prompt.md` and `Concept Art/` (Elfis, ops center ×2, 4 elf archetypes). No git repo. | Nothing to preserve. `git init` in Phase 1. |
| Node | v26.13.1 | OK for Vite. |
| npm | Blocked by PowerShell execution policy (`npm.ps1`). | Use `npm.cmd`, or the user runs `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. |
| Python | **Not installed** (only the Store alias). | Backend runs/tests inside Docker (`python:3.12-slim`). Local install optional. |
| Docker | 29.9.3, Compose v5.7.0 | OK. |
| Location | Under **OneDrive** | Risk: OneDrive syncing `node_modules` / SQLite / media. Data volumes are Docker named volumes (not in OneDrive); add `node_modules` exclusion or move repo. |

**Timeline note:** today is Nov 27; Elfis arrives **Dec 1** (4 days). The plan front-loads a minimal Where's Elfis? path so the tradition can start on time (see §10).

### Concept art direction
- **Elfis** (pronouns **they/them**): green pigtails with gold jingle bells, red pointed hat, red/green tunic, red-white striped stockings, big green eyes, stylized/Pixar-like.
- **Elf population**: green tunics, red/green hats, striped stockings; archetypes Toy Makers (aprons, hammers), Bakers, Decorators, Gift Runners.
- **Candy Cane Studio**: "Naughty or Nice Operations Center" — rustic timber workshop + glowing cyan holographic panels. UI = warm wood/brass frame + cyan HUD screens.
- 3D target style: **stylized low-poly / toy-like**, warm emissive windows, soft fog — achievable procedurally and mobile-friendly.

## 1. Repository structure

```
christmas-wonderland/
├─ docker-compose.yml   .env.example   Caddyfile   README.md
├─ docs/  ARCHITECTURE.md  ADR/  BACKUP.md  ROADMAP.md
├─ frontend/
│  ├─ Dockerfile (build → static files served by Caddy)
│  ├─ public/ (icons, manifest assets, models/*.glb, audio/)
│  └─ src/
│     ├─ app/          shell, router, layout, nav, providers
│     ├─ api/          typed fetch client, SSE subscription
│     ├─ config/       World Configuration store (zustand) + zod schemas
│     ├─ features/
│     │  ├─ countdown/      ├─ elfis/       (Where's Elfis?, camera, hints)
│     │  ├─ memories/       (scrapbook, viewer, archives)
│     │  ├─ studio/         (Candy Cane Studio: admin + kid console)
│     │  └─ family/         (wish lists, traditions)
│     ├─ world/        ← Three.js only; reads config, never calls API
│     │  ├─ WorldCanvas.tsx  quality/  camera/  environment/
│     │  ├─ districts/  (one folder per district + registry)
│     │  ├─ characters/ (elf parts, Elfis, instancing)
│     │  └─ simulation/ (pure TS, no React/Three deps → unit-testable)
│     └─ fallback/     2D world view when WebGL unavailable
└─ backend/
   ├─ Dockerfile  pyproject.toml  alembic/
   └─ app/
      ├─ main.py  settings.py  db.py
      ├─ api/        routes per module (public, admin, media)
      ├─ services/   business logic (seasons, elfis, hints, events, config)
      ├─ models/     SQLAlchemy models   schemas/  Pydantic
      ├─ media/      upload validation, storage, thumbnails
      ├─ realtime/   SSE broadcaster
      └─ tests/
```

## 2. System architecture

```mermaid
flowchart LR
  subgraph Device["Family device (PWA)"]
    UI["React UI"] --> Store["World Config Store"]
    Store --> World["R3F World + Simulation"]
    UI --> SW["Service Worker cache"]
  end
  Device -- "HTTPS (household LAN)" --> Caddy
  Caddy -- "/ static" --> Static["Built frontend"]
  Caddy -- "/api, /media" --> API["FastAPI"]
  API --> DB[("SQLite volume")]
  API --> Media[("Media volume")]
  API -- "SSE /api/stream" --> Store
```

- **Two app containers + Caddy** satisfies the "frontend/backend/proxy" spec; the frontend container is a build stage whose output Caddy serves (no extra Node runtime in prod).
- **Realtime: Server-Sent Events** (one-way server→clients is all we need; simpler than WebSockets, works through Caddy, auto-reconnect).
- **Data flow rule:** Studio → API → DB → SSE → Config Store → World. The world is a pure consumer.

## 3. Component responsibilities

| Subsystem | Owns | Must not |
|---|---|---|
| Christmas Wonderland (`world/`) | Rendering, camera, districts, characters, simulation tick | Call APIs, touch persistent records |
| Simulation (`world/simulation`) | Deterministic path graph, behavior state machines, seeded RNG, LOD tiers | Depend on React/Three |
| World Config Manager | Validated config, effective config = base preset + overrides + active events/mode with expiry | Hold secrets (e.g., hiding location) |
| Elfis Adventures | Discovery flow, camera, public hints | See hiding location |
| Christmas Memories | Scrapbook, ornaments, archives, zip download | Delete prior seasons |
| Candy Cane Studio | Admin + kid console UIs | Bypass API auth |
| Family Experience | Wish lists, traditions | Block core features |

## 4. Data model

```mermaid
erDiagram
  ChristmasSeason ||--o{ ElfisDiscovery : has
  ChristmasSeason ||--|| ElfisConfiguration : has
  ElfisConfiguration ||--o{ ElfisHint : schedules
  ChristmasSeason ||--o{ ScrapbookEntry : collects
  ElfisDiscovery |o--|| ScrapbookEntry : creates
  ScrapbookEntry ||--o| MemoryOrnament : becomes
  FamilyMember ||--o{ ElfisDiscovery : discovers
  FamilyMember ||--o{ WishList : owns
  WishList ||--o{ WishListItem : contains
  ChristmasSeason ||--o{ FamilyTradition : records
  ChristmasSeason ||--o{ SeasonalEvent : schedules
  SimulationPreset ||--o{ WorldConfiguration : base
```

Key fields (all tables: `id` UUIDv7/ULID string, `created_at`, `updated_at`):
- **ChristmasSeason**: `year` (unique), `timezone` (e.g. `America/New_York`), `christmas_date`, `elfis_arrival_date` (default Dec 1), `is_active`.
- **ElfisConfiguration**: `season_id`, `hiding_status`, `hiding_location` *(admin-only, never in public schemas)*, `difficulty`, `celebration_style`.
- **ElfisHint**: `config_id`, `day` (date), `order`, `type` (riddle/poem/funny/directional/age), `difficulty`, `text`, `release_at`.
- **ElfisDiscovery**: `season_id`, `discovery_date` (household-TZ date), `captured_at`, `photo_id`, `member_id?`, `discoverer_name?`, `caption?`, `status` (active/replaced/void), unique partial index on `(season_id, discovery_date) WHERE status='active'` + client idempotency key.
- **ScrapbookEntry**: `season_id`, `kind` (elfis/family), `media_path`, `thumb_path`, `mime`, `width/height`, `sha256`, `caption`, `taken_at`.
- **MemoryOrnament**: `entry_id`, `season_id`, `tree_slot`, `style`.
- **WorldConfiguration**: single active row: `mode`, `mode_expires_at`, `previous_mode`, `simulation` (JSON), `atmosphere` (JSON), `version` (int, for SSE ordering).
- **SimulationPreset**: `key` (cozy/busy/panic/silent + atmosphere presets), `category`, `params` JSON, `kid_allowed`.
- **SeasonalEvent**: `key`, `season_id`, `starts_at`, `ends_at`, `status`, `params` JSON, `kid_allowed`.
- **FamilyMember / WishList / WishListItem / FamilyTradition**: standard.

Migrations: **Alembic**. SQLite in WAL mode. JSON columns validated by Pydantic on write.

## 5. API design (prefix `/api/v1`)

| Area | Public (household) | Admin (PIN session) |
|---|---|---|
| Season | `GET /season/current` (year, tz, dates) | `POST/PATCH /admin/seasons` |
| Config | `GET /world/config`, `GET /stream` (SSE) | `PUT /admin/world/config`, `POST /admin/world/mode` |
| Kid console | `POST /console/mode` (panic only, auto-expires), `POST /console/events/{key}`, `POST /console/atmosphere/{preset}` — whitelist only | — |
| Elfis | `GET /elfis/today` (status + **released** hints), `POST /elfis/discoveries` (multipart, Idempotency-Key) | `GET/PUT /admin/elfis/config`, CRUD `/admin/elfis/hints`, `PATCH/DELETE /admin/elfis/discoveries/{id}` |
| Memories | `GET /memories?season=`, `POST /memories` (family photo), `GET /memories/{id}/media`, `GET /memories/archive.zip?season=` | edit/void entries |
| Family | CRUD wish lists, traditions | — |
| Auth | `POST /auth/pin` → HttpOnly session cookie, `POST /auth/logout` | |
| Ops | `GET /health` | |

Server time is authoritative: `GET /season/current` returns `server_now` so clients compute skew-corrected countdowns.

## 6. Three.js scene architecture

- `<WorldCanvas>` lazy-loaded (code split); never blocks shell. WebGL check → `fallback/` 2D illustrated map otherwise.
- **Camera**: orthographic isometric, constrained pan/zoom via Drei `MapControls` with bounds; tap-to-focus district (GSAP tween); "Home" returns to plaza. Mobile: one-finger pan, pinch zoom, **no rotate**; tap vs drag threshold to prevent accidental selection.
- **Districts**: registry `{ id, name, position, component, interaction }`; each district a self-contained component. Vertical slice = Plaza (giant tree), Workshop, Market, 2–3 houses.
- **Assets**: Phase 2 builds **procedural stylized geometry** (boxes/cones/lathes + toon/standard materials) for a cohesive look without external assets; GLB slots via the same interfaces so licensed/custom models can drop in later (gltf-transform + Draco/KTX2 pipeline documented).
- **Environment**: hemisphere + one shadow-casting directional light, emissive windows + bloom (high tier only), fog, GPU-instanced snow (`Points` with shader, wind uniform), aurora shader plane, day/night uniform.
- **Quality tiers** (low/med/high): auto-detected (GPU tier heuristics + FPS sampling via Drei `PerformanceMonitor`), overridable. Controls DPR, shadows, bloom, particle count, elf count, LOD distances. `frameloop="demand"`-style pause when tab hidden.

## 7. Simulation engine

- Pure TS, fixed-timestep tick (e.g., 10 Hz logic, interpolated render).
- **Path graph** of waypoints/sidewalks per district; elves walk edges.
- **Behavior state machine** per elf: `walk → work → carry → idle → socialize → celebrate → react`, weighted by config (`activityFrequency`, `idleFrequency`, `mischief`, `deliveryFrequency`) and archetype.
- **Seeded RNG** (mulberry32) → deterministic, reproducible.
- **Appearance**: elf built from parts (body, hat, apron/accessory, palette, face, scale) chosen by seed → instanced per part with per-instance color.
- **LOD**: near = articulated procedural rig (bobbing, arm swing, tools); far = single instanced capsule billboard with simplified bob; beyond = culled.
- Config changes apply live (speed multipliers, population fade in/out, event choreography e.g. parade route).
- **Modes**: effective config computed from preset + overrides; Panic Mode has `expires_at`; backend scheduler (background asyncio task) restores `previous_mode` and broadcasts.

## 8. Docker deployment

```yaml
services:
  api:    build ./backend  # python:3.12-slim, uvicorn, non-root uid 10001
          volumes: [cw_data:/data]   # /data/db.sqlite, /data/media
          healthcheck: GET /api/v1/health ; restart: unless-stopped
  caddy:  build: multi-stage (node build frontend → caddy:2 with /srv)
          ports: ["443:443", "80:80"]; volumes: [caddy_data, caddy_config]
          depends_on: api (healthy)
volumes: { cw_data, caddy_data, caddy_config }
```

- Frontend "service" = build stage baked into the Caddy image (justified: avoids a redundant nginx/node runtime). Can split into a separate container if preferred.
- **HTTPS on LAN**: Caddy `tls internal` with a hostname like `wonderland.home` / `<pc-name>.local`; devices install Caddy's root CA once (documented). Required for camera + PWA install. Alternative: your own domain + DNS challenge.
- Alembic migrations run on API start. Backup: `scripts/backup.ps1|sh` → SQLite `.backup` + tar media; restore script; tested in Phase 8.

## 9. Security

- Admin PIN hashed (argon2) from `.env`; session = signed HttpOnly, Secure, SameSite=Strict cookie, short TTL; rate-limited PIN attempts with lockout.
- Hiding location: only in admin schema; public `ElfisToday` schema excludes it by construction; test asserts it never appears in public responses.
- Media served only via `/api/.../media` (no static media dir), household-only by network; optional household PIN gate for whole app (recommended toggle).
- Uploads: max 15 MB, magic-byte MIME check (JPEG/PNG/WebP/HEIC→convert), Pillow re-encode (strips EXIF/GPS), random filenames, sha256 dedupe.
- CORS: same-origin only. Request body limits in Caddy + FastAPI. Logs never contain captions, locations, or filenames.
- No public exposure: Caddy binds LAN; README warns against port-forwarding.

## 10. Phased plan (adjusted for Dec 1)

| Phase | Scope | Target |
|---|---|---|
| 1 Foundation | git, Vite+React+TS+Tailwind, PWA, FastAPI+SQLAlchemy+Alembic, Compose+Caddy (tls internal), shell+nav, countdown, season config, PIN auth, SSE config | Nov 27–28 |
| **1.5 Elfis MVP** | Where's Elfis? YES/NOT YET, camera + file fallback, upload, scrapbook list, admin hints + location | **before Dec 1** |
| 2 Plaza vertical slice | Iso camera, giant tree, 4–5 buildings, snow, lighting, interactive districts, a few elves walking, WebGL fallback | Dec 1–4 |
| 3 Population | archetypes, parts variation, behaviors, instancing/LOD, modes | |
| 4 Elfis polish | 3D Elfis character, hint scheduling/types, celebrations, corrections | |
| 5 Memories | Polaroid gallery, viewer, archives, zip, Memory Tree ornaments | |
| 6 Studio | Control-room UI, presets, Panic Mode, atmosphere, events, ops board, kid console | |
| 7 Family | wish lists, traditions, surprises | |
| 8 Hardening | security/offline/mobile/perf tests, backup-restore drill, docs | |

## 11. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Camera/PWA need HTTPS on LAN | Caddy internal CA + documented device trust; `<input capture>` fallback |
| No consistent licensed 3D asset set | Procedural stylized art in-code first; GLB pipeline for later upgrades |
| Mobile GPU performance with crowds | Instancing, LOD tiers, adaptive quality, pause when hidden |
| Dec 1 deadline | Phase 1.5 Elfis MVP before the 3D world |
| OneDrive + SQLite corruption / sync noise | Data in Docker volumes only; exclude `node_modules`; consider moving repo out of OneDrive |
| Timezone/DST bugs in countdown | Household TZ from server, `Intl`/Temporal-style calc, server time offset, unit tests |
| Hiding-location leakage | Separate schemas, admin-only routes, automated leak test |
| Duplicate uploads on flaky Wi-Fi | Idempotency key + "saved" only after 201 |

## 12. Decisions (confirmed 2026-11-27)

1. Elfis uses **they/them**.
2. Hostname **wonderland.home**, Caddy internal CA trusted per device.
3. Household timezone **America/New_York**.
4. App is **open on the LAN**; only Candy Cane Studio requires the admin PIN.
5. Where's Elfis? ships before the 3D slice as a normal app page at `/elfis` (bottom nav + home tile), with the Christmas countdown at the top. In Phase 2 the 3D Elfis's Hideout links to the same page.

