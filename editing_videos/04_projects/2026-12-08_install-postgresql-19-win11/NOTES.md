# Episode: Install PostgreSQL 19 on Windows 11 (2026)

- **Date:** 2026-12-08
- **Channel:** Sazid Habib (`@sazidhabib`)
- **Mode:** Screen-Recording-Only → HyperFrames AI Voiceover (Kokoro) + Micro-SFX + Brand Motion
- **Target Formats:** 16:9 YouTube (`1920×1080 @ 60fps`, ~3:45–4:30) + Optional 9:16 Short (`1080×1920`, 45s)
- **SEO Title:** `How to Install PostgreSQL 19 on Windows 11 (2026) — Clean Setup + PATH + pgAdmin 4`

---

## 1. Silent Screen-Recording Shot List (What YOU Record in OBS)

**OBS Prep (1 min):** `1920×1080 @ 60fps`, MP4/MKV, Mic muted, Windows **Do Not Disturb** ON, Display Scale **125%**.
Drop your raw recording(s) into `02_footage/screen_recordings/`. Pause ~1 second before/after key clicks—I will speed-ramp installer bars (`8x`) and cut dead air cleanly.

1. **Shot 1 — Download EDB Installer (`~20s`)**
   - Open `https://www.enterprisedb.com/downloads/postgres-postgresql-downloads`
   - Scroll to **PostgreSQL 19.0** row → click **Windows x86-64** download (`postgresql-19.0-2-windows-x64.exe`).
2. **Shot 2 — Run Setup Wizard (`~60s`)**
   - Double-click the downloaded `.exe` → click **Next** through:
     - Installation Directory: keep `C:\Program Files\PostgreSQL\19`
     - Select Components: keep **PostgreSQL Server**, **pgAdmin 4**, **Command Line Tools** checked
     - Data Directory: keep `C:\Program Files\PostgreSQL\19\data`
     - Password: type a clean demo password (e.g., `admin123`) twice
     - Port: keep `5432`
     - Locale: keep `[Default locale]`
     - Ready to Install → let progress bar finish (no need to rush—I'll speed-ramp this `8x`)
     - Finish screen: **uncheck** *Launch Stack Builder* → click **Finish**.
3. **Shot 3 — Configure Windows 11 `PATH` (`~35s`)**
   - Press `Win`, type `Environment Variables`, open **Edit the system environment variables** → click **Environment Variables...**
   - Under **System variables**, select `Path` → click **Edit** → **New** → paste:
     `C:\Program Files\PostgreSQL\19\bin`
   - Click **OK → OK → OK**.
4. **Shot 4 — Verify in Fresh PowerShell + pgAdmin 4 (`~50s`)**
   - Open a **brand-new** PowerShell window (so PATH is loaded!) and run:
     ```powershell
     psql --version
     psql -U postgres
     ```
   - Enter your password (`admin123`), then inside `postgres=#` run:
     ```sql
     \l
     CREATE DATABASE demo_db;
     \l
     \q
     ```
   - Open **pgAdmin 4** from Start Menu → expand **Servers → PostgreSQL 19 → Databases** → show `demo_db` live!

---

## 2. Draft 7-Beat High-Retention Script (Auto-Synced to Your Footage)

> **Note:** Once you drop your raw video into `02_footage/screen_recordings/`, I will tighten each line to match your exact second-by-second clicks and render the Kokoro TTS voiceover + micro-SFX + HyperFrames motion overlays.

- **Beat 1 · Proof-First Visual Hook (`0:00–0:06`):**
  *"Here's PostgreSQL 19 running cleanly on Windows 11—and in the next 4 minutes, you'll install it, wire up your PATH properly, and verify pgAdmin 4 with zero errors."*
- **Beat 2 · Micro-Roadmap Intro (`0:06–0:13`):**
  *"We'll grab the official EDB installer, run setup, add the bin folder to Windows PATH, and verify everything live in PowerShell and pgAdmin."*
- **Beat 3 · Guided Action Loop (`0:13` → `~3:15`):**
  - `01 / 05 · Download PostgreSQL 19` — EDB official Windows x86-64 build (`19.0`)
  - `02 / 05 · Run Setup Wizard` — `1.5x` punch-ins on Components, Password, Port `5432`, uncheck Stack Builder; `8x` speed ramp on progress bar
  - `03 / 05 · Add PostgreSQL 19 to PATH` — `1.7x` zoom on System `Path` + Glass Obsidian card showing `C:\Program Files\PostgreSQL\19\bin`
- **Beat 4 · "Gotcha / Error Trap" Retention Save (`~3:15–3:28`):**
  *(Amber Warning Card `#F59E0B`)* *"Quick catch—if PowerShell says `'psql' is not recognized`, don't reinstall! Just close and reopen PowerShell so Windows reloads your updated PATH."*
- **Beat 5 · End-to-End Verified Payoff (`~3:28–3:55`):**
  - `04 / 05 · Verify in PowerShell` (`psql --version`, `CREATE DATABASE demo_db;`) → **Emerald Verified Card (`✓`)**
  - `05 / 05 · Check pgAdmin 4` → live PostgreSQL 19 server + `demo_db`
- **Beat 6 · Pinned-Comment Value (`~3:55–4:00`):**
  *"The official download link, exact PATH string, and verification commands are copy-paste ready in the pinned comment below."*
- **Beat 7 · Loop-Bridge CTA (`Final 12s`):**
  *"Now that PostgreSQL 19 is live on Windows 11, click this video right here to connect it to Python & Django in under 5 minutes."*

---

## 3. Ready-to-Paste Pinned Comment & YouTube Chapters

```text
🔗 Official PostgreSQL 19 Windows Installer (EDB):
https://www.enterprisedb.com/downloads/postgres-postgresql-downloads

📁 Windows PATH Entry (PostgreSQL 19):
C:\Program Files\PostgreSQL\19\bin

💻 PowerShell Verification Commands:
psql --version
psql -U postgres
CREATE DATABASE demo_db;
\l
```

---

## 4. Production Checklist
- [ ] Raw silent OBS capture(s) dropped in `02_footage/screen_recordings/`
- [ ] Keyframe timestamps extracted & 7-Beat script locked
- [ ] Kokoro AI voiceover generated (`-14 LUFS`) + micro-SFX (`-18 dB`) + ambient bed (`-32 dB`)
- [ ] HyperFrames composition checked (`lint` + `check --json` + `snapshot` inspected)
- [ ] 1280×720 Thumbnail exported to `04_graphics/thumbnails/`
- [ ] 16:9 Master exported (`1080p60`) to `05_exports/16x9_youtube/`
- [ ] Optional 9:16 Short exported to `05_exports/9x16_shorts/`
