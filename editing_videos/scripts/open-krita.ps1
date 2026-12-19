# Launches the local portable Krita 5.3.5 installation
$repoRoot = Split-Path -Parent $PSScriptRoot
$kritaExe = Get-ChildItem -Path (Join-Path $repoRoot "tools\krita") -Recurse -Filter "krita.exe" -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
if (-not $kritaExe) {
  throw "krita.exe not found under $repoRoot\tools\krita"
}
Start-Process $kritaExe
Write-Host "Launched Krita: $kritaExe" -ForegroundColor Cyan
