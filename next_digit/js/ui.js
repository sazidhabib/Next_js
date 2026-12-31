/* Interactive UI Controllers — Theme, Language, Drawer, Parallax Case Gallery,
 * Exploded-View Architecture Stack, Filters, Dialogs & Support Dock
 */

import { BRAND, SERVICES, INDUSTRIES, CASE_STUDIES, PROCESS_STEPS, ISO_LAYERS, TECH_STACK, NEXT_TOOLS } from './data.js';
import { applyLanguage, getSavedLang, t } from './i18n.js';
import { initHorizontalCaseGallery, initExplodedArchitectureScroll, refreshScrollTriggers } from './gallery-3d.js';
import { getLenis } from './kinetic.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

export function showToast(message) {
  let toast = document.getElementById('nd-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'nd-toast';
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 2600);
}

/* Theme Persistence */
export function getSavedTheme() {
  const stored = localStorage.getItem('nd_theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return 'dark';
}

export function applyTheme(theme, onThemeChange) {
  const next = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('nd_theme', next);

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-label', next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    btn.innerHTML = next === 'dark' ? '<i data-lucide="sun"></i>' : '<i data-lucide="moon"></i>';
  });

  if (typeof onThemeChange === 'function') onThemeChange(next);
  refreshIcons();
}

export function initGlobalControls(onThemeChange) {
  applyTheme(getSavedTheme(), onThemeChange);
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      applyTheme(current === 'dark' ? 'light' : 'dark', onThemeChange);
    });
  });

  applyLanguage(getSavedLang());
  document.querySelectorAll('[data-lang-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = document.documentElement.lang === 'bn' ? 'bn' : 'en';
      const next = current === 'en' ? 'bn' : 'en';
      applyLanguage(next);
      showToast(next === 'bn' ? 'বাংলা ভাষায় পরিবর্তিত হয়েছে' : 'Switched to English');
      setTimeout(() => refreshScrollTriggers(), 180);
    });
  });

  // Mobile Drawer
  const menuBtn = document.getElementById('mobile-menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  const closeBtn = document.getElementById('drawer-close-btn');

  function setDrawerOpen(open) {
    if (!drawer || !backdrop) return;
    drawer.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    if (menuBtn) menuBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  menuBtn?.addEventListener('click', () => setDrawerOpen(true));
  closeBtn?.addEventListener('click', () => setDrawerOpen(false));
  backdrop?.addEventListener('click', () => setDrawerOpen(false));
  drawer?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setDrawerOpen(false));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setDrawerOpen(false);
  });

  // Reading scroll progress bar & back-to-top button
  const progressBar = document.querySelector('.scroll-progress');
  const backToTop = document.getElementById('back-to-top');
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progressBar) progressBar.style.transform = `scaleX(${Math.min(1, window.scrollY / max).toFixed(4)})`;
      if (backToTop) backToTop.classList.toggle('is-visible', window.scrollY > 420);
    });
  }, { passive: true });

  // Support Dock (STRICTLY closed on initial load)
  const dockFab = document.getElementById('dock-fab');
  const dockPanel = document.getElementById('dock-panel');
  const dockClose = document.getElementById('dock-close');
  const dockMsg = document.getElementById('dock-message');

  function setDockOpen(open) {
    if (!dockPanel || !dockFab) return;
    dockPanel.hidden = !open;
    dockFab.setAttribute('aria-expanded', String(open));
  }

  dockFab?.addEventListener('click', () => setDockOpen(dockPanel.hidden));
  dockClose?.addEventListener('click', () => setDockOpen(false));

  const QUICK_REPLIES = {
    services: 'We build custom web platforms, Flutter apps, AI/ML analytics, e-commerce engines, desktop apps, and AWS cloud architectures.',
    pricing: 'Focused MVPs typically launch in 8–12 weeks. Share your scope in our Project Brief section for a clear milestone estimate.',
    support: `Our Dhaka engineering desk is reachable Sun–Thu (9 AM – 6 PM BST) at ${BRAND.phoneDisplay} or ${BRAND.email}.`
  };

  document.querySelectorAll('[data-dock-quick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-dock-quick');
      if (dockMsg && QUICK_REPLIES[key]) dockMsg.textContent = QUICK_REPLIES[key];
    });
  });

  backToTop?.addEventListener('click', () => {
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(0);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

/* Unified Services & Searchable Industries Matrix */
export function initServicesAndIndustries() {
  const servicesGrid = document.getElementById('services-grid');
  const serviceFilters = document.querySelectorAll('[data-service-filter]');

  function renderServices(cat = 'all') {
    if (!servicesGrid) return;
    const list = cat === 'all' ? SERVICES : SERVICES.filter((s) => s.category === cat);
    const bentoHero = cat === 'all' ? `
      <article class="bento-hero-card spotlight-card">
        <img class="bento-hero-img" src="assets/img/capabilities_bento.webp" alt="Floating modular glass and titanium software architecture matrix" loading="lazy">
        <div class="bento-hero-scrim" aria-hidden="true"></div>
        <div class="hud-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="bento-hero-content">
          <div class="bento-telemetry-row">
            <span class="bento-telemetry-pill">99.99% SLA TARGET</span>
            <span class="bento-telemetry-pill">FULL-STACK + AI</span>
          </div>
          <h3>Modular Architecture. Built for Real Scale.</h3>
          <p>Every platform combines resilient backend cores, refined spatial interfaces, and automated observability from sprint one.</p>
        </div>
      </article>
    ` : '';

    servicesGrid.innerHTML = bentoHero + list
      .map(
        (s) => `
        <article class="service-card spotlight-card panel-swap-anim">
          <div class="service-icon-wrap"><i data-lucide="${escapeHtml(s.icon)}"></i></div>
          <div>
            <h3>${escapeHtml(s.title)}</h3>
            <p>${escapeHtml(s.description)}</p>
          </div>
          <ul class="service-deliverables">
            ${s.deliverables.map((d) => `<li><i data-lucide="check"></i><span>${escapeHtml(d)}</span></li>`).join('')}
          </ul>
        </article>
      `
      )
      .join('');
    refreshIcons();
  }

  serviceFilters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-service-filter');
      serviceFilters.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderServices(cat);
      refreshScrollTriggers();
    });
  });
  renderServices('all');

  // Industries Matrix
  const indGrid = document.getElementById('industries-grid');
  const indFilters = document.querySelectorAll('[data-ind-filter]');
  const indSearch = document.getElementById('industries-search');
  let activeIndCat = 'all';

  function renderIndustries() {
    if (!indGrid) return;
    const q = (indSearch?.value || '').trim().toLowerCase();
    const list = INDUSTRIES.filter((item) => {
      const matchCat = activeIndCat === 'all' || item.category === activeIndCat;
      const matchQ = !q || item.name.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    const countBadge = document.getElementById('tools-count-badge');
    if (countBadge) {
      countBadge.textContent = `Showing ${list.length} tool${list.length === 1 ? '' : 's'}`;
    }

    if (!list.length) {
      indGrid.innerHTML = `<div class="empty-state"><p>No matching industries found for “${escapeHtml(q)}”.</p><button type="button" class="btn btn-secondary btn-sm" id="reset-ind-search">Reset filter</button></div>`;
      document.getElementById('reset-ind-search')?.addEventListener('click', () => {
        if (indSearch) indSearch.value = '';
        activeIndCat = 'all';
        indFilters.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-ind-filter') === 'all'));
        renderIndustries();
      });
      return;
    }

    indGrid.innerHTML = list
      .map((ind, idx) => `<button type="button" class="industry-chip${idx === 0 ? ' is-active' : ''}" data-ind-name="${escapeHtml(ind.name)}" data-ind-cat="${escapeHtml(ind.category)}"><i data-lucide="${escapeHtml(ind.icon)}"></i> ${escapeHtml(ind.name)}</button>`)
      .join('');

    const hudMeta = document.getElementById('sector-hud-meta');
    const hudTitle = document.getElementById('sector-hud-title');
    indGrid.querySelectorAll('.industry-chip').forEach((chip) => {
      const updateHud = () => {
        indGrid.querySelectorAll('.industry-chip').forEach((c) => c.classList.remove('is-active'));
        chip.classList.add('is-active');
        if (hudMeta) hudMeta.textContent = `SECTOR INSPECTOR · ${chip.getAttribute('data-ind-cat').toUpperCase()}`;
        if (hudTitle) hudTitle.textContent = chip.getAttribute('data-ind-name');
      };
      chip.addEventListener('mouseenter', updateHud);
      chip.addEventListener('focus', updateHud);
      chip.addEventListener('click', updateHud);
    });
    refreshIcons();
  }

  indFilters.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeIndCat = btn.getAttribute('data-ind-filter') || 'all';
      indFilters.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderIndustries();
    });
  });
  indSearch?.addEventListener('input', renderIndustries);
  renderIndustries();
}

function buildArchitectureSvg(nodes) {
  const width = 680;
  const height = 140;
  const count = nodes.length;
  const boxW = 140;
  const boxH = 74;
  const gap = (width - count * boxW) / (count + 1);
  const y = (height - boxH) / 2;

  const rects = nodes
    .map((n, i) => {
      const x = gap + i * (boxW + gap);
      const cx = x + boxW / 2;
      const stroke = i === 1 || i === 2 ? 'var(--primary)' : 'var(--border-strong)';
      const dotColor = i === 0 ? 'var(--accent)' : (i === count - 1 ? 'var(--success)' : 'var(--primary)');
      const arrow =
        i < count - 1
          ? `<line x1="${x + boxW + 2}" y1="${y + boxH / 2}" x2="${x + boxW + gap - 6}" y2="${y + boxH / 2}" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 3"/>
             <polygon points="${x + boxW + gap - 8},${y + boxH / 2 - 4} ${x + boxW + gap - 1},${y + boxH / 2} ${x + boxW + gap - 8},${y + boxH / 2 + 4}" fill="var(--accent)"/>`
          : '';
      return `
        <g>
          <rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="10" fill="var(--surface)" stroke="${stroke}" stroke-width="1.25"/>
          <circle cx="${x + 16}" cy="${y + 18}" r="3.5" fill="${dotColor}"/>
          <text x="${cx}" y="${y + 39}" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700" font-family="var(--font-display)">${escapeHtml(n.label)}</text>
          <text x="${cx}" y="${y + 56}" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="var(--font-mono)">${escapeHtml(n.sub)}</text>
        </g>
        ${arrow}
      `;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="System architecture flow diagram">${rects}</svg>`;
}

/* Pinned Horizontal 3D Case Studies Gallery + Multi-Layer Parallax AI Renders */
export function initCaseStudies() {
  const grid = document.getElementById('cases-grid');
  const dialog = document.getElementById('case-dialog');
  const dialogTitle = document.getElementById('case-dialog-title');
  const dialogMeta = document.getElementById('case-dialog-meta');
  const dialogBody = document.getElementById('case-dialog-body');
  const dialogClose = document.getElementById('case-dialog-close');
  const dialogCloseFooter = document.getElementById('case-dialog-close-footer');

  function openCaseDialog(id) {
    const cs = CASE_STUDIES.find((c) => c.id === id);
    if (!cs || !dialog) return;

    dialogTitle.textContent = cs.title;
    dialogMeta.innerHTML = `<span class="tag tag-primary">${escapeHtml(cs.categoryLabel)}</span> <span class="tag">${escapeHtml(cs.timeline)}</span> <span class="tag tag-accent">${escapeHtml(cs.metric)}</span>`;
    dialogBody.innerHTML = `
      ${cs.image ? `<img class="dialog-hero-img" src="${escapeHtml(cs.image)}" alt="${escapeHtml(cs.alt || cs.title)}">` : ''}
      <div class="outcome-grid">
        ${cs.outcomes.map((o) => `<div class="outcome-box"><strong>${escapeHtml(o.value)}</strong><span>${escapeHtml(o.label)}</span></div>`).join('')}
      </div>
      <div class="arch-diagram-box">${buildArchitectureSvg(cs.diagramNodes)}</div>
      <div>
        <h4>The Challenge</h4>
        <p>${escapeHtml(cs.challenge)}</p>
      </div>
      <div>
        <h4>Engineering Solution</h4>
        <p>${escapeHtml(cs.solution)}</p>
      </div>
      <div>
        <h4>Production Stack</h4>
        <div class="case-tags" style="margin-top:0.5rem;">
          ${cs.stack.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join('')}
        </div>
      </div>
    `;
    document.documentElement.classList.add('dialog-open');
    getLenis()?.stop();
    dialog.showModal();
    refreshIcons();
  }

  dialog?.addEventListener('close', () => {
    document.documentElement.classList.remove('dialog-open');
    getLenis()?.start();
  });
  dialogClose?.addEventListener('click', () => dialog?.close());
  dialogCloseFooter?.addEventListener('click', () => dialog?.close());
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  if (grid) {
    grid.innerHTML = CASE_STUDIES.map(
      (c, i) => `
      <button type="button" class="case-card spotlight-card" data-cursor="VIEW" data-case-open="${escapeHtml(c.id)}">
        <div class="case-media">
          <img class="case-media-bg" data-depth-bg src="${escapeHtml(c.image)}" alt="" aria-hidden="true" loading="lazy">
          <img class="case-media-device" data-depth-device src="${escapeHtml(c.image)}" alt="${escapeHtml(c.alt || c.title)}" loading="lazy">
          <div class="holo-scanline" aria-hidden="true"></div>
          <div class="hud-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <div class="case-media-fg" data-depth-fg>
            <span class="case-metric-badge">${escapeHtml(c.metric)}</span>
            <span class="case-metric-badge" style="color:#fff;">0${i + 1} / 0${CASE_STUDIES.length}</span>
          </div>
        </div>
        <div class="case-content">
          <div>
            <span class="tag tag-primary" style="margin-bottom:0.85rem;">${escapeHtml(c.categoryLabel)}</span>
            <h3>${escapeHtml(c.title)}</h3>
            <p>${escapeHtml(c.summary)}</p>
          </div>
          <div style="display:flex;flex-direction:column;gap:1rem;">
            <div class="case-tags">
              ${c.stack.map((st) => `<span class="tag">${escapeHtml(st)}</span>`).join('')}
            </div>
            <span class="case-open-link">${escapeHtml(t('work.inspect'))} <i data-lucide="arrow-up-right"></i></span>
          </div>
        </div>
      </button>
    `
    ).join('');

    grid.querySelectorAll('[data-case-open]').forEach((btn) => {
      btn.addEventListener('click', () => openCaseDialog(btn.getAttribute('data-case-open')));
    });

    refreshIcons();
    setTimeout(() => initHorizontalCaseGallery(), 120);
  }
}

/* Interactive 4-Step Process + Exploded-View Hardware Architecture Stack */
export function initProcessAndIsoStack() {
  const stepperEl = document.getElementById('process-stepper');
  const detailEl = document.getElementById('process-detail');
  const layersEl = document.getElementById('explode-layers-stack');
  const isoDetailEl = document.getElementById('iso-detail');

  function setLayer(index) {
    const layer = ISO_LAYERS[index] || ISO_LAYERS[0];
    layersEl?.querySelectorAll('.explode-layer').forEach((plate) => {
      const isMatch = Number(plate.getAttribute('data-iso-idx')) === index;
      plate.classList.toggle('is-active', isMatch);
      plate.setAttribute('aria-pressed', String(isMatch));
    });
    if (isoDetailEl) {
      isoDetailEl.innerHTML = `
        <div class="iso-detail-head">
          <h4>${escapeHtml(layer.title)}</h4>
          <span class="tag tag-accent">${escapeHtml(layer.code)} · ${escapeHtml(layer.badge)}</span>
        </div>
        <p>${escapeHtml(layer.description)}</p>
        <div class="iso-tags">${layer.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}</div>
      `;
    }
  }

  function setProcessStep(stepId) {
    const step = PROCESS_STEPS.find((s) => s.id === stepId) || PROCESS_STEPS[0];
    stepperEl?.querySelectorAll('.process-step-btn').forEach((btn) => {
      const active = btn.getAttribute('data-step-id') === step.id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (detailEl) {
      detailEl.innerHTML = `
        <h4>${escapeHtml(step.num)} · ${escapeHtml(step.detailTitle)}</h4>
        <p>${escapeHtml(step.detailBody)}</p>
        <ul class="detail-checklist">
          ${step.deliverables.map((d) => `<li><i data-lucide="check-circle-2"></i><span>${escapeHtml(d)}</span></li>`).join('')}
        </ul>
      `;
    }
    setLayer(step.isoLayer);
    refreshIcons();
  }

  if (stepperEl) {
    stepperEl.innerHTML = PROCESS_STEPS.map(
      (s, i) => `
        <button type="button" class="process-step-btn spotlight-card${i === 0 ? ' is-active' : ''}" data-step-id="${escapeHtml(s.id)}" aria-pressed="${i === 0}">
          <span class="step-num">${escapeHtml(s.num)}</span>
          <div>
            <div class="step-title">${escapeHtml(s.title)}</div>
            <div class="step-desc">${escapeHtml(s.shortDesc)}</div>
          </div>
          <span class="step-duration">${escapeHtml(s.duration)}</span>
        </button>
      `
    ).join('');

    stepperEl.querySelectorAll('.process-step-btn').forEach((btn) => {
      btn.addEventListener('click', () => setProcessStep(btn.getAttribute('data-step-id')));
    });
  }

  if (layersEl) {
    // Render top-down visual order: L04 Interface down to L01 Infra
    layersEl.innerHTML = [...ISO_LAYERS].reverse().map((l, posIdx) => {
      const realIdx = ISO_LAYERS.findIndex((x) => x.id === l.id);
      return `
        <button type="button" class="explode-layer${realIdx === 0 ? ' is-active' : ''}" style="--layer-pos:${posIdx}" data-iso-idx="${realIdx}" aria-pressed="${realIdx === 0}">
          <div>
            <span class="explode-layer-code">${escapeHtml(l.code)}</span>
            <span class="explode-layer-title">${escapeHtml(l.title)}</span>
          </div>
          <span class="explode-layer-badge">${escapeHtml(l.badge)}</span>
        </button>
      `;
    }).join('');

    layersEl.querySelectorAll('.explode-layer').forEach((btn) => {
      const idx = Number(btn.getAttribute('data-iso-idx'));
      btn.addEventListener('click', () => setLayer(idx));
      btn.addEventListener('mouseenter', () => setLayer(idx));
    });
  }

  setProcessStep(PROCESS_STEPS[0].id);
  initExplodedArchitectureScroll();
}

/* Categorized Tech Stack */
export function initTechStack() {
  const grid = document.getElementById('stack-grid');
  const filters = document.querySelectorAll('[data-stack-filter]');

  function renderStack(cat = 'all') {
    if (!grid) return;
    const list = cat === 'all' ? TECH_STACK : TECH_STACK.filter((tItem) => tItem.category === cat);
    grid.innerHTML = list
      .map(
        (item) => `
        <div class="stack-card spotlight-card panel-swap-anim" style="--brand-glow:${escapeHtml(item.color)}">
          <span class="stack-glyph" style="color:${escapeHtml(item.color)}">
            <svg viewBox="0 0 24 24" aria-hidden="true">${item.glyph}</svg>
          </span>
          <div>
            <div class="stack-name">${escapeHtml(item.name)}</div>
            <div class="stack-cat">${escapeHtml(item.role)}</div>
          </div>
        </div>
      `
      )
      .join('');
  }

  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-stack-filter') || 'all';
      filters.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderStack(cat);
      refreshScrollTriggers();
    });
  });

  renderStack('all');
}

/* Searchable Next Tools Hub */
export function initToolsHub() {
  const grid = document.getElementById('tools-grid');
  const search = document.getElementById('tools-search');
  const filters = document.querySelectorAll('[data-tool-filter]');
  let activeCat = 'all';

  function renderTools() {
    if (!grid) return;
    const q = (search?.value || '').trim().toLowerCase();
    const list = NEXT_TOOLS.filter((tool) => {
      const matchCat = activeCat === 'all' || tool.category === activeCat;
      const matchQ = !q || tool.name.toLowerCase().includes(q) || tool.desc.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    const countBadge = document.getElementById('tools-count-badge');
    if (countBadge) {
      countBadge.textContent = `Showing ${list.length} tool${list.length === 1 ? '' : 's'}`;
    }

    if (!list.length) {
      grid.innerHTML = `<div class="empty-state"><p>No tools found matching “${escapeHtml(q)}”.</p><button type="button" class="btn btn-secondary btn-sm" id="reset-tools">Show all 21 tools</button></div>`;
      document.getElementById('reset-tools')?.addEventListener('click', () => {
        if (search) search.value = '';
        activeCat = 'all';
        filters.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-tool-filter') === 'all'));
        renderTools();
      });
      return;
    }

    grid.innerHTML = list
      .map(
        (tool) => `
        <a class="tool-card spotlight-card" data-cursor="OPEN" href="${BRAND.toolsUrl}${escapeHtml(tool.slug)}" target="_blank" rel="noopener noreferrer">
          <div class="tool-card-info">
            <span class="tool-icon"><i data-lucide="${escapeHtml(tool.icon)}"></i></span>
            <div>
              <div class="tool-name">${escapeHtml(tool.name)}</div>
              <div class="tool-desc">${escapeHtml(tool.desc)}</div>
            </div>
          </div>
          <i data-lucide="arrow-up-right" class="tool-arrow"></i>
        </a>
      `
      )
      .join('');
    refreshIcons();
  }

  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.getAttribute('data-tool-filter') || 'all';
      filters.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderTools();
    });
  });

  search?.addEventListener('input', renderTools);
  renderTools();
}

export function initFaqAccordion(faqListEl) {
  if (!faqListEl) return;
  const items = Array.from(faqListEl.querySelectorAll('.faq-item'));

  items.forEach((item) => {
    const trigger = item.querySelector('.faq-trigger');
    trigger?.addEventListener('click', () => {
      const isOpen = item.getAttribute('data-open') === 'true';
      items.forEach((other) => {
        other.setAttribute('data-open', 'false');
        other.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.setAttribute('data-open', 'true');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });
}
