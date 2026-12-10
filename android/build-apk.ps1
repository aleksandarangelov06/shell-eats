# Builds Shell Eats as an Android APK (debug).
#
#   powershell -ExecutionPolicy Bypass -File android\build-apk.ps1            # build
#   powershell -ExecutionPolicy Bypass -File android\build-apk.ps1 -Install   # build, then adb install
#
# Uses the same portable toolchain as Alek Weather, in %USERPROFILE%\android-tools.

param([switch]$Install)

$ErrorActionPreference = 'Stop'

$tools   = Join-Path $env:USERPROFILE 'android-tools'
$root    = Split-Path -Parent $PSScriptRoot
$android = $PSScriptRoot
$assets  = Join-Path $android 'app\src\main\assets'

# Keep this file pure ASCII: PowerShell 5.1 reads a BOM-less .ps1 as ANSI.
$jdk = Get-ChildItem (Join-Path $tools 'jdk') -Directory -Filter 'jdk-17*' -ErrorAction SilentlyContinue |
       Sort-Object Name | Select-Object -Last 1
if (-not $jdk) { throw "No JDK 17 under $tools\jdk" }
$env:JAVA_HOME    = $jdk.FullName
$env:ANDROID_HOME = Join-Path $tools 'sdk'
$gradle           = Join-Path $tools 'gradle-8.7\bin\gradle.bat'

Write-Host '==> Building web app (vite build)' -ForegroundColor Cyan
Push-Location $root
try {
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw "vite build failed ($LASTEXITCODE)" }
} finally { Pop-Location }

Write-Host '==> Copying dist/ into APK assets' -ForegroundColor Cyan
if (Test-Path $assets) { Remove-Item -Recurse -Force $assets }
New-Item -ItemType Directory -Force -Path $assets | Out-Null
Copy-Item -Recurse -Force (Join-Path $root 'dist\*') $assets

Write-Host '==> Assembling APK (gradle, debug)' -ForegroundColor Cyan
Push-Location $android
try {
    & $gradle --no-daemon ':app:assembleDebug'
    if ($LASTEXITCODE -ne 0) { throw "gradle assembleDebug failed ($LASTEXITCODE)" }
} finally { Pop-Location }

$apk = Join-Path $android 'app\build\outputs\apk\debug\app-debug.apk'
$out = Join-Path $root 'ShellEats-debug.apk'
Copy-Item -Force $apk $out

$size = [math]::Round((Get-Item $out).Length / 1MB, 2)
Write-Host ''
Write-Host "==> Done: $out ($size MB)" -ForegroundColor Green

if ($Install) {
    $adb = Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe'
    if (-not (Test-Path $adb)) { throw "adb not found at $adb" }
    Write-Host '==> Installing on the connected phone (adb)' -ForegroundColor Cyan
    & $adb install -r $out
    if ($LASTEXITCODE -ne 0) { throw "adb install failed ($LASTEXITCODE)" }
}
