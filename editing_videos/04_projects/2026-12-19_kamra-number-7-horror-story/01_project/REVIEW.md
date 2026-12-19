# REVIEW.md — कमरा नंबर 7 (Scary Pumpkin 2.39:1 Animated Horror Upgrade)

## Reference Grammar Applied (`Scary Pumpkin — Kalliyankattu Neeli`)
- **2.39:1 Deep Cinemascope Matte Bars (128 px top & bottom):** Subtitles sit cleanly inside the bottom black bar (`Noto Sans Devanagari`, 35 px, `#F2ECE2`) so zero dark UI box ever covers the animated artwork.
- **15 fps 35mm Aged Celluloid Scratch & Dust Overlay (`compositions/cinema-grade.html`):** Deterministic Canvas2D vertical film scratches, fleeting curved dust hairs, specks, and gate-flicker wash matching Scary Pumpkin's signature reel look.
- **2.5D Living World Animations (Beyond Still Zoom):**
  - **Act 1:** Vibrating 2:17 AM ringing rotary phone with radiating sound ripples, window rain & lightning flashes, swaying storm branch shadows on Rohan, 3 heavy door-knock burst rings with creeping cold blue fog & pacing shadow beneath the crack, swinging overhead corridor bulb light cone with illuminated dust motes, and Room 7's door crack widening on its own.
  - **Act 2:** Multi-plane parallax swaying dark pine silhouettes over the misty Himalayan road with rolling volumetric fog and slanted monsoon rain; swinging weathered wooden Hindi signboard (`माउंटेन व्यू होटल — कमरा नंबर 7 बंद है`) with sputtering bulb & forked sky lightning; dynamic multi-cut reception editing (wide → stern eyes → red-pulsing sepia wall photo → warning close-up) with dancing lamp dust.
  - **Act 3:** Flickering DSLR LCD light in Room 4; dark bare footprints materializing step-by-step down the real hallway runner carpet synced to `"ठक... ठक... ठक..."`; Room 7 door crack widening with billowing cold mist and a brief glint of pale eyes; rising hot tea steam and shock cut-in onto the spilling teacup and terrified receptionist's eyes.
  - **Act 4:** Escalating 2:17 AM nightmare call with crimson receiver sound-ripples & blinking red clock reflection; 3 door-knock shudders & flickering hallway strobe over backward-bent toes; roaring Canvas2D fire flames, dark smoke plumes, 75 rising embers, and dead-phone electric sparks over the 15-year-old flashback; physical turning diary page flip revealing self-writing crimson ink `"कमरा नंबर 7 — रोहन।"` blended onto real yellowed paper.
  - **Act 5:** Power outage blackout with forked blue-white Canvas2D lightning bolts, vintage PA intercom waveform, emerging beckoning horror shadow silhouette from Room 7, close-up ember-burned doppelganger with 65 rising glowing sparks & emergency red strobe, pitch-black eyes-closed whisper hold, cold misty morning fog, DSLR rear-LCD autofocus zoom twist revealing the dead receptionist portrait, and clean Cinemascope YouTube end card.

## Review Pass Catch & Fix
- First 2D-character attempt layered geometric SVG cartoon faces over photorealistic frames; snapshot inspection caught the style clash immediately as a P0 defect. Replaced every geometric SVG cartoon overlay with unified 2.5D cinematic depth parallax, organic shadows, dynamic editorial cutting, and real Canvas2D atmospheric physics (rain, fog, lightning, fire, embers, footprints, swinging light cones, turning pages, film scratches).

## Note on Full Frame-by-Frame 2D Cartoon Character Lip-Sync
- Full hand-drawn 2D cartoon character acting (illustrated cel-shaded character frames lip-syncing every line, as in Scary Pumpkin's custom studio pipeline) requires either dedicated custom 2D illustrated character sheets or AI image-to-video generation (e.g., Kling / Runway / Veo / LTX). Our image-generation model hit its ~5-hour capacity cap after generating the 14 high-craft plates; once reset (or if the user brings custom character clips/videos), any shot can be swapped directly into the 5 acts in seconds.

## Rigby2D 2D Skeletal Character Upgrade (`tools/rigby2d`)
- Generated matching *Scary Pumpkin* graphic-novel 2D sprites for all 3 cast members (`rohan`, `oldman`, `doppelganger`), segmented into seam-free layered PSDs (`arm_r`, `arm_l`, `torso`, `head`), and auto-rigged in Rigby2D (`10 bones`, weighted torso & arm meshes, `2 IK constraints` each, `0` warnings).
- Animated 5 skeletal acting loops via `rigby call batch_edit` and exported seamless transparent VP9 alpha WebM clips (`yuva420p`) composited into all 5 acts:
  - **Act 1 (`8.2s–18.5s`):** `assets/characters/rohan/rohan_idle_tense.webm`
  - **Act 2 (`81.0s–132.3s`):** `assets/characters/oldman/oldman_warning.webm`
  - **Act 3 (`68.0s–118.8s`):** `assets/characters/oldman/oldman_shock.webm`
  - **Act 4 (`0.0s–58.0s`):** `assets/characters/rohan/rohan_panic.webm`
  - **Act 5 (`30.0s–84.0s`):** `assets/characters/doppelganger/doppelganger_beckon.webm`

## Verification
- `hyperframes lint --json`: `ok: true`, `0` errors.
- `hyperframes preview`: Live at `http://localhost:3002/#project/01_project` (HTTP 200 verified).
- Audio: All 5 voiceover tracks normalized to `-16 LUFS / -1.5 dBTP` via FFmpeg `loudnorm` (measured, not heard).
