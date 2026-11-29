# Assets & Blender Pipeline

Wonderland's 3D world is built in code (procedural shapes) **and** can be overridden piece by piece with
models you edit in Blender. Anything without a Blender model keeps using the built-in version, so the world
never breaks while you work.

```mermaid
flowchart LR
  App["App (built-in shapes)"] -- "scripts/export-procedural.ps1" --> Proc["assets/procedural/*.glb"]
  Proc -- "scripts/blender-setup.ps1" --> Src["assets/source/*.blend"]
  Src -- "Blender: Export to Wonderland" --> Models["assets/models/*.glb + manifest.json"]
  Models -- "served live at /models" --> App
```

## Folders

| Folder | What | Edit? | In git |
|---|---|---|---|
| `assets/procedural/` | GLB snapshots of the built-in world. Starting points only; the app never loads them. | No (regenerate) | No |
| `assets/source/` | **Your Blender files.** One per district / character, plus `wonderland_layout.blend`. | **Yes** | Yes |
| `assets/models/` | GLBs exported from Blender + `manifest.json`. **The app loads these.** | Via the add-on | Yes |
| `assets/previews/` | Rendered thumbnails from the setup script. | No | Yes |
| `blender/` | `wonderland_tools.py` (add-on), `setup_sources.py`, `export_headless.py`. | — | Yes |

Each file maps to a slot in the app:

| Source file | Exports to | Replaces in the app |
|---|---|---|
| `source/districts/<id>.blend` | `models/districts/<id>.glb` | That district's scenery (plaza, workshop, toy_factory, market, residential, winter_forest, frozen_pond, elfis_hideout, memory_tree) |
| `source/environment/ground.blend` | `models/environment/ground.glb` | Ground, plaza paving, streets, lamps, candy canes, forest |
| `source/characters/*.blend` | `models/characters/*.glb` | *Not loaded yet* (see Characters below) |

## One-time setup

1. **Enable the add-ons** in Blender: Edit › Preferences › Add-ons, search and tick
   - **Christmas Wonderland Tools** (`wonderland_tools.py`)
   - **MCP for Blender** (lets the coding agent drive your Blender; optional)
2. Source files already exist. To regenerate after the built-in world changes:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\export-procedural.ps1   # app -> assets/procedural
   powershell -ExecutionPolicy Bypass -File scripts\blender-setup.ps1       # procedural -> new .blend files (keeps existing ones)
   ```
   `blender-setup.ps1 -Force` rebuilds every `.blend` and **overwrites your edits**.

## Editing loop

1. Open e.g. `assets/source/districts/workshop.blend`.
2. Edit anything inside the **Wonderland** collection. The `_preview` collection (camera, moonlight, sky) is for
   rendering in Blender and is never exported.
3. Sidebar (**N**) › **Wonderland** › **Export to Wonderland**.
4. Open **https://localhost/wonderland?live=1**. With `?live=1` the app re-checks for exports every 3 s, so
   changes appear without reloading. Without it, refresh the page.
5. Don't like it? **Use built-in version** deletes the export and the app goes back to the procedural model.

`wonderland_layout.blend` links every district at its real position, so you can see the whole town. It's
**linked**: edit the individual source files, then reopen the layout (or File › External Data › Reload).

## Conventions

- **Units & orientation:** 1 unit = 1 metre. Origin = district centre on the ground. The front (entrance)
  faces **−Y** in Blender (that's the side facing the plaza in the app). Elves are ~1.1 m tall.
- **Keep the root empty** (e.g. `workshop` › `district:workshop`). The market's root is rotated 180° on purpose
  so its stalls face the camera.
- **Materials** (names matter, case-sensitive prefix):
  - `Window…`: glows warm at night and dims by day (driven by the time of day).
  - `Lantern…`: always-lit lamp glass.
  - `Bulb #rrggbb`: Christmas light that twinkles and follows the Studio's light-brightness setting.
  - Anything else is used as-is (Principled BSDF: base colour, roughness, metalness, emission, image textures).
- **Marker empties:**
  - `Glow_<rrggbb>_<size>_<glow|lamp>`: soft light halo (e.g. `Glow_ffd88a_2.4_lamp`). `lamp` halos follow
    night only; `glow` halos also follow the Christmas-light setting.
  - `Smoke`: chimney smoke rises from here (speed follows Studio "environmental activity").
- **Animated nodes:** `Spin_Y_*` (turns around up axis, e.g. the tree star), `Spin_Z_*` (wheel/gear facing
  forward), `Swing_*` (sways, e.g. a bell).
- Blender's `.001` suffixes are fine; the app ignores them.

## Performance budget (phones)

- Districts: aim for < 30k triangles and < 60 objects each; join static meshes that share a material.
- Textures: ≤ 1024 px, PNG/JPEG embedded in the GLB. Prefer flat colours (the art style is toy-like).
- No Draco compression (the app is offline-first and doesn't download a Draco decoder). A meshopt/KTX2
  optimisation step can be added later if files get large.
- Lights and cameras in the file are ignored; lighting comes from the app's atmosphere system.

## Characters

The character files are static models of today's elves, useful for reworking the look in Blender.
They aren't loaded by the app yet: animated elves need a **rigged** model with named animation clips,
which comes with Phase 3. Planned contract for `characters/elf_base.glb` and `characters/elfis.glb`:

- One armature, ~1.1 m tall, facing −Y, feet at the origin.
- Actions: `Idle`, `Walk`, `Work`, `Wave`, `Celebrate`, `Carry` (looping, 24 fps).
- Variation through swappable parts as separate meshes (`Hat_*`, `Apron_*`, `Scarf_*`, `Tool_*`) and
  material names (`Tunic`, `Hat`, `Skin`, `Hair`) the app recolours per elf.

## Using the Blender MCP

With **MCP for Blender** enabled and its server started (Sidebar › MCP for Blender › Start/Connect), the
coding agent can inspect and edit your open Blender scene directly. It runs Python in your Blender session, so
only connect it when you want the agent working in Blender. Telemetry is disabled in the agent's MCP config
(`DISABLE_TELEMETRY=true`).
