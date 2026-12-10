# Builds the web app and the APK, puts the APK on the site as /ShellEats.apk
# (the download button in Settings on Android), and deploys to Netlify.
#
#   powershell -ExecutionPolicy Bypass -File deploy.ps1
#
# The APK is added to dist only here, after the APK build, so the APK never
# ends up bundled inside itself.

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

& (Join-Path $root 'android\build-apk.ps1')

Copy-Item -Force (Join-Path $root 'ShellEats-debug.apk') (Join-Path $root 'dist\ShellEats.apk')

Write-Host '==> Deploying to Netlify' -ForegroundColor Cyan
Push-Location $root
try {
    & npx.cmd -y netlify-cli deploy --prod --dir dist --no-build
    if ($LASTEXITCODE -ne 0) { throw "netlify deploy failed ($LASTEXITCODE)" }
} finally { Pop-Location }
