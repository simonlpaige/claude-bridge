<#
.SYNOPSIS
    Ensure the clipboard watcher is running. Start it if not.
    Optionally register it in Windows Startup.

.DESCRIPTION
    Copies start-clipboard-watch.cmd to the Windows Startup folder
    so it auto-starts on login, then checks if the watcher process
    is already running and starts it if not.
#>

$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$startup = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Startup'
$source = Join-Path $dir 'start-clipboard-watch.cmd'
$target = Join-Path $startup 'start-clipboard-watch.cmd'

New-Item -ItemType Directory -Force -Path $startup | Out-Null
Copy-Item $source $target -Force
Write-Host "[Claude Bridge] Registered in Windows Startup: $target"

$running = Get-CimInstance Win32_Process | Where-Object {
    $_.Name -match 'powershell' -and $_.CommandLine -match 'clipboard-watch.ps1'
}

if (-not $running) {
    Write-Host "[Claude Bridge] Starting clipboard watcher..."
    Start-Process -WindowStyle Hidden powershell -ArgumentList `
        '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $dir 'clipboard-watch.ps1')
    Start-Sleep -Seconds 2
} else {
    Write-Host "[Claude Bridge] Clipboard watcher already running."
}

& (Join-Path $dir 'check-clipboard-bridge.ps1')
