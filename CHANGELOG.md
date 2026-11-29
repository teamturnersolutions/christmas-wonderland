# Changelog

## v0.1.0 · "First Snowfall" (2026-11-29)

The first family-ready release, in time for Elfis's arrival on December 1.

### Highlights
- **One-command install:** `setup.cmd` (Windows) / `setup.sh` (macOS, Linux), or plain `docker compose up -d --build`
  with zero configuration (Studio PIN and secrets are generated on first start).
- **Where's Elfis?** with a Christmas countdown, camera capture (with photo-picker fallback), captions,
  "who found them", one discovery per day, progressive hints, and festive celebrations.
- **Christmas Memories:** per-season Polaroid scrapbook, full-screen viewer, downloads, offline viewing.
- **Wonderland 3D village:** 9 districts, giant tree, snow, day/night, northern lights, 40+ animated elves
  with jobs (gift runners deliver presents), and Elfis wandering the town. Touch, mouse and keyboard
  navigation, adaptive quality, and a 2D fallback.
- **Candy Cane Studio (PIN):** Elfis hiding spot and hints, discovery corrections, village modes
  (Panic Mode auto-expires), weather presets, all pushed live to every device.
- **Home network ready:** HTTPS by IP or `wonderland.home`, one-tap certificate download for phones,
  installable PWA.
- **Blender pipeline:** every district and character as editable `.blend` files, an *Export to Wonderland* add-on,
  live model reloading (`?live=1`), and **MCP for Blender** support so an AI agent can edit the world with you.

### Notes
- Family data (database + photos) lives in Docker volumes and survives updates. Use `scripts/backup.ps1`.
- Character GLBs from Blender aren't loaded by the app yet (rigged elves arrive in Phase 3).
- See [docs/ROADMAP.md](docs/ROADMAP.md) for what's next.
