# Episode: Install Python 3.15.3 on Windows 11 (2026)

- **Date:** 2026-12-22
- **Channel:** Sazid Habib (`@sazidhabib`)
- **Status:** Analyzed & Scripted — Waiting for Gemini 3.8 Flash TTS Voiceover
- **Raw Footage:** `02_footage/screen_recordings/2026-12-22 09-57-39.mp4` (`1920×1080 @ 60fps`, `16:55.55`, silent)
- **Target Master:** 16:9 YouTube (`1920×1080 @ 60fps`, `~3:30–3:50`) + Optional 9:16 Short
- **SEO Title:** `How to Install Python 3.15.3 on Windows 11 (2026) — Clean Setup + PATH + First Script`

---

## 1. Raw Footage Forensic Breakdown & Edit Plan

The raw `16:55` recording contains idle pauses, a 3m 25s install progress bar, a black UAC screen, and slow typing. In editing, we tighten it into a crisp `~3:35` high-retention tutorial:

| Raw Window | What Happens on Screen | Planned Edit Treatment |
| :--- | :--- | :--- |
| `00:00–00:25` | Google search `python` + desktop detour | **Cut** desktop detour; open with Proof-First Hook using `08:50` & `16:25` clips |
| `00:25–01:28` | `python.org` → `Downloads` → clicks standalone installer `Python 3.15.3` (`python-3.15.3-amd64.exe`) | **Keep & tighten (`~18s`)**; `1.5x` zoom + Electric Cobalt focus ring on the `Python 3.15.3` standalone link underneath `Download Python install manager` |
| `01:35–03:12` | `Install Python 3.15.3 (64-bit)` wizard → checks `Use admin privileges when installing py.exe` + `Add python.exe to PATH` → clicks `Customize installation` | **Trim 90s idle pause down to `~20s`**; `1.6x` punch-in zoom on bottom two checkboxes + Cobalt highlight ring |
| `03:15–03:32` | `Optional Features` (Documentation, `pip`, `tcl/tk, turtle and IDLE`, test suite, `py launcher` for all users) → `Next` | **Keep (`~14s`)**; `1.4x` zoom on feature list |
| `03:34–03:43` | `Advanced Options` → checks `Install Python 3.15 for all users` → path updates to `C:\Program Files\Python315` + `Precompile standard library` → `Install` | **Keep (`~16s`)**; `1.5x` zoom + Glass Path Card showing `C:\Program Files\Python315` |
| `03:44–03:48` | Black UAC prompt frame | **Hard cut** (zero black frames in final edit) |
| `03:49–07:13` | `Setup Progress` bar (~3m 24s) | **Speed-ramp `16x–20x`** down to `~6s` with subtle progress overlay |
| `07:15–08:06` | `Setup was successful` → `Close` | **Trim pause to `~4s`** + Emerald `✓` micro-toast |
| `08:10–09:56` | Start Search `cmd` → Command Prompt → runs `python` (`Python 3.15.3 ... 64 bit`) → runs `print("Hello world")` → outputs `Hello world` | **Cut `python --v` backspace (`08:30–08:42`)**; keep crisp `~26s` with `1.5x` zoom on terminal + Emerald Verified Card |
| `10:00–11:12` | Start Search → opens `IDLE (Python 3.15 64-bit)` (`IDLE Shell 3.15.3`) | **Trim failed search attempts (`10:05–10:50`)**; keep clean `IDLE` search (`10:55–11:12`) |
| `11:35–12:25` | IDLE Shell → runs `print("hello sazid habib")` → outputs `hello sazid habib` | **2x–3x speed on typing (`~12s`)** + `1.5x` zoom |
| `12:28–15:25` | `File → New File` → writes `x=10`, `y=20`, `z=2`, `print(y-x+z)` | **4x–6x smooth speed-ramp on typing (`~14s`)** + floating Glass Code Card |
| `15:28–15:52` | **Gotcha Save:** `Ctrl+S` → `sumxy` in `C:\Program Files\Python315` → Windows permission warning → switches to `Desktop` & saves `sumxy.py` | **Keep full teaching moment (`~20s`)**; **Amber Warning Card (`#F59E0B`)** callout + `Win/Ctrl+S` keycap badge |
| `15:55–16:45` | `Run → Run Module` (`F5`) → IDLE Shell outputs `12` | **Keep (`~12s`)**; `F5` keycap badge + `1.6x` zoom on `12` + **Emerald Verified Card (`✓`)** |

---

## 2. Gemini 3.8 Flash TTS Configuration

- **Model:** `gemini-3.8-flash-tts`
- **Recommended Prebuilt Voice:** `Charon` (*Informative*) — alternatives: `Sadaltager` (*Knowledgeable*), `Iapetus` (*Clear*), or `Achird` (*Friendly*)
- **Style Instructions (`speech_metadata.style` / AI Studio Style box):**
  > `Clear, friendly, confident tech instructor tone. Natural conversational energy, crisp articulation, steady pacing around 150 words per minute, warm and encouraging for beginners while remaining sharp and direct for experienced developers.`
- **Verbatim Speech File (copy-paste ready):** `03_audio/voiceover/gemini_3.8_flash_tts_script.txt`
- **Drop Generated Audio Here:** `03_audio/voiceover/voiceover.wav` (or `.mp3`)

---

## 3. Synced 7-Beat Production Map

| Beat | Est. Final Time | Step Pill Label | Visual / Motion Cue |
| :--- | :--- | :--- | :--- |
| **1. Proof-First Hook** | `0:00–0:15` | *(Hook)* | Obsidian + Cobalt intro card morphing into live `Python 3.15.3` CMD + IDLE `12` preview |
| **2. Brand Intro & Micro-Roadmap** | `0:15–0:32` | `01 → 05` | Crisp `@sazidhabib` welcome + animated 5-segment Step Progress HUD Pill (`60ms` stagger), docks to safe margin |
| **3. Download** | `0:32–0:58` | `01 / 05 · Download` | `1.5x` zoom + Cobalt highlight ring on standalone `Python 3.15.3` link |
| **4. Custom Setup & PATH** | `0:58–2:06` | `02 / 05 · Custom Setup` | `1.6x` zoom on PATH checkboxes, Glass Path Card (`C:\Program Files\Python315`), `18x` speed-ramp on progress bar |
| **5. Verify in CMD** | `2:06–2:34` | `03 / 05 · Verify CMD` | `1.5x` zoom on Command Prompt, Glass Terminal Card (`python`, `python --version`), Emerald `✓` badge |
| **6. IDLE + Permission Gotcha + Run** | `2:34–3:28` | `04 / 05 · IDLE` → `05 / 05 · First Script` | `Ctrl+S` & `F5` keycap badges, **Amber Warning Card** for `Program Files` permission popup, Emerald `✓` on `12` |
| **7. Recap & 3-Part CTA** | `3:28–3:55` | *(End Card)* | Like / Subscribe / Comment prompt + Pinned comment mono toast → Blur Swap to Obsidian `@sazidhabib` End Card bridging to VS Code setup |

---

## 4. Ready-to-Paste YouTube Description, Chapters & Pinned Comment

### Commands & Paths (for `terminal-card.html` & Pinned Comment)
```text
Official Python 3.15.3 Download:
https://www.python.org/downloads/

Clean System Install Path:
C:\Program Files\Python315

Verification Commands (Command Prompt):
python --version
python
print("Hello world")

Sample Script (IDLE):
x = 10
y = 20
z = 2
print(y - x + z)
```

### YouTube Chapters (Synced to Final Master `4:55`)
- `00:00` — Proof & Outcome Preview
- `00:22` — Welcome & 5-Step Game Plan
- `00:46` — 01 Download Python 3.15.3 Standalone Installer
- `01:21` — 02 Custom Setup, PATH & All Users Install
- `02:40` — 03 Verify Python 3.15.3 in Command Prompt
- `03:11` — 04 Test Python IDLE Shell
- `03:29` — 05 Write First Script, Fix Permission Error & Run (F5)
- `04:22` — Verified Recap & Next Steps (VS Code Setup)

---

## 5. Production Checklist
- [x] Raw silent OBS capture dropped in `02_footage/screen_recordings/`
- [x] Full 16:55 recording analyzed frame-by-frame & edit plan locked
- [x] Beginner + pro friendly Gemini 3.8 Flash TTS script saved to `03_audio/voiceover/gemini_3.8_flash_tts_script.txt`
- [x] User generated Gemini 3.8 Flash TTS audio (`03_audio/voiceover/voiceOverPython.wav`, `4:52.67`)
- [x] Audio transcribed/aligned to exact beats & mastered (`-14.7 LUFS`, `-4.0 dBFS` true peak)
- [x] Hybrid HyperFrames project built (11 compositions, speed-ramps, punch-in zooms, 20 micro-SFX, ambient bed, Modern Dev Docs brand overlays)
- [x] Visual QA passed (`lint`: 0 errors, `check --json`: 48/48 contrast & 0 layout issues, 17 snapshots inspected, `REVIEW.md` saved)
- [x] 1280×720 Thumbnail exported to `04_graphics/thumbnails/thumb-1280x720_python-3-15-3.png`
- [x] Final 16:9 Master exported (`1920×1080 @ 30fps`, `4:55`, `44.1 MB`, `-14.7 LUFS`) to `05_exports/16x9_youtube/install-python-3-15-3-windows-11_1080p30.mp4`
