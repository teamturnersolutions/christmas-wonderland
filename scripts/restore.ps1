param([Parameter(Mandatory)][string]$Archive)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$full = Resolve-Path $Archive
$dir = Split-Path $full -Parent
$name = Split-Path $full -Leaf
docker compose stop api
docker run --rm -v christmas-wonderland_cw_data:/data -v "${dir}:/backup:ro" alpine sh -c `
  "rm -rf /data/media /data/wonderland.db /data/wonderland.db-wal /data/wonderland.db-shm && tar xzf /backup/$name -C /data && mv /data/snapshot.db /data/wonderland.db && chown -R 10001:10001 /data"
docker compose start api
Write-Host "Restored from $name"
