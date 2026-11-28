# 🎄 Christmas Wonderland

A local-first family Christmas PWA: countdown, **Where's Elfis?**, Christmas Memories scrapbook, and Candy Cane Studio — with a 3D North Pole metropolis on the way.

Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · Backups: [docs/BACKUP.md](docs/BACKUP.md) · Progress: [docs/ROADMAP.md](docs/ROADMAP.md)

## Run it

```powershell
copy .env.example .env      # set CW_ADMIN_PIN and CW_SECRET_KEY
docker compose up -d --build
```

Open **https://wonderland.home** (or https://localhost on the host PC).

- The whole app is open to anyone on the home network. **Only Candy Cane Studio needs the admin PIN.**
- Data (SQLite + photos) lives in the `christmas-wonderland_cw_data` Docker volume — not in this folder — so it survives rebuilds.

## One-time household setup

The app is published on **all network interfaces** of this PC (ports 80/443). Other devices can reach it by IP or by name.

### 1. Open it from another device
- **By IP (works immediately):** `https://192.168.100.10` (this PC's Wi-Fi IP, set as `CW_LAN_IP` in `.env`).
  Reserve this IP for the PC in your router's DHCP settings so it never changes. If it does change, update `CW_LAN_IP` and run `docker compose up -d --force-recreate web`.
- **By name:** `https://wonderland.home` only works once something tells devices where it is:
  add a local DNS / host-mapping entry on your router (`wonderland.home → 192.168.100.10`), or a hosts-file line on each computer. Phones generally can't edit hosts files, so router DNS or the IP are the options there.

### 2. Trust the Wonderland certificate (needed for camera, install and offline mode)
On each device, open **http://192.168.100.10/wonderland-root.crt** (plain http on purpose) and install it:
- **iPhone/iPad:** open in Safari › Allow › Settings › Profile Downloaded › Install, then Settings › General › About › Certificate Trust Settings › turn on “Caddy Local Authority”.
- **Android:** Settings › Security › Encryption & credentials › Install a certificate › CA certificate › pick the downloaded file.
- **Windows:** double-click › Install Certificate › Local Machine › “Trusted Root Certification Authorities”.
- **macOS:** open in Keychain Access › System keychain › set to “Always Trust”.

Without this step the site still opens after a browser warning, but the live camera, “Add to Home Screen” and offline caching won't work reliably.

### 3. Windows network settings
This laptop's Wi-Fi is set to **Public**, and Docker's firewall rule allows inbound connections on Public networks. That means Wonderland is also reachable on *other* Wi-Fi networks the laptop joins (cafés, hotels). Recommended:
- Set your home Wi-Fi to **Private** (Settings › Network & internet › Wi-Fi › your network › Private), and
- stop the app (`docker compose stop`) when the laptop leaves home, or restrict Docker's firewall rule to Private networks.

> Don't port-forward 80/443 on your router. This app is meant to stay inside the house.
## Development

```powershell
cd frontend; npm.cmd install; npm.cmd test; npm.cmd run build
# backend tests (Python runs in Docker)
cd backend; docker build -t cw-api .; docker run --rm -u root -v "${PWD}/tests:/app/tests" cw-api sh -c "pip install -q pytest httpx && python -m pytest -q tests"
```

`npm.cmd` is used because PowerShell's execution policy blocks `npm.ps1` on this machine.

## Version decisions
| Component | Version | Note |
|---|---|---|
| React / React DOM | 19.3 | current stable |
| Vite | 8.4 | `vite-plugin-pwa` 2.0 supports it |
| TypeScript | 7.0 | native compiler; `tsc -b` works |
| Tailwind | 4.3 | via `@tailwindcss/vite`, no config file |
| Python | 3.12-slim | FastAPI, SQLAlchemy 2, Alembic |
| Caddy | 2 (alpine) | internal TLS CA |
