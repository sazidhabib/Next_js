/* Custom Magnetic Cursor + Global Spotlight Border Lighting */

export function initCursorAndSpotlights() {
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Global spotlight border tracking (--mx / --my) on .spotlight-card
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.spotlight-card');
    if (card) {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
    }
  }, { passive: true });

  if (!finePointer || prefersReduced) return;

  const dot = document.getElementById('nd-cursor-dot');
  const ring = document.getElementById('nd-cursor-ring');
  const label = document.getElementById('nd-cursor-label');
  if (!dot || !ring) return;

  document.documentElement.classList.add('has-custom-cursor');

  let mx = window.innerWidth * 0.5;
  let my = window.innerHeight * 0.5;
  let rx = mx;
  let ry = my;
  let active = false;

  document.addEventListener('pointermove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (!active) {
      active = true;
      dot.classList.add('is-visible');
      ring.classList.add('is-visible');
    }
    dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;

    const target = e.target.closest?.('[data-cursor], a, button');
    if (target) {
      const customText = target.getAttribute?.('data-cursor') || '';
      ring.classList.add('is-hover');
      if (label) {
        label.textContent = customText;
        ring.classList.toggle('has-label', Boolean(customText));
      }
    } else {
      ring.classList.remove('is-hover', 'has-label');
      if (label) label.textContent = '';
    }
  }, { passive: true });

  document.addEventListener('pointerleave', () => {
    active = false;
    dot.classList.remove('is-visible');
    ring.classList.remove('is-visible');
  });

  function renderRing() {
    requestAnimationFrame(renderRing);
    if (!active) return;
    rx += (mx - rx) * 0.16;
    ry += (my - ry) * 0.16;
    ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
  }
  requestAnimationFrame(renderRing);

  // Magnetic pull physics on primary/CTA buttons marked [data-magnetic]
  document.querySelectorAll('[data-magnetic]').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width * 0.5)) * 0.22;
      const dy = (e.clientY - (rect.top + rect.height * 0.5)) * 0.22;
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
    });
  });
}
