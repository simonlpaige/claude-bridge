@echo off
REM Start the clipboard watcher in a hidden PowerShell window
REM This script can be placed in Windows Startup folder to auto-start

cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0clipboard-watch.ps1"
