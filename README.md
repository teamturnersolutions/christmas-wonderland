<div align="center">

# 🎄 Christmas Wonderland

**Our family's own North Pole: a magical 3D Christmas village, a daily *Where's Elfis?* hunt,
a Christmas countdown, and a scrapbook of memories that grows every year.**

Runs entirely on a PC in your house. No cloud, no accounts, no tracking. Family photos never leave home.

![The Wonderland village](docs/images/wonderland.png)

</div>

---

## ✨ What's inside

| | |
|---|---|
| 🏘️ **Wonderland** | An isometric 3D North Pole town: giant tree, Santa's Workshop, Toy Factory, Christmas Market, cottages, frozen pond, Elfis's Hideout and the Family Memory Tree. Dozens of elves walk, work, deliver presents and celebrate. Tap buildings and elves to explore. |
| 🧝 **Where's Elfis?** | Every day from December 1: found Elfis? Snap a photo and it goes straight into the scrapbook. Not yet? Read today's hints. Includes a live Christmas countdown. |
| 📸 **Christmas Memories** | A Polaroid-style scrapbook for each Christmas, kept forever. Every photo becomes an ornament on the Memory Tree. |
| 🍭 **Candy Cane Studio** | The grown-ups' control room (PIN-protected): set Elfis's secret hiding spot and hints, switch the village to *Panic Mode* or *Silent Night*, change the weather (blizzard, northern lights…). Changes appear live on every screen. |
| 📱 **Installable app** | Works on phones, tablets and computers; add it to your home screen. Keeps working offline for photos you've already seen. |

<p align="center">
  <img src="docs/images/mobile-home.png" width="230" alt="Home with countdown">
  <img src="docs/images/mobile-elfis.png" width="230" alt="Where's Elfis?">
  <img src="docs/images/mobile-wonderland.png" width="230" alt="Wonderland on a phone">
</p>

---

## 🚀 Quick start

You need **[Docker Desktop](https://www.docker.com/products/docker-desktop/)** (Windows / macOS) or Docker Engine
(Linux). That's it: everything else runs inside Docker.

**1. Get the project**: download the latest **[release](../../releases/latest)** and unzip it, or:
```bash
git clone https://github.com/teamturnersolutions/christmas-wonderland.git
cd christmas-wonderland
```

**2. Start it**

| Windows | macOS / Linux | Any OS (manual) |
|---|---|---|
| Double-click **`setup.cmd`** | `./setup.sh` | `docker compose up -d --build` |

The setup script checks Docker, creates your settings (`.env`) with a **Studio PIN**, detects this computer's
network address, builds everything (a few minutes the first time) and prints where to open it:

```
==> Christmas Wonderland is running!
    On this PC:        https://localhost
    On phones/tablets: https://<Your PC's IP>
    Install the certificate on each device first: http://<Your PC's IP>/wonderland-root.crt
    Candy Cane Studio PIN: XXXXXX   (stored in .env)
```

> Using plain `docker compose up -d --build`? It works with no configuration at all. Your Studio PIN is
> generated on first start: `docker compose exec api cat /data/admin_pin.txt`.

**3. Open it**: **https://localhost** on this computer. Your browser will warn about the certificate until you
do step 4 (on Windows you can run `setup.cmd -TrustCert` to trust it on this PC automatically).

---

## 📱 Using it on phones and tablets

1. Connect the device to the same Wi-Fi.
2. **Install the Wonderland certificate** (needed for the camera, "Add to Home Screen" and offline use):
   open **`http://<this-PC's-IP>/wonderland-root.crt`** on the device, then:
   - **iPhone / iPad:** Allow › *Settings › Profile Downloaded › Install*, then *Settings › General › About ›
     Certificate Trust Settings* › turn on **Caddy Local Authority**.
   - **Android:** *Settings › Security › Encryption & credentials › Install a certificate › CA certificate*.
   - **Windows:** double-click › Install › Local Machine › *Trusted Root Certification Authorities*.
   - **Mac:** open in Keychain Access › System › *Always Trust*.
3. Open **`https://<this-PC's-IP>`** and use *Share › Add to Home Screen* (iOS) or *Install app* (Android/Chrome).

**Make it reliable:** reserve the PC's IP address in your router (DHCP reservation). Optionally add a router DNS
entry so **https://wonderland.home** works too.

> 🔒 Keep it inside your home: **don't** port-forward 80/443 on your router. On Windows, set your home Wi-Fi to
> *Private* and stop the app (`docker compose stop`) if this laptop travels to other networks.

---

## 🎅 Family guide

- **Where's Elfis?** From December 1 each morning Elfis has a new hiding spot. Tap **YES! I found them!** to take a
  photo (or pick one), add who found them and a caption, and it's saved to the scrapbook with a celebration. Only
  one discovery per day; a grown-up can fix mistakes in the Studio.
- **Hints:** grown-ups write them in *Studio › Elfis Control*. Give each a release time so clues get more
  revealing through the day.
- **Wonderland:** drag to move, pinch/scroll to zoom, tap buildings and elves. The 🎄 button returns to the plaza.
  Spot Elfis (green pigtails, golden bells) wandering the town!
- **Candy Cane Studio:** enter the PIN. *Village Control* switches modes (Panic Mode calms down automatically) and
  weather presets. The secret hiding spot is never shown outside the Studio.

---

## 🛠️ Everyday commands

Run these in the project folder:

| Task | Command |
|---|---|
| Stop / start | `docker compose stop` / `docker compose start` |
| Update to a new version | `git pull` (or unzip the new release over the old folder, keeping `.env`) then `docker compose up -d --build` |
| See logs | `docker compose logs -f` |
| Show the Studio PIN | look in `.env` (`CW_ADMIN_PIN`), or `docker compose exec api cat /data/admin_pin.txt` if you have no `.env` |
| Back up photos + data | `powershell -ExecutionPolicy Bypass -File scripts\backup.ps1` → `backups\` |
| Restore a backup | `powershell -ExecutionPolicy Bypass -File scripts\restore.ps1 backups\<file>.tar.gz` |

Your family data lives in Docker volumes (not in this folder), so it survives updates, rebuilds and restarts.
See [docs/BACKUP.md](docs/BACKUP.md). **Copy backups off the PC** (USB drive / NAS).

### Settings (`.env`)

All optional; the setup script fills them in. See [.env.example](.env.example).

| Setting | Default | Meaning |
|---|---|---|
| `CW_ADMIN_PIN` | generated | Candy Cane Studio PIN (4–12 digits) |
| `CW_LAN_IP` | detected by setup | This PC's IP so other devices can use `https://<ip>` |
| `CW_SITE_HOST` | `wonderland.home` | Friendly name (needs router DNS) |
| `CW_HOUSEHOLD_TZ` | `America/New_York` | Timezone for the countdown and "today" |
| `CW_INITIAL_SEASON` | `2026` | First Christmas season |
| `CW_HTTP_PORT` / `CW_HTTPS_PORT` | `80` / `443` | Change if those ports are busy |

---

## 🎨 Customise the world in Blender

Every district and character can be opened in **Blender**, edited, and sent back to the app with one button.
Anything you haven't edited keeps its built-in look.

![The town assembled in Blender](docs/images/blender-layout.png)

1. One-time: `powershell -ExecutionPolicy Bypass -File scripts\setup-blender.ps1` (installs the Blender add-ons).
2. Open a file in `assets/source/` (e.g. `districts/workshop.blend`) and edit the **Wonderland** collection.
3. Press **N › Wonderland › Export to Wonderland**.
4. Watch it update at **https://localhost/wonderland?live=1**.

Full guide: **[docs/ASSETS.md](docs/ASSETS.md)**

## 🤖 Let an AI agent help in Blender (MCP)

Christmas Wonderland is set up for **MCP for Blender**, which lets an AI coding agent such as Antigravity,
Claude Desktop or Cursor work directly in your open Blender. Ask *"add icicles to the workshop roof and export
it"* and watch it happen.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup-blender.ps1 -ConfigureAntigravity
```

Then in Blender: enable **MCP for Blender** in Preferences › Add-ons, press **N › MCP for Blender › Start/Connect**.
Setup for other agents, the tools available, security notes and troubleshooting: **[docs/MCP.md](docs/MCP.md)**

---

## 🧰 Under the hood

| Layer | Tech |
|---|---|
| App | React 19 · TypeScript · Vite · Tailwind CSS · PWA (Workbox) |
| 3D | Three.js · React Three Fiber · Drei (procedural art, optional Blender GLB overrides) |
| API | Python 3.12 · FastAPI · SQLAlchemy · Alembic · SQLite |
| Delivery | Docker Compose · Caddy (automatic local HTTPS) |

```
├── setup.cmd / setup.sh      one-command setup
├── docker-compose.yml        the whole app (api + web)
├── backend/                  FastAPI app, models, migrations, tests
├── frontend/                 React PWA + 3D world (src/world)
├── caddy/Caddyfile           HTTPS, security headers, routing
├── assets/                   Blender sources, exported models, previews
├── blender/                  Blender add-on and scripts
├── scripts/                  setup, backup/restore, Blender helpers
└── docs/                     architecture, assets, MCP, backup, roadmap
```

**Docs:** [Architecture](docs/ARCHITECTURE.md) · [Roadmap](docs/ROADMAP.md) · [Assets & Blender](docs/ASSETS.md) · [MCP](docs/MCP.md) · [Backup](docs/BACKUP.md)

### Development

```powershell
cd frontend; npm.cmd install; npm.cmd test; npm.cmd run dev       # http://localhost:5173 (proxies /api)
cd backend; docker build -t cw-api .
docker run --rm -u root -v "${PWD}/tests:/app/tests" cw-api sh -c "pip install -q pytest httpx && python -m pytest -q tests"
```

---

## ❓ Troubleshooting

| Problem | Fix |
|---|---|
| Setup says Docker isn't running | Start Docker Desktop and wait for *Engine running*. |
| Ports 80/443 already in use | `setup.cmd -HttpPort 8080 -HttpsPort 8443`, then open `https://localhost:8443`. |
| Other devices can't connect | Use `https://<PC-IP>` (not `wonderland.home` unless your router has a DNS entry). Check both are on the same Wi-Fi; set Windows Wi-Fi to *Private*; re-run setup if the PC's IP changed. |
| Browser certificate warning | Install the certificate (see *Using it on phones*). |
| Camera doesn't open | It needs the trusted certificate (HTTPS). The *Take or choose a photo* button works as a fallback. |
| 3D world is slow | Use the *Quality* selector (bottom-left in Wonderland). Devices without 3D support get a 2D map. |
| Forgot the Studio PIN | It's in `.env` (`CW_ADMIN_PIN`). Change it there and run `docker compose up -d`. |

---

<div align="center">
<sub>Made with ❤️ for a family Christmas tradition. Elfis uses they/them pronouns. 🧝✨</sub>
</div>
