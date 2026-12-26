/* Main Bootstrap for Next Digit Landing Page (index.html) */

import { BRAND, HERO_STATS, CLIENTS, TESTIMONIALS, FAQS } from './data.js';
import { initHero3D } from './hero-3d.js';
import { initParallaxAndTilt } from './parallax-3d.js';
import {
  escapeHtml,
  getSavedTheme,
  initGlobalControls,
  initHeroHud,
  initServicesAndIndustries,
  initCaseStudies,
  initProcessAndIsoStack,
  initTechStack,
  initToolsHub,
  initFaqAccordion,
  refreshIcons
} from './ui.js';
import { initProjectEstimatorForm } from './form.js';

let hero3dInstance = null;

function renderStaticDataLists() {
  // Hero unified stats bar
  const statsEl = document.getElementById('hero-stats');
  if (statsEl) {
    statsEl.innerHTML = HERO_STATS.map(
      (s) => `
        <div class="stat-item">
          <span class="stat-value">${escapeHtml(s.value)}</span>
          <span class="stat-label" data-i18n="${escapeHtml(s.labelKey)}">${escapeHtml(s.fallback)}</span>
        </div>
      `
    ).join('');
  }

  // Adaptive client marquee (duplicated once for seamless loop)
  const clientsTrack = document.getElementById('clients-marquee-track');
  if (clientsTrack) {
    const itemsHtml = CLIENTS.map(
      (c) => `
        <div class="client-mark">
          <span class="client-monogram">${escapeHtml(c.code)}</span>
          <span>${escapeHtml(c.name)}</span>
        </div>
      `
    ).join('');
    clientsTrack.innerHTML = itemsHtml + itemsHtml;
  }

  // Testimonials grid
  const testGrid = document.getElementById('testimonials-grid');
  if (testGrid) {
    const stars = Array(5).fill('<i data-lucide="star"></i>').join('');
    testGrid.innerHTML = TESTIMONIALS.map(
      (tItem) => `
        <article class="quote-card">
          <div class="quote-rating" aria-label="5 out of 5 stars">${stars}</div>
          <p class="quote-text">“${escapeHtml(tItem.quote)}”</p>
          <div class="quote-author">
            <span class="author-avatar" aria-hidden="true">${escapeHtml(tItem.initials)}</span>
            <div>
              <div class="author-name">${escapeHtml(tItem.name)}</div>
              <div class="author-role">${escapeHtml(tItem.role)}</div>
            </div>
          </div>
        </article>
      `
    ).join('');
  }

  // FAQ Accordion
  const faqEl = document.getElementById('faq-list');
  if (faqEl) {
    faqEl.innerHTML = FAQS.map(
      (item, idx) => `
        <div class="faq-item" data-open="${idx === 0 ? 'true' : 'false'}">
          <button type="button" class="faq-trigger" aria-expanded="${idx === 0 ? 'true' : 'false'}" aria-controls="faq-panel-${idx}">
            <span>${escapeHtml(item.q)}</span>
            <i data-lucide="chevron-down" class="faq-chevron"></i>
          </button>
          <div class="faq-panel" id="faq-panel-${idx}" role="region">
            <div class="faq-panel-inner">
              <p>${escapeHtml(item.a)}</p>
            </div>
          </div>
        </div>
      `
    ).join('');
    initFaqAccordion(faqEl);
  }

  // Footer socials & badges
  const socialRow = document.getElementById('footer-socials');
  if (socialRow) {
    socialRow.innerHTML = BRAND.socials.map(
      (s) => `
        <a class="social-link" href="${escapeHtml(s.url)}" aria-label="${escapeHtml(s.name)}" ${s.url.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''}>
          <i data-lucide="${escapeHtml(s.icon)}"></i>
        </a>
      `
    ).join('');
  }

  const badgesEl = document.getElementById('trust-badges');
  if (badgesEl) {
    badgesEl.innerHTML = BRAND.badges.map(
      (b) => `<span class="trust-badge"><i data-lucide="badge-check"></i> ${escapeHtml(b)}</span>`
    ).join('');
  }

  const payEl = document.getElementById('payment-strip');
  if (payEl) {
    payEl.innerHTML = BRAND.payments.map((p) => `<span class="pay-chip">${escapeHtml(p)}</span>`).join('');
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  renderStaticDataLists();
  initServicesAndIndustries();
  initCaseStudies();
  initProcessAndIsoStack();
  initTechStack();
  initToolsHub();
  initProjectEstimatorForm();

  initGlobalControls((nextTheme) => {
    hero3dInstance?.setTheme(nextTheme);
  });

  initHeroHud(() => hero3dInstance);
  initParallaxAndTilt();
  refreshIcons();

  // Boot 3D hero asynchronously so first paint stays instant
  const canvas = document.getElementById('hero-3d-canvas');
  hero3dInstance = await initHero3D(canvas, getSavedTheme());
});
