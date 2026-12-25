@echo off
cd /d "%~dp0"
set NODE_OPTIONS=
set VSCODE_INSPECTOR_OPTIONS=
start "" powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0scripts\launcher-gui.ps1"
