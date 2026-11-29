@echo off
rem Christmas Wonderland one-click setup for Windows. Requires Docker Desktop.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\setup.ps1" %*
echo.
pause
