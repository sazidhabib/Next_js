# Krita + Rhubarb Lip Sync -> HyperFrames 2D Character Rig Guide (*Scary Pumpkin* Style)

Use this layer blueprint whenever you draw, trace, or cut out a 2D horror character in **Krita** so HyperFrames can automatically animate **blinking, breathing, head turns, hand gestures, and exact Hindi lip-sync** from Rhubarb JSON.

---

## 1. Krita Document Setup
- **Canvas size:** `1024 × 1024 px` (transparent background, 300 DPI or 72 DPI, sRGB 8-bit)
- **Art style (*Scary Pumpkin* look):**
  - Bold dark ink outlines (`#0A0909`, `4–6 px` ink brush in Krita, e.g., *Ink-3 Gpen* or *Ink-4 Pen Rough*)
  - Muted cel-shaded horror colors (warm ochre/brown skin, charcoal/olive/cream clothes, deep side shadows)
  - Paint each moving body part on its **own separate named layer** so every part pivots cleanly without leaving holes behind it.

---

## 2. Exact Layer Names (Order Bottom -> Top)

| Krita Layer Name | What to Paint | How HyperFrames Animates It |
|---|---|---|
| `arm_back` | Back arm / sleeve (optional) | Subtle sway & gesture rotation |
| `torso` | Shoulders, chest, collar, neck *(extend neck slightly up behind head)* | Smooth breathing cycle (`y` & `scaleY`) |
| `head` | Face, hair, ears, nose, eyebrows *(leave eyes & mouth blank or underneath)* | Head tilt, nods, sudden horror turns |
| `eyes_open` | Open eyes with pupils | Visible by default |
| `eyes_wide` | Wide shocked eyes *(optional)* | Swaps in on jump-scare / shock beats |
| `eyes_closed` | Closed eyelids | Swaps in for `0.13s` every 3–4 seconds for natural blinks |
| `mouth_X` | Idle closed / resting mouth | Rhubarb shape **X** (silence) |
| `mouth_A` | Closed pressed lips (*P / B / M*) | Rhubarb shape **A** |
| `mouth_B` | Slightly open clenched teeth (*K / S / T / N*) | Rhubarb shape **B** |
| `mouth_C` | Open mouth (*E / AE*) | Rhubarb shape **C** |
| `mouth_D` | Wide open mouth (*AA / AH*) | Rhubarb shape **D** |
| `mouth_E` | Rounded medium mouth (*O / AO*) | Rhubarb shape **E** |
| `mouth_F` | Lower lip tucked (*F / V*) | Rhubarb shape **F** |
| `mouth_G` | Upper teeth on lower lip *(optional, falls back to F)* | Rhubarb shape **G** |
| `mouth_H` | Tongue behind upper teeth (*L*, optional, falls back to C) | Rhubarb shape **H** |
| `arm_front` | Foreground arm holding prop (phone, teacup, DSLR, torch) | Raises, trembles, beckons |

*(Minimum fast starter set: `torso`, `head`, `eyes_open`, `eyes_closed`, plus 5 mouths: `mouth_X`, `mouth_A`, `mouth_B`, `mouth_C`, `mouth_D`, `mouth_E`!)*

---

## 3. One-Click Export From Krita
1. In Krita, go to **Tools -> Scripts -> Export Layers**.
2. Choose output folder: `04_projects/<your-episode>/01_project/assets/characters/<character_name>/` (e.g. `rohan/` or `oldman/`).
3. File format: **PNG** (preserve transparency, trim = **OFF** so every layer stays aligned to `1024 × 1024`).
4. Click **OK** — Krita exports `torso.png`, `head.png`, `eyes_open.png`, `mouth_A.png`, etc.

---

## 4. Generate Lip-Sync Timing Automatically
Run from the repo root:
```powershell
.\scripts\generate-lipsync.ps1 `
  -InputDir "04_projects\<episode>\01_project\assets\audio\voice" `
  -OutputDir "04_projects\<episode>\01_project\assets\lipsync"
```
This runs `rhubarb.exe` in **`phonetic`** mode (language-independent — works on Hindi, Bengali, and English) and generates `.lipsync.json` files that HyperFrames reads directly to swap `mouth_A..X` frames in exact sync with your voiceover!
