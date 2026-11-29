# Turns assets/procedural/*.glb into editable Blender files under assets/source/ (existing files are kept),
# renders previews into assets/previews/, and builds assets/source/wonderland_layout.blend.
#   .\scripts\blender-setup.ps1            # create missing source files
#   .\scripts\blender-setup.ps1 -Force     # rebuild all (overwrites your edits!)
param([switch]$Force, [switch]$NoRender, [string]$Only)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$blender = @("$env:ProgramFiles\Blender Foundation\Blender 5.3\blender.exe") + (Get-ChildItem "$env:ProgramFiles\Blender Foundation\*\blender.exe" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | ForEach-Object FullName) |
  Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $blender) { throw 'Blender not found under Program Files\Blender Foundation.' }
$extra = @()
if ($Force) { $extra += '--force' }
if ($NoRender) { $extra += '--no-render' }
if ($Only) { $extra += @('--only', $Only) }
& $blender -b --factory-startup -P blender\setup_sources.py -- @extra
