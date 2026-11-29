# Sets up the Blender side of Christmas Wonderland on this PC:
#   - installs uv (needed to run the MCP for Blender server) if missing
#   - installs the "MCP for Blender" add-on and the "Christmas Wonderland Tools" add-on into Blender
#   - optionally registers the Blender MCP server with Antigravity (-ConfigureAntigravity)
# Usage: powershell -ExecutionPolicy Bypass -File scripts\setup-blender.ps1 [-ConfigureAntigravity]
param([switch]$ConfigureAntigravity)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Step($msg) { Write-Host ""; Write-Host "==> $msg" -ForegroundColor Green }
function Info($msg) { Write-Host "    $msg" }

Step 'Finding Blender'
$exe = Get-ChildItem "$env:ProgramFiles\Blender Foundation\*\blender.exe" -ErrorAction SilentlyContinue |
  Sort-Object { [version](($_.Directory.Name -replace '[^\d.]', '') + '.0') } -Descending | Select-Object -First 1
if (-not $exe) { throw 'Blender not found. Install it from https://www.blender.org/download/ (4.2 or newer).' }
$ver = ($exe.Directory.Name -replace '[^\d.]', '')
$addons = Join-Path $env:APPDATA "Blender Foundation\Blender\$ver\scripts\addons"
New-Item -ItemType Directory -Force $addons | Out-Null
Info "$($exe.FullName) (add-ons folder: $addons)"

Step 'Installing uv (runs the MCP server)'
$uvx = Join-Path $env:USERPROFILE '.local\bin\uvx.exe'
if (-not (Test-Path $uvx)) {
  powershell -NoProfile -ExecutionPolicy Bypass -c "irm https://astral.sh/uv/install.ps1 | iex"
}
if (-not (Test-Path $uvx)) { throw "uv install failed; see https://docs.astral.sh/uv/getting-started/installation/" }
Info (& $uvx --version)

Step 'Installing Blender add-ons'
$env:BLENDERMCP_ADDONS_DIR = $addons
$env:DISABLE_TELEMETRY = 'true'
& $uvx mcp-for-blender install-addon
Copy-Item blender\wonderland_tools.py (Join-Path $addons 'wonderland_tools.py') -Force
Info 'Installed: MCP for Blender, Christmas Wonderland Tools'

$server = [ordered]@{ command = $uvx; args = @('mcp-for-blender'); env = [ordered]@{ DISABLE_TELEMETRY = 'true' } }
if ($ConfigureAntigravity) {
  Step 'Registering the Blender MCP server with Antigravity'
  $cfgPath = Join-Path $env:USERPROFILE '.gemini\config\mcp_config.json'
  New-Item -ItemType Directory -Force (Split-Path $cfgPath) | Out-Null
  $cfg = $null
  if ((Test-Path $cfgPath) -and (Get-Content $cfgPath -Raw).Trim()) { $cfg = Get-Content $cfgPath -Raw | ConvertFrom-Json }
  if (-not $cfg) { $cfg = [pscustomobject]@{} }
  if (-not $cfg.PSObject.Properties['mcpServers']) { $cfg | Add-Member mcpServers ([pscustomobject]@{}) }
  $cfg.mcpServers | Add-Member -Force blender ([pscustomobject]$server)
  $cfg | ConvertTo-Json -Depth 10 | Set-Content $cfgPath -Encoding utf8
  Info "Updated $cfgPath (restart Antigravity or reload MCP servers)."
} else {
  Step 'MCP client configuration'
  Info 'Add this to your MCP client config (Antigravity: ~/.gemini/config/mcp_config.json), or re-run with -ConfigureAntigravity:'
  Write-Host ([pscustomobject]@{ mcpServers = [pscustomobject]@{ blender = [pscustomobject]$server } } | ConvertTo-Json -Depth 10)
}

Step 'Last steps in Blender'
Info '1. Edit > Preferences > Add-ons: enable "MCP for Blender" and "Christmas Wonderland Tools" (restart Blender if not listed).'
Info '2. 3D Viewport > press N > "MCP for Blender" tab > Start/Connect MCP Server.'
Info '3. Open assets\source\wonderland_layout.blend or any file in assets\source\.'
