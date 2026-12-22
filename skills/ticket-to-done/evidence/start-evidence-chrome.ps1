# Starts a separate Chrome window for evidence screenshots.
# It uses its own profile (your normal Chrome is untouched), so sign-ins made here stay for next time.
# Usage:  powershell -ExecutionPolicy Bypass -File start-evidence-chrome.ps1 [-Url https://staging.example.com] [-Port 9333] [-ProfileName evidence-chrome]
param(
  [string]$Url = "about:blank",
  [int]$Port = 9333,
  [string]$ProfileName = "evidence-chrome"
)
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
if (-not (Test-Path $chrome)) { $chrome = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" }
$profileDir = Join-Path $env:LOCALAPPDATA $ProfileName
try {
  Invoke-RestMethod "http://127.0.0.1:$Port/json/version" -TimeoutSec 2 | Out-Null
  Write-Output "Evidence Chrome is already running on port $Port."
  exit 0
} catch {}
Start-Process $chrome -ArgumentList @(
  "--remote-debugging-port=$Port",
  "--user-data-dir=`"$profileDir`"",
  "--window-size=1440,900",
  "--no-first-run",
  "--no-default-browser-check",
  $Url
)
Write-Output "Started evidence Chrome (profile $profileDir) on port $Port."
