<#
.SYNOPSIS
  Generates frame-accurate Rhubarb Lip Sync JSON (phonetic mode for Hindi / Bengali / any language)
  for all .wav files in a voiceover directory.
.EXAMPLE
  .\scripts\generate-lipsync.ps1 -InputDir "04_projects\2026-12-19_kamra-number-7-horror-story\01_project\assets\audio\voice" -OutputDir "04_projects\2026-12-19_kamra-number-7-horror-story\01_project\assets\lipsync"
#>

[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$InputDir,

  [Parameter(Mandatory = $true)]
  [string]$OutputDir,

  [ValidateSet("phonetic", "pocketSphinx")]
  [string]$Recognizer = "phonetic"
)

$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$rhubarbExe = Get-ChildItem -Path (Join-Path $repoRoot "tools\rhubarb") -Recurse -Filter "rhubarb.exe" -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName

if (-not $rhubarbExe) {
  throw "rhubarb.exe not found under $repoRoot\tools\rhubarb"
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$wavs = Get-ChildItem -Path $InputDir -Filter "*.wav" | Sort-Object Name
if ($wavs.Count -eq 0) {
  throw "No .wav files found in $InputDir"
}

foreach ($wav in $wavs) {
  $baseName = [System.IO.Path]::GetFileNameWithoutExtension($wav.Name)
  $outJson = Join-Path $OutputDir "${baseName}.lipsync.json"
  Write-Host "Lip-syncing $($wav.Name) [$Recognizer] -> $outJson" -ForegroundColor Cyan
  & $rhubarbExe -f json -r $Recognizer --extendedShapes GHX -o $outJson $wav.FullName
  if ($LASTEXITCODE -ne 0) {
    throw "Rhubarb failed on $($wav.Name) with exit code $LASTEXITCODE"
  }
}

Write-Host "Done! Generated $($wavs.Count) lip-sync JSON files in $OutputDir" -ForegroundColor Green
