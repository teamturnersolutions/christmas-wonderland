# Exports the app's built-in (procedural) world as GLB files into assets/procedural/.
# These are starting points for Blender; the app does not load them directly.
# Requires the stack to be running (docker compose up -d).
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$out = Join-Path $PWD 'assets\procedural'
New-Item -ItemType Directory -Force $out | Out-Null
$ip = docker inspect -f "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}" christmas-wonderland-web-1
if (-not $ip) { throw 'The web container is not running. Start it with: docker compose up -d' }
docker run --rm --network christmas-wonderland_default --add-host "wonderland.home:$ip" `
  -v "${out}:/out" -v "${PWD}\scripts\export_procedural.py:/export.py:ro" `
  mcr.microsoft.com/playwright/python:v1.55.0-noble `
  sh -c "pip install -q playwright==1.55.0 2>/dev/null; python /export.py https://wonderland.home /out"
