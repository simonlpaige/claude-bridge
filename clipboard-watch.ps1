<#
.SYNOPSIS
    Watches the Windows clipboard and logs any new text content to a JSONL file.

.DESCRIPTION
    Polls the clipboard every 800ms. When new text is detected, it appends
    a JSON entry to clipboard-log.jsonl in the script's directory.

.NOTES
    Run this in a background window or via start-clipboard-watch.cmd.
    Use check-clipboard-bridge.ps1 to verify it's running.
#>

Add-Type -AssemblyName System.Windows.Forms

$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$log = Join-Path $dir 'clipboard-log.jsonl'

New-Item -ItemType Directory -Force -Path $dir | Out-Null
if (!(Test-Path $log)) { New-Item -ItemType File -Path $log | Out-Null }

$last = ''
Write-Host "[Claude Bridge] Clipboard watcher running. Logging to $log"

while ($true) {
    try {
        if ([Windows.Forms.Clipboard]::ContainsText()) {
            $text = [Windows.Forms.Clipboard]::GetText()
            if ($text -and $text -ne $last) {
                $last = $text
                $entry = [ordered]@{
                    receivedAt = (Get-Date).ToString('o')
                    source     = 'clipboard'
                    text       = $text
                } | ConvertTo-Json -Compress
                Add-Content -Path $log -Value $entry
                Write-Host "[Claude Bridge] Logged clipboard text ($($text.Length) chars)"
            }
        }
    } catch {
        Write-Host "[Claude Bridge] Clipboard read error: $($_.Exception.Message)"
    }
    Start-Sleep -Milliseconds 800
}
