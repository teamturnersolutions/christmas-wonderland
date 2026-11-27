$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
New-Item -ItemType Directory -Force backups | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmm'
# Consistent DB snapshot inside the running API container
docker compose exec -T api python -c "import sqlite3; s=sqlite3.connect('/data/wonderland.db'); d=sqlite3.connect('/data/snapshot.db'); s.backup(d); d.close(); s.close()"
docker run --rm -v christmas-wonderland_cw_data:/data -v "${PWD}/backups:/backup" alpine `
  sh -c "tar czf /backup/wonderland-$stamp.tar.gz -C /data snapshot.db media && rm /data/snapshot.db"
Write-Host "Backup written to backups\wonderland-$stamp.tar.gz"
