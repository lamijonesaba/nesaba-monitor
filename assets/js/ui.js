/* ============================================================
   ui.js — helper tampilan: ikon, escape, toast, modal, chart
   ============================================================ */
(function () {
  'use strict';

  const ICONS = {
    dash: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM13 3v6h8V3zM3 21h8v-6H3z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13A4 4 0 0 1 16 11"/>',
    classes: '<path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
    journal: '<path d="M4 4h16v16H4z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.51 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.51-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.51 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9V9a1.7 1.7 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };

  const UI = {
    icon(name, cls) {
      return `<svg class="${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
    },
    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    initials(name) {
      return String(name || '?').replace(/[^A-Za-z\u00C0-\u024F ]/g, '').trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase() || '?';
    },
    avatar(name, cls) {
      return `<div class="avatar ${cls || ''}">${UI.esc(UI.initials(name))}</div>`;
    },
    pctLabel(p) {
      if (p >= 100) return { text: 'Hadir Penuh', cls: 'ok' };
      if (p <= 0) return { text: 'Tidak Hadir', cls: 'danger' };
      return { text: 'Hadir Sebagian', cls: 'warn' };
    },
    jamText(period) {
      const p = window.DB_UTIL.PERIODE[period - 1];
      return p ? `Jam ke-${period} (${p.mulai}-${p.selesai})` : `Jam ke-${period}`;
    },
    toast(msg) {
      let t = document.querySelector('.toast');
      if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
      t.textContent = msg;
      requestAnimationFrame(() => t.classList.add('show'));
      clearTimeout(UI._tt);
      UI._tt = setTimeout(() => t.classList.remove('show'), 2600);
    },
    modal({ title, body, footer, onOpen }) {
      const back = document.createElement('div');
      back.className = 'modal-back';
      back.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true" aria-label="${UI.esc(title)}">
          <div class="modal-head">
            <h3>${UI.esc(title)}</h3>
            <button class="icon-btn" data-close aria-label="Tutup">${UI.icon('x')}</button>
          </div>
          <div class="modal-body">${body}</div>
          ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
        </div>`;
      document.body.appendChild(back);
      const close = () => { back.remove(); document.removeEventListener('keydown', onKey); };
      const onKey = (e) => { if (e.key === 'Escape') close(); };
      document.addEventListener('keydown', onKey);
      back.addEventListener('click', (e) => { if (e.target === back) close(); });
      back.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
      if (onOpen) onOpen(back, close);
      return { el: back, close };
    },
    confirm(msg) { return window.confirm(msg); },

    /* chart registry: hancurkan chart lama di canvas yang sama */
    _charts: {},
    chart(canvasId, config) {
      const c = document.getElementById(canvasId);
      if (!c) return null;
      if (UI._charts[canvasId]) { try { UI._charts[canvasId].destroy(); } catch (e) {} }
      const isDark = document.documentElement.classList.contains('dark');
      const grid = isDark ? 'rgba(148,163,184,.15)' : 'rgba(100,116,139,.14)';
      const tick = isDark ? '#94a3b8' : '#64748b';
      const baseOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0f172a', padding: 10, cornerRadius: 10, displayColors: false,
            titleFont: { size: 11 }, bodyFont: { size: 11 }
          }
        },
        scales: config.type === 'doughnut' ? {} : {
          x: { grid: { display: false }, ticks: { color: tick, font: { size: 10 } } },
          y: { beginAtZero: true, grid: { color: grid }, border: { display: false }, ticks: { color: tick, font: { size: 10 }, precision: 0 } }
        }
      };
      /* gabung options dalam: options.plugins & options.scales */
      const opts = Object.assign({}, baseOptions);
      if (config.options) {
        opts.plugins = Object.assign({}, baseOptions.plugins, config.options.plugins || {});
        opts.scales = Object.assign({}, baseOptions.scales, config.options.scales || {});
        Object.keys(config.options).forEach((k) => { if (k !== 'plugins' && k !== 'scales') opts[k] = config.options[k]; });
      }
      UI._charts[canvasId] = new Chart(c.getContext('2d'), { type: config.type, data: config.data, options: opts });
      return UI._charts[canvasId];
    },
    destroyCharts() {
      Object.keys(UI._charts).forEach((k) => { try { UI._charts[k].destroy(); } catch (e) {} });
      UI._charts = {};
    }
  };

  window.UI = UI;
})();
