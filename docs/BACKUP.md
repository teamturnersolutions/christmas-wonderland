# Backup & Restore

All family data lives in the Docker volume `christmas-wonderland_cw_data`:
- `/data/wonderland.db` (SQLite: seasons, discoveries, hints, captions, config)
- `/data/media/<year>/` (photos)

## Back up (stack can stay running)
```powershell
.\scripts\backup.ps1        # writes backups\wonderland-YYYYMMDD-HHMM.tar.gz
```
It takes a consistent SQLite snapshot (`sqlite3 .backup` API) and archives it with the photos. Copy the backup somewhere off this PC (USB drive or NAS).

## Restore
```powershell
.\scripts\restore.ps1 backups\wonderland-YYYYMMDD-HHMM.tar.gz
```
This stops the API, replaces the volume contents, and starts the API again.

> Restore is documented, but the full restore drill is part of Phase 8. Until then, test it once before you rely on it.
