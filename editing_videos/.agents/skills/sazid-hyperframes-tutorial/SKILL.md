---
name: sazid-hyperframes-tutorial
description: >-
  End-to-end HyperFrames video creation and motion design skill for Sazid Habib (@sazidhabib).
  Use whenever the user asks to make, script, animate, edit, or render a software installation
  tutorial, Windows error fix, dev tool walkthrough, intro/outro, overlay package, or YouTube
  Short/Reel on any topic. Enforces the Modern Dev Docs brand system (01_brand/tokens.json),
  the 7-Beat High-Retention YouTube Architecture, and HyperFrames' exact GSAP/timeline contract.
---

# Sazid Habib (`@sazidhabib`) — HyperFrames Brand & Motion Skill

Always pair this skill with the core `hyperframes` and `hyperframes-cli` skills. Run every HyperFrames CLI command through the workspace launcher:
```powershell
node ".agents/skills/hyperframes/scripts/plugin-cli.mjs" <command>
```
Read [01_brand/tokens.json](../../../01_brand/tokens.json) first on every new project so channel name (`Sazid Habib`), handle (`@sazidhabib`), colors, typography, motion timings, and audio targets stay single-source-of-truth.

---

## 1. Trigger Protocol: When the User Says "Make a Video on `<Topic>`"

Follow this exact sequence without guessing or reverting to generic slide templates:

1. **Preflight & Scope Check**
   - Verify environment once if needed (`doctor --json`; refresh Windows `PATH` if `ffmpeg` was just installed).
   - Determine format from the prompt:
     - **Default:** 16:9 YouTube Tutorial (`1920×1080`, `60 fps` for screen-capture crispness or `30 fps` for pure motion graphics; target runtime **3–6 minutes** for full installs, **45–90s** for HyperFrames standalone explainers/promos).
     - **Vertical / Short:** 9:16 YouTube Short / Reel (`1080×1920`, **35–55 seconds**), keeping all overlays inside the 9:16 safe box (`top 180px`, `right 150px`, `bottom 420px`, `left 64px`).
   - Check if the user supplied screen recordings in `04_projects/<episode>/02_footage/screen_recordings/`.
     - **If silent screen footage exists (Default Screen-Recording-Only Pipeline):**
       1. Probe & extract milestone frames via `ffprobe`/`ffmpeg` to map every click, dialog, `PATH` edit, and terminal check to exact timestamps.
       2. Write the tight 7-Beat narration script timed directly to the user's screen actions.
       3. Generate unlimited local AI voiceover using **Kokoro TTS** (`node ".agents/skills/hyperframes/scripts/plugin-cli.mjs" tts ...`, or HeyGen Voice Turbo if requested) synced per beat.
       4. Add frame-accurate **micro-SFX** (`-18 dB` soft ticks on step advances, keycap taps on `Win + R`, subtle zoom whooshes on `1.4x–1.8x` punch-ins, success chime on Emerald `✓` verification) via HyperFrames `media-use resolve --type sfx` (bundled/Openverse/catalog) or clean FFmpeg-synthesized UI SFX, plus subtle ambient bed (`-32 dB`) ducked `-4 dB` under voiceover and normalized to `-14 LUFS` (`normalize-audio`).
       5. Mount the real `<video>` clips inside a Hybrid HyperFrames composition with eased punch-in zooms, `8x` progress-bar speed ramps, and all 4 Modern Dev Docs brand components.
     - **If no footage exists yet:** Either build a complete **HyperFrames motion-graphics explainer / scripted visual kit** (Proof-First Hook, Roadmap Intro, animated Terminal/UI mockups, Gotcha Trap card, Verified Payoff, Loop-Bridge Outro) OR scaffold the dated episode folder via `.\scripts\new-episode.ps1 -Title "<Topic>"` + silent recording shot list + full 7-Beat script.

2. **Structure Every Video Using the 7-Beat High-Retention Architecture**
   Do **NOT** copy the raw structure of the reference videos in `00_references/` (which sit on a blank Windows desktop for 5–10s with no zoom-ins). Always engineer for CTR match, 30s retention, saves, and session continuation (details in [references/retention-architecture.md](references/retention-architecture.md)):

   | Beat | Time Window (Long / Short) | Visual & Motion Goal |
   | :--- | :--- | :--- |
   | **1. Proof-First Visual Hook** | `0:00–0:06` / `0:00–0:03` | Match the thumbnail aesthetic immediately (Obsidian + Electric Cobalt). Show the **verified working result FIRST** (`psql --version ✓` / fixed app running) + clear time/outcome promise. Zero slow logo spin, zero blank Windows wallpaper. |
   | **2. Micro-Roadmap Intro** | `0:06–0:13` / *(skip in Short)* | Snappy animated **Step Progress Pill** previewing all 4–5 steps (`01 Download → 02 Setup → 03 PATH → 04 Verify → 05 Test`). Eliminates viewer anxiety and locks 30s retention. |
   | **3. Guided Action Loop** | Main body | Break installation/fix into crisp numbered steps. Enforce a **pattern interrupt every 15–25s**: step-pill morph, `1.4x–1.8x` eased screen zoom on tiny dialogs, glowing Cobalt focus box, tactile keycap badge (`Win + R`), or floating glass Terminal/PATH card. Speed-ramp (`6x–8x`) or dip-cut any progress bar >1.5s. |
   | **4. "Gotcha / Error Trap" Save** | Pre-verification beat | Flash an **Amber Warning Card (`#F59E0B`)** solving the #1 mistake beginners hit (e.g., forgetting to reopen PowerShell after editing `PATH`, admin privileges, port conflict). Drives likes, saves, and comments. |
   | **5. End-to-End Verified Payoff** | Penultimate beat | Never stop at clicking "Finish." Execute a real verification command or sample script and land the **Emerald Verified Card (`#10B981`)**. |
   | **6. Micro-Recap / Copyable Value** | 3–5s beat (optional) | Show exact copied command / `PATH` string cleanly in JetBrains Mono (reminds viewers commands are in the pinned comment/description). |
   | **7. Loop-Bridge CTA & End Card** | Final `10–15s` / Final `3s` | **No dead "thanks for watching" cliff.** Bridge immediately into the next logical tutorial (*"Now connect PostgreSQL to Python & Django right here →"*) on the branded Obsidian end-card frame with `@sazidhabib`. |

3. **Apply the Sazid Habib Brand Contract (Modern Dev Docs)**
   - **Surfaces:** Canvas `#09090B`, Card `#111114`, Elevated `#18181B`, Floating Glass `rgba(17, 17, 20, 0.88)` with crisp `1px solid rgba(255,255,255,0.12)` borders (never heavy muddy drop shadows).
   - **Accents:** Electric Cobalt `#3B82F6` (primary focus, active step fill, glow), Cyan `#22D3EE` (leading progress edge, CLI prompt, highlighted hero word).
   - **Semantics:** Emerald `#10B981` (Verified ✓), Amber `#F59E0B` (PATH / Gotcha Warning), Rose `#F43F5E` (Error / Fix target).
   - **Typography:** `Geist` (`500/600/700/800`, `-0.03em` tracking on headlines) + `JetBrains Mono` (`500/600/700`, tabular numerals for `02/05`, paths, commands, keycaps). Bundle local `.woff2`/`.ttf` in `assets/fonts/` with `@font-face` inside HyperFrames projects—never rely on live network fonts during headless renders.
   - **Watermark:** Subtle `@sazidhabib` mono tag integrated into the Step Progress HUD or corner safe margin—never a bulky JPEG banner.

4. **Apply Proper HyperFrames Motion Craft**
   Read [references/motion-cookbook.md](references/motion-cookbook.md) for copy-ready GSAP + HTML patterns. Mandatory motion rules:
   - **Ease by role (never uniform `power2.out`):**
     - Overlay & card arrivals: `expo.out` or `power4.out` (`0.22–0.32s`) — fast launch, silky settle, zero overshoot bounce.
     - Camera / screen zoom punch-ins (`1.4x–1.8x`): `power2.inOut` (`0.24–0.35s`) on an inner wrapper around `<video>`, never on the timed `<video>` element itself!
     - Exits: `power3.in` (`0.13–0.18s`, 40–50% shorter than entrances).
     - Progress bar fill & constant speed: `none` (linear) or `power3.out` step morph.
   - **Overlap & Stagger:** Start the next element when the previous is 35–50% complete; stagger word/chip reveals `50–80ms` apart.
   - **Landed titles stay DEAD STILL:** Zero floating, breathing, or pulsing idle loops on titles or UI cards.
   - **Cause-based transitions:** Use morphing pills, iris/zoom-through clicks, blur-swap (`8px → 0` in `0.15s`), or 3-frame dip cuts—never generic PowerPoint crossfades.
   - **Render-time motion blur:** Enable `data-motion-blur="on"` on fast-moving overlay scenes where appropriate (verify with `check --json`).
   - **HyperFrames Engine Contract (Strict):**
     - One scene per sub-composition under `compositions/` (`<template>` + `#root`); root `index.html` holds only scene hosts, media, audio, and CSS variables (`data-var-text`, `var(--id)`).
     - Register paused GSAP timeline after building tweens: `window.__timelines["<composition-id>"] = tl`.
     - Every timed element has `class="clip"`, `data-start`, `data-duration`, and a stable `id`.
     - **NEVER** tween `display`, `visibility`, or `autoAlpha` directly on a `.clip`—always animate an inner child wrapper!
     - **NEVER** mix CSS `transform` on an element animated by GSAP; animate `x`/`y`/`scale`, never `left`/`top`/`width`/`height`.
     - **NEVER** use `Date.now()`, unseeded `Math.random()`, `setTimeout`, `requestAnimationFrame`, or `repeat: -1`.
     - Every `<audio>` tag MUST have an `id` (`-14 LUFS` voiceover, `-18 dB` micro-SFX on clicks/step transitions/zooms, `-32 dB` subtle ambient bed).

5. **Mandatory Verification & Delivery Loop**
   Never declare a HyperFrames video done without completing the visual verification loop:
   1. Add `<scene>.motion.json` assertions (`appearsBy`, `before`, `staysInFrame`) next to key compositions.
   2. Run `lint` while editing, then `check --json` and fix all errors (confirm `"0 samples"` did not occur and contrast checks pass).
   3. Run `snapshot` (`--review` for full scenes, `--at` / `--range` for motion seams) and **visually inspect the generated PNGs** via `read_file` to verify crisp typography, zero clipping, and safe-zone compliance.
   4. Run `preview --background` and share the local preview URL with the user (or run `render --quality delivery -o <output>.mp4` if the user explicitly asked for the final rendered file).
   5. Generate matching `1280×720` thumbnail specs or assets using [03_templates/overlays/thumbnail-studio.html](../../../03_templates/overlays/thumbnail-studio.html) rules (max 3–4 words, `2026` badge, Cobalt/Cyan contrast).

---

## References (Read When Needed)

- [references/reference-audit.md](references/reference-audit.md) — Forensic findings from the 5 competitor videos in `00_references/` (what works vs. what leaks retention).
- [references/retention-architecture.md](references/retention-architecture.md) — Full 7-Beat YouTube Long-Form & 5-Beat 9:16 Shorts script/pacing blueprints, CTR title/thumbnail formulas, and SEO description template.
- [references/motion-cookbook.md](references/motion-cookbook.md) — Copy-ready HyperFrames HTML + GSAP templates for all 6 Sazid Habib brand components + `.motion.json` assertion examples.
