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

### 1. Make `wonderland.home` resolve
Point `wonderland.home` at this PC's LAN IP (find it with `ipconfig`):
- **Best:** add a local DNS entry on your router (often “DNS host mapping” / “Local DNS”).
- **Or** per device: add `192.168.x.y wonderland.home` to the hosts file (Windows: `C:\Windows\System32\drivers\etc\hosts`).

Also allow inbound TCP 80/443 in Windows Firewall for your **private** network only.

### 2. Trust the local certificate (needed for the camera + install)
Caddy creates a private certificate authority. Export its root certificate:

```powershell
docker compose cp web:/data/caddy/pki/authorities/local/root.crt .\wonderland-root.crt
```

Install it on each device:
- **iPhone/iPad:** AirDrop/email the file → Settings › Profile Downloaded › Install → Settings › General › About › Certificate Trust Settings › enable it.
- **Android:** Settings › Security › Encryption & credentials › Install a certificate › CA certificate.
- **Windows:** double-click › Install › Local Machine › “Trusted Root Certification Authorities”.
- **macOS:** open in Keychain Access › System › set to “Always Trust”.

Then open https://wonderland.home and use “Add to Home Screen” / “Install app”.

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
