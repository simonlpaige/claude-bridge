<#
.SYNOPSIS
    Check whether the clipboard watcher is running and report its status.
#>

$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$log = Join-Path $dir 'clipboard-log.jsonl'
$watchScript = 'clipboard-watch.ps1'

$running = Get-CimInstance Win32_Process | Where-Object {
    $_.Name -match 'powershell' -and $_.CommandLine -match [regex]::Escape($watchScript)
}

$result = [ordered]@{
    time           = (Get-Date).ToString('o')
    watcherRunning = [bool]($running)
    processCount   = @($running).Count
    logExists      = Test-Path $log
    logLength      = if (Test-Path $log) { (Get-Item $log).Length } else { 0 }
    lastWriteTime  = if (Test-Path $log) { (Get-Item $log).LastWriteTime.ToString('o') } else { $null }
    tail           = if (Test-Path $log) { Get-Content $log -Tail 3 } else { @() }
}

$result | ConvertTo-Json -Depth 4
