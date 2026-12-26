/* Multi-Layer Scroll Parallax, 3D Z-Axis Card Tilt & Isometric Stack Engine */

export function initParallaxAndTilt() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const progressBar = document.querySelector('.scroll-progress');
  const parallaxItems = Array.from(document.querySelectorAll('[data-parallax-speed]'));
  const isoStack = document.querySelector('.iso-stack');
  const isoSection = document.getElementById('process');
  const backToTop = document.getElementById('back-to-top');

  let ticking = false;

  function updateScrollEffects() {
    ticking = false;
    const scrollY = window.scrollY;
    const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    // 1. Top reading progress bar
    if (progressBar) {
      const ratio = Math.max(0, Math.min(1, scrollY / docHeight));
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    // 2. Back-to-top button visibility
    if (backToTop) {
      backToTop.classList.toggle('is-visible', scrollY > 420);
    }

    if (prefersReduced) return;

    // 3. Multi-layer GPU scroll parallax
    const dampen = window.innerWidth < 768 ? 0.35 : 1;
    parallaxItems.forEach((el) => {
      const speed = parseFloat(el.getAttribute('data-parallax-speed') || '0');
      const rect = el.getBoundingClientRect();
      const centerOffset = rect.top + rect.height * 0.5 - window.innerHeight * 0.5;
      const y = Math.max(-140, Math.min(140, centerOffset * speed * dampen));
      el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    });

    // 4. Scroll-driven 3D Isometric Stack fan-out
    if (isoStack && isoSection && window.innerWidth >= 768) {
      const rect = isoSection.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)));
      const spread = 0.25 + Math.sin(progress * Math.PI) * 0.95;
      isoStack.style.setProperty('--iso-spread', spread.toFixed(3));
    }
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScrollEffects);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  updateScrollEffects();

  // 5. True 3D Z-Axis Card Tilt with cursor-tracked specular lighting
  if (finePointer && !prefersReduced) {
    attachTiltListeners(document);
  }
}

export function attachTiltListeners(root = document) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (prefersReduced || !finePointer) return;

  root.querySelectorAll('[data-tilt]').forEach((card) => {
    if (card.dataset.tiltBound === '1') return;
    card.dataset.tiltBound = '1';

    const maxTilt = parseFloat(card.getAttribute('data-tilt-max') || '7');

    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / Math.max(1, rect.width);
      const py = (e.clientY - rect.top) / Math.max(1, rect.height);

      const rotY = (px - 0.5) * (maxTilt * 2);
      const rotX = (0.5 - py) * (maxTilt * 2);

      card.classList.add('is-tilting');
      card.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(0, -3px, 0)`;
      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    });

    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-tilting');
      card.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg)';
    });
  });
}
