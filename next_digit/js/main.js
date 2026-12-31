/* Main Bootstrap for Next Digit Ultra-Modern Futuristic Redesign */

import { BRAND, HERO_STATS, CLIENTS, TESTIMONIALS, FAQS } from './data.js';
import { initPreloader } from './preloader.js';
import { initShaderBg } from './shader-bg.js';
import { initHeroSequence } from './hero-sequence.js';
import { initLenis, initDecodeHeadings, initKineticMarquee } from './kinetic.js';
import { initCursorAndSpotlights } from './cursor.js';
import {
  escapeHtml,
  getSavedTheme,
  initGlobalControls,
  initServicesAndIndustries,
  initCaseStudies,
  initProcessAndIsoStack,
  initTechStack,
  initToolsHub,
  initFaqAccordion,
  refreshIcons
} from './ui.js';
import { initProjectEstimatorForm } from './form.js';

let shaderInstance = null;

function renderStaticDataLists() {
  // Stats strip rendered inside Hero Beat 2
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

  // Adaptive client marquee using real client logo images (duplicated once for seamless loop)
  const clientsTrack = document.getElementById('clients-marquee-track');
  if (clientsTrack) {
    const itemsHtml = CLIENTS.map(
      (c) => `
        <div class="client-logo-card" title="${escapeHtml(c.name)}">
          <img src="${escapeHtml(c.logo)}" alt="${escapeHtml(c.name)}" loading="lazy" decoding="async">
        </div>
      `
    ).join('');
    clientsTrack.innerHTML = itemsHtml + itemsHtml;
  }

  // Testimonials
  const testGrid = document.getElementById('testimonials-grid');
  if (testGrid) {
    const stars = Array(5).fill('<i data-lucide="star"></i>').join('');
    testGrid.innerHTML = TESTIMONIALS.map(
      (tItem) => `
        <article class="quote-card spotlight-card">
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

  // FAQ Accordion with mono numbered badges (Q1–Q5)
  const faqEl = document.getElementById('faq-list');
  if (faqEl) {
    faqEl.innerHTML = FAQS.map(
      (item, idx) => `
        <div class="faq-item spotlight-card" data-open="${idx === 0 ? 'true' : 'false'}">
          <button type="button" class="faq-trigger" aria-expanded="${idx === 0 ? 'true' : 'false'}" aria-controls="faq-panel-${idx}">
            <span class="faq-q-wrap">
              <span class="faq-index-badge">Q${idx + 1}</span>
              <span>${escapeHtml(item.q)}</span>
            </span>
            <i data-lucide="chevron-down" class="faq-chevron"></i>
          </button>
          <div class="faq-panel" id="faq-panel-${idx}" role="region">
            <div class="faq-panel-inner"><p>${escapeHtml(item.a)}</p></div>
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
      (s) => `<a class="social-link" href="${escapeHtml(s.url)}" aria-label="${escapeHtml(s.name)}" ${s.url.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''}><i data-lucide="${escapeHtml(s.icon)}"></i></a>`
    ).join('');
  }

  const badgesEl = document.getElementById('trust-badges');
  if (badgesEl) {
    badgesEl.innerHTML = BRAND.badges.map((b) => `<span class="trust-badge"><i data-lucide="badge-check"></i> ${escapeHtml(b)}</span>`).join('');
  }

  const payEl = document.getElementById('payment-strip');
  if (payEl) {
    payEl.innerHTML = BRAND.payments.map((p) => `<span class="pay-chip">${escapeHtml(p)}</span>`).join('');
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const preloader = initPreloader();

  initLenis();
  renderStaticDataLists();
  initServicesAndIndustries();
  initCaseStudies();
  initProcessAndIsoStack();
  initTechStack();
  initToolsHub();
  initProjectEstimatorForm();

  initGlobalControls((nextTheme) => {
    shaderInstance?.setTheme(nextTheme);
  });

  initCursorAndSpotlights();
  initKineticMarquee();
  initDecodeHeadings();
  refreshIcons();

  // Start WebGL shader background & Hero frame-by-frame sequence concurrently
  initShaderBg(document.getElementById('shader-bg-canvas'), getSavedTheme()).then((inst) => {
    shaderInstance = inst;
  });

  await initHeroSequence({
    onProgress: (f) => preloader.setProgress(f),
    onReady: () => {
      preloader.finish();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    }
  });
});
