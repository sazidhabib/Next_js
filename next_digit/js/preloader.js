/* Branded Cinematic Preloader — 000% to 100% Counter + Clip-Path Reveal */

export function initPreloader() {
  const el = document.getElementById('preloader');
  const pctEl = document.getElementById('preloader-pct');
  const barEl = document.getElementById('preloader-bar');
  const statusEl = document.getElementById('preloader-status');

  if (!el) {
    return {
      setProgress() {},
      finish() {}
    };
  }

  let displayed = 0;
  let target = 12;
  let closed = false;
  let rafId = 0;
  const startedAt = performance.now();

  const STATUS_STEPS = [
    [0, 'INITIALIZING SHADER ENGINE'],
    [28, 'STREAMING HERO SEQUENCE'],
    [62, 'CALIBRATING 3D STAGE'],
    [90, 'READY TO LAUNCH']
  ];

  function render() {
    if (closed) return;
    displayed += (target - displayed) * 0.14;
    if (target >= 100 && displayed > 98.8) displayed = 100;

    const rounded = Math.min(100, Math.round(displayed));
    if (pctEl) pctEl.textContent = String(rounded).padStart(3, '0') + '%';
    if (barEl) barEl.style.transform = `scaleX(${(rounded / 100).toFixed(4)})`;

    if (statusEl) {
      let label = STATUS_STEPS[0][1];
      for (const [threshold, text] of STATUS_STEPS) {
        if (rounded >= threshold) label = text;
      }
      statusEl.textContent = label;
    }

    if (rounded >= 100 && target >= 100) {
      dismiss();
      return;
    }
    rafId = requestAnimationFrame(render);
  }

  function dismiss() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);

    const finishNow = () => {
      el.classList.add('is-done');
      el.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-preloading');
      setTimeout(() => {
        el.style.display = 'none';
      }, 650);
    };

    if (window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.gsap.to(el, {
        clipPath: 'inset(0% 0% 100% 0%)',
        duration: 0.72,
        ease: 'power4.inOut',
        onComplete: finishNow
      });
    } else {
      finishNow();
    }
  }

  document.body.classList.add('is-preloading');
  rafId = requestAnimationFrame(render);

  // Hard safety ceiling so the preloader can never stall on slow networks
  const safetyTimer = setTimeout(() => {
    target = 100;
    dismiss();
  }, 2600);

  return {
    setProgress(fraction) {
      const next = Math.max(target, Math.min(100, Math.round(fraction * 100)));
      target = next;
    },
    finish() {
      const elapsed = performance.now() - startedAt;
      const wait = Math.max(0, 480 - elapsed);
      target = 100;
      setTimeout(() => {
        clearTimeout(safetyTimer);
        if (!closed) {
          target = 100;
          if (displayed < 94) displayed = 96;
        }
      }, wait);
    }
  };
}
