/**
 * rhubarb-puppet.js — Reusable Deterministic HyperFrames 2D Character Puppet Driver
 *
 * Drives a layered Krita-exported PNG character rig (`torso`, `head`, `eyes_open`,
 * `eyes_closed`, `mouth_A`..`mouth_X`, `arm_front`) deterministically on a GSAP timeline
 * using Rhubarb Lip Sync JSON output (`--recognizer phonetic`).
 *
 * Usage inside any HyperFrames scene composition:
 *   attachRhubarbPuppet(tl, {
 *     rootSelector: "#rohan-puppet",
 *     lipsyncUrl: "assets/lipsync/02_hotel_arrival.lipsync.json",
 *     startOffset: 0,           // local timeline start (seconds)
 *     activeWindows: [[84, 88], [103, 107]], // optional dialogue windows where character speaks
 *     blinkInterval: 3.4,
 *     breathPeriod: 3.2,
 *   });
 */

export async function attachRhubarbPuppet(tl, opts) {
  const {
    rootSelector,
    lipsyncUrl,
    startOffset = 0,
    duration = 30,
    activeWindows = null,
    blinkInterval = 3.4,
    breathPeriod = 3.2,
  } = opts;

  const root = document.querySelector(rootSelector);
  if (!root) return;

  const torso = root.querySelector('[data-part="torso"]');
  const head = root.querySelector('[data-part="head"]');
  const eyesOpen = root.querySelector('[data-part="eyes_open"]');
  const eyesClosed = root.querySelector('[data-part="eyes_closed"]');

  // 1. Deterministic breathing cycle
  if (torso) {
    for (let t = startOffset; t < startOffset + duration; t += breathPeriod) {
      tl.to(torso, { y: -5, scaleY: 1.012, transformOrigin: "50% 100%", duration: breathPeriod * 0.48, ease: "sine.inOut" }, t);
      tl.to(torso, { y: 0, scaleY: 1.0, transformOrigin: "50% 100%", duration: breathPeriod * 0.52, ease: "sine.inOut" }, t + breathPeriod * 0.48);
    }
  }

  // 2. Deterministic organic blinks
  if (eyesOpen && eyesClosed) {
    tl.set(eyesOpen, { opacity: 1 }, startOffset);
    tl.set(eyesClosed, { opacity: 0 }, startOffset);
    for (let t = startOffset + 1.4; t < startOffset + duration; t += blinkInterval) {
      tl.set(eyesOpen, { opacity: 0 }, t);
      tl.set(eyesClosed, { opacity: 1 }, t);
      tl.set(eyesOpen, { opacity: 1 }, t + 0.13);
      tl.set(eyesClosed, { opacity: 0 }, t + 0.13);
    }
  }

  // 3. Rhubarb Lip Sync mouth-shape swapping (A, B, C, D, E, F, G, H, X)
  if (!lipsyncUrl) return;
  const res = await fetch(lipsyncUrl);
  const data = await res.json();
  const cues = data.mouthCues || [];
  const shapes = ["X", "A", "B", "C", "D", "E", "F", "G", "H"];
  const mouthEls = {};
  for (const s of shapes) {
    const el = root.querySelector(`[data-mouth="${s}"]`);
    if (el) mouthEls[s] = el;
  }

  const fallbackShape = (s) => {
    if (mouthEls[s]) return s;
    if (s === "G" && mouthEls["F"]) return "F";
    if (s === "H" && mouthEls["C"]) return "C";
    return mouthEls["X"] ? "X" : Object.keys(mouthEls)[0];
  };

  const inActiveWindow = (sec) => {
    if (!activeWindows || activeWindows.length === 0) return true;
    return activeWindows.some(([a, b]) => sec >= a && sec <= b);
  };

  let prevShape = null;
  for (const cue of cues) {
    const t = startOffset + cue.start;
    if (t < startOffset || t > startOffset + duration) continue;
    const target = inActiveWindow(cue.start) ? fallbackShape(cue.value) : fallbackShape("X");
    if (target === prevShape) continue;

    for (const [k, el] of Object.entries(mouthEls)) {
      tl.set(el, { opacity: k === target ? 1 : 0 }, t);
    }
    // Subtle natural jaw/head micro-nod on wide open vowels (C, D)
    if (head && (target === "C" || target === "D")) {
      tl.to(head, { y: -2, duration: 0.08, ease: "sine.out" }, t);
      tl.to(head, { y: 0, duration: 0.12, ease: "sine.in" }, t + 0.08);
    }
    prevShape = target;
  }
}
