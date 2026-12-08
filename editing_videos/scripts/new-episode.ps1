<#
.SYNOPSIS
  Creates a new dated video episode folder in 04_projects/ from 03_templates/episode_template/.
.EXAMPLE
  .\scripts\new-episode.ps1 -Title "Install PostgreSQL 17 on Windows 11"
  .\scripts\new-episode.ps1 -Title "Install Apache Maven" -Slug "install-maven-win11"
#>

[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$Title,

  [string]$Slug = "",

  [string]$Date = (Get-Date -Format "yyyy-MM-dd")
)

$ErrorActionPreference = "Stop"

$repoRoot     = Split-Path -Parent $PSScriptRoot
$templateDir  = Join-Path $repoRoot "03_templates/episode_template"
$projectsDir  = Join-Path $repoRoot "04_projects"

if (-not (Test-Path $templateDir)) {
  throw "Episode template not found at $templateDir"
}

if ([string]::IsNullOrWhiteSpace($Slug)) {
  $Slug = ($Title.ToLower() -replace '[^a-z0-9]+', '-').Trim('-')
}

$folderName = "${Date}_${Slug}"
$targetDir  = Join-Path $projectsDir $folderName

if (Test-Path $targetDir) {
  throw "Episode folder already exists: $targetDir"
}

Copy-Item -Path $templateDir -Destination $targetDir -Recurse -Force

$notesPath = Join-Path $targetDir "NOTES.md"
if (Test-Path $notesPath) {
  $content = Get-Content -Path $notesPath -Raw -Encoding UTF8
  $content = $content.Replace("{{TITLE}}", $Title).Replace("{{DATE}}", $Date)
  Set-Content -Path $notesPath -Value $content -Encoding UTF8
}

Write-Host "Created episode project:" -ForegroundColor Cyan
Write-Host "  $targetDir"
Write-Host "Next: Open NOTES.md and drop your OBS captures into 02_footage/screen_recordings/." -ForegroundColor Gray
