@echo off
REM Start the Claude Bridge HTTP server
REM Requires Node.js to be installed

cd /d "%~dp0"
echo Starting Claude Bridge server on http://127.0.0.1:4317 ...
node server.js
pause
