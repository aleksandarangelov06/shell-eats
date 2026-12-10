# Publishes a new Android release: builds the signed-on-this-PC APK and
# attaches it to a GitHub release as ShellEats.apk. The Settings download
# button always points at the latest release.
#
#   powershell -ExecutionPolicy Bypass -File release.ps1 -Version 0.3 -Notes "What changed"
#
# Build releases on this PC: Android only installs an update over the old app
# when both were signed with the same key, and the debug key lives here.

param(
    [Parameter(Mandatory = $true)][string]$Version,
    [string]$Notes = ''
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

& (Join-Path $root 'android\build-apk.ps1')

$apk = Join-Path $env:TEMP 'ShellEats.apk'
Copy-Item -Force (Join-Path $root 'ShellEats-debug.apk') $apk

if (-not $Notes) { $Notes = "Shell Eats $Version" }
$body = "$Notes`n`n**Install:** download ShellEats.apk on your Android phone, open it, and allow installs from your browser when asked.`n`niPhone and PC: use https://shell-eats.netlify.app"

Write-Host "==> Creating GitHub release v$Version" -ForegroundColor Cyan
& gh release create "v$Version" $apk --title "Shell Eats $Version" --notes $body
if ($LASTEXITCODE -ne 0) { throw "gh release create failed ($LASTEXITCODE)" }
Remove-Item -Force $apk
