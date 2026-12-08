# DaVinci Resolve Setup & Power Bin Guide

Use this one-time checklist to lock your **Modern Dev Docs** brand system into DaVinci Resolve (Free or Studio).

---

## 1. Master Project Preset (`SAZID_1080p60`)

In **Project Settings** (`Shift + 9`):
- **Timeline resolution:** `1920 × 1080 HD`
- **Timeline frame rate:** `60 fps` (Playback frame rate `60 fps`)
- **Color Science:** `DaVinci YRGB` · Timeline Color Space `Rec.709 (Scene)`
- **Save as Preset:** Click the `...` menu → **Save Current Settings as Preset** → `SAZID_1080p60`.

### 9:16 Shorts Timeline (inside the same project)
- Right-click Media Pool → **Timelines → Create New Timeline**
- Uncheck *Use Project Settings* → Format tab → Check **Use vertical resolution** (`1080 × 1920`, `60 fps`)
- Mismatched resolution: **Scale entire image to fit** (then reframe/zoom cleanly onto the Windows dialog or terminal).

---

## 2. Power Bins (Shared Across Every Episode)

Enable **View → Show Power Bins**, then create a `SAZID_BRAND` folder with these sub-bins mapped to `02_shared_assets/`:

| Power Bin | Maps To | What to Store |
| :--- | :--- | :--- |
| `01_Logos` | `01_brand/logos/` | `brand-mark.svg`, `brand-wordmark.svg` (or PNG exports) |
| `02_Audio_Beds` | `02_shared_assets/audio/music/` | Subtle ambient loops normalized to `-32 dB` |
| `03_Micro_SFX` | `02_shared_assets/audio/sfx/` | Soft click ticks, keycap tap, subtle zoom whoosh, success chime |
| `04_Reusable_Overlays` | `02_shared_assets/overlays/` | Common keycaps (`Win+R`, `Ctrl+C`, `Ctrl+V`), generic cobalt focus boxes |
| `05_Tool_Icons` | `02_shared_assets/icons/` | Official PNG/SVG icons (PostgreSQL, Maven, PHP, Android Studio, Windows 11) |

---

## 3. Crisp & Snappy Tech Motion Rules

- **Overlay Entrances (Step Pill, Terminal Card, Keycaps):**
  - Duration: `12–14 frames` (`~200–230ms` @ 60fps)
  - Slide up `18px` + Opacity `0 → 100%`
  - Open **Spline** curve → select keyframes → apply **Ease Out** (`F9` or handle pulled smoothly to the left for fast launch + zero-bounce settle).
- **Screen Zooms (`1.4x–1.8x`):**
  - Use an **Adjustment Clip** or direct Transform keyframes (`14 frames` in, hold `≥1.5s`, `14 frames` out) with **Ease In & Out**.
  - Drop a micro-SFX whoosh at `-20 dB` aligned to the midpoint of the zoom.

---

## 4. Fairlight Audio Mix & YouTube Delivery

1. **Voiceover Track (`A1`):**
   - Fairlight EQ: High-Pass Filter at `80 Hz` (24 dB/oct), slight presence boost `+1.5 dB @ 3.5 kHz` if needed.
   - Dynamics Compressor: Ratio `3:1`, Threshold `-18 dB`, Attack `8 ms`, Release `80 ms`.
2. **SFX Track (`A2`):** Keep peaks between `-18 dB` and `-22 dB`.
3. **Ambient Bed Track (`A3`):** Track volume `-32 dB` (enable Dynamics sidechain ducking from `A1` by `4 dB` if desired).
4. **Deliver Page (`YouTube 1080p60`):**
   - Format: `MP4`, Codec: `H.264` (or `H.265` / `AV1`), Quality: `Restrict to 16,000–20,000 Kb/s` (crisp UI text!).
   - Audio tab → Check **Normalize Audio** → **YouTube** (`-14 LUFS`, True Peak `-1.0 dBTP`).
   - Export destination: `04_projects/<episode>/05_exports/16x9_youtube/`.
