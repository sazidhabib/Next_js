# 2D Character Puppet Layers (Krita -> HyperFrames + Rhubarb Lip Sync)

Export transparent `1024 × 1024` PNG layers from **Krita** (`Tools -> Scripts -> Export Layers`, Trim = OFF) into each character's folder:

- `rohan/`
- `oldman/`
- `doppelganger/`

### Expected Filenames per Character
- `torso.png`
- `head.png`
- `eyes_open.png`
- `eyes_closed.png`
- `mouth_X.png` *(idle closed)*
- `mouth_A.png`, `mouth_B.png`, `mouth_C.png`, `mouth_D.png`, `mouth_E.png`, `mouth_F.png` *(optional: `mouth_G.png`, `mouth_H.png`)*
- `arm_front.png` *(optional: holding phone / teacup / DSLR)*

All 5 Hindi Rhubarb lip-sync timing files (`4,605` total phonetic mouth cues) are already generated in `../lipsync/` and ready to drive these layers via `../js/rhubarb-puppet.js`!
