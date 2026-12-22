/* Nalia — telas: Hoje, Agenda, Tarefas, Lembretes e Notas. */
(function () {
  'use strict';
  const N = window.Nalia; const C = N.core; const Q = C.query; const U = N.ui;
  const esc = U.esc; const icon = U.icon; const fmt = U.fmt; const V = N.views; const A = N.actions;

  /* ------------------------------------------------------------ componentes compartilhados */
  const PRIORITY_LABEL = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };
  function justDone(id) { if (N.ctx.justDone === id) { N.ctx.justDone = null; return true; } return false; }

  function taskCard(t, ref, opts) {
    opts = opts || {};
    const done = t.status === 'concluida'; const overdue = Q.isTaskOverdue(t, ref);
    const meta = [];
    if (overdue) meta.push('<span class="tag tag-late">' + icon('clock', 13) + 'Atrasada</span>');
    if (t.dueDate) meta.push('<span class="meta-when' + (overdue ? ' is-late' : '') + '">' + esc(fmt.dayLabel(t.dueDate, ref)) + (t.dueTime ? ', ' + esc(t.dueTime) : '') + '</span>');
    if (!opts.hidePriority) meta.push('<span class="tag tag-pr tag-pr-' + t.priority + '">' + PRIORITY_LABEL[t.priority] + '</span>');
    if (!opts.hideCategory) meta.push(U.catTag(t.category));
    return '<article class="card item task-item' + (done ? ' is-done' : '') + (overdue ? ' is-overdue' : '') + '">' +
      U.checkBtn(done, (done ? 'Reabrir tarefa ' : 'Concluir tarefa ') + t.title, 'data-act="toggle-task" data-id="' + t.id + '"' + (justDone(t.id) ? ' data-pop' : '')) +
      '<button type="button" class="item-main" data-act="open" data-type="tasks" data-id="' + t.id + '">' +
      '<span class="item-title">' + esc(t.title) + '</span>' +
      (t.description && !opts.compact ? '<span class="item-desc">' + esc(t.description) + '</span>' : '') +
      '<span class="item-meta">' + meta.join('') + '</span></button>' +
      '<button type="button" class="icon-btn icon-btn-sm" data-act="menu" data-type="tasks" data-id="' + t.id + '" aria-label="Mais ações para ' + esc(t.title) + '">' + icon('more-v', 20) + '</button></article>';
  }
  function reminderCard(r, ref, opts) {
    opts = opts || {};
    const st = Q.reminderStatus(r, ref); const overdue = st === 'overdue';
    const when = (opts.showDate || st !== 'today' ? fmt.dayLabel(r.date, ref) + ', ' : '') + r.time;
    return '<article class="card item reminder-item' + (r.done ? ' is-done' : '') + (overdue ? ' is-overdue' : '') + '">' +
      U.checkBtn(r.done, (r.done ? 'Reabrir lembrete ' : 'Concluir lembrete ') + r.title, 'data-act="toggle-reminder" data-id="' + r.id + '"' + (justDone(r.id) ? ' data-pop' : '')) +
      '<button type="button" class="item-main" data-act="open" data-type="reminders" data-id="' + r.id + '">' +
      '<span class="item-title">' + esc(r.title) + '</span>' +
      (r.description && !opts.compact ? '<span class="item-desc">' + esc(r.description) + '</span>' : '') +
      '<span class="item-meta">' +
      (overdue ? '<span class="tag tag-late">' + icon('clock', 13) + 'Passou</span>' : '') +
      '<span class="meta-when' + (overdue ? ' is-late' : '') + '">' + icon(r.notify ? 'bell' : 'bell-off', 14) + esc(when) + '</span>' +
      (opts.hideCategory ? '' : U.catTag(r.category)) + '</span></button>' +
      '<button type="button" class="icon-btn icon-btn-sm" data-act="menu" data-type="reminders" data-id="' + r.id + '" aria-label="Mais ações para ' + esc(r.title) + '">' + icon('more-v', 20) + '</button></article>';
  }
  const STATUS_BADGE = { now: ['Agora', 'now'], soon: ['Em breve', 'soon'] };
  function eventCard(e, ref, opts) {
    opts = opts || {};
    const status = Q.eventStatus(e, ref); const badge = STATUS_BADGE[status];
    const timeCol = e.allDay || !e.startTime ? '<span class="ev-allday">Dia<br>todo</span>' :
      '<span class="ev-start">' + esc(e.startTime) + '</span>' + (e.endTime ? '<span class="ev-end">' + esc(e.endTime) + '</span>' : '');
    return '<article class="card event-item is-' + status + '">' +
      '<button type="button" class="event-main" data-act="open" data-type="events" data-id="' + e.id + '" aria-label="' + esc(e.title + ', ' + fmt.timeRange(e)) + '">' +
      '<span class="ev-time">' + timeCol + '</span><span class="ev-bar cat-' + e.category + '"></span>' +
      '<span class="ev-body"><span class="item-title">' + esc(e.title) + '</span>' +
      '<span class="item-meta">' + (badge ? '<span class="tag tag-' + badge[1] + '">' + badge[0] + '</span>' : '') +
      (e.location ? '<span class="meta-when">' + icon('pin', 14) + esc(e.location) + '</span>' : '') +
      (opts.hideCategory ? '' : U.catTag(e.category)) + '</span></span></button>' +
      '<button type="button" class="icon-btn icon-btn-sm" data-act="menu" data-type="events" data-id="' + e.id + '" aria-label="Mais ações para ' + esc(e.title) + '">' + icon('more-v', 20) + '</button></article>';
  }
  function noteCard(n) {
    const excerpt = (n.content || '').replace(/\s+/g, ' ').trim().slice(0, 150);
    return '<article class="card note-card">' +
      '<button type="button" class="note-main" data-act="open" data-type="notes" data-id="' + n.id + '">' +
      '<span class="item-title">' + esc(n.title || 'Sem título') + '</span>' +
      (excerpt ? '<span class="note-excerpt">' + esc(excerpt) + '</span>' : '') +
      '<span class="item-meta">' + U.catTag(n.category) + '<span class="meta-when">' + esc(fmt.dayMonth(C.localDateOfIso(n.updatedAt) || C.today())) + '</span></span></button>' +
      '<div class="note-actions">' +
      '<button type="button" class="icon-btn icon-btn-sm star-btn' + (n.favorite ? ' is-on' : '') + '" data-act="toggle-fav" data-id="' + n.id + '" aria-pressed="' + n.favorite + '" aria-label="' + (n.favorite ? 'Remover dos favoritos' : 'Favoritar') + ' ' + esc(n.title || 'nota') + '">' + icon('star', 20) + '</button>' +
      '<button type="button" class="icon-btn icon-btn-sm" data-act="menu" data-type="notes" data-id="' + n.id + '" aria-label="Mais ações para ' + esc(n.title || 'nota') + '">' + icon('more-v', 20) + '</button></div></article>';
  }
  function sectionHead(title, count, link) {
    return '<div class="section-head"><h2 class="section-title">' + esc(title) + (count != null ? '<span class="count">' + count + '</span>' : '') + '</h2>' +
      (link ? '<a class="link-quiet" href="' + link.href + '">' + esc(link.label) + '</a>' : '') + '</div>';
  }
  N.v = { taskCard: taskCard, reminderCard: reminderCard, eventCard: eventCard, noteCard: noteCard, sectionHead: sectionHead };

  /* ------------------------------------------------------------ HOJE */
  const MESSAGES = {
    morning: ['Um passo de cada vez já é um ótimo ritmo.', 'Comece pelo que importa. O resto cabe depois.', 'Que o seu dia tenha espaço para respirar.', 'Hoje, escolha o que é essencial.'],
    afternoon: ['Já dá para olhar o que falta com calma.', 'Uma pausa curta também faz parte do plano.', 'O que foi feito até aqui já conta.', 'Respire fundo e siga no seu ritmo.'],
    night: ['Antes de descansar, deixe o amanhã anotado.', 'O dia está terminando. Você fez o que pôde.', 'Descanse. O que ficou pode esperar até amanhã.', 'Hora de desacelerar e fechar o dia com leveza.']
  };
  function dailyMessage(ref) {
    const h = ref.getHours(); const set = h >= 5 && h < 12 ? MESSAGES.morning : h >= 12 && h < 18 ? MESSAGES.afternoon : MESSAGES.night;
    const dayOfYear = Math.floor((ref - new Date(ref.getFullYear(), 0, 0)) / 86400000);
    return set[dayOfYear % set.length];
  }

  V.hoje = {
    render: function (p) {
      const state = p.state; const ref = p.ref; const s = Q.todaySummary(state, ref);
      const name = state.settings.userName;
      const nothingPlanned = !s.events.length && !s.total;
      const allDone = s.total > 0 && s.done === s.total && !s.events.some(function (e) { const st = Q.eventStatus(e, ref); return st === 'now' || st === 'soon' || st === 'later'; });

      const header = '<header class="hero"><div class="hero-top"><p class="hero-date">' + esc(fmt.fullDate(s.date)) + '</p>' +
        '<a class="icon-btn" href="#/busca" aria-label="Buscar">' + icon('search') + '</a></div>' +
        '<h1 class="hero-title" id="page-title" tabindex="-1">' + esc(fmt.greeting(ref, name)) + '</h1>' +
        '<p class="hero-msg">' + esc(dailyMessage(ref)) + '</p></header>';

      let next = '';
      if (s.next) {
        next = '<p class="day-next">' + icon(s.next.kind === 'event' ? 'calendar' : 'bell', 16) + '<span>' + (s.next.ongoing ? 'Agora: ' : 'A seguir: ') + '<strong>' + esc(s.next.title) + '</strong>' + (s.next.ongoing ? '' : ' às ' + esc(s.next.time)) + '</span></p>';
      } else if (s.events.length) next = '<p class="day-next">' + icon('moon', 16) + '<span>Sem mais compromissos por hoje.</span></p>';

      let status;
      if (nothingPlanned) status = 'Nada planejado para hoje';
      else if (!s.total) status = 'Sem tarefas para hoje';
      else if (allDone) status = 'Tudo em dia. Que bom!';
      else status = s.done + ' de ' + s.total + ' concluídas';

      const day = '<section class="card card-soft day-card" aria-labelledby="day-h">' +
        '<div class="day-top">' + U.ring(s.percent, 84, s.percent + '% do dia concluído') +
        '<div class="day-info"><h2 class="day-title" id="day-h">Seu dia</h2><p class="day-status">' + esc(status) + '</p>' +
        '<p class="day-counts">' + [fmt.plural(s.events.length, 'compromisso', 'compromissos'), fmt.plural(s.tasksPending.length, 'tarefa', 'tarefas'), fmt.plural(s.remindersPending.length, 'lembrete', 'lembretes')].join(' · ') + '</p></div></div>' +
        next + '</section>';

      if (nothingPlanned) {
        return {
          header: header, tab: 'hoje', title: 'Hoje', docTitle: 'Hoje',
          html: day + '<div class="card empty-card">' + U.empty({
            icon: 'leaf', title: 'Um dia livre, por enquanto',
            text: 'Que tal começar anotando uma tarefa, um compromisso ou um lembrete? Leva poucos segundos.',
            cta: { label: 'Adicionar algo', attrs: 'data-act="capture"' }
          }) + '</div>'
        };
      }

      let html = day;
      html += '<section class="block">' + sectionHead('Compromissos', s.events.length, { href: '#/agenda', label: 'Ver agenda' });
      html += s.events.length ? '<div class="stack">' + s.events.map(function (e) { return eventCard(e, ref, { hideCategory: false }); }).join('') + '</div>' :
        '<p class="quiet-note">Nenhum compromisso hoje. <button type="button" class="link-btn" data-act="new-event" data-date="' + s.date + '">Adicionar</button></p>';
      html += '</section>';

      html += '<section class="block">' + sectionHead('Tarefas', s.tasksPending.length, { href: '#/tarefas', label: 'Ver todas' });
      html += s.tasksPending.length ? '<div class="stack">' + s.tasksPending.map(function (t) { return taskCard(t, ref, { compact: true }); }).join('') + '</div>' :
        '<p class="quiet-note">' + (s.tasksDone.length ? 'Todas as tarefas de hoje foram concluídas.' : 'Nenhuma tarefa para hoje.') + ' <button type="button" class="link-btn" data-act="new-task">Adicionar</button></p>';
      html += '</section>';

      html += '<section class="block">' + sectionHead('Lembretes', s.remindersPending.length, { href: '#/tarefas/lembretes', label: 'Ver todos' });
      html += s.remindersPending.length ? '<div class="stack">' + s.remindersPending.map(function (r) { return reminderCard(r, ref, { compact: true }); }).join('') + '</div>' :
        '<p class="quiet-note">Nenhum lembrete pendente. <button type="button" class="link-btn" data-act="new-reminder">Criar lembrete</button></p>';
      html += '</section>';

      const doneCount = s.tasksDone.length + s.remindersDone.length;
      if (doneCount) {
        html += '<section class="block"><details class="fold"' + (N.ctx.doneOpen ? ' open' : '') + ' data-fold="doneOpen"><summary><span>Concluídas hoje<span class="count">' + doneCount + '</span></span>' + icon('chevron-down', 20, 'fold-ic') + '</summary>' +
          '<div class="stack">' + s.tasksDone.map(function (t) { return taskCard(t, ref, { compact: true, hidePriority: true }); }).join('') +
          s.remindersDone.map(function (r) { return reminderCard(r, ref, { compact: true }); }).join('') + '</div></details></section>';
      }
      return { header: header, tab: 'hoje', title: 'Hoje', docTitle: 'Hoje', html: html };
    }
  };
  A['new-task'] = function () { N.forms.task(null, {}); };
  A['new-reminder'] = function () { N.forms.reminder(null, {}); };
  A['new-event'] = function (el) { N.forms.event(null, { date: el.getAttribute('data-date') || N.ctx.agenda.date }); };
  A['new-note'] = function () { N.forms.note(null, N.ctx.defaultsFor('note')); };
  A['new-list'] = function () { N.forms.listInfo(null); };
  document.addEventListener('toggle', function (e) {
    const d = e.target; if (d && d.matches && d.matches('details[data-fold]')) N.ctx[d.getAttribute('data-fold')] = d.open;
  }, true);

  /* ------------------------------------------------------------ AGENDA */
  const AG_VIEWS = [{ id: 'dia', label: 'Dia' }, { id: 'semana', label: 'Semana' }, { id: 'mes', label: 'Mês' }];
  function weekdayHeader(ws) {
    const base = C.weekDays('2026-12-20', ws);
    return base.map(function (d) { return '<span>' + esc(fmt.wdShort(d).slice(0, 3)) + '</span>'; }).join('');
  }
  function agendaLabel(ag, ws) {
    if (ag.view === 'dia') return fmt.fullDate(ag.date).replace(/^([^,]+),\s*/, '$1, ').replace(/ de (\d{4})$/, '');
    if (ag.view === 'semana') { const d = C.weekDays(ag.date, ws); return fmt.range(d[0], d[6]); }
    return fmt.monthYear(ag.date);
  }
  function dayEvents(state, date, ref) {
    const list = Q.eventsOn(state, date);
    return list.length ? '<div class="stack">' + list.map(function (e) { return eventCard(e, ref); }).join('') + '</div>' :
      U.empty({ icon: 'calendar', title: date === C.dateStr(ref) ? 'Hoje está livre' : 'Dia livre', text: 'Nenhum compromisso para ' + (date === C.dateStr(ref) ? 'hoje' : 'este dia') + '. Aproveite ou planeje algo.', cta: { label: 'Adicionar compromisso', attrs: 'data-act="new-event" data-date="' + date + '"' } });
  }

  V.agenda = {
    render: function (p) {
      const state = p.state; const ref = p.ref; const ag = N.ctx.agenda; const ws = state.settings.weekStart; const today = C.dateStr(ref);
      let body = '';
      if (ag.view === 'dia') {
        const days = C.weekDays(ag.date, ws); const counts = Q.eventCountsByDate(state, days[0], days[6]);
        body += '<div class="week-strip" role="group" aria-label="Dias da semana">' + days.map(function (d) {
          const cls = (d === ag.date ? ' is-selected' : '') + (d === today ? ' is-today' : '');
          return '<button type="button" class="strip-day' + cls + '" data-act="agenda-date" data-date="' + d + '" aria-pressed="' + (d === ag.date) + '" aria-label="' + esc(fmt.wdLong(d) + ', ' + fmt.dayMonth(d) + (counts[d] ? ', ' + fmt.plural(counts[d], 'compromisso', 'compromissos') : '')) + '">' +
            '<span class="sd-wd">' + esc(fmt.wdLetter(d)) + '</span><span class="sd-num">' + fmt.dayNum(d) + '</span><i class="sd-dot' + (counts[d] ? ' on' : '') + '"></i></button>';
        }).join('') + '</div>';
        body += '<section class="block" aria-live="polite">' + (ag.date === today ? '' : '') + dayEvents(state, ag.date, ref) + '</section>';
      } else if (ag.view === 'semana') {
        const days = C.weekDays(ag.date, ws);
        body += '<div class="stack-lg">' + days.map(function (d) {
          const evs = Q.eventsOn(state, d);
          return '<section class="week-day' + (d === today ? ' is-today' : '') + '" aria-label="' + esc(fmt.wdLong(d) + ', ' + fmt.dayMonth(d)) + '">' +
            '<div class="wd-head"><button type="button" class="wd-title" data-act="agenda-open-day" data-date="' + d + '"><span class="wd-name">' + esc(fmt.wdLong(d)) + '</span><span class="wd-date">' + esc(fmt.dayMonth(d)) + (d === today ? ' · hoje' : '') + '</span></button>' +
            '<button type="button" class="icon-btn icon-btn-sm" data-act="new-event" data-date="' + d + '" aria-label="Adicionar compromisso em ' + esc(fmt.dayMonth(d)) + '">' + icon('plus', 20) + '</button></div>' +
            (evs.length ? '<div class="stack">' + evs.map(function (e) { return eventCard(e, ref); }).join('') + '</div>' : '<p class="quiet-note">Livre</p>') + '</section>';
        }).join('') + '</div>';
      } else {
        const weeks = C.monthGrid(ag.date, ws); const first = weeks[0][0]; const last = weeks[weeks.length - 1][6];
        const counts = Q.eventCountsByDate(state, first, last); const curMonth = C.parseDate(ag.date).getMonth();
        body += '<div class="month" role="group" aria-label="' + esc(fmt.monthYear(ag.date)) + '"><div class="month-wd" aria-hidden="true">' + weekdayHeader(ws) + '</div>' +
          weeks.map(function (w) {
            return '<div class="month-row">' + w.map(function (d) {
              const out = C.parseDate(d).getMonth() !== curMonth; const n = counts[d] || 0;
              const cls = (out ? ' is-out' : '') + (d === today ? ' is-today' : '') + (d === ag.date ? ' is-selected' : '');
              return '<button type="button" class="month-day' + cls + '" data-act="agenda-date" data-date="' + d + '" aria-pressed="' + (d === ag.date) + '" aria-label="' + esc(fmt.wdLong(d) + ', ' + fmt.dayMonth(d) + (n ? ', ' + fmt.plural(n, 'compromisso', 'compromissos') : '')) + '">' +
                '<span class="md-num">' + fmt.dayNum(d) + '</span><span class="md-dots">' + (n ? Array.from({ length: Math.min(n, 3) }).map(function () { return '<i></i>'; }).join('') : '') + '</span></button>';
            }).join('') + '</div>';
          }).join('') + '</div>';
        body += '<section class="block" aria-live="polite">' + sectionHead(fmt.wdLong(ag.date) + ', ' + fmt.dayMonth(ag.date), null, null) + dayEvents(state, ag.date, ref) + '</section>';
      }
      const nav = '<div class="ag-nav"><button type="button" class="icon-btn" data-act="agenda-nav" data-dir="-1" aria-label="Anterior">' + icon('chevron-left', 22) + '</button>' +
        '<h2 class="ag-label" aria-live="polite">' + esc(agendaLabel(ag, ws)) + '</h2>' +
        '<button type="button" class="icon-btn" data-act="agenda-nav" data-dir="1" aria-label="Próximo">' + icon('chevron-right', 22) + '</button></div>';
      const isCurrent = ag.view === 'dia' ? ag.date === today : ag.view === 'semana' ? C.startOfWeek(ag.date, ws) === C.startOfWeek(today, ws) : ag.date.slice(0, 7) === today.slice(0, 7);
      const html = U.seg(AG_VIEWS, ag.view, 'data-act="agenda-view" data-view', 'Modo de visualização') + nav + body;
      return {
        title: 'Agenda', tab: 'agenda', html: html,
        actions: isCurrent && ag.date === today ? '' : '<button type="button" class="btn btn-soft btn-sm" data-act="agenda-today">Hoje</button>'
      };
    }
  };
  A['agenda-view'] = function (el) { N.ctx.agenda.view = el.getAttribute('data-view'); N.prefs.set('agendaView', N.ctx.agenda.view); N.render({ keepScroll: true }); };
  A['agenda-date'] = function (el) { N.ctx.agenda.date = el.getAttribute('data-date'); N.render({ keepScroll: true }); };
  A['agenda-today'] = function () { N.ctx.agenda.date = C.today(); N.render({ keepScroll: true }); };
  A['agenda-open-day'] = function (el) { N.ctx.agenda.date = el.getAttribute('data-date'); N.ctx.agenda.view = 'dia'; N.prefs.set('agendaView', 'dia'); N.render(); };
  A['agenda-nav'] = function (el) {
    const ag = N.ctx.agenda; const dir = parseInt(el.getAttribute('data-dir'), 10);
    ag.date = ag.view === 'dia' ? C.addDays(ag.date, dir) : ag.view === 'semana' ? C.addDays(ag.date, 7 * dir) : C.addMonths(ag.date, dir);
    N.render({ keepScroll: true });
  };

  /* ------------------------------------------------------------ TAREFAS e LEMBRETES */
  const TASK_TABS = [{ id: 'todas', label: 'Todas' }, { id: 'hoje', label: 'Hoje' }, { id: 'proximas', label: 'Próximas' }, { id: 'atrasadas', label: 'Atrasadas' }, { id: 'concluidas', label: 'Concluídas' }];
  function switcher(active) {
    return '<nav class="seg seg-links" aria-label="Tarefas e lembretes"><a class="seg-btn' + (active === 'tarefas' ? ' is-on' : '') + '" href="#/tarefas"' + (active === 'tarefas' ? ' aria-current="page"' : '') + '>Tarefas</a>' +
      '<a class="seg-btn' + (active === 'lembretes' ? ' is-on' : '') + '" href="#/tarefas/lembretes"' + (active === 'lembretes' ? ' aria-current="page"' : '') + '>Lembretes</a></nav>';
  }
  const EMPTY_TASKS = {
    todas: { title: 'Nenhuma tarefa por aqui', text: 'Anote o que precisa ser feito e acompanhe tudo em um só lugar.' },
    hoje: { title: 'Nada para hoje', text: 'Você não tem tarefas com vencimento hoje.' },
    proximas: { title: 'Nada nos próximos dias', text: 'Quando agendar tarefas, elas aparecem aqui.' },
    atrasadas: { title: 'Nada atrasado', text: 'Você está em dia. Que sensação boa!' },
    concluidas: { title: 'Ainda não há tarefas concluídas', text: 'Ao concluir uma tarefa, ela fica guardada aqui.' }
  };
  V.tarefas = {
    render: function (p) {
      const state = p.state; const ref = p.ref; const f = N.ctx.tasks;
      const opts = { priority: f.priority, category: f.category };
      const counts = Q.taskCounts(state, opts, ref);
      const list = Q.tasksByFilter(state, f.filter, opts, ref);
      const filtered = !!(f.priority || f.category);
      const tabs = '<div class="chips" role="group" aria-label="Filtrar tarefas">' + TASK_TABS.map(function (t) {
        return U.chip(t.label, f.filter === t.id, 'data-act="task-filter" data-filter="' + t.id + '"', counts[t.id]);
      }).join('') + '</div>';
      const filters = '<div class="filter-row"><label class="select-pill"><span class="sr-only">Prioridade</span><select data-change="task-priority" aria-label="Filtrar por prioridade">' +
        U.options(C.PRIORITIES, f.priority, 'Prioridade') + '</select>' + icon('chevron-down', 16) + '</label>' +
        '<label class="select-pill"><span class="sr-only">Categoria</span><select data-change="task-category" aria-label="Filtrar por categoria">' +
        U.options(C.CATEGORIES, f.category, 'Categoria') + '</select>' + icon('chevron-down', 16) + '</label>' +
        (filtered ? '<button type="button" class="link-btn" data-act="task-clear">Limpar</button>' : '') + '</div>';
      const quick = '<form class="quick-add" data-submit="quick-task" autocomplete="off"><label class="sr-only" for="quick-title">Nova tarefa</label>' +
        '<input class="input" id="quick-title" name="title" type="text" maxlength="120" placeholder="' + (f.filter === 'hoje' ? 'Nova tarefa para hoje…' : 'Nova tarefa…') + '" enterkeyhint="done">' +
        '<button type="submit" class="btn btn-primary btn-icon" aria-label="Adicionar tarefa">' + icon('plus', 22) + '</button></form>';
      let body;
      if (list.length) body = '<div class="stack" aria-live="polite">' + list.map(function (t) { return taskCard(t, ref); }).join('') + '</div>';
      else {
        const e = filtered ? { title: 'Nenhuma tarefa com esses filtros', text: 'Tente outra combinação ou limpe os filtros.' } : EMPTY_TASKS[f.filter];
        body = '<div class="card empty-card">' + U.empty({ icon: f.filter === 'atrasadas' ? 'leaf' : 'check-circle', title: e.title, text: e.text, cta: filtered ? null : (f.filter === 'atrasadas' || f.filter === 'concluidas' ? null : { label: 'Nova tarefa', attrs: 'data-act="new-task"' }) }) + '</div>';
      }
      return { title: 'Tarefas', tab: 'tarefas', html: switcher('tarefas') + quick + tabs + filters + body };
    }
  };
  A['task-filter'] = function (el) { N.ctx.tasks.filter = el.getAttribute('data-filter'); N.render({ keepScroll: true }); };
  A['task-clear'] = function () { N.ctx.tasks.priority = ''; N.ctx.tasks.category = ''; N.render({ keepScroll: true }); };
  N.changes['task-priority'] = function (el) { N.ctx.tasks.priority = el.value; N.render({ keepScroll: true }); };
  N.changes['task-category'] = function (el) { N.ctx.tasks.category = el.value; N.render({ keepScroll: true }); };
  N.submits['quick-task'] = function (form) {
    const f = N.ctx.tasks; const input = form.elements.title;
    const res = N.store.add('tasks', { title: input.value, dueDate: f.filter === 'hoje' ? C.today() : '', category: f.category || 'pessoal', priority: f.priority || 'media' });
    if (!res.ok) { U.toast(res.errors.title || 'Escreva o título da tarefa.', { kind: 'error' }); input.focus(); return; }
    U.toast('Tarefa adicionada.');
    N.refocusAfterRender('#quick-title');
  };

  V.lembretes = {
    render: function (p) {
      const state = p.state; const ref = p.ref; const g = Q.remindersGrouped(state, ref);
      let html = switcher('lembretes');
      const perm = N.notif.permission();
      if (!N.notif.active()) {
        if (perm === 'default') html += '<div class="card card-soft notice"><div class="notice-ic">' + icon('bell', 22) + '</div><div class="notice-tx"><strong>Receber avisos?</strong><p>O Nalia pode avisar quando um lembrete chegar na hora. Funciona com o app aberto ou ativo em segundo plano.</p></div><button type="button" class="btn btn-primary btn-sm" data-act="enable-notif">Ativar</button></div>';
        else if (perm === 'denied') html += '<p class="quiet-note note-info">' + icon('info', 16) + 'As notificações estão bloqueadas neste navegador. Você verá os avisos aqui, dentro do app.</p>';
        else if (perm === 'unsupported') html += '<p class="quiet-note note-info">' + icon('info', 16) + 'Este navegador não oferece notificações do sistema. Os lembretes aparecem dentro do app.</p>';
        else html += '<p class="quiet-note note-info">' + icon('info', 16) + 'Os avisos do sistema estão desligados. Ative em <a href="#/mais/config">Configurações</a>.</p>';
      }
      const total = g.overdue.length + g.today.length + g.upcoming.length + g.done.length;
      if (!total) {
        html += '<div class="card empty-card">' + U.empty({ icon: 'bell', title: 'Nenhum lembrete ainda', text: 'Crie um lembrete para não esquecer o que importa, na hora certa.', cta: { label: 'Novo lembrete', attrs: 'data-act="new-reminder"' } }) + '</div>';
      } else {
        const group = function (title, arr, o) { return arr.length ? '<section class="block">' + sectionHead(title, arr.length) + '<div class="stack">' + arr.map(function (r) { return reminderCard(r, ref, o); }).join('') + '</div></section>' : ''; };
        html += '<button type="button" class="btn btn-soft btn-sm block-btn" data-act="new-reminder">' + icon('plus', 18) + 'Novo lembrete</button>';
        html += group('Já passaram', g.overdue, { showDate: true }) + group('Hoje', g.today) + group('Próximos', g.upcoming, { showDate: true });
        html += g.done.length ? '<section class="block"><details class="fold"' + (N.ctx.remDoneOpen ? ' open' : '') + ' data-fold="remDoneOpen"><summary><span>Concluídos<span class="count">' + g.done.length + '</span></span>' + icon('chevron-down', 20, 'fold-ic') + '</summary><div class="stack">' +
          g.done.map(function (r) { return reminderCard(r, ref, { showDate: true }); }).join('') + '</div></details></section>' : '';
      }
      return { title: 'Tarefas', docTitle: 'Lembretes', tab: 'tarefas', html: html };
    }
  };
  A['enable-notif'] = function () {
    N.notif.request().then(function (p) {
      if (p === 'granted') U.toast('Avisos ativados.');
      else if (p === 'denied') U.toast('As notificações ficaram bloqueadas. Você verá os avisos dentro do app.');
      N.render({ keepScroll: true });
    });
  };

  /* ------------------------------------------------------------ NOTAS */
  V.notas = {
    render: function (p) {
      const state = p.state; const f = N.ctx.notes;
      const all = state.notes.filter(function (n) { return !n.archived; });
      const byCat = {}; all.forEach(function (n) { byCat[n.category] = (byCat[n.category] || 0) + 1; });
      const favCount = all.filter(function (n) { return n.favorite; }).length;
      let list = all.filter(function (n) { return (!f.category || n.category === f.category) && (!f.favorites || n.favorite); });
      list.sort(function (a, b) { return (b.favorite - a.favorite) || (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0); });
      const chips = '<div class="chips chips-scroll" role="group" aria-label="Filtrar notas">' +
        U.chip('Todas', !f.category && !f.favorites, 'data-act="note-filter" data-cat="" data-fav=""', all.length) +
        U.chip('Favoritas', f.favorites, 'data-act="note-filter" data-cat="" data-fav="1"', favCount) +
        C.NOTE_CATEGORIES.filter(function (c) { return byCat[c.id] || f.category === c.id; }).map(function (c) {
          return U.chip(c.label, f.category === c.id && !f.favorites, 'data-act="note-filter" data-cat="' + c.id + '" data-fav=""', byCat[c.id] || 0);
        }).join('') + '</div>';
      let body;
      if (list.length) body = '<div class="notes-grid" aria-live="polite">' + list.map(noteCard).join('') + '</div>';
      else if (!all.length) body = '<div class="card empty-card">' + U.empty({ icon: 'note', title: 'Suas ideias ficam aqui', text: 'Receitas, ideias, trechos de estudo… registre o que não pode se perder.', cta: { label: 'Nova nota', attrs: 'data-act="new-note"' } }) + '</div>';
      else body = '<div class="card empty-card">' + U.empty({ icon: 'note', title: f.favorites ? 'Nenhuma nota favorita' : 'Nenhuma nota nesta categoria', text: f.favorites ? 'Toque na estrela de uma nota para fixá-la aqui.' : 'Escolha outra categoria ou crie uma nota nova.', cta: { label: 'Nova nota', attrs: 'data-act="new-note"' } }) + '</div>';
      return { title: 'Notas', tab: 'notas', html: chips + body };
    }
  };
  A['note-filter'] = function (el) {
    N.ctx.notes.category = el.getAttribute('data-cat'); N.ctx.notes.favorites = el.getAttribute('data-fav') === '1'; N.render({ keepScroll: true });
  };
})();
