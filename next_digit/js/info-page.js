/* Sub-page Router & Renderer for info.html?page=about|blog|careers|privacy|contact */

import { BRAND, ABOUT_DATA, BLOG_POSTS, CAREERS, PRIVACY_SECTIONS } from './data.js';
import { escapeHtml, initGlobalControls, refreshIcons, showToast } from './ui.js';
import { initParallaxAndTilt, attachTiltListeners } from './parallax-3d.js';
import { initCursorAndSpotlights } from './cursor.js';

const PAGE_META = {
  about: {
    title: 'About Next Digit',
    subtitle: 'Our mission, engineering values, and the team building resilient software from Dhaka for global partners.'
  },
  blog: {
    title: 'Engineering Blog',
    subtitle: 'Field notes on Edge AI, zero-trust APIs, flash-sale architecture, mobile sync, and high-craft interfaces.'
  },
  careers: {
    title: 'Open Careers',
    subtitle: 'Join a focused software studio shipping production web, mobile, AI, and cloud platforms.'
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Transparent summary of how Next Digit handles project inquiries, applications, and browser preferences.'
  },
  contact: {
    title: 'Contact Our Desk',
    subtitle: 'Reach our Dhaka studio directly for new builds, architecture reviews, or ongoing support.'
  }
};

function getCurrentPage() {
  const params = new URLSearchParams(window.location.search);
  const page = (params.get('page') || 'about').toLowerCase();
  return PAGE_META[page] ? page : 'about';
}

function renderAbout(container) {
  container.innerHTML = `
    <div class="card-grid-2" style="margin-bottom:var(--space-10);">
      <div class="info-card">
        <span class="tag tag-primary" style="width:fit-content;">Mission</span>
        <h3>Practical Innovation</h3>
        <p>${escapeHtml(ABOUT_DATA.mission)}</p>
      </div>
      <div class="info-card">
        <span class="tag tag-accent" style="width:fit-content;">Vision</span>
        <h3>Global Engineering Standard</h3>
        <p>${escapeHtml(ABOUT_DATA.vision)}</p>
      </div>
    </div>

    <div class="section-header">
      <h2>Core values</h2>
      <p class="section-lead">The principles guiding every architecture review, sprint demo, and client launch.</p>
    </div>
    <div class="card-grid-3" style="margin-bottom:var(--space-12);">
      ${ABOUT_DATA.values
        .map(
          (v) => `
          <div class="info-card">
            <div class="service-icon-wrap"><i data-lucide="${escapeHtml(v.icon)}"></i></div>
            <h3>${escapeHtml(v.title)}</h3>
            <p>${escapeHtml(v.desc)}</p>
          </div>
        `
        )
        .join('')}
    </div>

    <div class="section-header">
      <h2>Meet the team</h2>
      <p class="section-lead">Leadership and senior builders powering Next Digit platforms.</p>
    </div>
    <div class="card-grid-2">
      ${ABOUT_DATA.team
        .map(
          (m) => `
          <div class="info-card tilt-card" data-tilt data-tilt-max="4">
            <div style="display:flex;align-items:center;gap:1rem;">
              <span class="team-avatar">${escapeHtml(m.initials)}</span>
              <div>
                <h3>${escapeHtml(m.name)}</h3>
                <span class="tag" style="margin-top:0.25rem;">${escapeHtml(m.role)}</span>
              </div>
            </div>
            <p>${escapeHtml(m.bio)}</p>
          </div>
        `
        )
        .join('')}
    </div>
  `;
}

function renderBlog(container) {
  const dialog = document.getElementById('info-dialog');
  const dTitle = document.getElementById('info-dialog-title');
  const dMeta = document.getElementById('info-dialog-meta');
  const dBody = document.getElementById('info-dialog-body');

  container.innerHTML = `
    <div class="card-grid-3">
      ${BLOG_POSTS.map(
        (post) => `
          <article class="info-card tilt-card" data-tilt data-tilt-max="4">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
              <span class="tag tag-primary">${escapeHtml(post.category)}</span>
              <span class="mono" style="font-size:0.72rem;color:var(--muted);">${escapeHtml(post.readTime)}</span>
            </div>
            <h3>${escapeHtml(post.title)}</h3>
            <p>${escapeHtml(post.excerpt)}</p>
            <div style="margin-top:auto;padding-top:0.75rem;border-top:1px solid var(--border-subtle);display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
              <span style="font-size:0.78rem;color:var(--muted);">${escapeHtml(post.date)}</span>
              <button type="button" class="btn btn-ghost btn-sm" data-open-post="${escapeHtml(post.id)}" style="color:var(--primary);padding-right:0;">
                Read article <i data-lucide="arrow-right"></i>
              </button>
            </div>
          </article>
        `
      ).join('')}
    </div>
  `;

  container.querySelectorAll('[data-open-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const post = BLOG_POSTS.find((p) => p.id === btn.getAttribute('data-open-post'));
      if (!post || !dialog) return;
      dTitle.textContent = post.title;
      dMeta.innerHTML = `<span class="tag tag-primary">${escapeHtml(post.category)}</span> <span class="tag">${escapeHtml(post.date)}</span> <span class="tag">${escapeHtml(post.readTime)}</span>`;
      dBody.innerHTML = post.body.map((para) => `<p>${escapeHtml(para)}</p>`).join('');
      document.documentElement.classList.add('dialog-open');
      dialog.showModal();
    });
  });
}

function renderCareers(container) {
  const dialog = document.getElementById('info-dialog');
  const dTitle = document.getElementById('info-dialog-title');
  const dMeta = document.getElementById('info-dialog-meta');
  const dBody = document.getElementById('info-dialog-body');

  container.innerHTML = `
    <div class="card-grid-2">
      ${CAREERS.map(
        (job) => `
          <article class="info-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
              <span class="tag tag-accent">${escapeHtml(job.dept)}</span>
              <span style="font-size:0.78rem;color:var(--muted);">${escapeHtml(job.type)}</span>
            </div>
            <h3>${escapeHtml(job.title)}</h3>
            <p>${escapeHtml(job.summary)}</p>
            <ul class="service-deliverables">
              ${job.requirements.map((r) => `<li><i data-lucide="check"></i><span>${escapeHtml(r)}</span></li>`).join('')}
            </ul>
            <div style="margin-top:0.5rem;">
              <button type="button" class="btn btn-primary btn-sm" data-apply-job="${escapeHtml(job.id)}">
                Apply now <i data-lucide="send"></i>
              </button>
            </div>
          </article>
        `
      ).join('')}
    </div>
  `;

  container.querySelectorAll('[data-apply-job]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const job = CAREERS.find((j) => j.id === btn.getAttribute('data-apply-job'));
      if (!job || !dialog) return;
      dTitle.textContent = `Apply — ${job.title}`;
      dMeta.innerHTML = `<span class="tag tag-accent">${escapeHtml(job.dept)}</span> <span class="tag">${escapeHtml(job.type)}</span>`;
      dBody.innerHTML = `
        <form id="career-apply-form" style="display:flex;flex-direction:column;gap:1rem;">
          <div class="form-row-2">
            <div class="field">
              <label for="apply-name">Full name</label>
              <input id="apply-name" class="input" type="text" required placeholder="Your name">
            </div>
            <div class="field">
              <label for="apply-email">Email</label>
              <input id="apply-email" class="input" type="email" required placeholder="you@domain.com">
            </div>
          </div>
          <div class="field">
            <label for="apply-link">Portfolio / GitHub / LinkedIn URL</label>
            <input id="apply-link" class="input" type="url" placeholder="https://github.com/username">
          </div>
          <div class="field">
            <label for="apply-note">Short note</label>
            <textarea id="apply-note" class="textarea" required placeholder="Share a highlight of something you shipped."></textarea>
          </div>
          <div style="display:flex;gap:0.75rem;flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary"><i data-lucide="mail"></i> Prepare Application Email</button>
          </div>
        </form>
      `;
      document.documentElement.classList.add('dialog-open');
      dialog.showModal();
      refreshIcons();

      document.getElementById('career-apply-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('apply-name').value.trim();
        const email = document.getElementById('apply-email').value.trim();
        const link = document.getElementById('apply-link').value.trim();
        const note = document.getElementById('apply-note').value.trim();
        const body = `Role: ${job.title}\nName: ${name}\nEmail: ${email}\nPortfolio: ${link || 'N/A'}\n\nNote:\n${note}`;
        const mailto = `mailto:${BRAND.email}?subject=${encodeURIComponent(`Application: ${job.title}`)}&body=${encodeURIComponent(body)}`;
        showToast('Opening email draft for your application');
        window.location.href = mailto;
        dialog.close();
      });
    });
  });
}

function renderPrivacy(container) {
  container.innerHTML = `
    <article class="policy-article">
      ${PRIVACY_SECTIONS.map(
        (sec) => `
          <section class="policy-block">
            <h3>${escapeHtml(sec.title)}</h3>
            <p>${escapeHtml(sec.body)}</p>
          </section>
        `
      ).join('')}
      <p style="font-size:0.84rem;color:var(--muted);">Last updated: July 2026 · Privacy inquiries: <a href="mailto:${escapeHtml(BRAND.privacyEmail)}" style="color:var(--primary);text-decoration:underline;">${escapeHtml(BRAND.privacyEmail)}</a></p>
    </article>
  `;
}

function renderContact(container) {
  container.innerHTML = `
    <div class="card-grid-2">
      <div class="info-card">
        <h3>Direct Channels</h3>
        <div class="contact-info-list" style="margin-top:0.5rem;">
          <a class="contact-row" href="mailto:${escapeHtml(BRAND.email)}">
            <span class="contact-row-icon"><i data-lucide="mail"></i></span>
            <div>
              <div class="contact-row-label">Email</div>
              <div class="contact-row-val">${escapeHtml(BRAND.email)}</div>
            </div>
          </a>
          <a class="contact-row" href="tel:${escapeHtml(BRAND.phone)}">
            <span class="contact-row-icon"><i data-lucide="phone"></i></span>
            <div>
              <div class="contact-row-label">Phone / WhatsApp</div>
              <div class="contact-row-val tabular-nums">${escapeHtml(BRAND.phoneDisplay)}</div>
            </div>
          </a>
          <div class="contact-row">
            <span class="contact-row-icon"><i data-lucide="map-pin"></i></span>
            <div>
              <div class="contact-row-label">Studio Address</div>
              <div class="contact-row-val">${escapeHtml(BRAND.address)}</div>
            </div>
          </div>
          <div class="contact-row">
            <span class="contact-row-icon"><i data-lucide="clock"></i></span>
            <div>
              <div class="contact-row-label">Working Hours</div>
              <div class="contact-row-val">${escapeHtml(BRAND.hours)}</div>
            </div>
          </div>
        </div>
      </div>
      <div class="info-card">
        <h3>Start a Scoped Project Brief</h3>
        <p>Use our interactive project brief builder on the landing page to pick target services, timeline, and share directly via email or WhatsApp.</p>
        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;margin-top:0.75rem;">
          <a href="index.html#contact" class="btn btn-primary"><i data-lucide="arrow-right"></i> Open Brief Builder</a>
          <a href="${escapeHtml(BRAND.whatsapp)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary"><i data-lucide="message-circle"></i> Chat on WhatsApp</a>
        </div>
      </div>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  const page = getCurrentPage();
  const meta = PAGE_META[page];

  document.title = `${meta.title} — Next Digit`;
  const titleEl = document.getElementById('subpage-title');
  const subEl = document.getElementById('subpage-subtitle');
  const contentEl = document.getElementById('subpage-content');
  const dialog = document.getElementById('info-dialog');
  const dialogClose = document.getElementById('info-dialog-close');
  const dialogCloseFooter = document.getElementById('info-dialog-close-footer');

  if (titleEl) titleEl.textContent = meta.title;
  if (subEl) subEl.textContent = meta.subtitle;

  document.querySelectorAll('[data-page-tab]').forEach((tab) => {
    const active = tab.getAttribute('data-page-tab') === page;
    tab.classList.toggle('is-active', active);
    if (active) tab.setAttribute('aria-current', 'page');
  });

  if (contentEl) {
    if (page === 'about') renderAbout(contentEl);
    else if (page === 'blog') renderBlog(contentEl);
    else if (page === 'careers') renderCareers(contentEl);
    else if (page === 'privacy') renderPrivacy(contentEl);
    else renderContact(contentEl);
  }

  dialog?.addEventListener('close', () => {
    document.documentElement.classList.remove('dialog-open');
  });
  dialogClose?.addEventListener('click', () => dialog?.close());
  dialogCloseFooter?.addEventListener('click', () => dialog?.close());
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  // Footer socials
  const socialRow = document.getElementById('footer-socials');
  if (socialRow) {
    socialRow.innerHTML = BRAND.socials.map(
      (s) => `<a class="social-link" href="${escapeHtml(s.url)}" aria-label="${escapeHtml(s.name)}" ${s.url.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''}><i data-lucide="${escapeHtml(s.icon)}"></i></a>`
    ).join('');
  }

  initGlobalControls();
  initParallaxAndTilt();
  initCursorAndSpotlights();
  attachTiltListeners(document);
  refreshIcons();
});
