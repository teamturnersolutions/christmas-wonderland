# Christmas Wonderland setup for Windows: checks Docker, writes .env, builds and starts everything.
# Safe to run again any time (it keeps your existing .env and family data).
#
#   setup.cmd                         (double-click, or run from a terminal)
#   setup.cmd -TrustCert              also trust the Wonderland certificate on this PC
#   setup.cmd -HttpsPort 8443 -HttpPort 8080   if 80/443 are already in use
param(
  [int]$HttpPort = 0,
  [int]$HttpsPort = 0,
  [string]$ProjectName = 'christmas-wonderland',
  [switch]$TrustCert,
  [switch]$NoBrowser
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

function Step($msg) { Write-Host ""; Write-Host "==> $msg" -ForegroundColor Green }
function Info($msg) { Write-Host "    $msg" }
function Fail($msg) { Write-Host ""; Write-Host "ERROR: $msg" -ForegroundColor Red; exit 1 }

Write-Host ""
Write-Host "  *  Christmas Wonderland setup  *" -ForegroundColor Yellow

# --- 1. Docker -------------------------------------------------------------
Step 'Checking Docker'
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Fail 'Docker is not installed. Install Docker Desktop from https://www.docker.com/products/docker-desktop/ then run setup again.'
}
$server = docker version --format '{{.Server.Version}}' 2>$null
if (-not $server) { Fail 'Docker Desktop is installed but not running. Start Docker Desktop, wait for "Engine running", then run setup again.' }
docker compose version *> $null
if ($LASTEXITCODE -ne 0) { Fail 'Docker Compose v2 is required (included with Docker Desktop).' }
Info "Docker $server"

# --- 2. Settings (.env) ----------------------------------------------------
Step 'Preparing settings (.env)'
function Get-LanIp {
  $cfg = Get-NetIPConfiguration -ErrorAction SilentlyContinue |
    Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1
  if ($cfg) { return $cfg.IPv4Address.IPAddress | Select-Object -First 1 }
  return ''
}
function Set-EnvValue([string]$file, [string]$key, [string]$value) {
  $lines = @(Get-Content $file)
  $found = $false
  $lines = $lines | ForEach-Object { if ($_ -match "^$key=") { $found = $true; "$key=$value" } else { $_ } }
  if (-not $found) { $lines += "$key=$value" }
  Set-Content -Path $file -Value $lines -Encoding ascii
}
function Get-EnvValue([string]$file, [string]$key) {
  $line = Get-Content $file | Where-Object { $_ -match "^$key=" } | Select-Object -First 1
  if ($line) { return ($line -split '=', 2)[1].Trim() } else { return '' }
}

$ip = Get-LanIp
if (-not (Test-Path .env)) {
  Copy-Item .env.example .env
  $pin = -join (1..6 | ForEach-Object { Get-Random -Minimum 0 -Maximum 10 })
  $bytes = New-Object byte[] 48
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  Set-EnvValue .env 'CW_ADMIN_PIN' $pin
  Set-EnvValue .env 'CW_SECRET_KEY' ([Convert]::ToBase64String($bytes))
  Set-EnvValue .env 'CW_LAN_IP' $ip
  Info 'Created .env with a new Studio PIN and secret key.'
} else {
  Info 'Keeping your existing .env.'
  $current = Get-EnvValue .env 'CW_LAN_IP'
  if ($ip -and $current -ne $ip) {
    Set-EnvValue .env 'CW_LAN_IP' $ip
    Info "Updated CW_LAN_IP from '$current' to $ip."
  }
}
if ($HttpPort -gt 0) { Set-EnvValue .env 'CW_HTTP_PORT' $HttpPort }
if ($HttpsPort -gt 0) { Set-EnvValue .env 'CW_HTTPS_PORT' $HttpsPort }
$httpPort = Get-EnvValue .env 'CW_HTTP_PORT'; if (-not $httpPort) { $httpPort = '80' }
$httpsPort = Get-EnvValue .env 'CW_HTTPS_PORT'; if (-not $httpsPort) { $httpsPort = '443' }
$ip = Get-EnvValue .env 'CW_LAN_IP'

# --- 3. Build & start -------------------------------------------------------
Step 'Building and starting Christmas Wonderland (first run takes a few minutes)'
docker compose -p $ProjectName up -d --build
if ($LASTEXITCODE -ne 0) { Fail "docker compose failed. If ports $httpPort/$httpsPort are in use, run: setup.cmd -HttpPort 8080 -HttpsPort 8443" }

Step 'Waiting for the North Pole to wake up'
$portSuffix = if ($httpsPort -eq '443') { '' } else { ":$httpsPort" }
$ok = $false
for ($i = 0; $i -lt 60; $i++) {
  $code = curl.exe -sk -o NUL -w '%{http_code}' --max-time 3 "https://localhost$portSuffix/api/v1/health" 2>$null
  if ($code -eq '200') { $ok = $true; break }
  Start-Sleep -Seconds 3
}
if (-not $ok) { Fail "The app did not become healthy. See logs with: docker compose -p $ProjectName logs" }

# --- 4. Certificate --------------------------------------------------------
if ($TrustCert) {
  Step 'Trusting the Wonderland certificate on this PC'
  $crt = Join-Path $env:TEMP 'wonderland-root.crt'
  docker compose -p $ProjectName cp web:/data/caddy/pki/authorities/local/root.crt $crt | Out-Null
  Import-Certificate -FilePath $crt -CertStoreLocation Cert:\CurrentUser\Root | Out-Null
  Info 'Done. Restart your browser to pick it up.'
}

# --- 5. Summary -------------------------------------------------------------
$pin = Get-EnvValue .env 'CW_ADMIN_PIN'
$httpSuffix = if ($httpPort -eq '80') { '' } else { ":$httpPort" }
Step 'Christmas Wonderland is running!'
Info "On this PC:        https://localhost$portSuffix"
if ($ip) {
  Info "On phones/tablets: https://$ip$portSuffix"
  Info "Install the certificate on each device first: http://$ip$httpSuffix/wonderland-root.crt"
}
Info "Candy Cane Studio PIN: $pin   (stored in .env)"
Write-Host ""
Info 'Tips: reserve this PC''s IP in your router; set your home Wi-Fi to Private in Windows.'
Info 'Stop: docker compose stop    Start again: docker compose start    Back up: scripts\backup.ps1'
if (-not $NoBrowser) { Start-Process "https://localhost$portSuffix" }
