# Episode: {{TITLE}}

- **Date:** {{DATE}}
- **Status:** Planning / Recording / Editing / Exported
- **Target Formats:** 16:9 YouTube (`1920×1080 @ 60fps`) + 9:16 Short (`1080×1920 @ 60fps`)

---

## 1. Hook & Value Promise (First 10 Seconds)
- Show the finished working result first (e.g., `psql --version` / sample script running cleanly).
- Promise: *"In the next X minutes, you'll install {{TITLE}} on Windows 11, configure PATH cleanly, and verify it works."*

---

## 2. Step Chapters (Feed into `step-progress.html` & YouTube Description)
- `00:00` — Intro & Final Verification Preview
- `00:20` — `01 / 05` Download Official Installer
- `01:10` — `02 / 05` Run Setup Wizard
- `02:30` — `03 / 05` Configure Environment PATH
- `03:40` — `04 / 05` Verify in PowerShell
- `04:20` — `05 / 05` Run Sample Test & Next Steps

---

## 3. Commands & Windows Paths (Feed into `terminal-card.html`)
```powershell
# Verification command(s)
```
- **PATH entry:** `C:\Program Files\...`
- **Keycaps needed (`ui-callouts.html`):** `Win + R`, `Ctrl + V`

---

## 4. Production Checklist
- [ ] Windows 11 desktop clean (notifications off / Do Not Disturb, 125% scaling, 1920×1080 @ 60fps OBS)
- [ ] Raw screen recordings dropped in `02_footage/screen_recordings/`
- [ ] Voiceover recorded & cleaned in `03_audio/voiceover/`
- [ ] Step pills, terminal cards & keycaps exported to `04_graphics/overlays/`
- [ ] Thumbnail generated via `03_templates/overlays/thumbnail-studio.html` → saved in `04_graphics/thumbnails/`
- [ ] 16:9 Master exported (`-14 LUFS`, `1080p60`) to `05_exports/16x9_youtube/`
- [ ] 9:16 Short cut exported (`1080×1920 @ 60fps`, safe-zone checked) to `05_exports/9x16_shorts/`
