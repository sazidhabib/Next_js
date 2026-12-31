/* Lenis Smooth Scroll + Kinetic Text Decoding + Scroll-Velocity Outline Marquee */

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_+#*';

let lenisInstance = null;

export function initLenis() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || !window.Lenis) return null;

  // Ensure native CSS smooth-scroll never fights Lenis
  document.documentElement.style.scrollBehavior = 'auto';

  lenisInstance = new window.Lenis({
    lerp: 0.11,
    wheelMultiplier: 1.0,
    smoothWheel: true,
    syncTouch: false
  });

  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.config({ ignoreMobileResize: true });
    lenisInstance.on('scroll', window.ScrollTrigger.update);
    window.gsap.ticker.add((time) => {
      lenisInstance.raf(time * 1000);
    });
    window.gsap.ticker.lagSmoothing(0);
  } else {
    function raf(time) {
      lenisInstance.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  // Smooth anchor scrolling wired through Lenis
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (target) {
        e.preventDefault();
        lenisInstance.scrollTo(target, { offset: -68 });
      }
    });
  });

  return lenisInstance;
}

export function getLenis() {
  return lenisInstance;
}

/* Scramble-decode kinetic typography on reveal (English-safe, keeps Bengali clean) */
export function runDecodeEffect(el) {
  if (!el || document.documentElement.lang === 'bn') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const finalText = el.dataset.decodeOriginal || el.textContent;
  el.dataset.decodeOriginal = finalText;
  const len = finalText.length;
  let iter = 0;

  clearInterval(el._decodeTimer);
  el._decodeTimer = setInterval(() => {
    let out = '';
    for (let i = 0; i < len; i++) {
      const ch = finalText[i];
      if (ch === ' ' || ch === '·' || ch === '-') {
        out += ch;
      } else if (i < iter) {
        out += ch;
      } else {
        out += SCRAMBLE_CHARS[(Math.floor(Math.random() * SCRAMBLE_CHARS.length))];
      }
    }
    el.textContent = out;
    iter += Math.max(0.45, len / 22);
    if (iter >= len) {
      el.textContent = finalText;
      clearInterval(el._decodeTimer);
    }
  }, 24);
}

export function initDecodeHeadings() {
  const els = Array.from(document.querySelectorAll('[data-decode]'));
  if (!els.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !entry.target.dataset.decodedOnce) {
          entry.target.dataset.decodedOnce = '1';
          runDecodeEffect(entry.target);
        }
      });
    },
    { threshold: 0.35 }
  );

  els.forEach((el) => observer.observe(el));
}

/* Giant Outlined Dual-Row Kinetic Marquee boosted by scroll velocity */
export function initKineticMarquee() {
  const band = document.getElementById('kinetic-marquee-band');
  const rowA = document.getElementById('kinetic-row-a');
  const rowB = document.getElementById('kinetic-row-b');
  if (!band || !rowA || !rowB) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let offsetA = 0;
  let offsetB = -50;
  let lastScrollY = window.scrollY;
  let velocity = 0;
  let inView = true;

  const obs = new IntersectionObserver((entries) => {
    inView = entries.some((e) => e.isIntersecting);
  });
  obs.observe(band);

  function tick() {
    requestAnimationFrame(tick);
    if (!inView) return;

    const sy = window.scrollY;
    const rawVel = sy - lastScrollY;
    lastScrollY = sy;
    velocity += (Math.max(-18, Math.min(18, rawVel)) - velocity) * 0.1;

    const speed = 0.045 + Math.abs(velocity) * 0.018;
    const dir = velocity < -0.5 ? -1 : 1;

    offsetA -= speed * dir;
    offsetB += speed * 0.85 * dir;

    if (offsetA <= -50) offsetA += 50;
    if (offsetA >= 0) offsetA -= 50;
    if (offsetB >= 0) offsetB -= 50;
    if (offsetB <= -50) offsetB += 50;

    const skew = Math.max(-5, Math.min(5, velocity * 0.35));
    rowA.style.transform = `translate3d(${offsetA.toFixed(3)}%, 0, 0) skewX(${skew.toFixed(2)}deg)`;
    rowB.style.transform = `translate3d(${offsetB.toFixed(3)}%, 0, 0) skewX(${(-skew).toFixed(2)}deg)`;
  }

  requestAnimationFrame(tick);
}
