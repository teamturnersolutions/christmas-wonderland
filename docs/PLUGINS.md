# Village Experience Plugins (`games/`)

Every interactive house or side-game in Christmas Wonderland follows a **plug-in architecture** served by its own dedicated `games` Docker container and connected to the 3D village through a JSON template schema.

```mermaid
flowchart LR
  Village["3D Village (WonderlandPage)"] -- "reads /games/manifest.json" --> Registry["Experience Registry"]
  Registry -- "loads /games/<id>/experience.json" --> Card["District Card ('Play ...')"]
  Card -- "opens /play/<id>" --> Shell["ExperienceShell (iframe + host)"]
  Shell <-- "postMessage (wonderland-bridge.js)" --> Game["games/<id>/index.html (games container)"]
```

## Architecture

| Piece | Purpose | Location |
|---|---|---|
| **Games container** | Lightweight static Caddy server (`:8080`) serving `./games` live (mounted read-only) | `games/Dockerfile`, `games/Caddyfile` |
| **Root manifest** | Lists active plugin IDs | `games/manifest.json` |
| **JSON Template Schema** | Validates each plugin's `experience.json` | `games/schema/experience.schema.json` |
| **Bridge SDK** | Zero-dependency `postMessage` client for exit, audio sync, progress, pause/resume | `games/sdk/wonderland-bridge.js` |
| **ExperienceShell** | Unified React host at `/play/:id` (loading, error boundary, `◀ Village`, `🔊` volume) | `frontend/src/experiences/ExperienceShell.tsx` |

Because `./games` is mounted directly into the `games` container, adding or editing a side-game or song doesn't require rebuilding the main frontend or backend.

---

## Adding a new side-game plugin

1. **Create a folder** under `games/<your-game-id>/` with an `index.html` and `experience.json` matching `games/schema/experience.schema.json`:
   ```json
   {
     "schemaVersion": "1.0",
     "id": "snowball-arena",
     "name": "Snowball Arena",
     "emoji": "❄️",
     "tagline": "Toss snowballs at popping targets!",
     "category": "arcade",
     "district": {
       "id": "frozen_pond",
       "name": "Frozen Pond",
       "actionLabel": "Play Snowball Arena ❄️"
     },
     "entry": "index.html",
     "controls": ["touch", "mouse", "keyboard"],
     "capabilities": { "audio": true, "progress": true, "pause": true }
   }
   ```
2. **Connect the bridge** in your game's JS:
   ```js
   import { createWonderlandBridge } from '../sdk/wonderland-bridge.js';
   const bridge = createWonderlandBridge('snowball-arena');
   bridge.onAudioChange((audio) => { /* apply audio.muted, audio.master, audio.music, audio.sfx */ });
   bridge.onLifecycle((event) => { /* 'pause' or 'resume' */ });
   const saved = await bridge.loadProgress({ highScore: 0 });
   bridge.ready();
   ```
3. **Register it** by adding `"snowball-arena"` to `games/manifest.json`.
4. **Match a village district**: any district in `frontend/src/world/districts/registry.ts` with `id` matching `district.id` automatically gets the launch button!

---

## Jingle Keys: Adding songs & characters

Jingle Keys lives in `games/jingle-keys/` and is data-driven in `games/jingle-keys/songs.js`:

- **Add a song**: append an entry to `SONGS` with `{ id, title, subtitle, bpm, difficulty, notes: [{ beat, lane }] }`.
  - `lane` maps `0..4` to: `0 = Jingle (C)`, `1 = Crumb (D)`, `2 = Rudy (E)`, `3 = Frosty (F)`, `4 = Santa (G)`.
- **Adjust difficulty modes**: edit `MODES` (`practice`, `jam`, `challenge`) to tune `speed`, `windowScale`, `noPenalty`, and `leadSeconds`.
- **Scoring** (`games/jingle-keys/engine.js`): Perfect (`100`), Great (`75`), Good (`50`), Miss (`0`), plus `+10` per 5-note combo (up to `+50`).
