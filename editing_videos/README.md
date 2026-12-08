# Video Editing Studio & Brand System

Structured for a **Hybrid DaVinci Resolve + HTML/CSS Brand Generator** workflow targeting 16:9 YouTube software tutorials (`1920×1080 @ 60fps`) and 9:16 Shorts (`1080×1920 @ 60fps`).

---

## Folder Map

| Folder | Purpose |
| :--- | :--- |
| `00_references/` | Reference videos & competitor benchmarks |
| `01_brand/` | Single-source-of-truth `tokens.json`, `DESIGN_SYSTEM.md`, interactive `style-guide.html`, SVG logos & font guide |
| `02_shared_assets/` | Persistent audio beds, micro-SFX, tool icons, LUTs, and Power Bin overlays |
| `03_templates/` | DaVinci Resolve setup guide, 4 standalone HTML overlay/thumbnail generators, and `episode_template/` |
| `04_projects/` | Dated individual video episode folders (`YYYY-MM-DD_slug`) |
| `scripts/` | `sync-tokens.ps1` (updates brand everywhere) and `new-episode.ps1` (scaffolds a new video) |
| `.agents/skills/sazid-hyperframes-tutorial/` | Custom Antigravity skill for **Sazid Habib** HyperFrames motion, 7-Beat YouTube retention structure, and reference audit |

---

## Quick Start

1. **Preview Your Interactive Brand System:**
   Open `01_brand/style-guide.html` in your browser.
2. **Set Your Real Channel Name (Anytime in 10 Seconds):**
   Edit `"name"` and `"handle"` inside `01_brand/tokens.json`, then run:
   ```powershell
   .\scripts\sync-tokens.ps1
   ```
3. **Install Brand Fonts for DaVinci Resolve:**
   Follow `01_brand/fonts/README.md` to install **Geist Sans** and **JetBrains Mono** for all users.
4. **Start Your First Video Project:**
   ```powershell
   .\scripts\new-episode.ps1 -Title "Install PostgreSQL 17 on Windows 11"
   ```
5. **Generate Overlays & Thumbnails (1-Click PNG Export):**
   - Step Progress Bar: `03_templates/overlays/step-progress.html`
   - Terminal & Path Cards: `03_templates/overlays/terminal-card.html`
   - Keycaps & Cobalt Focus Boxes: `03_templates/overlays/ui-callouts.html`
   - 1280×720 Thumbnail Studio: `03_templates/overlays/thumbnail-studio.html`
