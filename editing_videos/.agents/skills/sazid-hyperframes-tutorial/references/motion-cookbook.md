# HyperFrames Motion Cookbook — Sazid Habib (`@sazidhabib`)

Copy-ready, render-safe HTML + GSAP patterns that strictly obey **both** the HyperFrames Render Contract and the **Modern Dev Docs** brand system (`01_brand/tokens.json`).

---

## 1. Root `index.html` Brand Variables & Font Boilerplate

Always declare brand colors as editable CSS variables on `:root` and load local bundled fonts from `assets/fonts/` via `@font-face` (never external Google Fonts URLs in headless renders):

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    @font-face {
      font-family: 'Geist';
      src: url('assets/fonts/Geist-Variable.woff2') format('woff2');
      font-weight: 400 800;
      font-display: block;
    }
    @font-face {
      font-family: 'JetBrains Mono';
      src: url('assets/fonts/JetBrainsMono-Variable.woff2') format('woff2');
      font-weight: 400 700;
      font-display: block;
    }
    :root {
      --bg-canvas: #09090B;
      --bg-surface: #111114;
      --bg-glass: rgba(17, 17, 20, 0.88);
      --border-default: rgba(255, 255, 255, 0.12);
      --text-primary: #FAFAFA;
      --text-secondary: #A1A1AA;
      --accent-primary: #3B82F6;
      --accent-highlight: #22D3EE;
      --status-success: #10B981;
      --status-warning: #F59E0B;
      --status-error: #F43F5E;
      --font-sans: 'Geist', sans-serif;
      --font-mono: 'JetBrains Mono', monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { width: 1920px; height: 1080px; overflow: hidden; background: var(--bg-canvas); }
  </style>
</head>
<body>
  <div id="root" data-composition-id="main" data-width="1920" data-height="1080" data-fps="60" data-duration="30">
    <!-- Scene hosts & media clips go here -->
  </div>
</body>
</html>
```

---

## 2. Easing & Timing Lookup Table (GSAP)

| Role | GSAP Ease | Duration | Notes |
| :--- | :--- | :--- | :--- |
| Overlay / Card Arrival | `expo.out` or `power4.out` | `0.24s–0.32s` | Fast launch, silky settle, **zero bounce** |
| Overlay Exit | `power3.in` | `0.14s–0.18s` | 40–50% shorter than entrance; one smooth motion |
| Screen Punch-In Zoom (`1.4x–1.8x`) | `power2.inOut` | `0.24s–0.35s` | Tween inner wrapper `scale`, `x`, `y`; hold `>=1.5s` |
| Step Progress Segment Fill | `power3.out` | `0.22s` | Morph width/scaleX of active Cobalt→Cyan bar |
| Title Word Reveal (Blur-In) | `power3.out` | `0.15s` / word (`0.065s` stagger) | `filter: blur(6px) → blur(0px)` + `opacity: 0 → 1`, **no slide**, then dead still |
| Dip Cut Between Beats | `none` | `0.05s` (3 frames @ 60fps) | Darken outgoing overlay `40%` before cut |

> **Contract Reminders:**
> - Never tween `display`, `visibility`, or `autoAlpha` directly on `.clip` — animate an inner `.inner` child.
> - Never set CSS `transform` on any element GSAP animates; initialize position via `gsap.set(...)`.
> - Register `window.__timelines["<composition-id>"] = tl` **after** adding all tweens.

---

## 3. Pattern Recipes (Sub-Compositions under `compositions/`)

### A. Proof-First Visual Hook (`compositions/hook.html`)
Blur-in headline (`0.15s` per word) + overlapping Emerald Verified Terminal Card (`expo.out`) landing within `0.6s`:

```html
<template>
  <style>
    #root {
      position: relative; width: 100%; height: 100%;
      background:
        radial-gradient(circle at 78% 30%, rgba(59, 130, 246, 0.28), transparent 55%),
        linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px),
        var(--bg-canvas);
      background-size: 100% 100%, 48px 48px, 48px 48px, 100% 100%;
      display: flex; flex-direction: column; justify-content: center; padding: 0 128px;
      font-family: var(--font-sans); color: var(--text-primary);
    }
    .badge {
      display: inline-flex; width: fit-content; align-items: center; gap: 10px;
      font-family: var(--font-mono); font-size: 20px; font-weight: 700;
      padding: 8px 18px; border-radius: 999px;
      background: rgba(59, 130, 246, 0.18); border: 1px solid rgba(59, 130, 246, 0.45);
      color: var(--accent-highlight); margin-bottom: 28px;
    }
    .headline { font-size: 86px; font-weight: 800; letter-spacing: -0.035em; line-height: 1.05; margin-bottom: 36px; }
    .word { display: inline-block; margin-right: 18px; }
    .word.accent { color: var(--accent-highlight); }
    .proof-card {
      width: 920px; background: var(--bg-glass); border: 1px solid rgba(16, 185, 129, 0.45);
      border-radius: 18px; padding: 24px 30px; font-family: var(--font-mono); font-size: 28px;
      display: flex; align-items: center; gap: 16px;
    }
    .ok { color: var(--status-success); font-weight: 700; }
  </style>

  <div id="root" data-composition-id="hook" data-motion-blur="on">
    <div class="badge" id="hook-badge" data-var-text="hookBadge">2026 · WINDOWS 11 · CLEAN INSTALL</div>
    <h1 class="headline" id="hook-headline">
      <span class="word">Install</span>
      <span class="word accent" data-var-text="toolName">PostgreSQL 17</span>
      <span class="word">in</span>
      <span class="word">4</span>
      <span class="word">Minutes</span>
    </h1>
    <div class="proof-card" id="proof-card">
      <span class="ok">✓</span>
      <span data-var-text="proofCommand">psql --version → PostgreSQL 17.2 ready</span>
    </div>
  </div>

  <script>
    const tl = gsap.timeline({ paused: true });
    gsap.set('#hook-badge', { autoAlpha: 0, y: 14 });
    gsap.set('#hook-headline .word', { opacity: 0, filter: 'blur(8px)' });
    gsap.set('#proof-card', { autoAlpha: 0, y: 24, scale: 0.97 });

    tl.to('#hook-badge', { autoAlpha: 1, y: 0, duration: 0.24, ease: 'expo.out' }, 0.05)
      .to('#hook-headline .word', {
        opacity: 1, filter: 'blur(0px)', duration: 0.16, stagger: 0.065, ease: 'power3.out'
      }, 0.14)
      .to('#proof-card', {
        autoAlpha: 1, y: 0, scale: 1, duration: 0.30, ease: 'expo.out'
      }, 0.48)
      // Clean exit 0.2s before scene end (assume 5.5s scene)
      .to(['#hook-badge', '#hook-headline', '#proof-card'], {
        autoAlpha: 0, filter: 'blur(6px)', duration: 0.16, ease: 'power3.in'
      }, 5.25);

    window.__timelines = window.__timelines || {};
    window.__timelines['hook'] = tl;
  </script>
</template>
```

### B. Screen Recording Punch-In Zoom + Cobalt Focus Ring
Remember: **never** transform the timed `<video>` tag directly. Wrap it inside `#screen-camera` and animate `#screen-camera` with `power2.inOut`, synchronized with the glowing `#focus-ring`:

```html
<!-- Inside scene template -->
<div class="clip" id="screen-clip" data-start="0" data-duration="12">
  <div id="screen-camera" style="width:1920px; height:1080px; transform-origin: 50% 50%;">
    <video src="assets/footage/env-path.mp4" muted style="width:100%; height:100%; object-fit:cover;"></video>
    <div id="focus-ring" style="
      position:absolute; left:720px; top:480px; width:460px; height:96px;
      border:4px solid #3B82F6; border-radius:14px;
      background:rgba(59,130,246,0.12);
      box-shadow:0 0 28px rgba(59,130,246,0.45);
    "></div>
  </div>
</div>
```

```javascript
// Zoom into Environment PATH box at t=1.2s, hold 3.2s, zoom back out smoothly
gsap.set('#focus-ring', { autoAlpha: 0, scale: 0.94 });
tl.to('#screen-camera', { scale: 1.65, x: -40, y: -60, duration: 0.28, ease: 'power2.inOut' }, 1.2)
  .to('#focus-ring', { autoAlpha: 1, scale: 1, duration: 0.22, ease: 'expo.out' }, 1.38)
  .to('#focus-ring', { autoAlpha: 0, duration: 0.14, ease: 'power3.in' }, 4.55)
  .to('#screen-camera', { scale: 1, x: 0, y: 0, duration: 0.28, ease: 'power2.inOut' }, 4.65);
```

### C. Speed-Ramping Idle Installer Progress Bars (No Dead Air > 1.5s)
Use HyperFrames' native `data-automation` `rate` lane on the `<video>` element to ramp installer waits up to `8x` cleanly without cutting continuity:

```html
<video
  id="installer-wait"
  class="clip"
  src="assets/footage/installing-progress.mp4"
  muted
  data-start="12"
  data-duration="6"
  data-automation='{"rate":[{"t":0,"v":1},{"t":0.6,"v":8},{"t":4.8,"v":8},{"t":5.4,"v":1}]}'
></video>
```

### D. Persistent Step Progress HUD Pill + Amber Gotcha Toast
- **Step Pill:** Position inside `64px` outer safe margin (`left: 64px; top: 54px;`). On each step transition, morph the active segment's `scaleX: 0 → 1` (`transformOrigin: 'left center'`, `duration: 0.24`, `ease: 'expo.out'`) and swap step text via fast blur-swap (`0.12s`).
- **Gotcha Warning Toast:** Position bottom-center (`bottom: 72px`), Obsidian glass + `1.5px solid #F59E0B`, enter `y: 22 → 0` in `0.24s expo.out`, hold `0.5s + 0.3s × wordCount`, exit `y: 0 → 16` + `autoAlpha: 0` in `0.15s power3.in`.

---

## 4. Automated Motion Assertions (`<scene>.motion.json`)

Place a `.motion.json` next to key scenes so `npx hyperframes check --json` catches late arrivals, off-frame clipping, or frozen scenes automatically:

```json
{
  "assertions": [
    { "kind": "appearsBy", "selector": "#hook-headline", "bySec": 0.6 },
    { "kind": "before", "a": "#hook-headline", "b": "#proof-card" },
    { "kind": "staysInFrame", "selector": "#proof-card" },
    { "kind": "keepsMoving", "withinSelector": "#root" }
  ]
}
```
