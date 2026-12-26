/**
 * comic-lipsync.js — Deterministic 2D Comic-Ink Rhubarb Lip-Sync Mouth Overlay
 *
 * Mounts a style-matched 2D graphic-novel bold-ink mouth SVG directly over a Rigby2D
 * character video inside the same transformed `.char-actor` wrapper, driven synchronously
 * by `window.__LIPSYNC_CUES` (compiled from Rhubarb `--recognizer phonetic` JSONs).
 *
 * When the cue is "X" (silence / narrator speaking), the overlay hides cleanly (opacity 0)
 * so the character's original hand-drawn closed mouth stays untouched.
 */
(function () {
  const PROFILES = {
    rohan: {
      cxPct: 54.5,
      cyPct: 23.2,
      wPct: 12.2,
      hPct: 5.4,
      skin: "#b38262",
      skinShadow: "#96694c",
      lip: "#855240",
      cavity: "#2c1111",
      tongue: "#7a3b38",
      teeth: "#e3d9c8",
      ink: "#15100d",
      sinister: false,
    },
    oldman: {
      cxPct: 55.6,
      cyPct: 24.0,
      wPct: 12.8,
      hPct: 5.8,
      skin: "#bca083",
      skinShadow: "#9a7e63",
      lip: "#8f6f58",
      cavity: "#261010",
      tongue: "#6e3836",
      teeth: "#d8ceb9",
      ink: "#16110e",
      sinister: false,
    },
    doppelganger: {
      cxPct: 55.5,
      cyPct: 25.3,
      wPct: 14.5,
      hPct: 6.4,
      skin: "#a69586",
      skinShadow: "#807063",
      lip: "#6b544c",
      cavity: "#0a0405",
      tongue: "#4d1a1c",
      teeth: "#cfc6b8",
      ink: "#100b0a",
      sinister: true,
    },
  };

  function buildMouthMarkup(idPrefix, p) {
    const gradId = `${idPrefix}-skin-grad`;
    const sin = p.sinister;
    const upperCurve = sin ? "M18,22 Q50,30 82,20" : "M24,25 Q50,21 76,25";

    return `
      <svg class="hf-mouth-svg" viewBox="0 0 100 50" style="position:absolute;left:${(p.cxPct - p.wPct / 2).toFixed(2)}%;top:${(p.cyPct - p.hPct / 2).toFixed(2)}%;width:${p.wPct.toFixed(2)}%;height:${p.hPct.toFixed(2)}%;overflow:visible;pointer-events:none;z-index:3;" data-layout-ignore>
        <defs>
          <radialGradient id="${gradId}" cx="50%" cy="48%" r="50%">
            <stop offset="0%" stop-color="${p.skin}" stop-opacity="0.98" />
            <stop offset="68%" stop-color="${p.skinShadow}" stop-opacity="0.94" />
            <stop offset="100%" stop-color="${p.skinShadow}" stop-opacity="0" />
          </radialGradient>
        </defs>
        <g id="${idPrefix}-wrap" opacity="0">
          <!-- Soft skin-matched patch concealing the static closed mouth while speaking -->
          <ellipse cx="50" cy="25" rx="42" ry="20" fill="url(#${gradId})" />

          <!-- Shape A: Pressed bilabial (P/B/M) -->
          <g id="${idPrefix}-A" opacity="0">
            <path d="${upperCurve}" fill="none" stroke="${p.ink}" stroke-width="3.2" stroke-linecap="round" />
            <path d="M35,31 Q50,33 65,31" fill="none" stroke="${p.ink}" stroke-width="1.8" opacity="0.55" stroke-linecap="round" />
          </g>

          <!-- Shape B: Slightly parted teeth (K/S/T/N) -->
          <g id="${idPrefix}-B" opacity="0">
            <path d="${sin ? "M17,20 Q50,29 83,19 Q50,39 17,20 Z" : "M23,23 Q50,19 77,23 Q50,34 23,23 Z"}" fill="${p.cavity}" stroke="${p.ink}" stroke-width="2.6" stroke-linejoin="round" />
            <path d="${sin ? "M24,22 Q50,28 76,21 L72,26 Q50,30 28,26 Z" : "M28,23 Q50,21 72,23 L70,27 Q50,27 30,27 Z"}" fill="${p.teeth}" />
          </g>

          <!-- Shape C: Mid-open vowel (E/AE) -->
          <g id="${idPrefix}-C" opacity="0">
            <path d="${sin ? "M16,19 Q50,27 84,18 Q76,41 50,42 Q24,41 16,19 Z" : "M23,22 Q50,17 77,22 Q72,38 50,39 Q28,38 23,22 Z"}" fill="${p.cavity}" stroke="${p.ink}" stroke-width="2.8" stroke-linejoin="round" />
            <path d="${sin ? "M23,21 Q50,26 77,20 L74,26 Q50,29 26,26 Z" : "M29,21 Q50,19 71,21 L69,26 Q50,26 31,26 Z"}" fill="${p.teeth}" />
            <path d="M34,35 Q50,31 66,35 Q50,39 34,35 Z" fill="${p.tongue}" />
          </g>

          <!-- Shape D: Wide open vowel (AA/HAA) -->
          <g id="${idPrefix}-D" opacity="0">
            <path d="${sin ? "M15,18 Q50,25 85,17 Q78,45 50,47 Q22,45 15,18 Z" : "M22,20 Q50,15 78,20 Q74,43 50,44 Q26,43 22,20 Z"}" fill="${p.cavity}" stroke="${p.ink}" stroke-width="3.0" stroke-linejoin="round" />
            <path d="${sin ? "M22,19 Q50,24 78,19 L74,26 Q50,28 26,26 Z" : "M28,20 Q50,17 72,20 L69,26 Q50,25 31,26 Z"}" fill="${p.teeth}" />
            <path d="M32,37 Q50,31 68,37 Q50,43 32,37 Z" fill="${p.tongue}" />
          </g>

          <!-- Shape E: Rounded mid vowel (O/OH) -->
          <g id="${idPrefix}-E" opacity="0">
            <ellipse cx="50" cy="28" rx="18" ry="11" fill="${p.cavity}" stroke="${p.ink}" stroke-width="2.8" />
            <path d="M36,22 Q50,20 64,22 L62,25 Q50,25 38,25 Z" fill="${p.teeth}" />
            <path d="M38,34 Q50,30 62,34 Q50,38 38,34 Z" fill="${p.tongue}" />
          </g>

          <!-- Shape F: Tight pursed vowel (U/OO/W) -->
          <g id="${idPrefix}-F" opacity="0">
            <ellipse cx="50" cy="27" rx="11.5" ry="9" fill="${p.cavity}" stroke="${p.ink}" stroke-width="2.8" />
            <path d="M37,27 Q50,39 63,27" fill="none" stroke="${p.lip}" stroke-width="1.6" opacity="0.6" />
          </g>

          <!-- Shape G: Labiodental (F/V) -->
          <g id="${idPrefix}-G" opacity="0">
            <path d="M24,23 Q50,19 76,23 Q50,33 24,23 Z" fill="${p.cavity}" stroke="${p.ink}" stroke-width="2.6" />
            <path d="M29,22 Q50,20 71,22 L69,28 Q50,29 31,28 Z" fill="${p.teeth}" />
            <path d="M28,29 Q50,31 72,29" fill="none" stroke="${p.ink}" stroke-width="2.2" stroke-linecap="round" />
          </g>

          <!-- Shape H: Liquid (L) -->
          <g id="${idPrefix}-H" opacity="0">
            <path d="M24,21 Q50,17 76,21 Q71,38 50,39 Q29,38 24,21 Z" fill="${p.cavity}" stroke="${p.ink}" stroke-width="2.8" />
            <path d="M30,21 Q50,19 70,21 L68,26 Q50,26 32,26 Z" fill="${p.teeth}" />
            <path d="M36,34 Q50,25 64,34 Q50,38 36,34 Z" fill="${p.tongue}" />
          </g>
        </g>
      </svg>
    `;
  }

  window.attachComicLipSync = function attachComicLipSync(tl, opts) {
    const { actorSelector, character, cueKey } = opts;
    const actor = document.querySelector(actorSelector);
    const profile = PROFILES[character];
    const cues = (window.__LIPSYNC_CUES && window.__LIPSYNC_CUES[cueKey]) || [];
    if (!actor || !profile || !cues.length) return;

    const idPrefix = `${actor.id || cueKey}-mouth`;
    actor.insertAdjacentHTML("beforeend", buildMouthMarkup(idPrefix, profile));

    const wrap = document.getElementById(`${idPrefix}-wrap`);
    const shapes = ["A", "B", "C", "D", "E", "F", "G", "H"];
    const els = {};
    for (const s of shapes) {
      els[s] = document.getElementById(`${idPrefix}-${s}`);
    }

    tl.set(wrap, { opacity: 0 }, 0);
    for (const s of shapes) tl.set(els[s], { opacity: 0 }, 0);

    for (const [t, val] of cues) {
      if (val === "X") {
        tl.set(wrap, { opacity: 0 }, t);
        for (const s of shapes) tl.set(els[s], { opacity: 0 }, t);
      } else {
        tl.set(wrap, { opacity: 1 }, t);
        for (const s of shapes) {
          tl.set(els[s], { opacity: s === val ? 1 : 0 }, t);
        }
      }
    }
  };
})();
