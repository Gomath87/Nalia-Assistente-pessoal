/* Nalia — núcleo de dados e regras (sem DOM).
 * Funciona no navegador (window.NaliaCore) e no Node (module.exports), o que permite testar tudo sem interface.
 * Organização: constantes → datas → validação → store (localStorage) → consultas → busca → backup. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NaliaCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ====================================================================
   * Constantes
   * ==================================================================== */
  const STORAGE_KEY = 'nalia:v1';
  const SCHEMA = 1;
  const MAX_RECORDS = 20000;
  const MAX_ITEMS = 500;
  const MAX_BACKUP_CHARS = 8 * 1024 * 1024;

  const CATEGORIES = [
    { id: 'pessoal', label: 'Pessoal' },
    { id: 'trabalho', label: 'Trabalho' },
    { id: 'familia', label: 'Família' },
    { id: 'saude', label: 'Saúde e autocuidado' },
    { id: 'estudos', label: 'Estudos' },
    { id: 'outros', label: 'Outros' }
  ];
  const NOTE_CATEGORIES = [
    { id: 'pessoal', label: 'Pessoal' },
    { id: 'trabalho', label: 'Trabalho' },
    { id: 'ideias', label: 'Ideias' },
    { id: 'estudos', label: 'Estudos' },
    { id: 'saude', label: 'Saúde e autocuidado' },
    { id: 'alunos', label: 'Alunos' },
    { id: 'financeiro', label: 'Financeiro' },
    { id: 'outros', label: 'Outros' }
  ];
  const PRIORITIES = [
    { id: 'baixa', label: 'Baixa' },
    { id: 'media', label: 'Média' },
    { id: 'alta', label: 'Alta' }
  ];
  const NOTIFY_LEADS = [0, 5, 15, 30, 60, 1440];
  const COLLECTIONS = ['tasks', 'events', 'reminders', 'notes', 'lists'];
  const COLLECTION_LABELS = {
    tasks: 'Tarefas', events: 'Compromissos', reminders: 'Lembretes', notes: 'Notas', lists: 'Listas'
  };
  const TYPE_SINGULAR = {
    tasks: 'Tarefa', events: 'Compromisso', reminders: 'Lembrete', notes: 'Nota', lists: 'Lista'
  };
  const PLAN_FIELDS = ['resolver', 'prioridades', 'naoEsquecer', 'paraMim'];

  function categoryLabel(id) {
    const all = CATEGORIES.concat(NOTE_CATEGORIES);
    const c = all.find(function (x) { return x.id === id; });
    return c ? c.label : 'Outros';
  }

  /* ====================================================================
   * Datas e horas (sempre no fuso local; datas como "AAAA-MM-DD")
   * ==================================================================== */
  let nowFn = function () { return new Date(); };
  function now() { return nowFn(); }
  function setNow(fn) { nowFn = fn || function () { return new Date(); }; }

  function pad(n) { return String(n).padStart(2, '0'); }
  function dateStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function timeStr(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function today(ref) { return dateStr(ref || now()); }
  function iso() { return now().toISOString(); }

  function isValidDate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const p = s.split('-').map(Number);
    if (p[0] < 1900 || p[0] > 2200) return false;
    const d = new Date(p[0], p[1] - 1, p[2]);
    return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2];
  }
  function isValidTime(s) { return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s); }
  function parseDate(s) { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function parseDateTime(date, time) {
    const p = date.split('-').map(Number);
    const t = isValidTime(time) ? time.split(':').map(Number) : [0, 0];
    return new Date(p[0], p[1] - 1, p[2], t[0], t[1], 0, 0);
  }
  function addDays(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return dateStr(d); }
  function addMonths(s, n) {
    const d = parseDate(s); const day = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + n);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
    return dateStr(d);
  }
  function diffDays(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }
  function startOfWeek(s, weekStart) {
    const d = parseDate(s); const diff = (d.getDay() - (weekStart || 0) + 7) % 7;
    d.setDate(d.getDate() - diff); return dateStr(d);
  }
  function weekDays(s, weekStart) {
    const st = startOfWeek(s, weekStart);
    return Array.from({ length: 7 }, function (_, i) { return addDays(st, i); });
  }
  function monthGrid(s, weekStart) {
    const d = parseDate(s);
    const first = dateStr(new Date(d.getFullYear(), d.getMonth(), 1));
    const last = dateStr(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    let cur = startOfWeek(first, weekStart); const weeks = [];
    while (cur <= last) {
      const w = []; for (let i = 0; i < 7; i++) w.push(addDays(cur, i));
      weeks.push(w); cur = addDays(cur, 7);
    }
    return weeks;
  }
  function toMinutes(t) { const p = t.split(':').map(Number); return p[0] * 60 + p[1]; }
  function fromMinutes(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function localDateOfIso(s) {
    const d = new Date(s); return Number.isNaN(d.getTime()) ? '' : dateStr(d);
  }

  /* ====================================================================
   * Utilidades
   * ==================================================================== */
  function uid(prefix) {
    let r;
    const c = typeof crypto !== 'undefined' ? crypto : null;
    if (c && c.randomUUID) r = c.randomUUID().replace(/-/g, '').slice(0, 16);
    else r = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    return (prefix || 'id') + '_' + r;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function norm(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  /* Normaliza e devolve um mapa índice-normalizado → índice-original (para destacar trechos sem acento) */
  function normWithMap(text) {
    let out = ''; const map = []; const lens = []; let i = 0;
    const s = String(text == null ? '' : text);
    for (const ch of s) {
      const n = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      for (let k = 0; k < n.length; k++) { map.push(i); lens.push(ch.length); }
      out += n; i += ch.length;
    }
    return { text: out, map: map, lens: lens };
  }
  function tokens(q) { return norm(q).split(/\s+/).filter(Boolean); }
  /* Divide um texto em trechos [{text, hit}] marcando onde os termos aparecem (ignorando acentos/caixa). */
  function highlightSegments(text, toks) {
    const s = String(text == null ? '' : text);
    if (!toks || !toks.length || !s) return [{ text: s, hit: false }];
    const nm = normWithMap(s); const flags = new Array(s.length).fill(false);
    toks.forEach(function (t) {
      if (!t) return;
      let from = 0;
      for (;;) {
        const idx = nm.text.indexOf(t, from); if (idx < 0) break;
        const end = idx + t.length - 1;
        for (let k = idx; k <= end; k++) {
          for (let j = 0; j < nm.lens[k]; j++) flags[nm.map[k] + j] = true;
        }
        from = idx + Math.max(1, t.length);
      }
    });
    const segs = []; let cur = ''; let curHit = flags[0];
    for (let i = 0; i < s.length; i++) {
      if (flags[i] !== curHit) { segs.push({ text: cur, hit: curHit }); cur = ''; curHit = flags[i]; }
      cur += s[i];
    }
    segs.push({ text: cur, hit: curHit });
    return segs;
  }
  function firstError(errors) {
    const k = Object.keys(errors || {})[0]; return k ? errors[k] : 'Dados inválidos.';
  }

  /* ====================================================================
   * Validação
   * ==================================================================== */
  function makeValidator(input) {
    input = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const errors = {}; const value = {};
    const api = {
      errors: errors, value: value,
      text: function (key, o) {
        o = o || {};
        const max = o.max || 200; const required = !!o.required; const multiline = !!o.multiline;
        let raw = input[key];
        if (raw == null) raw = o.def || '';
        if (typeof raw === 'number') raw = String(raw);
        if (typeof raw !== 'string') { errors[key] = 'Valor inválido.'; value[key] = ''; return api; }
        raw = raw.replace(/\r\n?/g, '\n');
        raw = multiline ? raw.trim() : raw.replace(/\s+/g, ' ').trim();
        value[key] = raw;
        if (!raw && required) errors[key] = o.msg || 'Preencha este campo.';
        else if (raw.length > max) errors[key] = 'Use no máximo ' + max + ' caracteres.';
        return api;
      },
      date: function (key, o) {
        o = o || {};
        const raw = input[key] == null ? '' : input[key];
        if (typeof raw !== 'string') { errors[key] = 'Data inválida.'; value[key] = ''; return api; }
        value[key] = raw.trim();
        if (!value[key]) { if (o.required) errors[key] = o.msg || 'Escolha uma data.'; }
        else if (!isValidDate(value[key])) errors[key] = 'Escolha uma data válida.';
        return api;
      },
      time: function (key, o) {
        o = o || {};
        const raw = input[key] == null ? '' : input[key];
        if (typeof raw !== 'string') { errors[key] = 'Horário inválido.'; value[key] = ''; return api; }
        value[key] = raw.trim();
        if (!value[key]) { if (o.required) errors[key] = o.msg || 'Escolha um horário.'; }
        else if (!isValidTime(value[key])) errors[key] = 'Horário inválido.';
        return api;
      },
      oneOf: function (key, list, def, msg) {
        let raw = input[key]; if (raw == null || raw === '') raw = def;
        const ids = list.map(function (x) { return x && typeof x === 'object' ? x.id : x; });
        if (ids.indexOf(raw) < 0) { errors[key] = msg || 'Opção inválida.'; value[key] = def; }
        else value[key] = raw;
        return api;
      },
      bool: function (key, def) {
        let raw = input[key]; if (raw == null) raw = def;
        if (typeof raw !== 'boolean') { errors[key] = 'Valor inválido.'; value[key] = def; }
        else value[key] = raw;
        return api;
      },
      iso: function (key) {
        const raw = input[key];
        if (raw == null || raw === '') { value[key] = ''; return api; }
        if (typeof raw !== 'string' || Number.isNaN(Date.parse(raw))) { errors[key] = 'Data inválida.'; value[key] = ''; return api; }
        value[key] = raw; return api;
      },
      done: function () { return { ok: Object.keys(errors).length === 0, errors: errors, value: value }; }
    };
    return api;
  }

  function validateTask(input) {
    const v = makeValidator(input);
    v.text('title', { max: 120, required: true, msg: 'Dê um título à tarefa.' })
      .text('description', { max: 1000, multiline: true })
      .date('dueDate').time('dueTime')
      .oneOf('priority', PRIORITIES, 'media')
      .oneOf('category', CATEGORIES, 'pessoal')
      .oneOf('status', ['pendente', 'concluida'], 'pendente');
    if (v.value.dueTime && !v.value.dueDate && !v.errors.dueTime) v.errors.dueTime = 'Escolha uma data para usar horário.';
    return v.done();
  }

  function validateEvent(input) {
    const v = makeValidator(input);
    v.text('title', { max: 120, required: true, msg: 'Dê um título ao compromisso.' })
      .text('description', { max: 1000, multiline: true })
      .date('date', { required: true, msg: 'Escolha a data do compromisso.' })
      .bool('allDay', false).time('startTime').time('endTime')
      .text('location', { max: 160 })
      .text('notes', { max: 2000, multiline: true })
      .oneOf('category', CATEGORIES, 'pessoal');
    const val = v.value;
    if (val.allDay) {
      val.startTime = ''; val.endTime = ''; delete v.errors.startTime; delete v.errors.endTime;
    } else {
      if (!val.startTime && !v.errors.startTime) v.errors.startTime = 'Informe o início ou marque “Dia todo”.';
      if (val.startTime && val.endTime && !v.errors.startTime && !v.errors.endTime && val.endTime <= val.startTime) {
        v.errors.endTime = 'O término deve ser depois do início.';
      }
    }
    return v.done();
  }

  function validateReminder(input) {
    const v = makeValidator(input);
    v.text('title', { max: 120, required: true, msg: 'Dê um título ao lembrete.' })
      .text('description', { max: 1000, multiline: true })
      .date('date', { required: true, msg: 'Escolha a data do lembrete.' })
      .time('time', { required: true, msg: 'Escolha o horário do lembrete.' })
      .oneOf('category', CATEGORIES, 'pessoal')
      .bool('done', false).bool('notify', true)
      .oneOf('notifyBefore', NOTIFY_LEADS, 0);
    return v.done();
  }

  function validateNote(input) {
    const v = makeValidator(input);
    v.text('title', { max: 120 })
      .text('content', { max: 20000, multiline: true })
      .oneOf('category', NOTE_CATEGORIES, 'pessoal')
      .bool('favorite', false);
    if (!v.value.title && !v.value.content && !v.errors.title && !v.errors.content) {
      v.errors.content = 'Escreva um título ou algum conteúdo.';
    }
    return v.done();
  }

  function validateListItem(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, errors: { _: 'Item inválido.' } };
    const v = makeValidator(raw);
    v.text('text', { max: 200, required: true, msg: 'Escreva o item.' }).bool('done', false);
    let id = raw.id;
    if (id == null || id === '') id = uid('item');
    else if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) v.errors.id = 'Identificador inválido.';
    const r = v.done(); r.value.id = id; return r;
  }

  function validateList(input) {
    const v = makeValidator(input);
    v.text('name', { max: 80, required: true, msg: 'Dê um nome à lista.' })
      .text('description', { max: 300 });
    const items = []; const seen = new Set(); let bad = false;
    if (input && input.items != null) {
      if (!Array.isArray(input.items)) bad = true;
      else if (input.items.length > MAX_ITEMS) v.errors.items = 'Use no máximo ' + MAX_ITEMS + ' itens por lista.';
      else {
        input.items.forEach(function (it) {
          const r = validateListItem(it);
          if (!r.ok) { bad = true; return; }
          let id = r.value.id; if (seen.has(id)) id = uid('item'); seen.add(id);
          items.push({ id: id, text: r.value.text, done: r.value.done });
        });
      }
    }
    if (bad) v.errors.items = 'Há itens inválidos na lista.';
    v.value.items = items;
    return v.done();
  }

  const VALIDATORS = {
    tasks: validateTask, events: validateEvent, reminders: validateReminder, notes: validateNote, lists: validateList
  };
  const EDITABLE = {
    tasks: ['title', 'description', 'dueDate', 'dueTime', 'priority', 'category', 'status'],
    events: ['title', 'description', 'date', 'allDay', 'startTime', 'endTime', 'location', 'notes', 'category'],
    reminders: ['title', 'description', 'date', 'time', 'category', 'done', 'notify', 'notifyBefore'],
    notes: ['title', 'content', 'category', 'favorite'],
    lists: ['name', 'description', 'items']
  };
  const ID_PREFIX = { tasks: 'tsk', events: 'evt', reminders: 'rem', notes: 'nte', lists: 'lst' };

  function pickEditable(type, rec) {
    const o = {};
    EDITABLE[type].forEach(function (k) { o[k] = clone(rec[k]); });
    return o;
  }

  /* Campos derivados (concluído em, avisado em) mantidos em um só lugar */
  function finalizeMeta(type, rec, before) {
    if (type === 'tasks') {
      if (rec.status === 'concluida') {
        if (!before || before.status !== 'concluida' || !rec.completedAt) rec.completedAt = iso();
      } else rec.completedAt = '';
    }
    if (type === 'reminders') {
      if (rec.done) {
        if (!before || !before.done || !rec.doneAt) rec.doneAt = iso();
      } else rec.doneAt = '';
      if (rec.notifiedAt == null) rec.notifiedAt = '';
      if (before && (before.date !== rec.date || before.time !== rec.time ||
        before.notifyBefore !== rec.notifyBefore || before.notify !== rec.notify)) rec.notifiedAt = '';
    }
  }

  /* Valida um registro vindo de armazenamento/backup (inclui campos de controle) */
  function sanitizeRecord(type, raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, errors: { _: 'registro inválido' } };
    if (typeof raw.id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(raw.id)) return { ok: false, errors: { id: 'identificador inválido' } };
    const val = VALIDATORS[type](raw);
    if (!val.ok) return val;
    const m = makeValidator(raw);
    m.iso('createdAt').iso('updatedAt').iso('archivedAt').bool('archived', false).bool('demo', false)
      .iso('completedAt').iso('doneAt').iso('notifiedAt');
    const mr = m.done(); if (!mr.ok) return mr;
    const t = iso();
    const createdAt = m.value.createdAt || t;
    const rec = Object.assign({
      id: raw.id, createdAt: createdAt, updatedAt: m.value.updatedAt || createdAt,
      archived: m.value.archived, archivedAt: m.value.archived ? (m.value.archivedAt || createdAt) : '',
      demo: m.value.demo
    }, val.value);
    if (type === 'tasks') rec.completedAt = rec.status === 'concluida' ? (m.value.completedAt || rec.updatedAt) : '';
    if (type === 'reminders') {
      rec.doneAt = rec.done ? (m.value.doneAt || rec.updatedAt) : '';
      rec.notifiedAt = m.value.notifiedAt || '';
    }
    return { ok: true, errors: {}, value: rec };
  }

  function defaultSettings() {
    return { userName: '', theme: 'light', weekStart: 0, notifications: false, notifPrompted: false, lastBackupAt: '' };
  }
  function sanitizeSettings(raw) {
    const out = defaultSettings();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    if (typeof raw.userName === 'string') out.userName = raw.userName.replace(/\s+/g, ' ').trim().slice(0, 40);
    if (['auto', 'light', 'dark'].indexOf(raw.theme) >= 0) out.theme = raw.theme;
    if (raw.weekStart === 0 || raw.weekStart === 1) out.weekStart = raw.weekStart;
    if (typeof raw.notifications === 'boolean') out.notifications = raw.notifications;
    if (typeof raw.notifPrompted === 'boolean') out.notifPrompted = raw.notifPrompted;
    if (typeof raw.lastBackupAt === 'string' && !Number.isNaN(Date.parse(raw.lastBackupAt))) out.lastBackupAt = raw.lastBackupAt;
    return out;
  }
  function sanitizePlans(raw, errors, strict) {
    const out = {};
    if (raw == null) return out;
    if (typeof raw !== 'object' || Array.isArray(raw)) { if (strict) errors.push('“Minha Semana” tem estrutura inválida.'); return out; }
    Object.keys(raw).forEach(function (k) {
      const p = raw[k];
      const bad = !isValidDate(k) || !p || typeof p !== 'object' || Array.isArray(p);
      if (bad) { if (strict) errors.push('Planejamento semanal inválido (' + k + ').'); return; }
      const v = makeValidator(p);
      PLAN_FIELDS.forEach(function (f) { v.text(f, { max: 2000, multiline: true }); });
      v.date('end').iso('updatedAt');
      const r = v.done();
      if (!r.ok) { if (strict) errors.push('Planejamento semanal inválido (' + k + ').'); return; }
      out[k] = Object.assign({ start: k, end: v.value.end || addDays(k, 6), updatedAt: v.value.updatedAt || '' },
        PLAN_FIELDS.reduce(function (a, f) { a[f] = v.value[f]; return a; }, {}));
    });
    return out;
  }

  function defaultState() {
    return {
      schema: SCHEMA,
      meta: { createdAt: iso(), demoSeeded: false },
      tasks: [], events: [], reminders: [], notes: [], lists: [],
      weekPlans: {}, settings: defaultSettings()
    };
  }

  /* strict=true → qualquer problema reprova (usado em backups). strict=false → descarta o que for inválido (usado ao carregar). */
  function validateState(obj, strict) {
    const errors = []; let dropped = 0;
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      return { ok: false, errors: ['O conteúdo não tem a estrutura esperada.'], state: null, dropped: 0 };
    }
    const out = defaultState();
    COLLECTIONS.forEach(function (type) {
      let arr = obj[type];
      if (arr == null && !strict) arr = [];
      if (!Array.isArray(arr)) { errors.push('“' + COLLECTION_LABELS[type] + '” precisa ser uma lista.'); return; }
      if (arr.length > MAX_RECORDS) { errors.push('“' + COLLECTION_LABELS[type] + '” tem registros demais.'); return; }
      const ids = new Set();
      arr.forEach(function (raw, idx) {
        const r = sanitizeRecord(type, raw);
        const where = COLLECTION_LABELS[type] + ' #' + (idx + 1);
        if (!r.ok) {
          if (strict) { if (errors.length < 8) errors.push(where + ': ' + firstError(r.errors)); } else dropped++;
          return;
        }
        if (ids.has(r.value.id)) {
          if (strict) { if (errors.length < 8) errors.push(where + ': identificador repetido.'); } else dropped++;
          return;
        }
        ids.add(r.value.id); out[type].push(r.value);
      });
    });
    out.weekPlans = sanitizePlans(obj.weekPlans, errors, strict);
    out.settings = sanitizeSettings(obj.settings);
    if (obj.meta && typeof obj.meta === 'object') {
      if (typeof obj.meta.createdAt === 'string' && !Number.isNaN(Date.parse(obj.meta.createdAt))) out.meta.createdAt = obj.meta.createdAt;
      out.meta.demoSeeded = obj.meta.demoSeeded === true;
    }
    return { ok: errors.length === 0, errors: errors, state: out, dropped: dropped };
  }

  /* ====================================================================
   * Dados de demonstração (relativos à data de hoje, só organização pessoal)
   * ==================================================================== */
  function buildDemo(ref) {
    ref = ref || now();
    const t0 = dateStr(ref);
    const d = function (n) { return addDays(t0, n); };
    const stamp = ref.toISOString();
    const base = function (prefix) { return { id: uid(prefix), createdAt: stamp, updatedAt: stamp, archived: false, archivedAt: '', demo: true }; };
    const ev = function (o) { return Object.assign(base('evt'), { description: '', allDay: false, startTime: '', endTime: '', location: '', notes: '', category: 'pessoal' }, o); };
    const tk = function (o) { return Object.assign(base('tsk'), { description: '', dueDate: '', dueTime: '', priority: 'media', category: 'pessoal', status: 'pendente', completedAt: '' }, o); };
    const rm = function (o) { return Object.assign(base('rem'), { description: '', category: 'pessoal', done: false, doneAt: '', notify: true, notifyBefore: 0, notifiedAt: '' }, o); };
    const nt = function (o) { return Object.assign(base('nte'), { favorite: false, category: 'pessoal' }, o); };
    const ls = function (name, description, items) {
      return Object.assign(base('lst'), {
        name: name, description: description,
        items: items.map(function (x) { return { id: uid('item'), text: x[0], done: !!x[1] }; })
      });
    };
    const events = [
      ev({ title: 'Almoço com as amigas', date: d(-1), startTime: '12:30', endTime: '14:00', category: 'pessoal', location: 'Restaurante perto do parque' }),
      ev({ title: 'Caminhada matinal', date: d(0), startTime: '08:00', endTime: '09:00', category: 'saude', location: 'Parque perto de casa', notes: 'Levar a garrafinha de água.' }),
      ev({ title: 'Consulta de rotina', date: d(0), startTime: '15:30', endTime: '16:30', category: 'saude', location: 'Clínica Bem-Estar', notes: 'Levar a carteirinha e os últimos exames.' }),
      ev({ title: 'Jantar em família', date: d(0), startTime: '19:30', endTime: '21:00', category: 'familia', location: 'Casa da mãe', description: 'Levar a sobremesa.' }),
      ev({ title: 'Reunião de alinhamento', date: d(1), startTime: '10:00', endTime: '11:00', category: 'trabalho', location: 'Online', description: 'Rever as prioridades da semana.' }),
      ev({ title: 'Aula de yoga', date: d(2), startTime: '18:30', endTime: '19:30', category: 'saude', location: 'Estúdio Respiro' }),
      ev({ title: 'Aniversário da Júlia', date: d(4), allDay: true, category: 'familia' }),
      ev({ title: 'Café com a Marina', date: d(5), startTime: '16:00', endTime: '17:30', category: 'pessoal', location: 'Cafeteria da esquina' }),
      ev({ title: 'Curso de fotografia', date: d(8), startTime: '20:00', endTime: '21:30', category: 'estudos', location: 'Online' })
    ];
    const tasks = [
      tk({ title: 'Marcar exame de rotina', dueDate: d(0), priority: 'media', category: 'saude' }),
      tk({ title: 'Responder e-mails pendentes', dueDate: d(0), priority: 'baixa', category: 'trabalho' }),
      tk({ title: 'Regar as plantas', dueDate: d(0), priority: 'baixa', status: 'concluida', completedAt: stamp }),
      tk({ title: 'Ligar para a tia Lúcia', dueDate: d(-1), priority: 'media', category: 'familia', description: 'Combinar a visita do fim de semana.' }),
      tk({ title: 'Enviar as fotos da viagem', dueDate: d(-1), priority: 'baixa', status: 'concluida', completedAt: stamp }),
      tk({ title: 'Planejar o cardápio da semana', dueDate: d(1), priority: 'media' }),
      tk({ title: 'Comprar presente de aniversário', dueDate: d(2), priority: 'alta', category: 'familia', description: 'Pensar em algo que ela vá usar de verdade.' }),
      tk({ title: 'Organizar a gaveta de documentos', dueDate: d(5), priority: 'baixa' }),
      tk({ title: 'Separar roupas para doação', priority: 'baixa' })
    ];
    const reminders = [
      rm({ title: 'Alongar e respirar fundo', date: d(0), time: '12:30', category: 'saude', done: true, doneAt: stamp }),
      rm({ title: 'Levar o lixo para fora', date: d(0), time: '20:00' }),
      rm({ title: 'Confirmar o horário da aula de yoga', date: d(1), time: '09:00', category: 'saude' }),
      rm({ title: 'Devolver o livro da biblioteca', date: d(3), time: '10:00', notifyBefore: 60, description: 'A biblioteca fecha às 17h.' }),
      rm({ title: 'Separar o que levar na viagem', date: d(4), time: '19:00' })
    ];
    const notes = [
      nt({ title: 'Ideias para o fim de semana', category: 'ideias', favorite: true, content: '• Piquenique no parque\n• Visitar a feira de artesanato\n• Assistir àquele filme que ficou na lista\n• Cozinhar algo novo' }),
      nt({ title: 'Bolo de laranja da vovó', category: 'pessoal', favorite: true, content: '3 ovos, 1 laranja com casca, 1/2 xícara de óleo, 2 xícaras de açúcar, 2 de farinha e 1 colher de fermento.\n\nBater no liquidificador a laranja, os ovos, o óleo e o açúcar. Misturar com a farinha e, por último, o fermento. Assar a 180 °C por cerca de 40 minutos.' }),
      nt({ title: 'Anotações do curso de fotografia', category: 'estudos', content: 'Regra dos terços: posicionar o ponto de interesse nas linhas de cruzamento.\nLuz natural: a melhor costuma ser nas primeiras e últimas horas do dia.\nPraticar: uma foto por dia durante a semana.' }),
      nt({ title: 'Rotina de autocuidado', category: 'saude', content: 'Manhã: alongar e beber água.\nTarde: caminhada curta.\nNoite: desligar as telas 30 minutos antes de dormir.' }),
      nt({ title: 'Livros para ler em 2027', category: 'pessoal', content: 'Um romance clássico, um livro de ensaios, um de poesia e algo que me tire da zona de conforto.' })
    ];
    const lists = [
      ls('Lista de compras', 'Feira e mercado da semana', [['Frutas da estação', false], ['Pão integral', true], ['Café', true], ['Azeite', false], ['Iogurte natural', false], ['Folhas para salada', false]]),
      ls('Mala de viagem', 'Fim de ano na praia', [['Documentos', true], ['Carregador do celular', false], ['Protetor solar', false], ['Roupas leves', false], ['Chinelo', true], ['Um bom livro', false]]),
      ls('Pendências da casa', '', [['Trocar a lâmpada do corredor', false], ['Consertar a cortina da sala', false], ['Organizar o armário do quarto', false]]),
      ls('Checklist da manhã', 'Rotina para começar o dia com calma', [['Beber água', true], ['Alongar', true], ['Arrumar a cama', false], ['Olhar a agenda do dia', false]])
    ];
    return { events: events, tasks: tasks, reminders: reminders, notes: notes, lists: lists };
  }

  /* ====================================================================
   * Store (localStorage)
   * ==================================================================== */
  function createStore(storage) {
    let state = defaultState();
    let persistent = !!storage;
    let lastError = null;
    const listeners = new Set();
    const api = {};

    function emit(evt) {
      listeners.forEach(function (fn) { try { fn(evt); } catch (e) { if (typeof console !== 'undefined') console.error(e); } });
    }
    function save() {
      if (!storage) return false;
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(state));
        persistent = true; lastError = null; return true;
      } catch (e) {
        persistent = false; lastError = e; emit({ type: 'error', error: e }); return false;
      }
    }
    function mutate(fn, silent) {
      const res = fn();
      save();
      if (!silent) emit({ type: 'change' });
      return res;
    }
    function find(type, id) {
      const list = state[type]; if (!list) return null;
      for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return null;
    }

    api.subscribe = function (fn) { listeners.add(fn); return function () { listeners.delete(fn); }; };
    api.get = function () { return state; };
    api.find = find;
    api.isPersistent = function () { return persistent; };
    api.lastError = function () { return lastError; };

    /* Carrega do armazenamento. Retorna {status: 'new' | 'ok' | 'corrupt', dropped?} */
    api.load = function () {
      let raw = null;
      try { raw = storage ? storage.getItem(STORAGE_KEY) : null; }
      catch (e) { persistent = false; lastError = e; state = defaultState(); return { status: 'new', unavailable: true }; }
      if (raw == null) { state = defaultState(); return { status: 'new' }; }
      try {
        const parsed = JSON.parse(raw);
        const v = validateState(parsed, false);
        if (!v.state) throw new Error('estrutura inválida');
        state = v.state;
        if (v.dropped) {
          try { storage.setItem(STORAGE_KEY + ':recovered:' + Date.now(), raw); } catch (_) { /* ignore */ }
        }
        return { status: 'ok', dropped: v.dropped };
      } catch (e) {
        try { storage.setItem(STORAGE_KEY + ':corrupt:' + Date.now(), raw); } catch (_) { /* ignore */ }
        state = defaultState();
        return { status: 'corrupt', error: e };
      }
    };

    api.seedDemo = function (ref) {
      const demo = buildDemo(ref);
      return mutate(function () {
        COLLECTIONS.forEach(function (type) { state[type] = state[type].concat(demo[type]); });
        state.meta.demoSeeded = true;
        return true;
      });
    };
    api.markSeeded = function () { return mutate(function () { state.meta.demoSeeded = true; return true; }, true); };
    api.demoCount = function () {
      return COLLECTIONS.reduce(function (n, t) { return n + state[t].filter(function (r) { return r.demo; }).length; }, 0);
    };
    api.clearDemo = function () {
      return mutate(function () {
        let removed = 0;
        COLLECTIONS.forEach(function (t) {
          const before = state[t].length;
          state[t] = state[t].filter(function (r) { return !r.demo; });
          removed += before - state[t].length;
        });
        return removed;
      });
    };
    api.eraseAll = function () {
      return mutate(function () {
        const settings = state.settings;
        state = defaultState(); state.settings = settings; state.meta.demoSeeded = true;
        return true;
      });
    };

    api.add = function (type, input, opts) {
      const val = VALIDATORS[type](input);
      if (!val.ok) return { ok: false, errors: val.errors };
      const t = iso();
      const rec = Object.assign({ id: uid(ID_PREFIX[type]), createdAt: t, updatedAt: t, archived: false, archivedAt: '', demo: false }, val.value);
      finalizeMeta(type, rec, null);
      if (opts && opts.demo) rec.demo = true;
      return mutate(function () { state[type].push(rec); return { ok: true, record: rec }; });
    };

    api.update = function (type, id, patch, opts) {
      opts = opts || {};
      const rec = find(type, id);
      if (!rec) return { ok: false, errors: { _: 'Registro não encontrado.' } };
      const merged = Object.assign(pickEditable(type, rec), patch || {});
      const val = VALIDATORS[type](merged);
      if (!val.ok) return { ok: false, errors: val.errors };
      return mutate(function () {
        const before = Object.assign({}, rec);
        Object.assign(rec, val.value, { updatedAt: iso() });
        if (!opts.keepDemo) rec.demo = false;
        finalizeMeta(type, rec, before);
        return { ok: true, record: rec };
      }, opts.silent);
    };

    api.remove = function (type, id) {
      const idx = state[type].findIndex(function (r) { return r.id === id; });
      if (idx < 0) return { ok: false };
      return mutate(function () { state[type].splice(idx, 1); return { ok: true }; });
    };

    api.setArchived = function (type, id, flag) {
      const rec = find(type, id); if (!rec) return { ok: false };
      return mutate(function () {
        rec.archived = !!flag; rec.archivedAt = flag ? iso() : '';
        return { ok: true, record: rec };
      });
    };

    api.duplicate = function (type, id) {
      const rec = find(type, id); if (!rec) return { ok: false };
      const base = pickEditable(type, rec);
      const key = type === 'lists' ? 'name' : 'title';
      const max = type === 'lists' ? 80 : 120;
      const fallback = type === 'notes' ? 'Nota' : 'Sem título';
      base[key] = ((base[key] || fallback).slice(0, max - 9)) + ' (cópia)';
      if (type === 'tasks') base.status = 'pendente';
      if (type === 'reminders') base.done = false;
      if (type === 'notes') base.favorite = false;
      if (type === 'lists') base.items = base.items.map(function (i) { return { id: uid('item'), text: i.text, done: false }; });
      return api.add(type, base);
    };

    api.toggleTask = function (id) {
      const t = find('tasks', id); if (!t) return { ok: false };
      return api.update('tasks', id, { status: t.status === 'concluida' ? 'pendente' : 'concluida' }, { keepDemo: true });
    };
    api.toggleReminder = function (id) {
      const r = find('reminders', id); if (!r) return { ok: false };
      return api.update('reminders', id, { done: !r.done }, { keepDemo: true });
    };
    api.toggleFavorite = function (id) {
      const n = find('notes', id); if (!n) return { ok: false };
      return api.update('notes', id, { favorite: !n.favorite }, { keepDemo: true });
    };
    api.markNotified = function (id) {
      const r = find('reminders', id); if (!r) return { ok: false };
      return mutate(function () { r.notifiedAt = iso(); return { ok: true }; }, true);
    };

    /* ---- itens de lista ---- */
    api.addListItem = function (listId, text) {
      const l = find('lists', listId); if (!l) return { ok: false, error: 'Lista não encontrada.' };
      if (l.items.length >= MAX_ITEMS) return { ok: false, error: 'Esta lista já tem itens demais.' };
      const r = validateListItem({ text: text });
      if (!r.ok) return { ok: false, error: firstError(r.errors) };
      const item = { id: r.value.id, text: r.value.text, done: false };
      return mutate(function () { l.items.push(item); l.updatedAt = iso(); l.demo = false; return { ok: true, item: item }; });
    };
    api.updateListItem = function (listId, itemId, patch) {
      const l = find('lists', listId); if (!l) return { ok: false };
      const it = l.items.find(function (x) { return x.id === itemId; }); if (!it) return { ok: false };
      const next = { text: it.text, done: it.done };
      if (patch && 'text' in patch) next.text = patch.text;
      if (patch && 'done' in patch) next.done = patch.done;
      const r = validateListItem(next);
      if (!r.ok) return { ok: false, error: firstError(r.errors) };
      const textChanged = r.value.text !== it.text;
      return mutate(function () {
        it.text = r.value.text; it.done = r.value.done; l.updatedAt = iso();
        if (textChanged) l.demo = false;
        return { ok: true };
      });
    };
    api.removeListItem = function (listId, itemId) {
      const l = find('lists', listId); if (!l) return { ok: false };
      const idx = l.items.findIndex(function (x) { return x.id === itemId; }); if (idx < 0) return { ok: false };
      return mutate(function () { l.items.splice(idx, 1); l.updatedAt = iso(); l.demo = false; return { ok: true }; });
    };
    api.moveListItem = function (listId, itemId, delta) {
      const l = find('lists', listId); if (!l) return { ok: false };
      const i = l.items.findIndex(function (x) { return x.id === itemId; }); const j = i + delta;
      if (i < 0 || j < 0 || j >= l.items.length) return { ok: false };
      return mutate(function () {
        const tmp = l.items[i]; l.items[i] = l.items[j]; l.items[j] = tmp; l.updatedAt = iso(); l.demo = false;
        return { ok: true };
      });
    };
    api.clearDoneItems = function (listId) {
      const l = find('lists', listId); if (!l) return { ok: false };
      return mutate(function () {
        const before = l.items.length;
        l.items = l.items.filter(function (x) { return !x.done; });
        l.updatedAt = iso(); l.demo = false;
        return { ok: true, removed: before - l.items.length };
      });
    };

    /* ---- configurações e planejamento semanal ---- */
    api.setSettings = function (patch, opts) {
      const next = sanitizeSettings(Object.assign({}, state.settings, patch));
      return mutate(function () { state.settings = next; return { ok: true }; }, opts && opts.silent);
    };
    api.setWeekPlan = function (start, field, value, opts) {
      if (!isValidDate(start) || PLAN_FIELDS.indexOf(field) < 0) return { ok: false };
      const text = String(value == null ? '' : value).replace(/\r\n?/g, '\n').slice(0, 2000);
      return mutate(function () {
        const cur = state.weekPlans[start] || { start: start, end: addDays(start, 6), resolver: '', prioridades: '', naoEsquecer: '', paraMim: '', updatedAt: '' };
        cur[field] = text; cur.updatedAt = iso();
        const empty = PLAN_FIELDS.every(function (f) { return !String(cur[f]).trim(); });
        if (empty) delete state.weekPlans[start]; else state.weekPlans[start] = cur;
        return { ok: true };
      }, opts && opts.silent);
    };

    /* ---- backup ---- */
    api.exportBackup = function () {
      return {
        app: 'nalia', schema: SCHEMA, exportedAt: iso(),
        data: {
          tasks: clone(state.tasks), events: clone(state.events), reminders: clone(state.reminders),
          notes: clone(state.notes), lists: clone(state.lists), weekPlans: clone(state.weekPlans),
          settings: clone(state.settings)
        }
      };
    };
    api.markBackupDone = function () { return api.setSettings({ lastBackupAt: iso() }); };

    /* Valida sem alterar nada. Retorna {ok, errors[], summary, exportedAt, state} */
    api.validateBackup = function (input) { return validateBackup(input); };

    /* Aplica um backup já validado. Guarda uma cópia de segurança antes e reverte se o salvamento falhar. */
    api.restoreBackup = function (validated) {
      if (!validated || !validated.ok || !validated.state) return { ok: false, error: 'Backup inválido.' };
      const previous = state;
      const keep = previous.settings;
      const next = validated.state;
      next.settings = Object.assign({}, next.settings, { notifications: keep.notifications, notifPrompted: keep.notifPrompted });
      next.meta.demoSeeded = true;
      if (storage) {
        try { storage.setItem(STORAGE_KEY + ':pre-restore', JSON.stringify(previous)); } catch (_) { /* melhor esforço */ }
      }
      state = next;
      if (!save()) { state = previous; emit({ type: 'change' }); return { ok: false, error: 'Não foi possível salvar os dados restaurados. Nada foi alterado.' }; }
      emit({ type: 'change' });
      return { ok: true };
    };

    return api;
  }

  function validateBackup(input) {
    let obj = input;
    if (typeof input === 'string') {
      if (input.length > MAX_BACKUP_CHARS) return { ok: false, errors: ['O arquivo é grande demais para ser um backup do Nalia.'] };
      try { obj = JSON.parse(input); } catch (e) { return { ok: false, errors: ['O arquivo não é um JSON válido.'] }; }
    }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, errors: ['O arquivo não parece ser um backup do Nalia.'] };
    if (obj.app !== 'nalia') return { ok: false, errors: ['Este arquivo não foi gerado pelo Nalia.'] };
    if (typeof obj.schema !== 'number' || obj.schema < 1) return { ok: false, errors: ['Versão do backup não reconhecida.'] };
    if (obj.schema > SCHEMA) return { ok: false, errors: ['Este backup foi criado por uma versão mais nova do Nalia.'] };
    if (!obj.data || typeof obj.data !== 'object' || Array.isArray(obj.data)) return { ok: false, errors: ['O backup não contém dados.'] };
    const v = validateState(obj.data, true);
    if (!v.ok) return { ok: false, errors: v.errors };
    const summary = {};
    COLLECTIONS.forEach(function (t) { summary[t] = v.state[t].length; });
    summary.weekPlans = Object.keys(v.state.weekPlans).length;
    return {
      ok: true, errors: [], summary: summary, state: v.state,
      exportedAt: typeof obj.exportedAt === 'string' && !Number.isNaN(Date.parse(obj.exportedAt)) ? obj.exportedAt : ''
    };
  }

  /* ====================================================================
   * Consultas
   * ==================================================================== */
  const PRIORITY_WEIGHT = { alta: 3, media: 2, baixa: 1 };

  function dueOfTask(t) { return t.dueDate ? parseDateTime(t.dueDate, t.dueTime) : null; }

  function isTaskOverdue(t, ref) {
    ref = ref || now();
    if (t.status === 'concluida' || !t.dueDate) return false;
    const td = dateStr(ref);
    if (t.dueDate < td) return true;
    if (t.dueDate === td && t.dueTime) return t.dueTime < timeStr(ref);
    return false;
  }

  function compareTasks(a, b) {
    const ad = a.dueDate ? a.dueDate + 'T' + (a.dueTime || '99:99') : '9999';
    const bd = b.dueDate ? b.dueDate + 'T' + (b.dueTime || '99:99') : '9999';
    if (ad !== bd) return ad < bd ? -1 : 1;
    const pw = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
    if (pw) return pw;
    return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
  }
  function sortTasks(list) {
    const pend = list.filter(function (t) { return t.status !== 'concluida'; }).sort(compareTasks);
    const done = list.filter(function (t) { return t.status === 'concluida'; })
      .sort(function (a, b) { return a.completedAt < b.completedAt ? 1 : a.completedAt > b.completedAt ? -1 : 0; });
    return pend.concat(done);
  }

  const TASK_FILTERS = {
    todas: function () { return true; },
    hoje: function (t, ref) { return t.status !== 'concluida' && t.dueDate === dateStr(ref); },
    proximas: function (t, ref) { return t.status !== 'concluida' && (!t.dueDate || t.dueDate > dateStr(ref)); },
    atrasadas: function (t, ref) { return isTaskOverdue(t, ref); },
    concluidas: function (t) { return t.status === 'concluida'; }
  };

  function tasksByFilter(state, filter, opts, ref) {
    opts = opts || {}; ref = ref || now();
    const fn = TASK_FILTERS[filter] || TASK_FILTERS.todas;
    return sortTasks(state.tasks.filter(function (t) {
      if (t.archived) return false;
      if (opts.priority && t.priority !== opts.priority) return false;
      if (opts.category && t.category !== opts.category) return false;
      return fn(t, ref);
    }));
  }
  function taskCounts(state, opts, ref) {
    const out = {};
    Object.keys(TASK_FILTERS).forEach(function (f) { out[f] = tasksByFilter(state, f, opts, ref).length; });
    return out;
  }

  function reminderDue(r) { return parseDateTime(r.date, r.time); }
  function reminderStatus(r, ref) {
    ref = ref || now();
    if (r.done) return 'done';
    if (reminderDue(r) < ref) return 'overdue';
    return r.date === dateStr(ref) ? 'today' : 'upcoming';
  }
  function compareReminders(a, b) {
    const ak = a.date + 'T' + a.time; const bk = b.date + 'T' + b.time;
    return ak < bk ? -1 : ak > bk ? 1 : 0;
  }
  function remindersGrouped(state, ref) {
    ref = ref || now();
    const g = { overdue: [], today: [], upcoming: [], done: [] };
    state.reminders.forEach(function (r) {
      if (r.archived) return;
      g[reminderStatus(r, ref)].push(r);
    });
    g.overdue.sort(compareReminders); g.today.sort(compareReminders); g.upcoming.sort(compareReminders);
    g.done.sort(function (a, b) { return a.doneAt < b.doneAt ? 1 : a.doneAt > b.doneAt ? -1 : 0; });
    return g;
  }
  function reminderNotifyAt(r) { return new Date(reminderDue(r).getTime() - (r.notifyBefore || 0) * 60000); }
  /* Lembretes que já deveriam ter avisado (e ainda não avisaram), dentro de uma janela de 12 h após o horário. */
  function dueNotifications(state, ref) {
    ref = ref || now();
    return state.reminders.filter(function (r) {
      if (r.archived || r.done || !r.notify || r.notifiedAt) return false;
      const at = reminderNotifyAt(r).getTime(); const due = reminderDue(r).getTime();
      return at <= ref.getTime() && ref.getTime() - due < 12 * 3600000;
    });
  }

  function eventsOn(state, date) {
    return state.events.filter(function (e) { return !e.archived && e.date === date; }).sort(function (a, b) {
      const ak = a.allDay ? '' : a.startTime; const bk = b.allDay ? '' : b.startTime;
      if (ak !== bk) return ak < bk ? -1 : 1;
      return a.title.localeCompare(b.title, 'pt-BR');
    });
  }
  function eventsInRange(state, from, to) {
    return state.events.filter(function (e) { return !e.archived && e.date >= from && e.date <= to; });
  }
  function eventCountsByDate(state, from, to) {
    const m = {};
    eventsInRange(state, from, to).forEach(function (e) { m[e.date] = (m[e.date] || 0) + 1; });
    return m;
  }
  /* Situação do compromisso em relação ao agora: past | now | soon | later | allday | future */
  function eventStatus(e, ref) {
    ref = ref || now();
    const td = dateStr(ref);
    if (e.date < td) return 'past';
    if (e.date > td) return 'future';
    if (e.allDay || !e.startTime) return 'allday';
    const nowMin = ref.getHours() * 60 + ref.getMinutes();
    const start = toMinutes(e.startTime);
    const end = e.endTime ? toMinutes(e.endTime) : start + 60;
    if (nowMin >= end) return 'past';
    if (nowMin >= start) return 'now';
    if (start - nowMin <= 120) return 'soon';
    return 'later';
  }

  function todaySummary(state, ref) {
    ref = ref || now();
    const t = dateStr(ref);
    const events = eventsOn(state, t);
    const tasksPending = sortTasks(state.tasks.filter(function (x) {
      return !x.archived && x.status !== 'concluida' && x.dueDate && x.dueDate <= t;
    }));
    const tasksDone = state.tasks.filter(function (x) {
      return !x.archived && x.status === 'concluida' && (x.dueDate === t || localDateOfIso(x.completedAt) === t);
    }).sort(function (a, b) { return a.completedAt < b.completedAt ? 1 : -1; });
    const remindersPending = state.reminders.filter(function (r) { return !r.archived && !r.done && r.date <= t; }).sort(compareReminders);
    const remindersDone = state.reminders.filter(function (r) {
      return !r.archived && r.done && (r.date === t || localDateOfIso(r.doneAt) === t);
    }).sort(compareReminders);
    const total = tasksPending.length + tasksDone.length + remindersPending.length + remindersDone.length;
    const done = tasksDone.length + remindersDone.length;
    return {
      date: t, events: events, tasksPending: tasksPending, tasksDone: tasksDone,
      remindersPending: remindersPending, remindersDone: remindersDone,
      total: total, done: done, percent: total ? Math.round(done / total * 100) : 0,
      next: nextUp(state, ref)
    };
  }
  /* Próximo compromisso (ou lembrete) de hoje, a partir de agora */
  function nextUp(state, ref) {
    ref = ref || now();
    const t = dateStr(ref); const nowMin = ref.getHours() * 60 + ref.getMinutes();
    const cands = [];
    eventsOn(state, t).forEach(function (e) {
      if (e.allDay || !e.startTime) return;
      const end = e.endTime ? toMinutes(e.endTime) : toMinutes(e.startTime) + 60;
      if (end > nowMin) cands.push({ kind: 'event', id: e.id, title: e.title, time: e.startTime, minutes: toMinutes(e.startTime), ongoing: toMinutes(e.startTime) <= nowMin });
    });
    state.reminders.forEach(function (r) {
      if (r.archived || r.done || r.date !== t) return;
      const m = toMinutes(r.time); if (m >= nowMin) cands.push({ kind: 'reminder', id: r.id, title: r.title, time: r.time, minutes: m, ongoing: false });
    });
    cands.sort(function (a, b) { return a.minutes - b.minutes; });
    return cands[0] || null;
  }

  function weekSummary(state, start, ref) {
    ref = ref || now();
    const end = addDays(start, 6); const t = dateStr(ref);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(start, i); days.push({ date: d, events: eventsOn(state, d) });
    }
    const inWeek = function (d) { return d >= start && d <= end; };
    const live = state.tasks.filter(function (x) { return !x.archived; });
    const tasksPending = sortTasks(live.filter(function (x) {
      return x.status !== 'concluida' && x.dueDate && x.dueDate <= end && (x.dueDate >= start || start <= t);
    }));
    const tasksDone = live.filter(function (x) {
      return x.status === 'concluida' && ((x.dueDate && inWeek(x.dueDate)) || inWeek(localDateOfIso(x.completedAt)));
    }).sort(function (a, b) { return a.completedAt < b.completedAt ? 1 : -1; });
    const reminders = state.reminders.filter(function (r) { return !r.archived && inWeek(r.date); }).sort(compareReminders);
    const remindersOpen = reminders.filter(function (r) { return !r.done; });
    const notes = state.notes.filter(function (n) { return !n.archived && n.favorite; })
      .sort(function (a, b) { return a.updatedAt < b.updatedAt ? 1 : -1; });
    const lists = state.lists.filter(function (l) { return !l.archived && l.items.some(function (i) { return !i.done; }); });
    const eventCount = days.reduce(function (n, d) { return n + d.events.length; }, 0);
    const total = tasksPending.length + tasksDone.length;
    return {
      start: start, end: end, days: days, eventCount: eventCount,
      tasksPending: tasksPending, tasksDone: tasksDone,
      reminders: reminders, remindersOpen: remindersOpen, notes: notes, lists: lists,
      total: total, done: tasksDone.length, percent: total ? Math.round(tasksDone.length / total * 100) : 0,
      plan: state.weekPlans[start] || null
    };
  }
  function listProgress(l) {
    const total = l.items.length; const done = l.items.filter(function (i) { return i.done; }).length;
    return { total: total, done: done, percent: total ? Math.round(done / total * 100) : 0, complete: total > 0 && done === total };
  }

  function archivedItems(state) {
    const out = [];
    COLLECTIONS.forEach(function (type) {
      state[type].forEach(function (r) {
        if (!r.archived) return;
        out.push({ type: type, id: r.id, title: type === 'lists' ? r.name : (r.title || 'Sem título'), archivedAt: r.archivedAt || r.updatedAt, rec: r });
      });
    });
    return out.sort(function (a, b) { return a.archivedAt < b.archivedAt ? 1 : -1; });
  }
  function counts(state) {
    const c = {};
    COLLECTIONS.forEach(function (t) {
      c[t] = state[t].filter(function (r) { return !r.archived; }).length;
      c[t + 'Archived'] = state[t].filter(function (r) { return r.archived; }).length;
    });
    c.archived = COLLECTIONS.reduce(function (n, t) { return n + (t === 'reminders' ? 0 : c[t + 'Archived']); }, 0);
    return c;
  }

  /* ====================================================================
   * Busca global (sem distinção de acentos e maiúsculas; todos os termos precisam aparecer)
   * ==================================================================== */
  function makeSnippet(fields, toks) {
    for (let i = 0; i < fields.length; i++) {
      const f = String(fields[i] || ''); if (!f) continue;
      const nm = normWithMap(f);
      for (let j = 0; j < toks.length; j++) {
        const idx = nm.text.indexOf(toks[j]);
        if (idx >= 0) {
          const o = nm.map[idx];
          const start = Math.max(0, o - 30); const end = Math.min(f.length, o + 90);
          return (start > 0 ? '…' : '') + f.slice(start, end).replace(/\s+/g, ' ').trim() + (end < f.length ? '…' : '');
        }
      }
    }
    const first = fields.find(function (f) { return f; });
    return first ? String(first).replace(/\s+/g, ' ').slice(0, 100) : '';
  }

  function searchAll(state, query, opts) {
    opts = opts || {};
    const toks = tokens(query); if (!toks.length) return { results: [], tokens: [] };
    const types = opts.types && opts.types.length ? opts.types : COLLECTIONS;
    const out = [];
    function consider(type, rec, title, fields, extra) {
      if (types.indexOf(type) < 0 || rec.archived) return;
      if (opts.category && type !== 'lists' && rec.category !== opts.category) return;
      if (opts.category && type === 'lists') return;
      const nt = norm(title); const nf = norm(fields.join(' \n '));
      let score = 0;
      for (let i = 0; i < toks.length; i++) {
        const inT = nt.indexOf(toks[i]) >= 0; const inF = nf.indexOf(toks[i]) >= 0;
        if (!inT && !inF) return;
        score += inT ? (nt.indexOf(toks[i]) === 0 ? 8 : 5) : 1;
      }
      out.push(Object.assign({ type: type, id: rec.id, title: title || 'Sem título', score: score, snippet: makeSnippet(fields, toks), category: rec.category || '', rec: rec }, extra || {}));
    }
    state.tasks.forEach(function (r) { consider('tasks', r, r.title, [r.description], { date: r.dueDate }); });
    state.events.forEach(function (r) { consider('events', r, r.title, [r.description, r.location, r.notes], { date: r.date }); });
    state.reminders.forEach(function (r) { consider('reminders', r, r.title, [r.description], { date: r.date }); });
    state.notes.forEach(function (r) { consider('notes', r, r.title || 'Sem título', [r.content], { date: '' }); });
    state.lists.forEach(function (r) { consider('lists', r, r.name, [r.description].concat(r.items.map(function (i) { return i.text; })), { date: '' }); });
    const order = { tasks: 0, events: 1, reminders: 2, notes: 3, lists: 4 };
    out.sort(function (a, b) {
      return b.score - a.score || order[a.type] - order[b.type] || a.title.localeCompare(b.title, 'pt-BR');
    });
    return { results: out, tokens: toks };
  }

  /* ====================================================================
   * API pública
   * ==================================================================== */
  return {
    STORAGE_KEY: STORAGE_KEY, SCHEMA: SCHEMA,
    CATEGORIES: CATEGORIES, NOTE_CATEGORIES: NOTE_CATEGORIES, PRIORITIES: PRIORITIES, NOTIFY_LEADS: NOTIFY_LEADS,
    COLLECTIONS: COLLECTIONS, COLLECTION_LABELS: COLLECTION_LABELS, TYPE_SINGULAR: TYPE_SINGULAR, PLAN_FIELDS: PLAN_FIELDS,
    categoryLabel: categoryLabel,
    now: now, setNow: setNow, pad: pad, dateStr: dateStr, timeStr: timeStr, today: today, iso: iso,
    isValidDate: isValidDate, isValidTime: isValidTime, parseDate: parseDate, parseDateTime: parseDateTime,
    addDays: addDays, addMonths: addMonths, diffDays: diffDays, startOfWeek: startOfWeek, weekDays: weekDays, monthGrid: monthGrid,
    toMinutes: toMinutes, fromMinutes: fromMinutes, localDateOfIso: localDateOfIso,
    uid: uid, norm: norm, tokens: tokens, highlightSegments: highlightSegments, firstError: firstError,
    validate: function (type, input) { return VALIDATORS[type](input); },
    validateBackup: validateBackup, validateState: validateState, defaultState: defaultState, defaultSettings: defaultSettings,
    buildDemo: buildDemo, createStore: createStore,
    query: {
      isTaskOverdue: isTaskOverdue, tasksByFilter: tasksByFilter, taskCounts: taskCounts, sortTasks: sortTasks,
      reminderStatus: reminderStatus, reminderDue: reminderDue, remindersGrouped: remindersGrouped,
      reminderNotifyAt: reminderNotifyAt, dueNotifications: dueNotifications,
      eventsOn: eventsOn, eventsInRange: eventsInRange, eventCountsByDate: eventCountsByDate, eventStatus: eventStatus,
      todaySummary: todaySummary, nextUp: nextUp, weekSummary: weekSummary, listProgress: listProgress,
      archivedItems: archivedItems, counts: counts, searchAll: searchAll
    }
  };
});
