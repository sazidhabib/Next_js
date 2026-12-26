# Launches the local portable Rigby2D v0.6.2 2D skeletal animation editor
$repoRoot = Split-Path -Parent $PSScriptRoot
$rigbyExe = Get-ChildItem -Path (Join-Path $repoRoot "tools\rigby2d") -Recurse -Filter "*Rigby2D*.exe" -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
if (-not $rigbyExe) {
  throw "Rigby2D executable not found under $repoRoot\tools\rigby2d"
}
Start-Process $rigbyExe
Write-Host "Launched Rigby2D: $rigbyExe" -ForegroundColor Cyan
