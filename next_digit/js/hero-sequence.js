/* Apple-Style Frame-by-Frame Hero Scroll Sequence Engine
 * Streams compressed WebP frames from assets/frames/manifest.json.
 * Draws cover-fit onto high-DPR <canvas id="hero-seq-canvas"> with smooth lerp.
 * Synchronizes 3 narrative story beats + live telemetry HUD + zoom-through exit.
 */

export async function initHeroSequence({ onProgress, onReady } = {}) {
  const stage = document.getElementById('hero-scroll-stage');
  const pinned = document.getElementById('hero-pinned');
  const canvas = document.getElementById('hero-seq-canvas');
  const frameCounter = document.getElementById('hud-frame-counter');
  const pctCounter = document.getElementById('hud-assembly-pct');
  const progressBar = document.getElementById('hero-hud-bar');
  const beats = Array.from(document.querySelectorAll('[data-hero-beat]'));

  if (!stage || !canvas) {
    onProgress?.(1);
    onReady?.();
    return;
  }

  const ctx = canvas.getContext('2d');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  // High-DPR responsive sizing
  let viewW = 1280;
  let viewH = 720;
  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    viewW = pinned?.clientWidth || window.innerWidth;
    viewH = pinned?.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.floor(viewW * dpr));
    canvas.height = Math.max(1, Math.floor(viewH * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  sizeCanvas();

  function drawImageCover(img) {
    if (!img || !img.complete || !img.naturalWidth) return;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    // Seamless pure-black studio void matching hero_start/hero_end renders
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, viewW, viewH);

    if (viewW >= 1024) {
      // Desktop: keep the full 4-layer exploded chip visible & shifted right of the left headline
      const scale = Math.min((viewW * 0.88) / iw, (viewH * 0.96) / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (viewW - dw) * 0.5 + viewW * 0.16;
      const dy = (viewH - dh) * 0.5;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      // Mobile / Tablet: frame chip crisply in upper half above the readable beat copy
      const scale = Math.min((viewW * 1.15) / iw, (viewH * 0.62) / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (viewW - dw) * 0.5;
      const dy = Math.max(54, viewH * 0.08);
      ctx.drawImage(img, dx, dy, dw, dh);
    }
  }

  // Reduced motion static hero fallback
  if (prefersReduced) {
    const staticImg = new Image();
    staticImg.onload = () => {
      drawImageCover(staticImg);
      onProgress?.(1);
      onReady?.();
    };
    staticImg.onerror = () => {
      onProgress?.(1);
      onReady?.();
    };
    staticImg.src = 'assets/img/hero_end.webp';
    window.addEventListener('resize', () => {
      sizeCanvas();
      drawImageCover(staticImg);
    }, { passive: true });
    beats.forEach((b, i) => {
      b.style.opacity = i === 0 ? '1' : '0';
      b.style.pointerEvents = i === 0 ? 'auto' : 'none';
    });
    return;
  }

  // Load manifest
  let manifest;
  try {
    const res = await fetch('assets/frames/manifest.json');
    if (!res.ok) throw new Error('manifest unavailable');
    manifest = await res.json();
  } catch (_err) {
    const fallbackImg = new Image();
    fallbackImg.onload = () => drawImageCover(fallbackImg);
    fallbackImg.src = 'assets/img/hero_end.webp';
    onProgress?.(1);
    onReady?.();
    return;
  }

  const seq = isMobile ? manifest.mobile : manifest.desktop;
  const total = Math.max(1, Number(seq.count) || 1);
  const frameUrl = (idx) => {
    const num = String(idx + 1).padStart(seq.pad || 4, '0');
    return `${seq.dir}${seq.prefix}${num}${seq.ext}`;
  };

  const frames = new Array(total);
  const priorityCount = Math.min(total, 20);
  let loadedPriority = 0;

  function loadFrame(idx) {
    return new Promise((resolve) => {
      if (frames[idx]) return resolve(frames[idx]);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        frames[idx] = img;
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = frameUrl(idx);
    });
  }

  // Priority preload first batch for crisp instant first frame
  const priorityPromises = [];
  for (let i = 0; i < priorityCount; i++) {
    priorityPromises.push(
      loadFrame(i).then((img) => {
        loadedPriority += 1;
        onProgress?.(0.15 + (loadedPriority / priorityCount) * 0.78);
        if (i === 0 && img) drawImageCover(img);
      })
    );
  }
  await Promise.all(priorityPromises);
  onProgress?.(1);
  onReady?.();

  // Stream remaining frames smoothly in small parallel chunks
  (async function streamRest() {
    const batch = 6;
    for (let i = priorityCount; i < total; i += batch) {
      const slice = [];
      for (let j = i; j < Math.min(total, i + batch); j++) {
        slice.push(loadFrame(j));
      }
      await Promise.all(slice);
    }
  })();

  // Find closest loaded frame so scrubbing never flashes blank
  function getNearestFrame(idx) {
    if (frames[idx]) return frames[idx];
    for (let offset = 1; offset < total; offset++) {
      if (idx - offset >= 0 && frames[idx - offset]) return frames[idx - offset];
      if (idx + offset < total && frames[idx + offset]) return frames[idx + offset];
    }
    return null;
  }

  // Update 3 synchronized narrative beats + zoom-through exit
  function applyStoryBeats(p) {
    const ranges = [
      { inStart: 0.0, holdStart: 0.0, holdEnd: 0.24, outEnd: 0.36 },   // Beat 1: ENGINEER
      { inStart: 0.30, holdStart: 0.40, holdEnd: 0.60, outEnd: 0.70 },  // Beat 2: SCALE
      { inStart: 0.64, holdStart: 0.74, holdEnd: 0.90, outEnd: 1.0 }    // Beat 3: SECURE
    ];

    beats.forEach((beat, i) => {
      const r = ranges[i];
      if (!r) return;
      let alpha = 0;
      let y = 0;

      if (i === 0 && p <= r.holdEnd) {
        alpha = 1;
        y = -p * 42;
      } else if (p >= r.inStart && p < r.holdStart) {
        const k = (p - r.inStart) / Math.max(0.001, r.holdStart - r.inStart);
        alpha = k;
        y = (1 - k) * 28;
      } else if (p >= r.holdStart && p <= r.holdEnd) {
        alpha = 1;
        y = 0;
      } else if (p > r.holdEnd && p <= r.outEnd) {
        const k = (p - r.holdEnd) / Math.max(0.001, r.outEnd - r.holdEnd);
        alpha = 1 - k;
        y = -k * 28;
      }

      if (i === 2 && p >= 0.88) {
        alpha = Math.max(0.15, 1 - (p - 0.88) * 5);
      }

      beat.style.opacity = alpha.toFixed(3);
      beat.style.transform = window.innerWidth >= 1024
        ? `translate3d(0, calc(-50% + ${y.toFixed(1)}px), 0)`
        : `translate3d(0, ${y.toFixed(1)}px, 0)`;
      beat.style.pointerEvents = alpha > 0.35 ? 'auto' : 'none';
    });

    // Subtle zoom-through transition in the final 14% of the hero scroll
    const zoomK = Math.max(0, (p - 0.84) / 0.16);
    const scale = 1 + zoomK * 0.22;
    canvas.style.transform = `scale(${scale.toFixed(4)})`;
    canvas.style.opacity = (1 - zoomK * 0.35).toFixed(3);

    // Update live frame HUD telemetry
    const fIdx = Math.min(total, Math.max(1, Math.round(p * (total - 1)) + 1));
    if (frameCounter) {
      frameCounter.textContent = `FRAME ${String(fIdx).padStart(3, '0')} / ${String(total).padStart(3, '0')}`;
    }
    if (pctCounter) {
      pctCounter.textContent = `${String(Math.round(p * 100)).padStart(3, '0')}%`;
    }
    if (progressBar) {
      progressBar.style.transform = `scaleX(${p.toFixed(4)})`;
    }
  }

  let targetProgress = 0;
  let currentProgress = 0;
  let lastDrawnIdx = -1;
  let active = true;

  const observer = new IntersectionObserver(
    (entries) => {
      active = entries.some((e) => e.isIntersecting);
    },
    { threshold: 0.01 }
  );
  observer.observe(stage);

  // Sync targetProgress via GSAP ScrollTrigger if available, else raw scroll
  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.create({
      trigger: stage,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        targetProgress = self.progress;
      }
    });
  } else {
    const onScroll = () => {
      const rect = stage.getBoundingClientRect();
      const max = Math.max(1, stage.offsetHeight - window.innerHeight);
      targetProgress = Math.max(0, Math.min(1, -rect.top / max));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Always guarantee exact top-of-page reset to frame 1 when scrolling back to y=0
  window.addEventListener('scroll', () => {
    if (window.scrollY <= 4) {
      targetProgress = 0;
      active = true;
    }
  }, { passive: true });

  let lastAppliedProgress = -1;
  function tick() {
    requestAnimationFrame(tick);
    if (!active) return;

    currentProgress += (targetProgress - currentProgress) * 0.24;
    if (Math.abs(targetProgress - currentProgress) < 0.0005) {
      currentProgress = targetProgress;
    }

    if (Math.abs(currentProgress - lastAppliedProgress) < 0.0004) return;
    lastAppliedProgress = currentProgress;

    const idx = Math.min(total - 1, Math.max(0, Math.round(currentProgress * (total - 1))));
    if (idx !== lastDrawnIdx) {
      const img = getNearestFrame(idx);
      if (img) {
        drawImageCover(img);
        lastDrawnIdx = idx;
      }
    }
    applyStoryBeats(currentProgress);
  }

  window.addEventListener('resize', () => {
    sizeCanvas();
    const img = getNearestFrame(Math.max(0, lastDrawnIdx));
    if (img) drawImageCover(img);
  }, { passive: true });

  applyStoryBeats(0);
  requestAnimationFrame(tick);
}
