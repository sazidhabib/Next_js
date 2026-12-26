# VS Code on Windows — Voiceover Script (Gemini 3.8 Flash TTS) & Edit Sync Map

- **Source Footage:** `02_footage/screen_recordings/vs code installtion.mp4` (`1920×1080 @ 60fps`, `5:50.8` raw, silent audio track)
- **Target Edited Runtime:** `~2:25 – 2:45` (tightly trimmed pauses + `6x` speed ramps on download & install progress bars)
- **Target Audio Placement:** Drop your generated Gemini 3.8 Flash TTS `.wav` or `.mp3` file into `03_audio/voiceover/`

---

## 1. Gemini 3.8 Flash TTS Setup (Use These Exact Settings)

- **Model:** `gemini-3.8-flash-tts`
- **Recommended Voice:** `Puck` (upbeat, crisp tech creator) or `Charon` / `Fenrir` (calm, authoritative dev instructor) — pick your favorite for `@sazidhabib`.
- **Style Instructions (`speech_metadata.style` / AI Studio Style Box):**
  > `Clear, warm, confident tech tutorial narrator. Conversational and beginner-friendly, yet crisp and well-paced like a modern developer guide. Speak at a natural steady pace around 150 words per minute with clear enunciation on technical terms.`
- **Important Gemini 3.8 TTS Rule:** Paste **ONLY** the text inside the code block in **Section 2** below. Gemini 3.8 Flash TTS reads input text verbatim — it uses `<short pause>` tags for clean breath/beat pauses without speaking them aloud.

---

## 2. Copy-Paste Script for Gemini 3.8 Flash TTS (Clean Verbatim Speech)

```text
Want Visual Studio Code installed cleanly on Windows, with right-click folder access and terminal commands working on the very first try? <short pause> In the next two and a half minutes, I'll walk you through the exact setup, step by step, whether this is your very first code editor or you're setting up a fresh dev machine.

<short pause>

We'll cover four quick steps: downloading the official installer, picking the exact checkboxes that save hours later, handling the new Copilot CLI screen, and testing everything with a real project folder. <short pause> Let's jump right in.

<short pause>

Step one: download the official installer. Open your browser and search for VS Code download. Click the first official link from code.visualstudio.com. <short pause> On the download page, click Download for Windows to grab the 64-bit User Installer. The User Installer is the best choice for almost everyone because it updates automatically without asking for administrator permissions every time. <short pause> Wait a moment for the download to finish, then click the installer file to launch setup.

<short pause>

Step two: run the setup wizard. First, select I accept the agreement, and click Next. <short pause> Leave the default install folder as it is — it needs around four hundred megabytes of free space — and click Next. Leave the Start Menu folder at its default too, and click Next again.

<short pause>

Now pause right here on Select Additional Tasks, because these five checkboxes make a huge difference. <short pause> Check Create a desktop icon if you want quick access on your screen. Next, check both Open with Code options — one for files, and one for folders. This lets you right-click any project folder in Windows and open it straight inside VS Code. <short pause> Keep Register Code as an editor checked, and most importantly, make sure Add to PATH stays checked so you can launch VS Code directly from PowerShell or Command Prompt. Once all five are checked, click Next.

<short pause>

Step three: the GitHub Copilot CLI screen. Recent versions of VS Code ask if you want to download an extra two hundred forty-seven megabytes for the standalone Copilot command-line tool. <short pause> To keep this installation fast and lightweight, select Don't add the copilot command — you can still use Copilot inside VS Code anytime later. Click Next, review your settings, and hit Install.

<short pause>

Give Windows a few seconds to extract the files and finish setting things up. <short pause> Once setup completes, make sure Launch Visual Studio Code is checked, and click Finish.

<short pause>

And just like that, VS Code launches cleanly. <short pause> Quick pro tip before we test: because we enabled Add to PATH, if you ever type code dot in PowerShell and see command not recognized, don't panic — simply close and reopen your terminal so Windows loads your updated PATH.

<short pause>

Step four: let's verify everything works in a real workflow. Right-click your desktop, create a new folder, then right-click that folder, open App extensions, and click Open with Code. <short pause> VS Code opens right inside your folder automatically. Now click the New File icon in the sidebar, name it index.html, and press Enter. <short pause> Open that same folder in Windows File Explorer, and there is your index.html file, ready for your first line of code.

<short pause>

If this clean setup saved you time, hit that like button and subscribe for more zero-fluff dev tutorials and Windows fixes. <short pause> Now that VS Code is installed and verified, click the video on your screen next to set up your essential extensions and start coding right away.
```

*(Word count: ~555 words → ~3:30 at 155 WPM, or ~3:15 at a crisp 165 WPM — tight, super clear, zero dead air!)*

---

## 3. Forensic Video Analysis & HyperFrames Edit Sync Map

This maps every spoken beat to the exact raw timestamps in `vs code installtion.mp4`, including dead-time trims, `6x` speed ramps, and Modern Dev Docs brand overlays we will apply once you drop the audio file in `03_audio/voiceover/`.

| Beat / Section | Raw Footage Timestamps | Raw Issues Detected (Will Fix in Edit) | HyperFrames Edit & Brand Overlays |
| :--- | :--- | :--- | :--- |
| **1. Hook (Proof-First)** | Flash preview of `05:26–05:30` (`index.html` in VS Code) + `05:08–05:10` (`Open with Code`) | Raw `00:00–00:05` sits on blank desktop → **cut blank desktop!** | Obsidian `#09090B` + Cobalt glow intro card morphing into proof preview + Emerald `VS Code Ready ✓` badge. |
| **2. Intro (Roadmap)** | Fast visual tease / transition into `00:06` Chrome opening | — | Animated **Step Progress Pill** (`01 Download → 02 Setup → 03 Copilot → 04 Verify`), then docks to top-left safe margin. |
| **3. Step 01: Download** | `00:06–00:13`, `00:24–00:46`, `00:46–01:08` (speed ramp), `01:09–01:15` | `00:14–00:23` (10s static hover on Google results) → **trim to 1.5s**. `00:46–01:08` (22s download bar) → **`6x` speed ramp (~3.5s)**. | Step Pill `01/04` • Cobalt focus ring on `code.visualstudio.com` & **Download for Windows** button • `1.5x` zoom on `VSCodeUserSetup-x64-1.111.1.exe`. |
| **4. Step 02: Wizard & 5 Checkboxes** | `01:18–01:27`, `01:28–01:41`, `01:42–01:53`, `01:54–02:11` | Trim short idle cursor waits (`01:30–01:38`, `01:44–01:50`) so pacing stays crisp. | Step Pill `02/04` • **`1.65x` zoom punch-in** on **Select Additional Tasks** (`01:54–02:10`) • Cobalt highlight box around **Open with Code** & **Add to PATH**. |
| **5. Step 03: Copilot CLI & Install** | `02:12–02:16`, `02:28–02:37`, `02:38–03:13` (speed ramp), `03:14–03:18`, `03:43–03:45` | `02:16–02:28` (12s hover reading) → **trim**. `02:38–03:13` (35s extract bar) → **`7x` speed ramp (~5s)**. `03:18–03:43` (25s pause on Finish) → **trim to 2s**. | Step Pill `03/04` • `1.55x` zoom on **"Don't add the copilot command"** • Clean glass progress speed badge (`7x`). |
| **6. First Launch + Gotcha Save** | `03:50–03:54`, `04:00–04:10` (clean VS Code Welcome view) | **`03:56–03:59` laptop "On Battery / Plugged In" popup → CUT CLEANLY!** `04:10–04:45` long idle resize → **trim**. | Slide in **Amber Gotcha Warning Card (`#F59E0B`)**: *"Terminal says `code` not recognized? Reopen PowerShell to reload PATH."* + mono `code .` card. |
| **7. Step 04: Verify Real Workflow** | `04:54–05:00`, `05:05–05:18`, `05:26–05:44` | **`05:22–05:25` tiny `Index>` invalid filename popup → CUT CLEANLY!** | Step Pill `04/04` • `1.6x` zoom on **App extensions → Open with Code** • `1.5x` zoom on `index.html` creation & File Explorer proof • **Emerald Verified Card (`#10B981`)**. |
| **8. Loop-Bridge CTA & End Card** | Blur-swap from `05:44` VS Code into branded Obsidian End Card | — | Branded `#09090B` end screen with Cobalt **Next Video** frame + `@sazidhabib` watermark + pinned-comment reminder toast. |

---

## 4. Next Step for You
1. Copy the clean text block in **Section 2** into **Google AI Studio** (`gemini-3.8-flash-tts`) with the Style Instructions from **Section 1**.
2. Save the generated `.wav` or `.mp3` file into:
   `04_projects/2026-12-23_install-vs-code-windows/03_audio/voiceover/`
3. Tell me **"Audio is ready, edit the video"** — I will transcribe the exact word timestamps of your voiceover, cut/speed-ramp `vs code installtion.mp4` to match every beat to the frame, add micro-SFX + ambient bed mixed to `-14 LUFS`, build all Modern Dev Docs HyperFrames overlays/zooms, visually inspect snapshots, and deliver the finished video!
