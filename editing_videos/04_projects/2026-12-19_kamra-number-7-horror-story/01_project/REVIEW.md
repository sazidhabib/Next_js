# Visual & Verification Review — कमरा नंबर 7 (v7: Full Sync, Lip-Sync & Post-8:15 Scene Overhaul)

## Audio & Sync Audit Fixes (v7)
- **Act 2 (`02_hotel_arrival.wav`, `120.27s`)**: Identified and cleanly trimmed an unscripted `11.10s` Gemini TTS hallucination (`41.75–52.85s` / `2:00–2:11` global) at silence, fixing all downstream Act 2–5 scene & lip-sync drift.
- **Act 4 (`04_mystery_revelation.wav`, `216.03s`)**: Identified and cleanly trimmed the duplicate *"अचानक फोन कट गया।"* repetition at `45.25–47.00s` (`6:17` global).
- **Exact Rhubarb Lip-Sync (`assets/js/lipsync-data.js`)**: Regenerated Rhubarb phonetic JSONs on trimmed Act 2 & Act 4 WAVs and wired **15 exact spoken-dialogue lip-sync windows** strictly to Rohan, Old Receptionist, and Doppelganger quotes across Acts 2–5 (mouth stays cleanly closed during narration).
- **Exact Hindi Subtitles (`compositions/captions.html`)**: Rebuilt all **134 captions** directly from FFmpeg `silencedetect` utterance boundaries + verified transcripts (`0.00s -> 723.14s`).
- *(Audio levels, peak headroom, and transcript timestamps were verified via FFmpeg `volumedetect`, `silencedetect`, and Gemini transcription — not aurally heard.)*

## 21 Cohesive 2D Comic-Ink Scenes + 10 Google Flow 2D Videos
- **5 New Post-8:15 2D Scenes Added**:
  - `comic_ghost_phone_lure.jpg` — Terrified hotel guest on rotary phone with Vikram's shadowed silhouette & fog at cracked door (`8:00–8:10`).
  - `comic_vanished_guest_room.jpg` — Abandoned empty room next morning with dangling phone & billowing curtains (`8:10–8:15`).
  - `comic_room7_padlocked.jpg` — Room 7 permanently sealed with heavy rusted iron chains & padlock (`8:15–8:21`).
  - `comic_pa_speaker_wall.jpg` — Rusted wall PA intercom speaker crackling red above dark reception (`9:08–9:21`).
  - `comic_doppel_burning_face.jpg` — Extreme close-up of Doppelganger Rohan with hollow pitch-black eyes & glowing burning ember cracks (`10:04–10:10`).
- **Back-and-Forth Character Dialogue Cuts**: Added dedicated close-up reaction cuts for Rohan (`act2_rohan2`, `act3_rohan2`, `act3_rohan3`, `act4_rohan2`) and Old Man (`act4_oldman1`) so every spoken character is on screen with active Rhubarb lip-sync.

## Final Export Verification (`04_exports/`)
- **Main Lint (`hyperframes lint --json`)**: **`ok: true`, `0` errors**.

| Export File | Resolution & FPS | Duration | Size | Streams | Measured Audio (`volumedetect`) |
|---|---|---|---|---|---|
| `kamra_number_7_16x9_youtube.mp4` | `1920×1080 @ 24 fps` | `12:07` (`727.0s`) | `489.74 MB` | `h264` + `aac` 48 kHz stereo | mean `-17.7 dB` / peak `-1.3 dB` |
| `short_01_217am_phone_call_9x16.mp4` | `1080×1920 @ 24 fps` | `34.0s` | `19.78 MB` | `h264` + `aac` 48 kHz stereo | mean `-14.1 dB` / peak `-1.0 dB` |
| `short_02_backward_feet_twist_9x16.mp4` | `1080×1920 @ 24 fps` | `37.5s` | `22.70 MB` | `h264` + `aac` 48 kHz stereo | mean `-15.1 dB` / peak `-1.2 dB` |
