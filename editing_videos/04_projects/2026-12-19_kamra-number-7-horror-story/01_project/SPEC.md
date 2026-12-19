# SPEC.md — कमरा नंबर 7 (Scary Pumpkin 2D Animated Horror Grammar)

GOAL:    Deliver a 13-minute 2D graphic-novel animated Hindi horror film inspired by Scary Pumpkin — bold ink-outlined animated characters, articulated props, multi-plane parallax, and atmospheric particle FX — never mere still-image zoom.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps (2.39:1 Cinemascope active window: 1920 x 824 between 128 px top/bottom matte bars)
TIME:    796.0 s x 30 fps = 23,880 frames (clocked strictly to the 5 normalized -16 LUFS Gemini 3.8 Flash TTS Hindi tracks)
LOOK:    Reference grammar: Scary Pumpkin ("Kalliyankattu Neeli") —
         - Deep 2.39:1 Cinemascope black matte bars (128 px top, 128 px bottom).
         - Aged 35mm film overlay: deterministic flickering vertical white/sepia scratch lines, fleeting dust hairs/specks, subtle frame-gate weave and edge vignette via Canvas2D (`hf-seek`).
         - 2D graphic-novel character & prop animation: thick #0C0A09 ink outlines (3–5 px), muted cel-shaded earth/ochre/slate skin & clothing fills (#B88363 skin, #3A4248 jacket, #C9B99B kurta/sweater, #1B1C20 shadow), parchment-grunge multiply texture.
         - Depth separation: softly darkened/blurred painted horror backgrounds behind sharp ink-outlined animated 2D foreground characters and props.
         - Accent: #B81D24 dried-blood crimson strictly on Room 7 markings, 02:17 clock, diary blood-ink, and terror beats.
         - Subtitles: Noto Sans Devanagari (600, 34 px, #F0EAE0) anchored cleanly inside the bottom 128 px Cinemascope matte bar so zero UI box ever covers the animated artwork.
OBJECTS: Rigged 2D SVG characters & articulated props animated part-by-part via GSAP:
         (1) Rohan rig (head, blinking eyes, darting pupils, talking mouth, breathing torso, DSLR camera strap, moving arms/hand holding receiver);
         (2) Old Receptionist rig (gaunt lined face, blinking sunken eyes, talking mouth, trembling arm/hand sliding guest ledger and spilling steaming tea cup);
         (3) Doppelganger Rohan rig (tilting head, widening uncanny smile, beckoning arm, eyes shifting from normal to pitch-black void with crackling fire-ember veins);
         (4) Animated world props: vibrating ringing rotary phone with handset bounce, shuddering bolted door with creeping blue fog, weathered Uttarakhand wooden hotel signboard swinging in wind, appearing corridor footprints step-by-step, creaking Room 7 door opening into mist, roaring 2D fire/ember flashback, page-flipping soot-stained diary writing crimson Hindi ink, DSLR LCD playback frame.
MOTION:  Character life: staggered part-by-part motion (breath 3.6 s cycle, natural blinks every 2.8–4.5 s, mouth lip-sync cycles during dialogue, head anticipation before turns).
         Shot rhythm: cut between wide establishing, over-the-shoulder two-shots, extreme prop close-ups, and character reaction close-ups every 6–15 s.
         Particles: deterministic Canvas2D slanted monsoon rain, blowing mist clouds, rising fire sparks, lightning forks, and 35mm film scratches drawn purely as a function of time t.
BANNED:  Static still-image Ken Burns zoom without foreground animation; empty black voids; floating neon orbs; bulky subtitle boxes covering artwork; missing Devanagari glyphs.
