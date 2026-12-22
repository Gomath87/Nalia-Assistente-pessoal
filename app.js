/* Nalia — aplicação: inicialização, rotas, ações globais, notificações, tema e instalação. */
(function () {
  'use strict';
  const N = window.Nalia; const C = N.core; const U = N.ui; const esc = U.esc; const icon = U.icon; const fmt = U.fmt;

  N.VERSION = '1.0.0';

  /* ------------------------------------------------------------ armazenamento */
  function safeStorage() {
    try {
      const s = window.localStorage; const k = '__nalia_probe__'; s.setItem(k, '1'); s.removeItem(k); return s;
    } catch (e) { return null; }
  }
  const storage = safeStorage();
  N.storage = storage;
  N.store = C.createStore(storage);

  const UI_KEY = 'nalia:ui';
  function readPrefs() { try { return JSON.parse(storage.getItem(UI_KEY)) || {}; } catch (e) { return {}; } }
  N.prefs = {
    get: function (k, d) { const p = readPrefs(); return p[k] == null ? d : p[k]; },
    set: function (k, v) { if (!storage) return; try { const p = readPrefs(); p[k] = v; storage.setItem(UI_KEY, JSON.stringify(p)); } catch (e) { /* ignore */ } }
  };

  /* ------------------------------------------------------------ estado de interface */
  N.ctx = {
    agenda: { view: ['dia', 'semana', 'mes'].indexOf(N.prefs.get('agendaView')) >= 0 ? N.prefs.get('agendaView') : 'dia', date: C.today() },
    tasks: { filter: 'todas', priority: '', category: '' },
    notes: { category: '', favorites: false },
    week: { start: '' },
    search: { q: '', types: [], category: '' },
    archived: { type: '' },
    lists: { reorder: false },
    captureHint: function () {
      const r = currentRoute();
      if (r[0] === 'agenda') return 'event';
      if (r[0] === 'tarefas') return r[1] === 'lembretes' ? 'reminder' : 'task';
      if (r[0] === 'notas') return 'note';
      if (r[0] === 'mais' && r[1] === 'listas') return 'list';
      return 'task';
    },
    defaultsFor: function (kind) {
      const r = currentRoute(); const t = N.ctx.tasks;
      if (kind === 'event' && r[0] === 'agenda') return { date: N.ctx.agenda.date };
      if (kind === 'task' && r[0] === 'tarefas') {
        const d = {};
        if (t.filter === 'hoje') d.dueDate = C.today();
        if (t.category) d.category = t.category;
        if (t.priority) d.priority = t.priority;
        return d;
      }
      if (kind === 'note' && r[0] === 'notas' && N.ctx.notes.category) return { category: N.ctx.notes.category, favorite: N.ctx.notes.favorites };
      return {};
    }
  };

  /* ------------------------------------------------------------ rotas */
  function currentRoute() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
    return parts.length ? parts : ['hoje'];
  }
  N.route = currentRoute;
  const TABS = [
    { id: 'hoje', label: 'Hoje', icon: 'sun', href: '#/hoje' },
    { id: 'agenda', label: 'Agenda', icon: 'calendar', href: '#/agenda' },
    { id: 'tarefas', label: 'Tarefas', icon: 'check-circle', href: '#/tarefas' },
    { id: 'notas', label: 'Notas', icon: 'note', href: '#/notas' },
    { id: 'mais', label: 'Mais', icon: 'more', href: '#/mais' }
  ];
  function resolve(r) {
    const v = N.views;
    switch (r[0]) {
      case 'hoje': return v.hoje;
      case 'agenda': return v.agenda;
      case 'tarefas': return r[1] === 'lembretes' ? v.lembretes : v.tarefas;
      case 'notas': return v.notas;
      case 'mais':
        if (!r[1]) return v.mais;
        if (r[1] === 'listas') return r[2] ? v.lista : v.listas;
        if (r[1] === 'semana') return v.semana;
        if (r[1] === 'arquivados') return v.arquivados;
        if (r[1] === 'config') return v.config;
        return v.mais;
      case 'busca': return v.busca;
      default: return v.hoje;
    }
  }

  /* ------------------------------------------------------------ renderização */
  let lastKey = null; let renderQueued = false; let refocus = null;
  N.refocusAfterRender = function (selector, caretToEnd) { refocus = { selector: selector, caret: caretToEnd }; };

  N.render = function (opts) {
    opts = opts || {};
    N.flushers.forEach(function (f) { try { f(); } catch (e) { /* ignore */ } });
    const r = currentRoute(); const view = resolve(r);
    const key = r.join('/');
    const sameRoute = key === lastKey;
    const scrollY = window.scrollY;
    const state = N.store.get(); const ref = C.now();
    let out;
    try { out = view.render({ route: r, state: state, ref: ref, q: N.store ? C.query : null }); }
    catch (err) {
      if (window.console) console.error(err);
      out = { title: 'Algo deu errado', html: '<div class="empty"><h3 class="empty-title">Não foi possível mostrar esta tela</h3><p class="empty-text">Seus dados continuam salvos. Tente voltar para a tela inicial.</p><a class="btn btn-primary btn-sm" href="#/hoje">Ir para Hoje</a></div>' };
    }
    const tab = out.tab || r[0];
    const main = document.getElementById('view');
    const header = out.header != null ? out.header :
      '<header class="topbar">' +
      (out.back ? '<a class="icon-btn back-btn" href="' + out.back + '" aria-label="Voltar">' + icon('chevron-left', 24) + '</a>' : '') +
      '<h1 class="topbar-title" id="page-title" tabindex="-1">' + esc(out.title || '') + '</h1>' +
      '<div class="topbar-actions">' + (out.actions || '') +
      (out.noSearch ? '' : '<a class="icon-btn" href="#/busca" aria-label="Buscar">' + icon('search') + '</a>') + '</div></header>';
    main.innerHTML = header + '<div class="content">' + out.html + '</div>';
    main.className = 'view view-' + (r[0] || 'hoje');

    document.querySelectorAll('.tabbar a').forEach(function (a) {
      const on = a.getAttribute('data-tab') === tab;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const fab = document.getElementById('fab');
    fab.hidden = !!out.noFab;
    document.title = (out.docTitle || out.title || 'Hoje') + ' · Nalia';
    document.getElementById('banner').innerHTML = bannerHtml();

    if (out.after) out.after(main, { route: r });

    if (sameRoute || opts.keepScroll) window.scrollTo(0, scrollY);
    else {
      window.scrollTo(0, 0);
      const h = main.querySelector('#page-title, .hero-title');
      if (h && !opts.silentFocus) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
    lastKey = key;
    if (refocus) {
      const el = main.querySelector(refocus.selector);
      if (el) { el.focus({ preventScroll: true }); if (refocus.caret && el.setSelectionRange) { const l = el.value.length; el.setSelectionRange(l, l); } }
      refocus = null;
    }
  };
  function scheduleRender() {
    if (renderQueued) return; renderQueued = true;
    requestAnimationFrame(function () { renderQueued = false; N.render(); });
  }
  function bannerHtml() {
    if (N.store.isPersistent() || !N.storageWarn) return '';
    return '<div class="banner" role="alert">' + icon('alert', 18) + '<span>Os dados não estão sendo salvos neste navegador. Exporte um backup em <a href="#/mais/config">Configurações</a> para não perder nada.</span></div>';
  }

  /* ------------------------------------------------------------ ações globais (delegação de eventos) */
  const appEl = function () { return document.getElementById('app'); };
  function dispatch(map, attr, e) {
    const el = e.target.closest('[' + attr + ']'); if (!el || !appEl().contains(el)) return;
    const fn = map[el.getAttribute(attr)]; if (fn) fn(el, e);
  }
  document.addEventListener('click', function (e) { dispatch(N.actions, 'data-act', e); });
  document.addEventListener('input', function (e) { dispatch(N.inputs, 'data-input', e); });
  document.addEventListener('change', function (e) { dispatch(N.changes, 'data-change', e); });
  document.addEventListener('submit', function (e) {
    const f = e.target.closest('[data-submit]'); if (!f || !appEl().contains(f)) return;
    e.preventDefault(); const fn = N.submits[f.getAttribute('data-submit')]; if (fn) fn(f, e);
  });

  const A = N.actions;
  A.capture = function () { N.forms.capture(); };
  A.open = function (el) {
    const type = el.getAttribute('data-type'); const id = el.getAttribute('data-id');
    if (type === 'lists') { U.navigate('#/mais/listas/' + encodeURIComponent(id)); return; }
    N.forms.open(type, id);
  };
  A.menu = function (el) { N.forms.itemMenu(el.getAttribute('data-type'), el.getAttribute('data-id')); };
  A['toggle-task'] = function (el) {
    const id = el.getAttribute('data-id'); const t = N.store.find('tasks', id); if (!t) return;
    const completing = t.status !== 'concluida';
    N.ctx.justDone = id;
    N.store.toggleTask(id);
    if (completing) U.toast('Tarefa concluída. Bom trabalho!', { action: { label: 'Desfazer', onClick: function () { N.store.toggleTask(id); } } });
  };
  A['toggle-reminder'] = function (el) {
    const id = el.getAttribute('data-id'); const r = N.store.find('reminders', id); if (!r) return;
    const completing = !r.done; N.ctx.justDone = id;
    N.store.toggleReminder(id);
    if (completing) U.toast('Lembrete concluído.', { action: { label: 'Desfazer', onClick: function () { N.store.toggleReminder(id); } } });
  };
  A['toggle-fav'] = function (el) { N.store.toggleFavorite(el.getAttribute('data-id')); };
  A.restore = function (el) { N.forms.itemAction(el.getAttribute('data-type'), el.getAttribute('data-id'), 'restore'); };

  /* ------------------------------------------------------------ tema */
  function applyTheme() {
    const t = N.store.get().settings.theme; const root = document.documentElement;
    if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t); else root.removeAttribute('data-theme');
    const dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    const meta = document.querySelector('meta[name="theme-color"]:not([media])') || document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#1f251e' : '#F6F3EA');
  }
  N.applyTheme = applyTheme;
  if (window.matchMedia) {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(applyTheme);
  }

  /* ------------------------------------------------------------ notificações */
  const notifSupported = function () { return typeof window.Notification !== 'undefined'; };
  N.notif = {
    supported: notifSupported,
    permission: function () { return notifSupported() ? Notification.permission : 'unsupported'; },
    active: function () { return notifSupported() && Notification.permission === 'granted' && N.store.get().settings.notifications; },
    request: async function () {
      if (!notifSupported()) return 'unsupported';
      let p = Notification.permission;
      if (p === 'default') {
        try { p = await Notification.requestPermission(); } catch (e) { p = Notification.permission; }
      }
      N.store.setSettings({ notifications: p === 'granted', notifPrompted: true });
      if (p === 'granted') checkReminders();
      return p;
    },
    test: function () { return show('Nalia', 'Pronto! Os avisos dos seus lembretes vão aparecer assim.', 'nalia-test'); }
  };
  N.notifHint = function () {
    const p = N.notif.permission();
    if (p === 'unsupported') return 'Este navegador não oferece avisos do sistema. Você verá o aviso dentro do Nalia quando ele estiver aberto.';
    if (N.notif.active()) return 'Avisos do sistema ativados. Eles funcionam enquanto o Nalia está aberto ou ativo em segundo plano.';
    if (p === 'denied') return 'As notificações estão bloqueadas neste navegador. O aviso aparecerá dentro do Nalia quando ele estiver aberto.';
    return 'O aviso aparece dentro do Nalia. Ative as notificações em Configurações para receber também avisos do sistema.';
  };
  async function show(title, body, tag) {
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && reg.showNotification) { await reg.showNotification(title, { body: body, tag: tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' }); return true; }
      }
    } catch (e) { /* tenta o caminho direto abaixo */ }
    try { new Notification(title, { body: body, tag: tag, icon: 'icons/icon-192.png' }); return true; } catch (e) { return false; }
  }
  function checkReminders() {
    const due = C.query.dueNotifications(N.store.get(), C.now());
    if (!due.length) return;
    const visible = document.visibilityState === 'visible';
    due.forEach(function (r) {
      if (visible) {
        U.toast('Lembrete: ' + r.title + ' · ' + r.time, { duration: 9000, action: { label: 'Concluir', onClick: function () { if (!N.store.find('reminders', r.id).done) N.store.toggleReminder(r.id); } } });
        N.store.markNotified(r.id);
      } else if (N.notif.active()) {
        show('Lembrete: ' + r.title, (r.description ? r.description + ' · ' : '') + 'Hoje às ' + r.time, 'rem-' + r.id).then(function (ok) { if (ok) N.store.markNotified(r.id); });
      }
    });
  }
  N.checkReminders = checkReminders;

  /* Pedido de permissão feito no contexto: só depois de criar um lembrete, explicando para que serve. */
  N.maybePromptNotifications = function (rec) {
    if (!rec || !rec.notify || !notifSupported()) return;
    const s = N.store.get().settings;
    if (Notification.permission !== 'default' || s.notifPrompted) return;
    N.store.setSettings({ notifPrompted: true }, { silent: true });
    setTimeout(function () {
      const ctl = U.openSheet({
        title: 'Receber avisos dos lembretes?', compact: true, confirmDiscard: false,
        body: '<div class="prose"><p>O Nalia pode mostrar uma notificação quando chegar a hora de um lembrete, como o que você acabou de criar.</p>' +
          '<p class="muted">Os avisos funcionam com o app aberto ou ativo em segundo plano. Em alguns aparelhos o sistema não permite avisar com o app totalmente fechado, e tudo bem: seus lembretes continuam aparecendo em Hoje e em Tarefas.</p></div>',
        footer: '<button type="button" class="btn btn-ghost" data-sheet-close>Agora não</button><button type="button" class="btn btn-primary" data-enable>Ativar avisos</button>'
      });
      ctl.el.querySelector('[data-enable]').addEventListener('click', function () {
        ctl.close('ok');
        N.notif.request().then(function (p) {
          if (p === 'granted') U.toast('Avisos ativados.');
          else if (p === 'denied') U.toast('Sem problema. Você verá os avisos dentro do app.');
        });
      });
    }, 350);
  };

  /* ------------------------------------------------------------ instalação (PWA) */
  let installEvent = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvent = e; if (currentRoute()[1] === 'config') scheduleRender(); });
  window.addEventListener('appinstalled', function () { installEvent = null; U.toast('Nalia instalado!'); scheduleRender(); });
  N.install = {
    available: function () { return !!installEvent; },
    standalone: function () { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; },
    isIOS: function () { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
    prompt: async function () { if (!installEvent) return; installEvent.prompt(); try { await installEvent.userChoice; } catch (e) { /* ignore */ } installEvent = null; scheduleRender(); }
  };
  N.sw = { supported: 'serviceWorker' in navigator && /^https?:$/.test(location.protocol), ready: false };

  function registerSW() {
    if (!N.sw.supported) return;
    window.addEventListener('load', function () {
      // sem aviso nem recarregamento: a versão nova entra na próxima vez que o app for aberto
      navigator.serviceWorker.register('sw.js').then(function () { N.sw.ready = true; }).catch(function () { /* o app segue sem offline */ });
    });
  }

  /* ------------------------------------------------------------ inicialização */
  function boot() {
    const st = N.store.load();
    N.storageWarn = !storage || !!st.unavailable;
    N.bootStatus = st;
    if (st.status === 'new' && !N.store.get().meta.demoSeeded) {
      N.store.seedDemo(C.now());
      N.firstRun = true;
    }
    applyTheme();
    N.store.subscribe(function (e) {
      if (e.type === 'change') scheduleRender();
      else if (e.type === 'error' && !N.errorShown) {
        N.errorShown = true; setTimeout(function () { N.errorShown = false; }, 15000);
        U.toast('Não foi possível salvar. O armazenamento do navegador pode estar cheio ou bloqueado. Faça um backup.', { kind: 'error', duration: 9000 });
        scheduleRender();
      }
    });
    N.store.subscribe(function (e) { if (e.type === 'change') applyTheme(); });

    // abas fixas
    document.getElementById('tabbar').innerHTML = TABS.map(function (t) {
      return '<a href="' + t.href + '" data-tab="' + t.id + '"><span class="tab-ic">' + icon(t.icon, 22) + '</span><span class="tab-label">' + t.label + '</span></a>';
    }).join('');
    document.getElementById('fab').innerHTML = icon('plus', 26);
    document.getElementById('fab').addEventListener('click', function () { N.forms.capture(); });

    N.curHash = location.hash;
    window.addEventListener('hashchange', function () {
      N.prevHash = N.curHash; N.curHash = location.hash;
      N.ctx.lists.reorder = false; N.render();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') { dayRollover(); checkReminders(); }
    });
    window.addEventListener('pagehide', function () { N.flushers.forEach(function (f) { try { f(); } catch (e) { /* ignore */ } }); });
    window.addEventListener('storage', function (e) {
      if (e.key === C.STORAGE_KEY && !U.hasOverlay()) { N.store.load(); scheduleRender(); }
    });

    let day = C.today();
    function dayRollover() {
      const t = C.today(); if (t === day) return;
      if (N.ctx.agenda.date === day) N.ctx.agenda.date = t;
      day = t; scheduleRender();
    }
    setInterval(function () { dayRollover(); checkReminders(); if (!U.hasOverlay() && currentRoute()[0] === 'hoje') scheduleRender(); }, 30000);

    if (!location.hash) { try { history.replaceState(null, '', '#/hoje'); } catch (e) { location.hash = '#/hoje'; } }
    const skip = document.getElementById('skip');
    if (skip) skip.addEventListener('click', function () { const h = document.querySelector('#view #page-title, #view .hero-title') || document.getElementById('view'); h.focus(); });
    N.render({ silentFocus: true });
    checkReminders();
    registerSW();

    // atalhos do PWA: ?novo=tarefa|compromisso|lembrete|nota|lista
    try {
      const want = new URLSearchParams(location.search).get('novo');
      const map = { tarefa: 'task', compromisso: 'event', lembrete: 'reminder', nota: 'note', lista: 'listInfo' };
      if (want && map[want]) {
        history.replaceState(null, '', location.pathname + (location.hash || '#/hoje'));
        setTimeout(function () { N.forms[map[want]](null, {}); }, 250);
      }
    } catch (e) { /* ignore */ }
    if (navigator.storage && navigator.storage.persist) { try { navigator.storage.persist(); } catch (e) { /* ignore */ } }

    if (st.status === 'corrupt') {
      U.openSheet({
        title: 'Não foi possível ler seus dados', compact: true, confirmDiscard: false,
        body: '<div class="prose"><p>Os dados salvos neste navegador estavam danificados, então o Nalia começou do zero. Uma cópia do que estava salvo foi guardada no aparelho, sem apagar nada.</p><p class="muted">Se você tiver um backup, pode restaurá-lo em Configurações.</p></div>',
        footer: '<a class="btn btn-primary" href="#/mais/config" data-sheet-close>Abrir Configurações</a>'
      });
    } else if (st.dropped) {
      U.toast(st.dropped + ' registro(s) inválido(s) foram ignorados ao abrir o app.', { kind: 'error' });
    }
    document.documentElement.classList.add('ready');
  }
  N.boot = boot;
  document.addEventListener('DOMContentLoaded', boot);
})();
