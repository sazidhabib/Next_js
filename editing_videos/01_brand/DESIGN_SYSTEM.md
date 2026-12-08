# Sazid Habib (`@sazidhabib`) — Video Brand Design System

> **Single Source of Truth:** Edit `01_brand/tokens.json` to change your channel name, handle, accent colors, or specs, then run `.\scripts\sync-tokens.ps1` to update CSS, JS, SVG logos, the interactive style guide, and all 4 overlay/thumbnail generators in one step.

---

## 1. Brand Identity & Aesthetic

- **Positioning:** Modern Dev Docs (Linear / Vercel / Fireship-clean)
- **Visual Rules:** Deep obsidian surfaces, crisp `1px` borders, subtle translucent dark glass over Windows 11 screen recordings, zero visual clutter.
- **Channel:** `Sazid Habib` / `@sazidhabib` ([youtube.com/@sazidhabib](https://www.youtube.com/@sazidhabib)) (`01_brand/tokens.json`)

---

## 2. Color System

| Role | Token | Hex / Value | Usage |
| :--- | :--- | :--- | :--- |
| Canvas | `colors.surfaces.canvas` | `#09090B` | Thumbnail backdrop, full-frame cards, end screens |
| Surface | `colors.surfaces.surface` | `#111114` | Terminal cards, step bars, badge surfaces |
| Elevated | `colors.surfaces.elevated` | `#18181B` | Keycaps, secondary chips, hover states |
| Overlay Glass | `colors.surfaces.overlayGlass` | `rgba(17, 17, 20, 0.86)` | Floating HUD overlays over bright Windows 11 apps |
| Border Default | `colors.surfaces.borderDefault` | `rgba(255, 255, 255, 0.12)` | Crisp `1px` structural outlines (prefer over heavy shadows) |
| Text Primary | `colors.text.primary` | `#FAFAFA` | Titles, active steps, keycap labels |
| Text Secondary | `colors.text.secondary` | `#A1A1AA` | Metadata, sub-labels, inactive steps |
| **Accent Primary** | `colors.accent.primary` | **`#3B82F6`** | Electric Cobalt — active step fill, focus rings, CTA glow |
| **Accent Highlight** | `colors.accent.highlight` | **`#22D3EE`** | Cyan — progress leading edge, version badges, terminal prompt |
| Success | `colors.semantic.success` | `#10B981` | Verified install checks (`psql --version`, `mvn -v`, `php -v`) |
| Warning | `colors.semantic.warning` | `#F59E0B` | PATH/restart-terminal reminders & admin prompts |
| Error | `colors.semantic.error` | `#F43F5E` | Common install errors & troubleshooting highlights |

---

## 3. Typography

Install both open-source fonts locally on Windows (see `01_brand/fonts/README.md`) so DaVinci Resolve Fusion titles and HTML generators match pixel-for-pixel.

- **UI / Titles / Thumbnails:** `Geist Sans` (Weights: 500 Medium, 600 SemiBold, 700 Bold, 800 ExtraBold; tight `-0.03em` tracking on headlines)
- **Code / Paths / Shortcuts:** `JetBrains Mono` (Weights: 500 Medium, 600 SemiBold; tabular numerals for step counters `02/05`)

### 1080p Video Type Scale
- **Step Pill Label:** `22px` Geist SemiBold (`20px` JetBrains Mono counter)
- **Terminal / File Path Card:** `28px` JetBrains Mono Medium
- **Keycap Badge:** `26px` JetBrains Mono SemiBold
- **16:9 Subtitles (optional):** `42px` Geist SemiBold with `#09090B` pill backdrop
- **9:16 Shorts Captions:** `56px` Geist Bold, max 3–4 words per beat, active word highlighted in `#22D3EE`
- **Thumbnail Hero Headline:** `88–104px` Geist ExtraBold, max 3–4 words

---

## 4. Video Specs & Safe Zones

### Long-Form YouTube (`16:9`)
- **Resolution & FPS:** `1920 × 1080` @ `60 fps` (Rec.709)
- **OBS Recording:** Capture Windows 11 desktop at native `1920 × 1080 @ 60fps` (125% Windows scaling recommended so installer UI text is crisp even without zooming).
- **Outer Safe Margin:** `64px` on all edges (keeps overlays clear of YouTube scrubber bar and title fade).

### Shorts / Reels (`9:16`)
- **Resolution & FPS:** `1080 × 1920` @ `60 fps`
- **Safe Content Box:** Keep all titles, terminal cards, and captions inside:
  - Top margin: `180px`
  - Right margin: `150px` (clears Like/Comment/Share buttons)
  - Bottom margin: `420px` (clears channel handle & caption bar)
  - Left margin: `64px`

---

## 5. Core Brand Component Kit (4 Systems)

Open `01_brand/style-guide.html` to preview all 4 live, or launch each standalone generator in `03_templates/overlays/`:

1. **Step Progress Bar & Chapter Pills** (`03_templates/overlays/step-progress.html`)
   - Top-left or bottom-left HUD pill showing active step (`02 / 05 · Set Environment PATH`) with segmented Cobalt→Cyan progress track.
2. **Terminal Command & File Path Cards** (`03_templates/overlays/terminal-card.html`)
   - Floating obsidian glass card for CLI verification commands (`mvn -v`, `psql -U postgres`) and Windows paths (`C:\Program Files\PostgreSQL\17\bin`).
3. **UI Callouts, Focus Boxes & Keycap Badges** (`03_templates/overlays/ui-callouts.html`)
   - Glowing Electric Cobalt focus rectangles around Windows buttons/checkboxes, directional label tags, and crisp tactile keycaps (`Win` + `R`, `Ctrl` + `V`).
4. **YouTube Thumbnail Template System** (`03_templates/overlays/thumbnail-studio.html`)
   - Exact `1280 × 720` generator with subtle technical grid, Cobalt radial glow, tool icon slot, 3-word bold hook, and `2026` / OS pill badge — with **1-click PNG download**.

---

## 6. Motion & Pacing ("Crisp & Snappy Tech")

- **Easing Curve:** `cubic-bezier(0.16, 1, 0.3, 1)` (fast start, zero overshoot, silky settle)
- **Durations:**
  - Micro UI pops (keycaps, focus box): `180ms` (~11 frames @ 60fps)
  - Standard overlay entrances (step pill, terminal card): `220ms` (~13 frames @ 60fps)
  - Screen zoom transitions: `240ms` (~14 frames @ 60fps)
- **Screen Zoom Rules (DaVinci Resolve):**
  - Zoom factor: `1.4x` for dialogs/installers, `1.8x` for tiny Environment Variables / PATH text boxes.
  - Always use **Ease In & Out** spline in Resolve; hold zoomed frame at least `1.5s` so viewers can read.
  - Cut dead waiting time (progress bars, downloads >2s) with a clean jump cut or speed ramp (`800%`) + subtle tick SFX.

---

## 7. Audio Mix Targets (DaVinci Resolve Fairlight)

- **Sample Rate:** `48 kHz / 24-bit`
- **Master Bus Loudness:** `-14 LUFS` integrated, True Peak ceiling `-1.0 dBTP` (YouTube standard)
- **Voiceover (Dialogue Bus):** `-14` to `-16 LUFS` average, high-pass filter at `80 Hz`, gentle 3:1 compression (`-18 dB` threshold), de-esser if needed.
- **Micro-SFX (Ticks, Pops, Zoom Whooshes):** Peak at `-18 dB` to `-22 dB` — felt, never louder than voice.
- **Ambient Background Bed:** `-32 dB` steady under voiceover (auto-duck `4 dB` or keep ultra-minimal so speech stays razor clear).
