/* Interactive Project Scope Estimator & Validated Contact Form */

import { BRAND } from './data.js';
import { escapeHtml, refreshIcons, showToast } from './ui.js';

const SCOPE_SERVICES = [
  'Custom Software',
  'Web Platform',
  'Mobile App',
  'E-Commerce',
  'AI / Analytics',
  'Cloud & DevOps',
  'Desktop App',
  'UI/UX Redesign'
];

const SCOPE_TIMELINES = [
  'ASAP (4–8 wks)',
  'Standard (2–3 mo)',
  'Enterprise (4–6+ mo)',
  'Exploring scope'
];

export function initProjectEstimatorForm() {
  const form = document.getElementById('project-form');
  const servicesGroup = document.getElementById('scope-services');
  const timelineGroup = document.getElementById('scope-timelines');
  const previewEl = document.getElementById('brief-preview');
  const successBox = document.getElementById('form-success-panel');
  if (!form) return;

  const selectedServices = new Set(['Web Platform']);
  let selectedTimeline = SCOPE_TIMELINES[1];

  function updateBriefPreview() {
    if (!previewEl) return;
    const servicesList = selectedServices.size ? Array.from(selectedServices).join(', ') : 'General consultation';
    previewEl.textContent = `SCOPE: ${servicesList}  |  TIMELINE: ${selectedTimeline}`;
  }

  if (servicesGroup) {
    servicesGroup.innerHTML = SCOPE_SERVICES.map(
      (srv) => `
        <button type="button" class="scope-chip${selectedServices.has(srv) ? ' is-selected' : ''}" data-scope-service="${escapeHtml(srv)}" aria-pressed="${selectedServices.has(srv)}">
          ${escapeHtml(srv)}
        </button>
      `
    ).join('');

    servicesGroup.querySelectorAll('[data-scope-service]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const name = btn.getAttribute('data-scope-service');
        if (selectedServices.has(name)) {
          selectedServices.delete(name);
        } else {
          selectedServices.add(name);
        }
        const active = selectedServices.has(name);
        btn.classList.toggle('is-selected', active);
        btn.setAttribute('aria-pressed', String(active));
        updateBriefPreview();
      });
    });
  }

  if (timelineGroup) {
    timelineGroup.innerHTML = SCOPE_TIMELINES.map(
      (tl) => `
        <button type="button" class="scope-chip${tl === selectedTimeline ? ' is-selected' : ''}" data-scope-timeline="${escapeHtml(tl)}" aria-pressed="${tl === selectedTimeline}">
          ${escapeHtml(tl)}
        </button>
      `
    ).join('');

    timelineGroup.querySelectorAll('[data-scope-timeline]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedTimeline = btn.getAttribute('data-scope-timeline');
        timelineGroup.querySelectorAll('[data-scope-timeline]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-selected', active);
          b.setAttribute('aria-pressed', String(active));
        });
        updateBriefPreview();
      });
    });
  }

  updateBriefPreview();

  const nameInput = document.getElementById('contact-name');
  const emailInput = document.getElementById('contact-email');
  const msgInput = document.getElementById('contact-message');
  const errName = document.getElementById('err-name');
  const errEmail = document.getElementById('err-email');
  const errMsg = document.getElementById('err-message');

  function clearError(input, errEl) {
    input?.setAttribute('aria-invalid', 'false');
    if (errEl) errEl.textContent = '';
  }

  nameInput?.addEventListener('input', () => clearError(nameInput, errName));
  emailInput?.addEventListener('input', () => clearError(emailInput, errEmail));
  msgInput?.addEventListener('input', () => clearError(msgInput, errMsg));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let valid = true;

    const name = (nameInput?.value || '').trim();
    const email = (emailInput?.value || '').trim();
    const msg = (msgInput?.value || '').trim();

    if (name.length < 2) {
      nameInput?.setAttribute('aria-invalid', 'true');
      if (errName) errName.textContent = 'Please enter your name.';
      valid = false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      emailInput?.setAttribute('aria-invalid', 'true');
      if (errEmail) errEmail.textContent = 'Please enter a valid email address.';
      valid = false;
    }

    if (msg.length < 10) {
      msgInput?.setAttribute('aria-invalid', 'true');
      if (errMsg) errMsg.textContent = 'Tell us briefly about your project (at least 10 characters).';
      valid = false;
    }

    if (!valid) return;

    const servicesText = selectedServices.size ? Array.from(selectedServices).join(', ') : 'General consultation';
    const summaryText = `Hi Next Digit,\n\nName: ${name}\nEmail: ${email}\nServices: ${servicesText}\nTimeline: ${selectedTimeline}\n\nDetails:\n${msg}`;
    const mailtoHref = `mailto:${BRAND.email}?subject=${encodeURIComponent(`Project Brief: ${servicesText}`)}&body=${encodeURIComponent(summaryText)}`;
    const waHref = `${BRAND.whatsapp}?text=${encodeURIComponent(summaryText)}`;

    form.hidden = true;
    if (successBox) {
      successBox.hidden = false;
      successBox.innerHTML = `
        <div style="display:flex;align-items:center;gap:0.5rem;">
          <i data-lucide="check-circle-2" style="color:var(--success);width:20px;height:20px;"></i>
          <h3>Project brief prepared</h3>
        </div>
        <p style="color:var(--ink-secondary);font-size:0.9rem;">Thanks, ${escapeHtml(name)}. Your structured brief is ready—send it directly via email or WhatsApp, or copy it for your records.</p>
        <div class="brief-preview" style="white-space:pre-wrap;">${escapeHtml(summaryText)}</div>
        <div class="form-success-actions">
          <a href="${mailtoHref}" class="btn btn-primary btn-sm"><i data-lucide="mail"></i> Send via Email</a>
          <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm"><i data-lucide="message-circle"></i> Send on WhatsApp</a>
          <button type="button" class="btn btn-ghost btn-sm" id="copy-brief-btn"><i data-lucide="copy"></i> Copy Brief</button>
          <button type="button" class="btn btn-ghost btn-sm" id="new-brief-btn">Edit Brief</button>
        </div>
      `;
      refreshIcons();

      document.getElementById('copy-brief-btn')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(summaryText);
          showToast('Brief copied to clipboard');
        } catch (_err) {
          showToast('Select the text to copy');
        }
      });

      document.getElementById('new-brief-btn')?.addEventListener('click', () => {
        successBox.hidden = true;
        form.hidden = false;
      });
    }
  });
}
