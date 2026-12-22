/* Nalia — utilitários de interface: ícones, formatação, folhas (bottom sheets), diálogos, toasts e pequenos componentes. */
(function () {
  'use strict';
  const N = window.Nalia = window.Nalia || {};
  const C = N.core = window.NaliaCore;
  // mapas compartilhados, criados cedo para que as telas possam se registrar
  N.actions = N.actions || {}; N.inputs = N.inputs || {}; N.changes = N.changes || {}; N.submits = N.submits || {};
  N.views = N.views || {}; N.flushers = N.flushers || [];

  /* ------------------------------------------------------------------ ícones */
  const ICONS = {
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>',
    calendar: '<rect x="3.5" y="4.5" width="17" height="16.5" rx="3"/><path d="M3.5 9.5h17M8 2.8v3.4M16 2.8v3.4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.9 2.9L16.2 9.6"/>',
    note: '<path d="M6.5 3h8.8L20 7.7V19a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M15 3v4.5a.5.5 0 0 0 .5.5H20M8 12.5h8M8 16h5"/>',
    more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
    'more-v': '<circle cx="12" cy="5.5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="18.5" r="1.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6.8"/><path d="M20 20l-4.2-4.2"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5l1.5-2z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
    'bell-off': '<path d="M9.5 4.6A6 6 0 0 1 18 11v4M6 16.5V11c0-.9.2-1.7.5-2.4"/><path d="M4.5 18.5H15M10 20.5a2.2 2.2 0 0 0 4 0M3 3l18 18"/>',
    star: '<path d="M12 3.4l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.7l6-.8z"/>',
    archive: '<rect x="3" y="4" width="18" height="4.5" rx="1.5"/><path d="M5 8.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V8.5M9.5 12.5h5"/>',
    trash: '<path d="M4.5 6.5h15M9.5 6.5V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.5 6.5l.8 12.2a1.6 1.6 0 0 0 1.6 1.5h6.2a1.6 1.6 0 0 0 1.6-1.5l.8-12.2M10 10.5v6M14 10.5v6"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
    edit: '<path d="M4 20h4.2L19.4 8.8a2.2 2.2 0 0 0 0-3.1l-1.1-1.1a2.2 2.2 0 0 0-3.1 0L4 15.8z"/><path d="M13.5 6.5l4 4"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.6" cy="6.5" r=".9"/><circle cx="4.6" cy="12" r=".9"/><circle cx="4.6" cy="17.5" r=".9"/>',
    'chevron-left': '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
    'chevron-right': '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
    'chevron-down': '<path d="M5.5 9.5L12 16l6.5-6.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2"/>',
    pin: '<path d="M12 21s-6.8-5.6-6.8-11a6.8 6.8 0 0 1 13.6 0c0 5.4-6.8 11-6.8 11z"/><circle cx="12" cy="10" r="2.4"/>',
    download: '<path d="M12 4v11M7.5 10.8L12 15.3l4.5-4.5M4.5 19.5h15"/>',
    upload: '<path d="M12 15.5v-11M7.5 9L12 4.5 16.5 9M4.5 19.5h15"/>',
    moon: '<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2z"/>',
    sunrise: '<path d="M6 17a6 6 0 0 1 12 0M12 5v4M4.5 11l1.6 1.6M19.5 11l-1.6 1.6M2.5 17h2M19.5 17h2M3 21h18M9.2 6.6L12 4l2.8 2.6"/>',
    sliders: '<path d="M5 20v-6M5 10V4M12 20v-9M12 7V4M19 20v-3M19 13V4M2.8 14h4.4M9.8 7h4.4M16.8 17h4.4"/>',
    grip: '<circle cx="9" cy="6" r="1.1"/><circle cx="15" cy="6" r="1.1"/><circle cx="9" cy="12" r="1.1"/><circle cx="15" cy="12" r="1.1"/><circle cx="9" cy="18" r="1.1"/><circle cx="15" cy="18" r="1.1"/>',
    'arrow-up': '<path d="M12 19V5M6 11l6-6 6 6"/>',
    'arrow-down': '<path d="M12 5v14M6 13l6 6 6-6"/>',
    restore: '<path d="M4 4.5v5h5"/><path d="M4.6 14a8 8 0 1 0 1.5-6.4L4 9.5"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5M12 16.3v.1"/>',
    leaf: '<path d="M5 19c0-8 5-13.5 14-14.5 0 9-5 14.5-14 14.5z"/><path d="M5 19c2.5-3.6 5.4-6 9-8"/>',
    home: '<path d="M4 11l8-7 8 7v8.5a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 19.5z"/><path d="M9.5 21v-6h5v6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.1"/>',
    repeat: '<path d="M17 3.5l3 3-3 3M4 11.5v-1a4 4 0 0 1 4-4h12M7 20.5l-3-3 3-3M20 12.5v1a4 4 0 0 1-4 4H4"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>'
  };
  function icon(name, size, cls) {
    return '<svg class="ic ' + (cls || '') + '" width="' + (size || 22) + '" height="' + (size || 22) +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      (ICONS[name] || '') + '</svg>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
  function debounce(fn, ms) {
    let t; const d = function () { const a = arguments; clearTimeout(t); t = setTimeout(function () { fn.apply(null, a); }, ms); };
    d.flush = function () { clearTimeout(t); }; return d;
  }

  /* ------------------------------------------------------------------ formatação (pt-BR) */
  const dfFull = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const dfMonthYear = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
  const dfMonthLong = new Intl.DateTimeFormat('pt-BR', { month: 'long' });
  const dfDayMonth = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });
  const dfWdShort = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
  const dfWdLong = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' });
  const noDot = function (s) { return s.replace(/\./g, ''); };
  const cap = function (s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };

  const fmt = {
    cap: cap,
    fullDate: function (s) { return cap(dfFull.format(C.parseDate(s))); },
    monthYear: function (s) { return cap(dfMonthYear.format(C.parseDate(s))); },
    monthLong: function (s) { return cap(dfMonthLong.format(C.parseDate(s))); },
    dayMonth: function (s) { return noDot(dfDayMonth.format(C.parseDate(s))); },
    wdShort: function (s) { return noDot(dfWdShort.format(C.parseDate(s))); },
    wdLong: function (s) { return cap(dfWdLong.format(C.parseDate(s))); },
    wdLetter: function (s) { return noDot(dfWdShort.format(C.parseDate(s))).charAt(0).toUpperCase(); },
    dayNum: function (s) { return String(C.parseDate(s).getDate()); },
    /* "Hoje", "Amanhã", "Ontem" ou "sex, 25 dez" */
    dayLabel: function (s, ref) {
      const t = C.dateStr(ref || C.now()); const diff = C.diffDays(t, s);
      if (diff === 0) return 'Hoje'; if (diff === 1) return 'Amanhã'; if (diff === -1) return 'Ontem';
      return fmt.wdShort(s) + ', ' + fmt.dayMonth(s);
    },
    range: function (a, b) {
      const da = C.parseDate(a); const db = C.parseDate(b);
      if (da.getMonth() === db.getMonth() && da.getFullYear() === db.getFullYear()) {
        return da.getDate() + ' – ' + db.getDate() + ' de ' + dfMonthLong.format(db);
      }
      return fmt.dayMonth(a) + ' – ' + fmt.dayMonth(b);
    },
    timeRange: function (e) {
      if (e.allDay || !e.startTime) return 'Dia todo';
      return e.endTime ? e.startTime + ' – ' + e.endTime : e.startTime;
    },
    dateTimeShort: function (isoStr) {
      const d = new Date(isoStr); if (Number.isNaN(d.getTime())) return '';
      return fmt.dayMonth(C.dateStr(d)) + ', ' + C.timeStr(d);
    },
    plural: function (n, one, many) { return n + ' ' + (n === 1 ? one : many); },
    bytes: function (n) { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1).replace('.', ',') + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB'; },
    greeting: function (ref, name) {
      const h = (ref || C.now()).getHours();
      const g = h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite';
      return name ? g + ', ' + name : g;
    }
  };

  /* ------------------------------------------------------------------ pilha de camadas (folhas e diálogos) */
  const stack = [];
  let historyActive = false; let ignorePop = false; let seq = 0;
  let pendingNav = null; let navTimer = null; let backTimer = null;
  function flushNav() {
    clearTimeout(navTimer); navTimer = null;
    if (pendingNav != null) { const h = pendingNav; pendingNav = null; location.hash = h; }
  }
  /* Fecha a entrada de histórico criada para as camadas, mas só depois de ter certeza de que nenhuma outra camada
     abriu logo em seguida (ex.: menu ⋯ → confirmação). Assim o history.back() assíncrono nunca desfaz uma entrada nova. */
  function doBack() {
    if (!historyActive) return false;
    historyActive = false; ignorePop = true;
    try { history.back(); return true; } catch (e) { ignorePop = false; return false; }
  }
  function scheduleBack() {
    if (!historyActive || backTimer) return;
    backTimer = setTimeout(function () { backTimer = null; if (!stack.length) doBack(); }, 0);
  }
  /* Navega para uma rota; se uma folha acabou de fechar, conclui o back antes para não desfazer a navegação. */
  function navigate(hash) {
    if (backTimer) { clearTimeout(backTimer); backTimer = null; if (!stack.length) doBack(); }
    if (ignorePop) {
      pendingNav = hash; clearTimeout(navTimer);
      navTimer = setTimeout(function () { ignorePop = false; flushNav(); }, 600);
    } else location.hash = hash;
  }

  function root() { return document.getElementById('overlay-root'); }
  function focusables(el) {
    return Array.prototype.slice.call(el.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
      .filter(function (n) { return n.offsetParent !== null || n === document.activeElement; });
  }
  function pushLayer(entry) {
    entry.returnFocus = document.activeElement;
    stack.push(entry);
    root().appendChild(entry.el);
    document.documentElement.classList.add('lock');
    if (backTimer) { clearTimeout(backTimer); backTimer = null; }
    if (!historyActive) { try { history.pushState({ nalia: 'overlay' }, '', location.href); historyActive = true; } catch (e) { /* ignore */ } }
    document.getElementById('app').setAttribute('aria-hidden', 'true');
    document.getElementById('app').inert = true;
  }
  function popLayer(entry) {
    const i = stack.indexOf(entry); if (i < 0) return;
    const wasTop = i === stack.length - 1;
    stack.splice(i, 1); entry.el.remove();
    if (!stack.length) {
      document.documentElement.classList.remove('lock');
      const app = document.getElementById('app'); app.removeAttribute('aria-hidden'); app.inert = false;
      scheduleBack();
    }
    if (!wasTop) return;
    const top = stack[stack.length - 1]; const rf = entry.returnFocus;
    try {
      if (rf && document.contains(rf) && (!top || top.el.contains(rf))) rf.focus({ preventScroll: true });
      else if (top) { const f = focusables(top.el)[0] || top.el.querySelector('.sheet, .dialog'); if (f) f.focus({ preventScroll: true }); }
    } catch (e) { /* ignore */ }
  }
  window.addEventListener('popstate', function () {
    if (ignorePop) { ignorePop = false; flushNav(); return; }
    if (!stack.length) return;
    historyActive = false;
    const top = stack[stack.length - 1];
    Promise.resolve(top.requestClose()).then(function () {
      if (stack.length && !historyActive) { try { history.pushState({ nalia: 'overlay' }, '', location.href); historyActive = true; } catch (e) { /* ignore */ } }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (!stack.length) return;
    const top = stack[stack.length - 1];
    if (e.key === 'Escape') { e.preventDefault(); top.requestClose(); return; }
    if (e.key === 'Tab') {
      const f = focusables(top.el); if (!f.length) return;
      const first = f[0]; const last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !top.el.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !top.el.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
  });
  function hasOverlay() { return stack.length > 0; }

  /* ------------------------------------------------------------------ folha (bottom sheet) */
  function openSheet(o) {
    const id = 'sh' + (++seq);
    const el = document.createElement('div');
    el.className = 'overlay';
    el.innerHTML =
      '<div class="backdrop" data-sheet-close></div>' +
      '<section class="sheet' + (o.full ? ' sheet-full' : '') + (o.compact ? ' sheet-compact' : '') + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '-t" tabindex="-1">' +
      '<header class="sheet-head"><h2 class="sheet-title" id="' + id + '-t">' + esc(o.title || '') + '</h2>' +
      '<div class="sheet-head-actions">' + (o.headActions || '') +
      '<button type="button" class="icon-btn" data-sheet-close aria-label="Fechar">' + icon('x') + '</button></div></header>' +
      '<div class="sheet-body">' + (o.body || '') + '</div>' +
      (o.footer ? '<footer class="sheet-foot">' + o.footer + '</footer>' : '') +
      '</section>';
    const ctl = { el: el, sheet: el.querySelector('.sheet'), body: el.querySelector('.sheet-body'), dirty: false, closed: false };
    const entry = { el: el, requestClose: null };
    ctl.close = function (result) {
      if (ctl.closed) return; ctl.closed = true; popLayer(entry);
      if (o.onClose) o.onClose(result);
    };
    ctl.requestClose = entry.requestClose = function () {
      if (ctl.closed) return Promise.resolve(true);
      if (ctl.dirty && o.confirmDiscard !== false) {
        return confirmDialog({ title: 'Descartar alterações?', message: 'O que você escreveu ainda não foi salvo.', confirmLabel: 'Descartar', cancelLabel: 'Continuar editando', danger: true })
          .then(function (ok) { if (ok) ctl.close('discard'); return ok; });
      }
      ctl.close('cancel'); return Promise.resolve(true);
    };
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-sheet-close]')) { e.preventDefault(); ctl.requestClose(); }
    });
    ctl.setDirty = function (v) { ctl.dirty = !!v; };
    pushLayer(entry);
    if (o.onMount) o.onMount(ctl);
    const auto = ctl.sheet.querySelector('[data-autofocus]');
    (auto || ctl.sheet).focus({ preventScroll: true });
    return ctl;
  }

  /* ------------------------------------------------------------------ diálogo de confirmação */
  function confirmDialog(o) {
    return new Promise(function (resolve) {
      const id = 'cf' + (++seq);
      const el = document.createElement('div');
      el.className = 'overlay overlay-center overlay-top';
      el.innerHTML =
        '<div class="backdrop"></div>' +
        '<section class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="' + id + '-t" aria-describedby="' + id + '-d" tabindex="-1">' +
        '<h2 class="dialog-title" id="' + id + '-t">' + esc(o.title) + '</h2>' +
        '<p class="dialog-text" id="' + id + '-d">' + esc(o.message || '') + '</p>' +
        '<div class="dialog-actions">' +
        '<button type="button" class="btn btn-ghost" data-d="cancel">' + esc(o.cancelLabel || 'Cancelar') + '</button>' +
        '<button type="button" class="btn ' + (o.danger ? 'btn-danger' : 'btn-primary') + '" data-d="ok">' + esc(o.confirmLabel || 'Confirmar') + '</button>' +
        '</div></section>';
      const entry = { el: el, requestClose: null }; let done = false;
      const finish = function (v) { if (done) return; done = true; popLayer(entry); resolve(v); };
      entry.requestClose = function () { finish(false); return Promise.resolve(true); };
      el.addEventListener('click', function (e) {
        const b = e.target.closest('[data-d]');
        if (b) finish(b.getAttribute('data-d') === 'ok'); else if (e.target.classList.contains('backdrop')) finish(false);
      });
      pushLayer(entry);
      el.querySelector('[data-d="cancel"]').focus();
    });
  }

  /* ------------------------------------------------------------------ menu de ações */
  function actionSheet(o) {
    return new Promise(function (resolve) {
      const body = '<ul class="action-list">' + o.actions.map(function (a) {
        return '<li><button type="button" class="action-item' + (a.danger ? ' is-danger' : '') + '" data-pick="' + esc(a.id) + '">' +
          (a.icon ? icon(a.icon, 20) : '') + '<span>' + esc(a.label) + '</span></button></li>';
      }).join('') + '</ul>';
      let picked = null;
      const ctl = openSheet({
        title: o.title || 'Ações', body: body, compact: true, confirmDiscard: false,
        onClose: function () { resolve(picked); }
      });
      ctl.body.addEventListener('click', function (e) {
        const b = e.target.closest('[data-pick]'); if (!b) return;
        picked = b.getAttribute('data-pick'); ctl.close();
      });
    });
  }

  /* ------------------------------------------------------------------ toasts */
  function toast(message, o) {
    o = o || {};
    const host = document.getElementById('toast-root'); if (!host) return;
    while (host.children.length >= 2) host.firstChild.remove();
    const el = document.createElement('div');
    el.className = 'toast' + (o.kind ? ' toast-' + o.kind : '');
    el.setAttribute('role', o.kind === 'error' ? 'alert' : 'status');
    el.innerHTML = '<span>' + esc(message) + '</span>' + (o.action ? '<button type="button" class="toast-action">' + esc(o.action.label) + '</button>' : '');
    const remove = function () { el.classList.add('is-leaving'); setTimeout(function () { el.remove(); }, 220); };
    if (o.action) el.querySelector('.toast-action').addEventListener('click', function () { remove(); o.action.onClick(); });
    host.appendChild(el);
    setTimeout(remove, o.duration || (o.action ? 8000 : 3400));
  }

  /* ------------------------------------------------------------------ componentes pequenos */
  function checkBtn(checked, label, attrs) {
    return '<button type="button" class="check' + (checked ? ' is-on' : '') + '" role="checkbox" aria-checked="' + (checked ? 'true' : 'false') + '" aria-label="' + esc(label) + '" ' + (attrs || '') + '>' + icon('check', 16) + '</button>';
  }
  function catTag(id) { return '<span class="tag tag-cat"><i class="dot dot-' + esc(id) + '"></i>' + esc(C.categoryLabel(id)) + '</span>'; }
  function empty(o) {
    return '<div class="empty">' +
      '<div class="empty-art">' + icon(o.icon || 'leaf', 30) + '</div>' +
      '<h3 class="empty-title">' + esc(o.title) + '</h3>' +
      (o.text ? '<p class="empty-text">' + esc(o.text) + '</p>' : '') +
      (o.cta ? '<button type="button" class="btn btn-primary btn-sm" ' + o.cta.attrs + '>' + icon('plus', 18) + esc(o.cta.label) + '</button>' : '') +
      '</div>';
  }
  function progressBar(percent, label) {
    return '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + percent + '" aria-label="' + esc(label || 'Progresso') + '"><i style="width:' + percent + '%"></i></div>';
  }
  function ring(percent, size, label) {
    const r = 34; const c = 2 * Math.PI * r; const off = c * (1 - percent / 100);
    return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px" role="img" aria-label="' + esc(label || percent + '% concluído') + '">' +
      '<svg viewBox="0 0 80 80" width="' + size + '" height="' + size + '" aria-hidden="true"><circle class="ring-bg" cx="40" cy="40" r="' + r + '" fill="none" stroke-width="7"/>' +
      '<circle class="ring-fg" cx="40" cy="40" r="' + r + '" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '" transform="rotate(-90 40 40)"/></svg>' +
      '<span class="ring-label">' + percent + '<small>%</small></span></div>';
  }
  function seg(options, value, attr, label) {
    return '<div class="seg" role="group" aria-label="' + esc(label || '') + '">' + options.map(function (o) {
      const on = o.id === value;
      return '<button type="button" class="seg-btn' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '" ' + attr + '="' + esc(o.id) + '">' + esc(o.label) + '</button>';
    }).join('') + '</div>';
  }
  function chip(label, on, attrs, count) {
    return '<button type="button" class="chip' + (on ? ' is-on' : '') + '" aria-pressed="' + !!on + '" ' + attrs + '>' + esc(label) +
      (count != null ? '<span class="chip-count">' + count + '</span>' : '') + '</button>';
  }
  function highlight(text, toks) {
    return C.highlightSegments(text, toks).map(function (s) { return s.hit ? '<mark>' + esc(s.text) + '</mark>' : esc(s.text); }).join('');
  }
  function options(list, selected, placeholder) {
    return (placeholder != null ? '<option value="">' + esc(placeholder) + '</option>' : '') +
      list.map(function (o) { return '<option value="' + esc(o.id) + '"' + (o.id === selected ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join('');
  }

  N.ui = {
    icon: icon, esc: esc, nl2br: nl2br, debounce: debounce, fmt: fmt,
    openSheet: openSheet, confirm: confirmDialog, actionSheet: actionSheet, toast: toast, hasOverlay: hasOverlay, navigate: navigate,
    checkBtn: checkBtn, catTag: catTag, empty: empty, progressBar: progressBar, ring: ring, seg: seg, chip: chip,
    highlight: highlight, options: options
  };
})();
