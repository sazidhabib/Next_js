/* Pinned Horizontal 3D Case-Study Gallery + Exploded-View Architecture ScrollTrigger */

let galleryTrigger = null;
let explodeTrigger = null;

export function initHorizontalCaseGallery() {
  const section = document.getElementById('work');
  const viewport = document.getElementById('cases-viewport');
  const track = document.getElementById('cases-grid');
  if (!section || !viewport || !track) return;

  if (galleryTrigger) {
    galleryTrigger.kill();
    galleryTrigger = null;
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || !window.gsap || !window.ScrollTrigger) {
    track.style.transform = '';
    return;
  }

  window.gsap.registerPlugin(window.ScrollTrigger);

  const mm = window.gsap.matchMedia();
  mm.add('(min-width: 1024px)', () => {
    const getDistance = () => Math.max(0, track.scrollWidth - viewport.clientWidth + 48);
    if (getDistance() <= 40) return;

    const cards = Array.from(track.querySelectorAll('.case-card'));
    const pBar = document.getElementById('work-rail-progress');
    const cardRefs = cards.map((card, idx) => ({
      card,
      idx,
      bg: card.querySelector('[data-depth-bg]'),
      device: card.querySelector('[data-depth-device]'),
      fg: card.querySelector('[data-depth-fg]')
    }));
    const denom = Math.max(1, cardRefs.length - 1);
    let lastSkew = 0;

    galleryTrigger = window.gsap.to(track, {
      x: () => -getDistance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => `+=${Math.round(getDistance() * 1.15)}`,
        pin: true,
        scrub: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const vel = Math.max(-10, Math.min(10, self.getVelocity() / 480));
          lastSkew += (vel - lastSkew) * 0.22;

          if (pBar) pBar.style.transform = `scaleX(${self.progress.toFixed(4)})`;

          for (let i = 0; i < cardRefs.length; i++) {
            const ref = cardRefs[i];
            ref.card.style.transform = `perspective(1200px) rotateY(${(-lastSkew * 0.5).toFixed(2)}deg)`;

            // Zero-reflow parallax computed purely from scroll progress (no getBoundingClientRect)
            const norm = Math.max(-1.2, Math.min(1.2, (ref.idx / denom - self.progress) * 1.8));
            if (ref.bg) ref.bg.style.transform = `translate3d(${(norm * 24).toFixed(1)}px, 0, 0) scale(1.12)`;
            if (ref.device) ref.device.style.transform = `translate3d(${(-norm * 30).toFixed(1)}px, 0, 0) scale(1.06)`;
            if (ref.fg) ref.fg.style.transform = `translate3d(${(norm * 14).toFixed(1)}px, 0, 0)`;
          }
        }
      }
    });

    return () => {
      cards.forEach((c) => {
        c.style.transform = '';
      });
      track.style.transform = '';
      galleryTrigger = null;
    };
  });
}

export function initExplodedArchitectureScroll() {
  const section = document.getElementById('process');
  const stage = document.getElementById('explode-stage');
  const layers = Array.from(document.querySelectorAll('.explode-layer'));
  const coreImg = document.getElementById('explode-core-img');
  if (!section || !stage || !layers.length) return;

  if (explodeTrigger) {
    explodeTrigger.kill();
    explodeTrigger = null;
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || !window.gsap || !window.ScrollTrigger) return;

  window.gsap.registerPlugin(window.ScrollTrigger);

  let lastP = -1;
  explodeTrigger = window.ScrollTrigger.create({
    trigger: section,
    start: 'top 72%',
    end: 'bottom 28%',
    scrub: true,
    onUpdate: (self) => {
      if (Math.abs(self.progress - lastP) < 0.002) return;
      lastP = self.progress;
      const spread = 0.28 + Math.sin(self.progress * Math.PI) * 0.88;
      stage.style.setProperty('--explode-spread', spread.toFixed(3));
      if (coreImg) {
        const s = 0.96 + self.progress * 0.1;
        coreImg.style.transform = `scale(${s.toFixed(3)})`;
      }
    }
  });
}

export function refreshScrollTriggers() {
  if (window.ScrollTrigger) {
    window.ScrollTrigger.refresh();
  }
}
