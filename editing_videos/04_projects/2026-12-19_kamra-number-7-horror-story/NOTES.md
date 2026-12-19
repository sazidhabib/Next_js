# Episode: कमरा नंबर 7 – जहाँ रात के बाद कोई ज़िंदा नहीं लौटता

- **Date:** 2026-12-19
- **Status:** Built in HyperFrames (16:9 YouTube Master Ready for Preview & Export)
- **Target Format:** 16:9 YouTube (`1920×1080 @ 30fps`, `13:16` / `796 s`)
- **Voiceover:** Gemini 3.8 Flash TTS (`03_audio/voiceover/01..05*.wav`)
- **HyperFrames Project:** `01_project/`

---

## 1. YouTube Chapters (Exact Synced Timestamps)
- `00:00` — रात के 2:17 बजे का फोन (Hook & Intro)
- `01:18` — अध्याय १: माउंटेन व्यू होटल, उत्तराखंड
- `03:30` — अध्याय २: रात के ग्यारह बजे और खुला दरवाज़ा
- `05:29` — अध्याय ३: 2:17 की आवाज़ और उल्टे पैरों का साया
- `07:22` — 15 साल पुराना राज़: विक्रम और कमरा नंबर 7 की आग
- `09:38` — अंतिम अध्याय: होटल में ब्लैकआउट और दूसरा रोहन
- `11:34` — कैमरे की आखिरी तस्वीर और खौफनाक सच

---

## 2. Audio Tracks
- `01_hook_intro.wav` (`0.00s` – `77.62s`)
- `02_hotel_arrival.wav` (`78.50s` – `209.90s`)
- `03_supernatural_incidents.wav` (`210.80s` – `328.70s`)
- `04_mystery_revelation.wav` (`329.60s` – `577.55s`)
- `05_climax_ending_cta.wav` (`578.50s` – `791.23s`)
- Layered horror SFX (`impact-bass`, `riser`, `glitch`, `whoosh`) on Tracks 5 & 6.

---

## 3. Optional Dark Horror BGM
No background music file was found locally in `02_shared_assets/audio/music/`. To add a dark horror ambient drone bed under the voiceover:
1. Drop any royalty-free dark ambient `.mp3` / `.wav` into `01_project/assets/audio/bgm/horror-bed.mp3`.
2. Add `<audio id="bgm-main" class="clip" src="assets/audio/bgm/horror-bed.mp3" data-start="0" data-duration="796" data-volume="0.14" data-fade-in="2" data-fade-out="4" data-track-index="7"></audio>` to `01_project/index.html`.
