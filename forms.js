/* Nalia — formulários (tarefa, compromisso, lembrete, nota, lista), captura rápida e ações de item. */
(function () {
  'use strict';
  const N = window.Nalia; const C = N.core; const U = N.ui; const esc = U.esc; const icon = U.icon; const fmt = U.fmt;
  const F = N.forms = {};

  /* ---------------------------------------------------------------- blocos de formulário */
  function field(label, control, name, o) {
    o = o || {};
    return '<div class="field' + (o.cls ? ' ' + o.cls : '') + '">' +
      '<label class="field-label" for="f-' + name + '">' + esc(label) + (o.optional ? '<span class="opt"> · opcional</span>' : '') + '</label>' +
      control + (o.hint ? '<p class="field-hint">' + esc(o.hint) + '</p>' : '') + (o.after || '') +
      '<p class="field-error" id="e-' + name + '" role="alert" hidden></p></div>';
  }
  function input(name, o) {
    o = o || {};
    return '<input class="input" id="f-' + name + '" name="' + name + '" type="' + (o.type || 'text') + '" value="' + esc(o.value || '') +
      '" placeholder="' + esc(o.placeholder || '') + '"' + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.autofocus ? ' data-autofocus' : '') + ' ' + (o.attrs || '') + '>';
  }
  function textarea(name, o) {
    o = o || {};
    return '<textarea class="input textarea" id="f-' + name + '" name="' + name + '" rows="' + (o.rows || 3) + '" placeholder="' + esc(o.placeholder || '') + '"' + (o.max ? ' maxlength="' + o.max + '"' : '') + '>' + esc(o.value || '') + '</textarea>';
  }
  function select(name, optionsHtml) { return '<select class="input select" id="f-' + name + '" name="' + name + '">' + optionsHtml + '</select>'; }
  function switchRow(name, label, checked, hint) {
    return '<div class="field"><label class="switch-row" for="f-' + name + '"><span class="switch-text"><span>' + esc(label) + '</span>' +
      (hint ? '<small>' + esc(hint) + '</small>' : '') + '</span><input type="checkbox" role="switch" class="switch" id="f-' + name + '" name="' + name + '"' + (checked ? ' checked' : '') + '></label></div>';
  }
  function dateChips(target, withNone) {
    return '<div class="quick-chips" role="group" aria-label="Atalhos de data">' +
      '<button type="button" class="chip chip-sm" data-quick="today" data-target="' + target + '">Hoje</button>' +
      '<button type="button" class="chip chip-sm" data-quick="tomorrow" data-target="' + target + '">Amanhã</button>' +
      '<button type="button" class="chip chip-sm" data-quick="nextweek" data-target="' + target + '">Em 1 semana</button>' +
      (withNone ? '<button type="button" class="chip chip-sm" data-quick="none" data-target="' + target + '">Sem data</button>' : '') + '</div>';
  }
  function radioSeg(name, list, value, label) {
    return '<div class="seg seg-radio" role="radiogroup" aria-label="' + esc(label) + '">' + list.map(function (o) {
      return '<label class="seg-btn"><input type="radio" name="' + name + '" value="' + o.id + '"' + (o.id === value ? ' checked' : '') + '><span>' + esc(o.label) + '</span></label>';
    }).join('') + '</div>';
  }
  function footer(formId, o) {
    o = o || {};
    return '<button type="button" class="btn btn-ghost" data-sheet-close>Cancelar</button>' +
      '<button type="submit" form="' + formId + '" class="btn btn-primary">' + esc(o.save || 'Salvar') + '</button>';
  }
  const moreBtn = '<button type="button" class="icon-btn" data-sheet-menu aria-label="Mais ações" aria-haspopup="dialog">' + icon('more-v') + '</button>';

  function clearErrors(form) {
    form.querySelectorAll('.field-error').forEach(function (p) { p.hidden = true; p.textContent = ''; });
    form.querySelectorAll('[aria-invalid]').forEach(function (c) { c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); });
  }
  function showErrors(form, errors) {
    clearErrors(form);
    let firstCtl = null;
    Object.keys(errors).forEach(function (k) {
      const p = form.querySelector('#e-' + k); const ctl = form.querySelector('#f-' + k) || form.querySelector('[name="' + k + '"]');
      if (!p) { U.toast(errors[k], { kind: 'error' }); return; }
      p.textContent = errors[k]; p.hidden = false;
      if (ctl) { ctl.setAttribute('aria-invalid', 'true'); ctl.setAttribute('aria-describedby', 'e-' + k); if (!firstCtl) firstCtl = ctl; }
    });
    if (firstCtl) { firstCtl.focus(); if (firstCtl.scrollIntoView) firstCtl.scrollIntoView({ block: 'center', behavior: 'auto' }); }
  }

  function quickDate(kind) {
    const t = C.today();
    return kind === 'today' ? t : kind === 'tomorrow' ? C.addDays(t, 1) : kind === 'nextweek' ? C.addDays(t, 7) : '';
  }

  /* Liga envio, atalhos de data e controle de "alterado" a um formulário dentro de uma folha */
  function bindForm(ctl, formId, o) {
    const form = ctl.el.querySelector('#' + formId);
    form.addEventListener('input', function (e) {
      ctl.setDirty(true);
      const p = e.target.id && form.querySelector('#e-' + e.target.id.replace(/^f-/, ''));
      if (p && !p.hidden) { p.hidden = true; e.target.removeAttribute('aria-invalid'); }
    });
    form.addEventListener('change', function () { ctl.setDirty(true); });
    form.addEventListener('click', function (e) {
      const q = e.target.closest('[data-quick]'); if (!q) return;
      const t = form.querySelector('#f-' + q.getAttribute('data-target'));
      t.value = quickDate(q.getAttribute('data-quick')); ctl.setDirty(true);
      t.dispatchEvent(new Event('input', { bubbles: true }));
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const data = o.read(form);
      const res = o.id ? N.store.update(o.type, o.id, data) : N.store.add(o.type, data);
      if (!res.ok) { showErrors(form, res.errors); return; }
      ctl.setDirty(false); ctl.close('saved');
      if (o.onSaved) o.onSaved(res.record, !o.id);
    });
    if (o.id && o.menu) {
      ctl.el.querySelector('[data-sheet-menu]').addEventListener('click', function () { F.itemMenu(o.type, o.id, ctl); });
    }
    return form;
  }
  const val = function (form, name) { const el = form.elements[name]; return el ? el.value : ''; };
  const checked = function (form, name) { const el = form.elements[name]; return !!(el && el.checked); };

  /* ---------------------------------------------------------------- ações de item (menu, duplicar, arquivar, excluir) */
  const GEN = {
    tasks: { n: 'tarefa', f: true }, events: { n: 'compromisso', f: false }, reminders: { n: 'lembrete', f: false },
    notes: { n: 'nota', f: true }, lists: { n: 'lista', f: true }
  };
  const part = function (type, stem) { return stem + (GEN[type].f ? 'a' : 'o'); };
  const nameOf = function (type, rec) { return type === 'lists' ? rec.name : (rec.title || 'Sem título'); };

  /* Executa uma ação sobre um item. Retorna Promise<boolean> (true se algo mudou). */
  F.itemAction = async function (type, id, action) {
    const store = N.store; const rec = store.find(type, id); if (!rec) return false;
    const g = GEN[type];
    if (action === 'duplicate') {
      const r = store.duplicate(type, id);
      if (r.ok) U.toast(fmt.cap(part(type, g.n + ' duplicad')) + '.'); else U.toast('Não foi possível duplicar.', { kind: 'error' });
      return r.ok;
    }
    if (action === 'archive') {
      store.setArchived(type, id, true);
      U.toast(fmt.cap(part(type, g.n + ' arquivad')) + '.', { action: { label: 'Desfazer', onClick: function () { store.setArchived(type, id, false); } } });
      return true;
    }
    if (action === 'restore') {
      store.setArchived(type, id, false); U.toast(fmt.cap(part(type, g.n + ' restaurad')) + '.'); return true;
    }
    if (action === 'delete') {
      const ok = await U.confirm({
        title: 'Excluir ' + (g.f ? 'esta ' : 'este ') + g.n + '?',
        message: '“' + nameOf(type, rec) + '” será excluíd' + (g.f ? 'a' : 'o') + ' de forma definitiva. Isso não pode ser desfeito.',
        confirmLabel: 'Excluir', danger: true
      });
      if (!ok) return false;
      store.remove(type, id); U.toast(fmt.cap(part(type, g.n + ' excluíd')) + '.'); return true;
    }
    return false;
  };
  /* Menu "⋯" de um item. Se vier de dentro de uma folha (ctl), fecha a folha quando a ação concluir. */
  F.itemMenu = async function (type, id, ctl) {
    const rec = N.store.find(type, id); if (!rec) return;
    const actions = [];
    if (type === 'tasks' || type === 'reminders') actions.push({ id: 'edit', label: 'Editar', icon: 'edit' });
    actions.push({ id: 'duplicate', label: 'Duplicar', icon: 'copy' });
    if (type !== 'reminders') actions.push({ id: 'archive', label: 'Arquivar', icon: 'archive' });
    actions.push({ id: 'delete', label: 'Excluir', icon: 'trash', danger: true });
    const pick = await U.actionSheet({ title: nameOf(type, rec), actions: ctl ? actions.filter(function (a) { return a.id !== 'edit'; }) : actions });
    if (!pick) return;
    if (pick === 'edit') { F.open(type, id); return; }
    const changed = await F.itemAction(type, id, pick);
    if (changed && ctl && (pick === 'delete' || pick === 'archive' || pick === 'duplicate')) { ctl.setDirty(false); ctl.close('action'); }
  };
  F.open = function (type, id, defaults) {
    ({ tasks: F.task, events: F.event, reminders: F.reminder, notes: F.note, lists: F.listInfo })[type](id, defaults);
  };

  /* ---------------------------------------------------------------- tarefa */
  F.task = function (id, defaults) {
    const t = id ? N.store.find('tasks', id) : null;
    const v = t || Object.assign({ title: '', description: '', dueDate: '', dueTime: '', priority: 'media', category: 'pessoal', status: 'pendente' }, defaults || {});
    const formId = 'form-task';
    const body = '<form id="' + formId + '" novalidate autocomplete="off">' +
      field('Título', input('title', { value: v.title, placeholder: 'O que precisa ser feito?', max: 120, autofocus: !id }), 'title') +
      field('Descrição', textarea('description', { value: v.description, rows: 2, placeholder: 'Detalhes, se quiser', max: 1000 }), 'description', { optional: true }) +
      '<div class="field-row">' +
      field('Data', input('dueDate', { type: 'date', value: v.dueDate }), 'dueDate', { optional: true, cls: 'grow' }) +
      field('Horário', input('dueTime', { type: 'time', value: v.dueTime }), 'dueTime', { optional: true, cls: 'grow' }) + '</div>' +
      dateChips('dueDate', true) +
      '<div class="field"><span class="field-label" id="lbl-priority">Prioridade</span>' + radioSeg('priority', C.PRIORITIES, v.priority, 'Prioridade') + '</div>' +
      field('Categoria', select('category', U.options(C.CATEGORIES, v.category)), 'category') +
      (id ? switchRow('done', 'Tarefa concluída', v.status === 'concluida') : '') +
      '</form>';
    const ctl = U.openSheet({ title: id ? 'Editar tarefa' : 'Nova tarefa', body: body, footer: footer(formId), headActions: id ? moreBtn : '' });
    bindForm(ctl, formId, {
      type: 'tasks', id: id, menu: true,
      read: function (f) {
        const d = {
          title: val(f, 'title'), description: val(f, 'description'), dueDate: val(f, 'dueDate'), dueTime: val(f, 'dueTime'),
          priority: (f.querySelector('input[name=priority]:checked') || {}).value, category: val(f, 'category')
        };
        if (id) d.status = checked(f, 'done') ? 'concluida' : 'pendente';
        return d;
      },
      onSaved: function (rec, isNew) { U.toast(isNew ? 'Tarefa criada.' : 'Tarefa salva.'); }
    });
  };

  /* ---------------------------------------------------------------- compromisso */
  function defaultTimes(date) {
    const ref = C.now();
    if (date !== C.dateStr(ref)) return ['09:00', '10:00'];
    let h = ref.getHours() + 1; if (h > 22) h = 22;
    return [C.pad(h) + ':00', C.pad(Math.min(h + 1, 23)) + (h + 1 > 23 ? ':59' : ':00')];
  }
  F.event = function (id, defaults) {
    const e = id ? N.store.find('events', id) : null;
    const date0 = (defaults && defaults.date) || C.today();
    const dt = defaultTimes(date0);
    const v = e || Object.assign({ title: '', description: '', date: date0, allDay: false, startTime: dt[0], endTime: dt[1], location: '', notes: '', category: 'pessoal' }, defaults || {});
    const formId = 'form-event';
    const body = '<form id="' + formId + '" novalidate autocomplete="off">' +
      field('Título', input('title', { value: v.title, placeholder: 'Ex.: Consulta, aniversário, almoço…', max: 120, autofocus: !id }), 'title') +
      field('Data', input('date', { type: 'date', value: v.date }), 'date', { after: dateChips('date', false) }) +
      switchRow('allDay', 'Dia todo', v.allDay) +
      '<div class="field-row" id="time-row">' +
      field('Início', input('startTime', { type: 'time', value: v.startTime, attrs: v.allDay ? 'disabled' : '' }), 'startTime', { cls: 'grow' }) +
      field('Término', input('endTime', { type: 'time', value: v.endTime, attrs: v.allDay ? 'disabled' : '' }), 'endTime', { cls: 'grow', optional: true }) + '</div>' +
      field('Local', input('location', { value: v.location, placeholder: 'Onde vai ser?', max: 160 }), 'location', { optional: true }) +
      field('Categoria', select('category', U.options(C.CATEGORIES, v.category)), 'category') +
      field('Descrição', textarea('description', { value: v.description, rows: 2, max: 1000 }), 'description', { optional: true }) +
      field('Observações', textarea('notes', { value: v.notes, rows: 2, placeholder: 'Lembretes para você mesma', max: 2000 }), 'notes', { optional: true }) +
      '</form>';
    const ctl = U.openSheet({ title: id ? 'Editar compromisso' : 'Novo compromisso', body: body, footer: footer(formId), headActions: id ? moreBtn : '' });
    const form = bindForm(ctl, formId, {
      type: 'events', id: id, menu: true,
      read: function (f) {
        return {
          title: val(f, 'title'), date: val(f, 'date'), allDay: checked(f, 'allDay'), startTime: val(f, 'startTime'), endTime: val(f, 'endTime'),
          location: val(f, 'location'), category: val(f, 'category'), description: val(f, 'description'), notes: val(f, 'notes')
        };
      },
      onSaved: function (rec, isNew) {
        U.toast(isNew ? 'Compromisso criado.' : 'Compromisso salvo.');
        if (N.ctx && N.ctx.agenda && location.hash.indexOf('#/agenda') === 0) N.ctx.agenda.date = rec.date;
        N.render();
      }
    });
    const syncAllDay = function () {
      const on = checked(form, 'allDay');
      form.elements.startTime.disabled = on; form.elements.endTime.disabled = on;
      form.querySelector('#time-row').classList.toggle('is-disabled', on);
    };
    form.elements.allDay.addEventListener('change', syncAllDay); syncAllDay();
  };

  /* ---------------------------------------------------------------- lembrete */
  const NOTIFY_OPTIONS = [
    { id: 'off', label: 'Não avisar' }, { id: '0', label: 'No horário' }, { id: '5', label: '5 minutos antes' },
    { id: '15', label: '15 minutos antes' }, { id: '30', label: '30 minutos antes' }, { id: '60', label: '1 hora antes' }, { id: '1440', label: '1 dia antes' }
  ];
  F.reminder = function (id, defaults) {
    const r = id ? N.store.find('reminders', id) : null;
    const ref = C.now(); const nextHour = C.pad(Math.min(ref.getHours() + 1, 23)) + ':00';
    const v = r || Object.assign({ title: '', description: '', date: C.today(), time: nextHour, category: 'pessoal', done: false, notify: true, notifyBefore: 0 }, defaults || {});
    const formId = 'form-reminder';
    const body = '<form id="' + formId + '" novalidate autocomplete="off">' +
      field('O que lembrar?', input('title', { value: v.title, placeholder: 'Ex.: Ligar para o dentista', max: 120, autofocus: !id }), 'title') +
      field('Descrição', textarea('description', { value: v.description, rows: 2, max: 1000 }), 'description', { optional: true }) +
      '<div class="field-row">' +
      field('Data', input('date', { type: 'date', value: v.date }), 'date', { cls: 'grow' }) +
      field('Horário', input('time', { type: 'time', value: v.time }), 'time', { cls: 'grow' }) + '</div>' +
      dateChips('date', false) +
      field('Categoria', select('category', U.options(C.CATEGORIES, v.category)), 'category') +
      field('Aviso', select('notify', U.options(NOTIFY_OPTIONS, v.notify ? String(v.notifyBefore) : 'off')), 'notify', { hint: N.notifHint ? N.notifHint() : '' }) +
      (id ? switchRow('done', 'Lembrete concluído', v.done) : '') +
      '</form>';
    const ctl = U.openSheet({ title: id ? 'Editar lembrete' : 'Novo lembrete', body: body, footer: footer(formId), headActions: id ? moreBtn : '' });
    bindForm(ctl, formId, {
      type: 'reminders', id: id, menu: true,
      read: function (f) {
        const n = val(f, 'notify');
        const d = {
          title: val(f, 'title'), description: val(f, 'description'), date: val(f, 'date'), time: val(f, 'time'),
          category: val(f, 'category'), notify: n !== 'off', notifyBefore: n === 'off' ? 0 : parseInt(n, 10)
        };
        if (id) d.done = checked(f, 'done');
        return d;
      },
      onSaved: function (rec, isNew) {
        U.toast(isNew ? 'Lembrete criado.' : 'Lembrete salvo.');
        if (isNew && N.maybePromptNotifications) N.maybePromptNotifications(rec);
      }
    });
  };

  /* ---------------------------------------------------------------- nota (editor em tela cheia) */
  F.note = function (id, defaults) {
    const n = id ? N.store.find('notes', id) : null;
    const v = n || Object.assign({ title: '', content: '', category: 'pessoal', favorite: false }, defaults || {});
    const formId = 'form-note';
    const starBtn = '<button type="button" class="icon-btn star-btn' + (v.favorite ? ' is-on' : '') + '" data-star aria-pressed="' + !!v.favorite + '" aria-label="Favoritar nota">' + icon('star') + '</button>';
    const body = '<form id="' + formId + '" novalidate autocomplete="off" class="note-form">' +
      '<input type="hidden" name="favorite" value="' + (v.favorite ? '1' : '') + '">' +
      '<div class="field"><label class="sr-only" for="f-title">Título</label>' +
      input('title', { value: v.title, placeholder: 'Título', max: 120, autofocus: !id, attrs: 'class="input note-title"' }).replace('class="input" ', '') + '<p class="field-error" id="e-title" role="alert" hidden></p></div>' +
      '<div class="field-row field-row-tight">' +
      '<div class="field grow"><label class="sr-only" for="f-category">Categoria</label>' + select('category', U.options(C.NOTE_CATEGORIES, v.category)) + '</div></div>' +
      '<div class="field"><label class="sr-only" for="f-content">Conteúdo</label>' +
      textarea('content', { value: v.content, rows: 10, placeholder: 'Escreva aqui…', max: 20000 }).replace('class="input textarea"', 'class="input textarea note-content"') +
      '<p class="field-error" id="e-content" role="alert" hidden></p></div>' +
      (n ? '<p class="note-meta">Criada em ' + esc(fmt.dateTimeShort(n.createdAt)) + ' · Atualizada em ' + esc(fmt.dateTimeShort(n.updatedAt)) + '</p>' : '') +
      '</form>';
    const ctl = U.openSheet({ title: id ? 'Editar nota' : 'Nova nota', body: body, footer: footer(formId), full: true, headActions: starBtn + (id ? moreBtn : '') });
    const form = bindForm(ctl, formId, {
      type: 'notes', id: id, menu: true,
      read: function (f) {
        return { title: val(f, 'title'), content: val(f, 'content'), category: val(f, 'category'), favorite: val(f, 'favorite') === '1' };
      },
      onSaved: function (rec, isNew) { U.toast(isNew ? 'Nota criada.' : 'Nota salva.'); }
    });
    const star = ctl.el.querySelector('[data-star]');
    star.addEventListener('click', function () {
      const on = form.elements.favorite.value !== '1';
      form.elements.favorite.value = on ? '1' : ''; star.classList.toggle('is-on', on); star.setAttribute('aria-pressed', String(on)); ctl.setDirty(true);
    });
    const ta = form.elements.content;
    const grow = function () { ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, 180) + 'px'; };
    ta.addEventListener('input', grow); setTimeout(grow, 0);
  };

  /* ---------------------------------------------------------------- lista (nome e descrição) */
  const LIST_SUGGESTIONS = ['Lista de compras', 'Coisas para resolver', 'Mala de viagem', 'Pendências da casa', 'Lista de desejos', 'Itens para levar', 'Checklist de rotina'];
  F.listInfo = function (id) {
    const l = id ? N.store.find('lists', id) : null;
    const v = l || { name: '', description: '' };
    const formId = 'form-list';
    const body = '<form id="' + formId + '" novalidate autocomplete="off">' +
      field('Nome da lista', input('name', { value: v.name, placeholder: 'Ex.: Lista de compras', max: 80, autofocus: !id }), 'name') +
      (id ? '' : '<div class="quick-chips" role="group" aria-label="Sugestões de nome">' + LIST_SUGGESTIONS.map(function (s) {
        return '<button type="button" class="chip chip-sm" data-suggest="' + esc(s) + '">' + esc(s) + '</button>';
      }).join('') + '</div>') +
      field('Descrição', textarea('description', { value: v.description, rows: 2, max: 300 }), 'description', { optional: true }) +
      '</form>';
    const ctl = U.openSheet({ title: id ? 'Editar lista' : 'Nova lista', body: body, footer: footer(formId, { save: id ? 'Salvar' : 'Criar lista' }) });
    const form = bindForm(ctl, formId, {
      type: 'lists', id: id,
      read: function (f) { return { name: val(f, 'name'), description: val(f, 'description') }; },
      onSaved: function (rec, isNew) {
        if (isNew) { U.toast('Lista criada.'); U.navigate('#/mais/listas/' + encodeURIComponent(rec.id)); } else U.toast('Lista salva.');
      }
    });
    form.addEventListener('click', function (e) {
      const s = e.target.closest('[data-suggest]'); if (!s) return;
      form.elements.name.value = s.getAttribute('data-suggest'); ctl.setDirty(true); form.elements.name.focus();
    });
  };

  /* ---------------------------------------------------------------- captura rápida */
  const CAPTURE = [
    { kind: 'task', icon: 'check-circle', title: 'Nova tarefa', text: 'Algo para fazer' },
    { kind: 'event', icon: 'calendar', title: 'Novo compromisso', text: 'Com data e horário' },
    { kind: 'reminder', icon: 'bell', title: 'Novo lembrete', text: 'Um aviso na hora certa' },
    { kind: 'note', icon: 'note', title: 'Nova nota', text: 'Ideias e anotações' },
    { kind: 'list', icon: 'list', title: 'Nova lista', text: 'Compras, checklists…' }
  ];
  F.capture = function () {
    const hint = (N.ctx && N.ctx.captureHint && N.ctx.captureHint()) || 'task';
    const items = CAPTURE.slice().sort(function (a, b) { return (b.kind === hint) - (a.kind === hint); });
    const body = '<div class="capture-grid">' + items.map(function (c, i) {
      return '<button type="button" class="capture-item' + (i === 0 ? ' is-suggested' : '') + '" data-kind="' + c.kind + '"' + (i === 0 ? ' data-autofocus' : '') + '>' +
        '<span class="capture-ic">' + icon(c.icon, 22) + '</span><span class="capture-tx"><strong>' + esc(c.title) + '</strong><small>' + esc(c.text) + '</small></span>' +
        icon('chevron-right', 18, 'capture-go') + '</button>';
    }).join('') + '</div>';
    const ctl = U.openSheet({ title: 'O que você quer registrar?', body: body, compact: true, confirmDiscard: false });
    ctl.body.addEventListener('click', function (e) {
      const b = e.target.closest('[data-kind]'); if (!b) return;
      const kind = b.getAttribute('data-kind');
      const d = (N.ctx && N.ctx.defaultsFor && N.ctx.defaultsFor(kind)) || {};
      // abre o formulário antes de fechar a captura, para manter uma única entrada de histórico
      ({ task: F.task, event: F.event, reminder: F.reminder, note: F.note, list: F.listInfo })[kind](null, d);
      ctl.close('picked');
    });
  };
})();
