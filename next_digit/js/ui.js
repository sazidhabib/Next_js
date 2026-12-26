/* Interactive UI Controllers — Theme, Language, Drawer, Filters, Dialogs & Support Dock */

import { BRAND, HERO_MODES, SERVICES, INDUSTRIES, CASE_STUDIES, PROCESS_STEPS, ISO_LAYERS, TECH_STACK, NEXT_TOOLS } from './data.js';
import { applyLanguage, getSavedLang, t } from './i18n.js';
import { attachTiltListeners } from './parallax-3d.js';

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
  return 'dark'; // Dark default per studio aesthetic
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
  // Initial theme
  applyTheme(getSavedTheme(), onThemeChange);
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      applyTheme(current === 'dark' ? 'light' : 'dark', onThemeChange);
    });
  });

  // Initial language
  applyLanguage(getSavedLang());
  document.querySelectorAll('[data-lang-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = document.documentElement.lang === 'bn' ? 'bn' : 'en';
      const next = current === 'en' ? 'bn' : 'en';
      applyLanguage(next);
      showToast(next === 'bn' ? 'বাংলা ভাষায় পরিবর্তিত হয়েছে' : 'Switched to English');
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
    if (e.key === 'Escape') {
      setDrawerOpen(false);
    }
  });

  // Support Dock (STRICTLY closed on initial load — never auto-opens)
  const dockFab = document.getElementById('dock-fab');
  const dockPanel = document.getElementById('dock-panel');
  const dockClose = document.getElementById('dock-close');
  const dockMsg = document.getElementById('dock-message');
  const backToTop = document.getElementById('back-to-top');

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
      if (dockMsg && QUICK_REPLIES[key]) {
        dockMsg.textContent = QUICK_REPLIES[key];
      }
    });
  });

  backToTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* Hero Capability Switcher wired to 3D Morph Engine */
export function initHeroHud(getHero3D) {
  const modeContainer = document.getElementById('hud-mode-grid');
  const topoCode = document.getElementById('hud-topology-code');
  const readoutDesc = document.getElementById('hud-readout-desc');
  const readoutMetrics = document.getElementById('hud-metrics');
  if (!modeContainer) return;

  function renderMode(modeId) {
    const mode = HERO_MODES.find((m) => m.id === modeId) || HERO_MODES[0];

    modeContainer.querySelectorAll('.hud-mode-btn').forEach((btn) => {
      const active = btn.getAttribute('data-hero-mode') === mode.id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (topoCode) topoCode.textContent = mode.topology;
    if (readoutDesc) {
      readoutDesc.textContent = mode.description;
      readoutDesc.classList.remove('panel-swap-anim');
      void readoutDesc.offsetWidth;
      readoutDesc.classList.add('panel-swap-anim');
    }
    if (readoutMetrics) {
      readoutMetrics.innerHTML = mode.metrics
        .map(
          (m) => `
          <div class="hud-metric">
            <div class="hud-metric-val">${escapeHtml(m.value)}</div>
            <div class="hud-metric-key">${escapeHtml(m.key)}</div>
          </div>`
        )
        .join('');
    }

    const engine = typeof getHero3D === 'function' ? getHero3D() : null;
    engine?.setMode(mode.id);
  }

  modeContainer.innerHTML = HERO_MODES.map(
    (m, i) => `
      <button type="button" class="hud-mode-btn${i === 0 ? ' is-active' : ''}" data-hero-mode="${escapeHtml(m.id)}" aria-pressed="${i === 0}">
        <span class="hud-mode-head"><i data-lucide="${escapeHtml(m.icon)}"></i> ${escapeHtml(m.label)}</span>
        <span class="hud-mode-sub">${escapeHtml(m.subtitle)}</span>
      </button>
    `
  ).join('');

  modeContainer.querySelectorAll('.hud-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => renderMode(btn.getAttribute('data-hero-mode')));
  });

  renderMode(HERO_MODES[0].id);
  refreshIcons();
}

/* Unified Services & Searchable Industries Matrix */
export function initServicesAndIndustries() {
  const servicesGrid = document.getElementById('services-grid');
  const serviceFilters = document.querySelectorAll('[data-service-filter]');

  function renderServices(cat = 'all') {
    if (!servicesGrid) return;
    const list = cat === 'all' ? SERVICES : SERVICES.filter((s) => s.category === cat);
    servicesGrid.innerHTML = list
      .map(
        (s) => `
        <article class="service-card panel-swap-anim">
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
      .map(
        (ind) => `<span class="industry-chip"><i data-lucide="${escapeHtml(ind.icon)}"></i> ${escapeHtml(ind.name)}</span>`
      )
      .join('');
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

/* Build crisp technical architecture SVG diagram for Case Studies */
function buildArchitectureSvg(nodes, compact = false) {
  const width = 680;
  const height = compact ? 116 : 150;
  const count = nodes.length;
  const boxW = 140;
  const boxH = compact ? 64 : 76;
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
          <text x="${cx}" y="${y + (compact ? 35 : 40)}" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700" font-family="var(--font-display)">${escapeHtml(n.label)}</text>
          <text x="${cx}" y="${y + (compact ? 51 : 58)}" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="var(--font-mono)">${escapeHtml(n.sub)}</text>
        </g>
        ${arrow}
      `;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="System architecture flow diagram">${rects}</svg>`;
}

/* Case Studies Grid (3D Tilt) + Native <dialog> Architecture Drawer */
export function initCaseStudies() {
  const grid = document.getElementById('cases-grid');
  const filters = document.querySelectorAll('[data-case-filter]');
  const dialog = document.getElementById('case-dialog');
  const dialogTitle = document.getElementById('case-dialog-title');
  const dialogMeta = document.getElementById('case-dialog-meta');
  const dialogBody = document.getElementById('case-dialog-body');
  const dialogClose = document.getElementById('case-dialog-close');

  function openCaseDialog(id) {
    const cs = CASE_STUDIES.find((c) => c.id === id);
    if (!cs || !dialog) return;

    dialogTitle.textContent = cs.title;
    dialogMeta.innerHTML = `<span class="tag tag-primary">${escapeHtml(cs.categoryLabel)}</span> <span class="tag">${escapeHtml(cs.timeline)}</span> <span class="tag tag-accent">${escapeHtml(cs.metric)}</span>`;
    dialogBody.innerHTML = `
      <div class="arch-diagram-box">
        ${buildArchitectureSvg(cs.diagramNodes, false)}
      </div>
      <div class="outcome-grid">
        ${cs.outcomes.map((o) => `<div class="outcome-box"><strong>${escapeHtml(o.value)}</strong><span>${escapeHtml(o.label)}</span></div>`).join('')}
      </div>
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
    dialog.showModal();
    refreshIcons();
  }

  dialogClose?.addEventListener('click', () => dialog?.close());
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  function renderCases(filter = 'all') {
    if (!grid) return;
    const list = filter === 'all' ? CASE_STUDIES : CASE_STUDIES.filter((c) => c.category === filter);
    grid.innerHTML = list
      .map(
        (c) => `
        <button type="button" class="case-card tilt-card panel-swap-anim" data-tilt data-tilt-max="6" data-case-open="${escapeHtml(c.id)}">
          <div class="case-card-top tilt-lift-sm">
            <span class="tag tag-primary">${escapeHtml(c.categoryLabel)}</span>
            <span class="case-metric-highlight">${escapeHtml(c.metric)}</span>
          </div>
          <div class="case-visual tilt-lift-sm">
            ${buildArchitectureSvg(c.diagramNodes, true)}
          </div>
          <div class="case-body tilt-lift-md">
            <h3>${escapeHtml(c.title)}</h3>
            <p>${escapeHtml(c.summary)}</p>
          </div>
          <div class="case-footer tilt-lift-sm">
            <div class="case-tags">
              ${c.stack.slice(0, 3).map((st) => `<span class="tag">${escapeHtml(st)}</span>`).join('')}
            </div>
            <span class="case-open-link">${escapeHtml(t('work.inspect'))} <i data-lucide="arrow-up-right"></i></span>
          </div>
        </button>
      `
      )
      .join('');

    grid.querySelectorAll('[data-case-open]').forEach((btn) => {
      btn.addEventListener('click', () => openCaseDialog(btn.getAttribute('data-case-open')));
    });

    attachTiltListeners(grid);
    refreshIcons();
  }

  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-case-filter') || 'all';
      filters.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderCases(cat);
    });
  });

  renderCases('all');
}

/* Interactive 4-Step Process + 3D Isometric Architecture Stack */
export function initProcessAndIsoStack() {
  const stepperEl = document.getElementById('process-stepper');
  const detailEl = document.getElementById('process-detail');
  const isoStackEl = document.getElementById('iso-stack');
  const isoDetailEl = document.getElementById('iso-detail');

  function setIsoLayer(index) {
    const layer = ISO_LAYERS[index] || ISO_LAYERS[0];
    isoStackEl?.querySelectorAll('.iso-plate').forEach((plate, i) => {
      plate.classList.toggle('is-active', i === index);
      plate.setAttribute('aria-pressed', String(i === index));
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
    setIsoLayer(step.isoLayer);
    refreshIcons();
  }

  if (stepperEl) {
    stepperEl.innerHTML = PROCESS_STEPS.map(
      (s, i) => `
        <button type="button" class="process-step-btn${i === 0 ? ' is-active' : ''}" data-step-id="${escapeHtml(s.id)}" aria-pressed="${i === 0}">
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

  if (isoStackEl) {
    isoStackEl.innerHTML = ISO_LAYERS.map(
      (l, i) => `
        <button type="button" class="iso-plate${i === 0 ? ' is-active' : ''}" style="--layer-index:${i}" data-iso-idx="${i}" aria-pressed="${i === 0}">
          <div class="iso-plate-top">
            <span class="iso-plate-id">${escapeHtml(l.code)}</span>
            <span class="iso-plate-badge">${escapeHtml(l.badge)}</span>
          </div>
          <div>
            <div class="iso-plate-title">${escapeHtml(l.title)}</div>
            <div class="iso-plate-sub">${escapeHtml(l.subtitle)}</div>
          </div>
        </button>
      `
    ).join('');

    isoStackEl.querySelectorAll('.iso-plate').forEach((plate) => {
      const idx = Number(plate.getAttribute('data-iso-idx'));
      plate.addEventListener('click', () => setIsoLayer(idx));
      plate.addEventListener('mouseenter', () => setIsoLayer(idx));
    });
  }

  setProcessStep(PROCESS_STEPS[0].id);
}

/* Categorized Tech Stack with Accurate Inline SVG Marks */
export function initTechStack() {
  const grid = document.getElementById('stack-grid');
  const filters = document.querySelectorAll('[data-stack-filter]');

  function renderStack(cat = 'all') {
    if (!grid) return;
    const list = cat === 'all' ? TECH_STACK : TECH_STACK.filter((tItem) => tItem.category === cat);
    grid.innerHTML = list
      .map(
        (item) => `
        <div class="stack-card panel-swap-anim">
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
    });
  });

  renderStack('all');
}

/* Searchable & Categorized Next Tools Hub */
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
        <a class="tool-card" href="${BRAND.toolsUrl}${escapeHtml(tool.slug)}" target="_blank" rel="noopener noreferrer">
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

/* Exclusive Accessible FAQ Accordion */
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
