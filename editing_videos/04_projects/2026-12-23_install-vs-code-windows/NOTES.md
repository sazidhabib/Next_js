# Episode: Install VS Code on Windows

- **Date:** 2026-12-23
- **Status:** Exported (`1080p` Master + `1280×720` Thumbnail Ready)
- **Screen Recording:** `02_footage/screen_recordings/vs code installtion.mp4` (`1920×1080 @ 60fps`, `5:50.8` raw)
- **Voiceover:** `03_audio/voiceover/install_vs_code_voiceover.wav` (`3:24.2`, Gemini 3.8 Flash TTS, mastered `-14 LUFS`)
- **HyperFrames Project:** `01_project/hyperframes/`
- **Final 16:9 YouTube Master:** `05_exports/16x9_youtube/install-vs-code-windows-2026_1080p.mp4` (`3:28`, `33.75 MB`)
- **YouTube Thumbnail:** `04_graphics/thumbnails/thumb-1280x720_install-vs-code-windows.png` (`1280×720`)

---

## 1. Hook & Value Promise (First 6–10 Seconds)
- Show the finished working result first: `code --version` returning cleanly in PowerShell + VS Code launching with `code .`.
- Promise: *"In the next few minutes, you'll install Visual Studio Code on Windows cleanly, enable the right-click and `code` CLI options, and verify it works from any folder."*

---

## 2. Silent Screen Recording Shot List (Capture at 1920×1080 @ 60fps)
*(No mic needed — AI voiceover, micro-SFX, zooms, and Modern Dev Docs overlays will be synced to your clicks in HyperFrames.)*

1. **`01 / 05` Download Official Installer**
   - Open browser → go to `https://code.visualstudio.com`
   - Click **Download for Windows** (User Installer, x64 / Arm64) and wait for `VSCodeUserSetup-*.exe` to finish downloading.
2. **`02 / 05` Run Setup Wizard**
   - Launch `VSCodeUserSetup-*.exe`
   - Accept the License Agreement → Next → keep default destination location (`%LOCALAPPDATA%\Programs\Microsoft VS Code`) → Next.
3. **`03 / 05` Select Additional Tasks (Key Gotcha Moment!)**
   - Pause briefly (~2s) on the **Select Additional Tasks** screen and clearly check:
     - `[x]` Add "Open with Code" action to Windows Explorer file context menu
     - `[x]` Add "Open with Code" action to Windows Explorer directory context menu
     - `[x]` Register Code as an editor for supported file types
     - `[x]` **Add to PATH (requires shell restart)**
   - Click Next → Install → wait for completion → Finish (uncheck or keep Launch VS Code).
4. **`04 / 05` Verify in a Fresh PowerShell / Terminal**
   - Open a **new** PowerShell window (`Win + X` → Terminal, or `Win + R` → `powershell`).
   - Run `code --version` so the version and commit hash print cleanly.
5. **`05 / 05` Test Opening a Project Folder**
   - Create/navigate to a quick test folder and run `code .`
   - Inside VS Code, create a simple file (e.g., `hello.txt` or `index.html`) or open the integrated terminal (`Ctrl + `` `) to show everything working end-to-end.

---

## 3. Commands, Windows Paths & Keycaps
```powershell
# Verify VS Code is on PATH
code --version

# Open current folder in VS Code
mkdir vscode-test; cd vscode-test
code .
```
- **Default User Install PATH:** `%LOCALAPPDATA%\Programs\Microsoft VS Code\bin`
- **Gotcha Trap (Amber Warning Card):** Running `code --version` in an *already-open* terminal will say `'code' is not recognized` — always open a **fresh** PowerShell/Terminal window after installation, and make sure **Add to PATH** was checked in Setup.
- **Keycaps (`ui-callouts.html`):** `Win + R`, `Ctrl + Shift + P`, ``Ctrl + ` ``

---

## 4. Production Checklist
- [ ] Windows desktop clean (Do Not Disturb / notifications off, 125% scaling, 1920×1080 @ 60fps OBS)
- [ ] Raw screen recording(s) dropped in `02_footage/screen_recordings/`
- [ ] Milestone frames probed & 7-Beat narration script written
- [ ] AI voiceover generated in `03_audio/voiceover/` + micro-SFX & ambient bed mixed to `-14 LUFS`
- [ ] HyperFrames hybrid project built in `01_project/` with zooms, speed-ramps, and brand overlays
- [ ] Thumbnail generated in `04_graphics/thumbnails/`
- [ ] 16:9 Master exported (`1080p60`, `-14 LUFS`) to `05_exports/16x9_youtube/`
