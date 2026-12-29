/**
 * comic-lipsync.js — Pixel-Exact Graphic-Novel Speaking Portrait Panel + Rhubarb Lip-Sync
 *
 * Renders each character's native 560x680 transparent PNG inside a 1:1 560x680
 * coordinate rig (zero object-fit letterboxing error!) with pixel-exact mouth
 * coordinates verified against mouth_grid.jpg, centered cleanly inside a 300x330
 * bold-ink horror comic panel with Hindi nameplate and live crimson voice bars.
 *
 * Appearance windows (`window.__LIPSYNC_SPANS[cueKey]`) automatically pop the
 * panel in ~0.28s before each quoted character utterance and exit cleanly ~0.28s
 * after — NEVER lingering during narrator exposition!
 */
(function () {
  // All PNGs are native 560x680. (mx, my, mw, mh) are exact pixel mouth boxes;
  // (fx, fy, scale) center the character's head & upper shoulders inside the 300x282 viewport.
  const PROFILES = {
    rajesh: {
      label: "राजेश",
      bg: "radial-gradient(circle at 50% 35%, #28333a 0%, #101519 100%)",
      fx: 170,
      fy: 118,
      scale: 1.15,
      mx: 160,
      my: 143,
      mw: 38,
      mh: 21,
      skin: "#ab7f5c",
      skinShadow: "#8d6546",
      lip: "#7a4c3b",
      cavity: "#2a1010",
      tongue: "#7a3b38",
      teeth: "#e3d9c8",
      ink: "#14100d",
      sinister: false,
    },
    ghost_woman: {
      label: "वह औरत",
      bg: "radial-gradient(circle at 50% 35%, #2b181b 0%, #0d0709 100%)",
      fx: 228,
      fy: 152,
      scale: 1.04,
      mx: 226,
      my: 186,
      mw: 48,
      mh: 25,
      skin: "#b2b0a9",
      skinShadow: "#8d8a84",
      lip: "#6e6560",
      cavity: "#0c0406",
      tongue: "#4d1a1c",
      teeth: "#cfc6b8",
      ink: "#100c0b",
      sinister: true,
    },
    mohan: {
      label: "कंडक्टर मोहन",
      bg: "radial-gradient(circle at 50% 35%, #242f3a 0%, #0e1318 100%)",
      fx: 225,
      fy: 122,
      scale: 1.12,
      mx: 232,
      my: 154,
      mw: 42,
      mh: 22,
      skin: "#b2835e",
      skinShadow: "#916646",
      lip: "#81523f",
      cavity: "#2a1010",
      tongue: "#763836",
      teeth: "#dfd4c2",
      ink: "#14100d",
      sinister: false,
    },
    amma: {
      label: "बुजुर्ग अम्मा",
      bg: "radial-gradient(circle at 50% 35%, #302522 0%, #120e0d 100%)",
      fx: 192,
      fy: 148,
      scale: 1.08,
      mx: 182,
      my: 175,
      mw: 38,
      mh: 20,
      skin: "#b8906e",
      skinShadow: "#947052",
      lip: "#855b48",
      cavity: "#281010",
      tongue: "#703634",
      teeth: "#d9cebc",
      ink: "#15100d",
      sinister: false,
    },
    constable: {
      label: "पुलिसकर्मी",
      bg: "radial-gradient(circle at 50% 35%, #232d33 0%, #0d1216 100%)",
      fx: 215,
      fy: 126,
      scale: 1.10,
      mx: 207,
      my: 152,
      mw: 40,
      mh: 21,
      skin: "#aa7e5d",
      skinShadow: "#8b6345",
      lip: "#7b4e3c",
      cavity: "#2a1010",
      tongue: "#753835",
      teeth: "#dfd5c4",
      ink: "#14100d",
      sinister: false,
    },
    amit: {
      label: "अमित",
      bg: "radial-gradient(circle at 50% 35%, #253028 0%, #0e1410 100%)",
      fx: 235,
      fy: 120,
      scale: 1.14,
      mx: 224,
      my: 145,
      mw: 38,
      mh: 20,
      skin: "#b48664",
      skinShadow: "#946a4c",
      lip: "#855543",
      cavity: "#2a1010",
      tongue: "#7a3b38",
      teeth: "#e4dac9",
      ink: "#14100d",
      sinister: false,
    },
  };

  const BAR_LEVELS = {
    X: [0.16, 0.16, 0.16, 0.16, 0.16],
    A: [0.28, 0.42, 0.34, 0.38, 0.24],
    B: [0.46, 0.68, 0.56, 0.62, 0.40],
    C: [0.62, 0.88, 0.80, 0.82, 0.54],
    D: [0.78, 1.00, 0.96, 0.92, 0.72],
    E: [0.54, 0.78, 0.88, 0.74, 0.50],
    F: [0.46, 0.64, 0.74, 0.60, 0.42],
    G: [0.40, 0.60, 0.50, 0.56, 0.38],
    H: [0.52, 0.74, 0.70, 0.76, 0.48],
  };

  function buildMouthMarkup(idPrefix, p) {
    const gradId = `${idPrefix}-skin-grad`;
    const sin = p.sinister;
    const upperCurve = sin ? "M18,22 Q50,30 82,20" : "M24,25 Q50,21 76,25";
    const leftPx = (p.mx - p.mw / 2).toFixed(1);
    const topPx = (p.my - p.mh / 2).toFixed(1);

    return `
      <svg class="hf-mouth-svg" viewBox="0 0 100 50" style="position:absolute;left:${leftPx}px;top:${topPx}px;width:${p.mw}px;height:${p.mh}px;overflow:visible;pointer-events:none;z-index:4;" data-layout-ignore>
        <defs>
          <radialGradient id="${gradId}" cx="50%" cy="48%" r="50%">
            <stop offset="0%" stop-color="${p.skin}" stop-opacity="0.98" />
            <stop offset="68%" stop-color="${p.skinShadow}" stop-opacity="0.94" />
            <stop offset="100%" stop-color="${p.skinShadow}" stop-opacity="0" />
          </radialGradient>
        </defs>
        <g id="${idPrefix}-wrap" opacity="0">
          <ellipse cx="50" cy="25" rx="44" ry="21" fill="url(#${gradId})" />
          <g id="${idPrefix}-A" opacity="0">
            <path d="${upperCurve}" fill="none" stroke="${p.ink}" stroke-width="3.2" stroke-linecap="round" />
            <path d="M35,31 Q50,33 65,31" fill="none" stroke="${p.ink}" stroke-width="1.8" opacity="0.55" stroke-linecap="round" />
          </g>
          <g id="${idPrefix}-B" opacity="0">
            <path d="${sin ? "M17,20 Q50,29 83,19 Q50,39 17,20 Z" : "M23,23 Q50,19 77,23 Q50,34 23,23 Z"}" fill="${p.cavity}" stroke="${p.ink}" stroke-width="2.6" stroke-linejoin="round" />
            <path d="${sin ? "M24,22 Q50,28 76,21 L72,26 Q50,30 28,26 Z" : "M28,23 Q50,21 72,23 L70,27 Q50,27 30,27 Z"}" fill="${p.teeth}" />
          </g>
          <g id="${idPrefix}-C" opacity="0">
            <path d="${sin ? "M16,19 Q50,27 84,18 Q76,41 50,42 Q24,41 16,19 Z" : "M23,22 Q50,17 77,22 Q72,38 50,39 Q28,38 23,22 Z"}" fill="${p.cavity}" stroke="${p.ink}" stroke-width="2.8" stroke-linejoin="round" />
            <path d="${sin ? "M23,21 Q50,26 77,20 L74,26 Q50,29 26,26 Z" : "M29,21 Q50,19 71,21 L69,26 Q50,26 31,26 Z"}" fill="${p.teeth}" />
            <path d="M34,35 Q50,31 66,35 Q50,39 34,35 Z" fill="${p.tongue}" />
          </g>
          <g id="${idPrefix}-D" opacity="0">
            <path d="${sin ? "M15,18 Q50,25 85,17 Q78,45 50,47 Q22,45 15,18 Z" : "M22,20 Q50,15 78,20 Q74,43 50,44 Q26,43 22,20 Z"}" fill="${p.cavity}" stroke="${p.ink}" stroke-width="3.0" stroke-linejoin="round" />
            <path d="${sin ? "M22,19 Q50,24 78,19 L74,26 Q50,28 26,26 Z" : "M28,20 Q50,17 72,20 L69,26 Q50,25 31,26 Z"}" fill="${p.teeth}" />
            <path d="M32,37 Q50,31 68,37 Q50,43 32,37 Z" fill="${p.tongue}" />
          </g>
          <g id="${idPrefix}-E" opacity="0">
            <ellipse cx="50" cy="28" rx="18" ry="11" fill="${p.cavity}" stroke="${p.ink}" stroke-width="2.8" />
            <path d="M36,22 Q50,20 64,22 L62,25 Q50,25 38,25 Z" fill="${p.teeth}" />
            <path d="M38,34 Q50,30 62,34 Q50,38 38,34 Z" fill="${p.tongue}" />
          </g>
          <g id="${idPrefix}-F" opacity="0">
            <ellipse cx="50" cy="27" rx="11.5" ry="9" fill="${p.cavity}" stroke="${p.ink}" stroke-width="2.8" />
            <path d="M37,27 Q50,39 63,27" fill="none" stroke="${p.lip}" stroke-width="1.6" opacity="0.6" />
          </g>
          <g id="${idPrefix}-G" opacity="0">
            <path d="M24,23 Q50,19 76,23 Q50,33 24,23 Z" fill="${p.cavity}" stroke="${p.ink}" stroke-width="2.6" />
            <path d="M29,22 Q50,20 71,22 L69,28 Q50,29 31,28 Z" fill="${p.teeth}" />
            <path d="M28,29 Q50,31 72,29" fill="none" stroke="${p.ink}" stroke-width="2.2" stroke-linecap="round" />
          </g>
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
    const { actorSelector, character, cueKey, side } = opts;
    const actor = document.querySelector(actorSelector);
    const profile = PROFILES[character];
    const cues = (window.__LIPSYNC_CUES && window.__LIPSYNC_CUES[cueKey]) || [];
    const spans = (window.__LIPSYNC_SPANS && window.__LIPSYNC_SPANS[cueKey]) || [];
    if (!actor || !profile) return;

    const img = actor.querySelector("img");
    if (!img) return;
    const src = img.getAttribute("src");
    const alt = img.getAttribute("alt") || profile.label;
    const idPrefix = `${actor.id || cueKey}-mouth`;

    // Frame container (300x330: 300x282 portrait viewport + 48px Hindi nameplate & equalizer bar)
    actor.style.width = "300px";
    actor.style.height = "330px";
    actor.style.bottom = "156px";
    actor.style.border = "3px solid #14110f";
    actor.style.outline = "2px solid #b81d24";
    actor.style.background = profile.bg;
    actor.style.boxShadow = "0 18px 46px rgba(0, 0, 0, 0.88), inset 0 0 36px rgba(0, 0, 0, 0.65)";
    actor.style.overflow = "hidden";
    if (side === "left") {
      actor.style.left = "110px";
      actor.style.right = "auto";
    } else {
      actor.style.right = "110px";
      actor.style.left = "auto";
    }

    // Center face (fx, fy) dead-center at (150, 140) inside the 300x282 viewport using a native 560x680 inner rig
    const tx = Math.round(150 - profile.fx * profile.scale);
    const ty = Math.round(140 - profile.fy * profile.scale);

    actor.innerHTML = `
      <div style="position:relative;width:300px;height:282px;overflow:hidden;" data-layout-ignore>
        <div id="${idPrefix}-rig" style="position:absolute;left:0;top:0;width:560px;height:680px;transform:translate(${tx}px,${ty}px) scale(${profile.scale});transform-origin:0 0;" data-layout-ignore>
          <img src="${src}" alt="${alt}" style="width:560px;height:680px;display:block;filter:contrast(1.06) brightness(0.95);" data-layout-ignore />
          ${buildMouthMarkup(idPrefix, profile)}
        </div>
      </div>
      <div style="height:48px;background:rgba(8,9,13,0.95);border-top:2px solid #b81d24;display:flex;align-items:center;justify-content:space-between;padding:0 16px;" data-layout-ignore>
        <span style="font-family:'Noto Sans Devanagari',sans-serif;font-size:24px;font-weight:700;color:#f2ece2;letter-spacing:0.03em;" data-layout-ignore>${profile.label}</span>
        <div style="display:flex;align-items:flex-end;gap:4px;height:22px;" data-layout-ignore>
          <div id="${idPrefix}-bar0" style="width:4px;height:20px;background:#cf232b;transform-origin:bottom;" data-layout-ignore></div>
          <div id="${idPrefix}-bar1" style="width:4px;height:20px;background:#cf232b;transform-origin:bottom;" data-layout-ignore></div>
          <div id="${idPrefix}-bar2" style="width:4px;height:20px;background:#cf232b;transform-origin:bottom;" data-layout-ignore></div>
          <div id="${idPrefix}-bar3" style="width:4px;height:20px;background:#cf232b;transform-origin:bottom;" data-layout-ignore></div>
          <div id="${idPrefix}-bar4" style="width:4px;height:20px;background:#cf232b;transform-origin:bottom;" data-layout-ignore></div>
        </div>
      </div>
    `;

    const wrap = document.getElementById(`${idPrefix}-wrap`);
    const shapes = ["A", "B", "C", "D", "E", "F", "G", "H"];
    const els = {};
    for (const s of shapes) els[s] = document.getElementById(`${idPrefix}-${s}`);
    const bars = [0, 1, 2, 3, 4].map((i) => document.getElementById(`${idPrefix}-bar${i}`));

    tl.set(wrap, { opacity: 0 }, 0);
    for (const s of shapes) tl.set(els[s], { opacity: 0 }, 0);
    bars.forEach((b) => tl.set(b, { scaleY: 0.16 }, 0));

    for (const [t, val] of cues) {
      const lv = BAR_LEVELS[val] || BAR_LEVELS.X;
      bars.forEach((b, idx) => tl.set(b, { scaleY: lv[idx] }, t));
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

    // Precision panel slide-in & exit ONLY for each exact quoted dialogue span!
    const fromX = side === "left" ? -38 : 38;
    tl.set(actor, { opacity: 0, x: fromX, y: 14 }, 0);
    for (const [enterAt, exitAt] of spans) {
      const dur = Math.max(0.6, exitAt - enterAt);
      const inDur = Math.min(0.28, dur * 0.25);
      const outDur = Math.min(0.26, dur * 0.25);
      tl.fromTo(
        actor,
        { opacity: 0, x: fromX, y: 14 },
        { opacity: 1, x: 0, y: 0, duration: inDur, ease: "power3.out", immediateRender: false },
        enterAt
      );
      tl.to(
        actor,
        { opacity: 0, x: fromX * 0.6, y: 12, duration: outDur, ease: "power2.in" },
        Math.max(enterAt + inDur, exitAt - outDur)
      );
    }
  };
})();
