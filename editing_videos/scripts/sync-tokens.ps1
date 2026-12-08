<#
.SYNOPSIS
  Compiles 01_brand/tokens.json into CSS custom properties, offline-safe JS globals,
  and synced SVG brand logos so all HTML templates & DaVinci assets update in one command.
.EXAMPLE
  .\scripts\sync-tokens.ps1
#>

[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"

$repoRoot   = Split-Path -Parent $PSScriptRoot
$brandDir   = Join-Path $repoRoot "01_brand"
$tokensPath = Join-Path $brandDir "tokens.json"

if (-not (Test-Path $tokensPath)) {
  throw "Could not find $tokensPath"
}

$rawJson = Get-Content -Path $tokensPath -Raw -Encoding UTF8
$t = $rawJson | ConvertFrom-Json

# 1. Generate 01_brand/tokens.css
$css = @"
/* AUTO-GENERATED from 01_brand/tokens.json — run .\scripts\sync-tokens.ps1 after editing tokens.json */
:root {
  /* Surfaces */
  --bg-canvas: $($t.colors.surfaces.canvas);
  --bg-surface: $($t.colors.surfaces.surface);
  --bg-elevated: $($t.colors.surfaces.elevated);
  --bg-glass: $($t.colors.surfaces.overlayGlass);
  --border-subtle: $($t.colors.surfaces.borderSubtle);
  --border-default: $($t.colors.surfaces.borderDefault);
  --border-strong: $($t.colors.surfaces.borderStrong);

  /* Text */
  --text-primary: $($t.colors.text.primary);
  --text-secondary: $($t.colors.text.secondary);
  --text-muted: $($t.colors.text.muted);
  --text-inverse: $($t.colors.text.inverse);

  /* Accent */
  --accent-primary: $($t.colors.accent.primary);
  --accent-primary-hover: $($t.colors.accent.primaryHover);
  --accent-primary-soft: $($t.colors.accent.primarySoft);
  --accent-primary-glow: $($t.colors.accent.primaryGlow);
  --accent-highlight: $($t.colors.accent.highlight);
  --accent-highlight-soft: $($t.colors.accent.highlightSoft);
  --accent-highlight-glow: $($t.colors.accent.highlightGlow);

  /* Semantic */
  --status-success: $($t.colors.semantic.success);
  --status-success-soft: $($t.colors.semantic.successSoft);
  --status-warning: $($t.colors.semantic.warning);
  --status-warning-soft: $($t.colors.semantic.warningSoft);
  --status-error: $($t.colors.semantic.error);
  --status-error-soft: $($t.colors.semantic.errorSoft);

  /* Typography */
  --font-sans: $($t.typography.families.sans);
  --font-mono: $($t.typography.families.mono);

  /* Radii */
  --radius-xs: $($t.radii.xs);
  --radius-sm: $($t.radii.sm);
  --radius-md: $($t.radii.md);
  --radius-lg: $($t.radii.lg);
  --radius-pill: $($t.radii.pill);

  /* Motion */
  --ease-out: $($t.motion.easeOut);
  --ease-in: $($t.motion.easeIn);
  --dur-micro: $($t.motion.microMs)ms;
  --dur-standard: $($t.motion.standardMs)ms;
  --dur-emphasis: $($t.motion.emphasisMs)ms;
}
"@

Set-Content -Path (Join-Path $brandDir "tokens.css") -Value $css -Encoding UTF8

# 2. Generate 01_brand/tokens.js (works directly via file:// without CORS errors)
$js = @"
// AUTO-GENERATED from 01_brand/tokens.json — run .\scripts\sync-tokens.ps1 after editing tokens.json
window.BRAND_TOKENS = $rawJson;
"@

Set-Content -Path (Join-Path $brandDir "tokens.js") -Value $js -Encoding UTF8

# 3. Generate clean geometric SVG logos synced to tokens.json
$logosDir = Join-Path $brandDir "logos"
New-Item -ItemType Directory -Path $logosDir -Force | Out-Null

$brandName   = [System.Security.SecurityElement]::Escape($t.brand.name)
$brandHandle = [System.Security.SecurityElement]::Escape($t.brand.handle)
$cCanvas     = $t.colors.surfaces.canvas
$cSurface    = $t.colors.surfaces.surface
$cPrimary    = $t.colors.accent.primary
$cHighlight  = $t.colors.accent.highlight
$cText       = $t.colors.text.primary
$cMuted      = $t.colors.text.secondary

$markSvg = @"
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" fill="none">
  <defs>
    <linearGradient id="dsGrad" x1="28" y1="24" x2="228" y2="232" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="$cPrimary"/>
      <stop offset="100%" stop-color="$cHighlight"/>
    </linearGradient>
    <radialGradient id="dsGlow" cx="50%" cy="20%" r="75%">
      <stop offset="0%" stop-color="$cPrimary" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="$cCanvas" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="12" y="12" width="232" height="232" rx="52" fill="$cSurface" stroke="rgba(255,255,255,0.14)" stroke-width="4"/>
  <rect x="12" y="12" width="232" height="232" rx="52" fill="url(#dsGlow)"/>
  <!-- Stacked terminal chevron + slash -->
  <path d="M64 92L108 128L64 164" stroke="url(#dsGrad)" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M126 164H192" stroke="$cText" stroke-width="20" stroke-linecap="round"/>
  <rect x="126" y="88" width="66" height="18" rx="9" fill="$cHighlight" fill-opacity="0.9"/>
</svg>
"@
Set-Content -Path (Join-Path $logosDir "brand-mark.svg") -Value $markSvg -Encoding UTF8

$wordmarkSvg = @"
<svg xmlns="http://www.w3.org/2000/svg" width="940" height="200" viewBox="0 0 940 200" fill="none">
  <defs>
    <linearGradient id="wmGrad" x1="20" y1="20" x2="170" y2="170" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="$cPrimary"/>
      <stop offset="100%" stop-color="$cHighlight"/>
    </linearGradient>
  </defs>
  <rect x="20" y="24" width="152" height="152" rx="36" fill="$cSurface" stroke="rgba(255,255,255,0.16)" stroke-width="3"/>
  <path d="M56 76L86 100L56 124" stroke="url(#wmGrad)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M98 124H142" stroke="$cText" stroke-width="14" stroke-linecap="round"/>
  <rect x="98" y="73" width="44" height="13" rx="6.5" fill="$cHighlight"/>
  <text x="204" y="112" fill="$cText" font-family="Geist, Inter, Segoe UI, sans-serif" font-size="72" font-weight="800" letter-spacing="-2">$brandName</text>
  <text x="208" y="156" fill="$cMuted" font-family="JetBrains Mono, Consolas, monospace" font-size="26" font-weight="500" letter-spacing="0.5">$brandHandle</text>
</svg>
"@
Set-Content -Path (Join-Path $logosDir "brand-wordmark.svg") -Value $wordmarkSvg -Encoding UTF8

Write-Host "Synced brand tokens for '$($t.brand.name)' ($($t.brand.handle)):" -ForegroundColor Cyan
Write-Host "  -> 01_brand/tokens.css"
Write-Host "  -> 01_brand/tokens.js"
Write-Host "  -> 01_brand/logos/brand-mark.svg"
Write-Host "  -> 01_brand/logos/brand-wordmark.svg"
