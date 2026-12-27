# SPEC — आखिरी बस का आखिरी मुसाफिर (16:9 YouTube Horror Film)

- **Format:** `1920×1080`, `30 fps`, duration `1007.0s` (`16:47`)
- **Aesthetic:** 2D Hand-Drawn Dark Horror Graphic Novel (*Scary Pumpkin* Indian Horror Comic look)
- **Color Tokens:**
  - Ground: `#07090c`
  - Parchment Ink: `#f2ece2`
  - Muted Stone: `#b8afa2`
  - Blood Crimson Accent: `#b81d24` / `#cf232b`
  - Bus Bulb Amber: `#ffd585`
  - Storm Lightning Blue: `#cde4ff`
- **Typography:** `Noto Serif Devanagari` (800 display titles, newspaper headline, burnt tickets) & `Noto Sans Devanagari` (600 synced subtitles, chapter eyebrows, CTAs)
- **Cinema Frame:** 128px top & bottom black letterbox bars + 35mm deterministic celluloid scratches, dust, and vignette (`compositions/cinema-grade.html`); Hindi subtitles sit cleanly in the lower letterbox bar (`bottom: 24px`, `35px` crisp legible type) so they NEVER obscure the 2D artwork!

## Master Timeline & YouTube Chapters

| Act Composition | Global Start | Duration | Voiceover Track | Story Beat / YouTube Chapter |
|---|---|---|---|---|
| `act1-hook` | `0.0s` | `90.0s` | `01_hook_intro.wav` (`89.20s`) | `00:00` रात के 12 बजे का शीशा (Hook & Intro) |
| `act2-part1` | `90.0s` | `156.0s` | `02_part1_last_bus.wav` (`155.15s`) | `01:30` अध्याय १: देवगढ़ की आखिरी बस |
| `act3-incidents` | `246.0s` | `183.5s` | `03_part2_3_disappearances.wav` (`182.51s`) | `04:06` अध्याय २ & ३: जंगल में गायब अम्मा और 11:30 का ब्लैकआउट |
| `act4-truth` | `429.5s` | `307.0s` | `04_part4_5_15year_truth.wav` (`306.07s`) | `07:10` अध्याय ४ & ५: 15 साल पुराना अखबार और औरत की असली पहचान |
| `act5-climax` | `736.5s` | `270.5s` | `05_part6_twist_outro.wav` (`267.52s`) | `12:17` अध्याय ६ & अंतिम मोड़: आखिरी सफर और अमित की बस |

## Audio Mix Architecture
- **Track 4:** Cleaned Gemini 3.8 Flash TTS Hindi voiceovers (`volume="1.0"`, with the 3 accidental spoken pause artifacts surgically muted to clean dramatic silence)
- **Track 5 & 6:** Purposeful horror SFX hits (`impact-bass-1/2`, `glitch-1/2/3`, `riser`, `whoosh-cinematic`, `whoosh-short`) at `0.30–0.58` volume synced to jumpscares, chapter transitions, mirror reveals, lightning blackouts, crash climax, and burnt ticket reveals
- **Track 7:** Custom synthesized stereo Uttarakhand mountain storm rain + dark horror D1/A1 tritone ambient sub-drone (`assets/audio/bgm/horror_storm_drone.mp3`, `volume="0.16"`, smooth 2s fade-in and 4s fade-out)
