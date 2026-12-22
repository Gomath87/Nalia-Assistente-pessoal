/* Nalia — telas: Mais, Listas, Minha Semana, Arquivados, Configurações e Busca. */
(function () {
  'use strict';
  const N = window.Nalia; const C = N.core; const Q = C.query; const U = N.ui;
  const esc = U.esc; const icon = U.icon; const fmt = U.fmt; const V = N.views; const A = N.actions;
  const P = function () { return N.v; };

  /* ------------------------------------------------------------ MAIS */
  V.mais = {
    render: function (p) {
      const cnt = Q.counts(p.state);
      const items = [
        { href: '#/mais/listas', icon: 'list', title: 'Listas', sub: cnt.lists ? fmt.plural(cnt.lists, 'lista', 'listas') : 'Compras, checklists e mais' },
        { href: '#/mais/semana', icon: 'sunrise', title: 'Minha Semana', sub: 'Revisão e planejamento semanal' },
        { href: '#/mais/arquivados', icon: 'archive', title: 'Arquivados', sub: cnt.archived ? fmt.plural(cnt.archived, 'item arquivado', 'itens arquivados') : 'Nada arquivado ainda' },
        { href: '#/mais/config', icon: 'sliders', title: 'Configurações', sub: 'Avisos, aparência e dados' }
      ];
      const html = '<ul class="menu-list">' + items.map(function (i) {
        return '<li><a class="card menu-item" href="' + i.href + '"><span class="menu-ic">' + icon(i.icon, 22) + '</span><span class="menu-tx"><strong>' + esc(i.title) + '</strong><small>' + esc(i.sub) + '</small></span>' + icon('chevron-right', 20, 'menu-go') + '</a></li>';
      }).join('') + '</ul>' +
        '<div class="tagline"><span class="tagline-mark">' + icon('leaf', 22) + '</span><p>Tudo o que você precisa organizar, em um só lugar.<br>Com mais leveza no seu dia.</p></div>';
      return { title: 'Mais', tab: 'mais', html: html };
    }
  };

  /* ------------------------------------------------------------ LISTAS */
  function listCard(l) {
    const pr = Q.listProgress(l);
    return '<a class="card list-card' + (pr.complete ? ' is-complete' : '') + '" href="#/mais/listas/' + encodeURIComponent(l.id) + '">' +
      '<span class="list-card-top"><span class="item-title">' + esc(l.name) + '</span>' + (pr.complete ? '<span class="tag tag-ok">' + icon('check', 13) + 'Concluída</span>' : '') + '</span>' +
      (l.description ? '<span class="item-desc">' + esc(l.description) + '</span>' : '') +
      U.progressBar(pr.percent, 'Progresso de ' + l.name) +
      '<span class="list-card-foot">' + (pr.total ? pr.done + ' de ' + fmt.plural(pr.total, 'item', 'itens') : 'Lista vazia') + '</span></a>';
  }
  V.listas = {
    render: function (p) {
      const lists = p.state.lists.filter(function (l) { return !l.archived; });
      const open = lists.filter(function (l) { return !Q.listProgress(l).complete; });
      const done = lists.filter(function (l) { return Q.listProgress(l).complete; });
      let html;
      if (!lists.length) {
        html = '<div class="card empty-card">' + U.empty({ icon: 'list', title: 'Nenhuma lista ainda', text: 'Crie uma lista de compras, uma mala de viagem ou um checklist da sua rotina.', cta: { label: 'Nova lista', attrs: 'data-act="new-list"' } }) + '</div>';
      } else {
        html = '<div class="stack">' + open.map(listCard).join('') + '</div>';
        if (done.length) html += '<section class="block">' + sectionHead('Finalizadas', done.length) + '<div class="stack">' + done.map(listCard).join('') + '</div></section>';
      }
      return { title: 'Listas', tab: 'mais', back: '#/mais', html: html, actions: lists.length ? '<button type="button" class="btn btn-soft btn-sm" data-act="new-list">' + icon('plus', 16) + 'Nova</button>' : '' };
    }
  };
  function sectionHead(t, c) { return P().sectionHead(t, c); }

  V.lista = {
    render: function (p) {
      const id = p.route[2]; const l = N.store.find('lists', id);
      if (!l) return { title: 'Lista', tab: 'mais', back: '#/mais/listas', noFab: true, html: '<div class="card empty-card">' + U.empty({ icon: 'list', title: 'Lista não encontrada', text: 'Ela pode ter sido excluída.', cta: null }) + '<a class="btn btn-primary btn-sm" href="#/mais/listas">Ver listas</a></div>' };
      const pr = Q.listProgress(l); const reorder = N.ctx.lists.reorder; const n = l.items.length;
      let html = '';
      if (l.archived) html += '<div class="card card-soft notice"><div class="notice-ic">' + icon('archive', 22) + '</div><div class="notice-tx"><strong>Lista arquivada</strong><p>Restaure para voltar a vê-la entre suas listas.</p></div><button type="button" class="btn btn-primary btn-sm" data-act="restore" data-type="lists" data-id="' + l.id + '">Restaurar</button></div>';
      if (l.description) html += '<p class="list-desc">' + esc(l.description) + '</p>';
      html += '<div class="list-progress">' + U.progressBar(pr.percent, 'Progresso da lista') + '<span class="lp-text">' + (n ? pr.done + ' de ' + fmt.plural(n, 'item', 'itens') + ' · ' + pr.percent + '%' : 'Nenhum item ainda') + '</span></div>';
      if (pr.complete && !l.archived) html += '<div class="card card-soft notice"><div class="notice-ic">' + icon('check-circle', 22) + '</div><div class="notice-tx"><strong>Lista concluída!</strong><p>Quer arquivá-la para manter suas listas em dia?</p></div><button type="button" class="btn btn-primary btn-sm" data-act="list-archive" data-id="' + l.id + '">Arquivar</button></div>';
      if (n > 1) html += '<div class="list-tools"><button type="button" class="btn btn-ghost btn-sm' + (reorder ? ' is-on' : '') + '" data-act="list-reorder" aria-pressed="' + reorder + '">' + icon('grip', 16) + (reorder ? 'Concluir ordem' : 'Reordenar') + '</button></div>';
      if (n) {
        html += '<ul class="items' + (reorder ? ' is-reorder' : '') + '">' + l.items.map(function (it, i) {
          return '<li class="card li-item' + (it.done ? ' is-done' : '') + '" data-item="' + it.id + '">' +
            (reorder ? '<span class="li-grip">' + icon('grip', 18) + '</span>' : U.checkBtn(it.done, (it.done ? 'Desmarcar ' : 'Marcar ') + it.text, 'data-act="item-toggle" data-list="' + l.id + '" data-item="' + it.id + '"')) +
            '<button type="button" class="li-text" data-act="item-edit" data-list="' + l.id + '" data-item="' + it.id + '"' + (reorder ? ' tabindex="-1"' : '') + '>' + esc(it.text) + '</button>' +
            (reorder ? '<span class="li-move"><button type="button" class="icon-btn icon-btn-sm" data-act="item-move" data-list="' + l.id + '" data-item="' + it.id + '" data-delta="-1"' + (i === 0 ? ' disabled' : '') + ' aria-label="Mover ' + esc(it.text) + ' para cima">' + icon('arrow-up', 18) + '</button>' +
              '<button type="button" class="icon-btn icon-btn-sm" data-act="item-move" data-list="' + l.id + '" data-item="' + it.id + '" data-delta="1"' + (i === n - 1 ? ' disabled' : '') + ' aria-label="Mover ' + esc(it.text) + ' para baixo">' + icon('arrow-down', 18) + '</button></span>' : '') + '</li>';
        }).join('') + '</ul>';
      } else {
        html += '<div class="card empty-card">' + U.empty({ icon: 'list', title: 'Lista vazia', text: 'Adicione o primeiro item abaixo. Você pode adicionar vários em sequência.' }) + '</div>';
      }
      html += '<form class="quick-add quick-add-sticky" data-submit="item-add" data-list="' + l.id + '" autocomplete="off"><label class="sr-only" for="item-new">Novo item</label>' +
        '<input class="input" id="item-new" name="text" type="text" maxlength="200" placeholder="Adicionar item…" enterkeyhint="done">' +
        '<button type="submit" class="btn btn-primary btn-icon" aria-label="Adicionar item">' + icon('plus', 22) + '</button></form>';
      return {
        title: l.name, docTitle: l.name, tab: 'mais', back: '#/mais/listas', html: html, noFab: true,
        actions: '<button type="button" class="icon-btn" data-act="list-menu" data-id="' + l.id + '" aria-label="Mais ações da lista">' + icon('more-v') + '</button>'
      };
    }
  };
  A['item-toggle'] = function (el) {
    const l = N.store.find('lists', el.getAttribute('data-list')); const it = l && l.items.find(function (x) { return x.id === el.getAttribute('data-item'); });
    if (it) N.store.updateListItem(l.id, it.id, { done: !it.done });
  };
  A['item-move'] = function (el) {
    const id = el.getAttribute('data-item');
    N.store.moveListItem(el.getAttribute('data-list'), id, parseInt(el.getAttribute('data-delta'), 10));
    N.refocusAfterRender('[data-act="item-move"][data-item="' + id + '"][data-delta="' + el.getAttribute('data-delta') + '"]:not([disabled]), .li-item[data-item="' + id + '"] .icon-btn:not([disabled])');
  };
  A['list-reorder'] = function () { N.ctx.lists.reorder = !N.ctx.lists.reorder; N.render({ keepScroll: true }); };
  A['list-archive'] = function (el) { N.forms.itemAction('lists', el.getAttribute('data-id'), 'archive').then(function (ok) { if (ok) U.navigate('#/mais/listas'); }); };
  N.submits['item-add'] = function (form) {
    const input = form.elements.text; const r = N.store.addListItem(form.getAttribute('data-list'), input.value);
    if (!r.ok) { U.toast(r.error || 'Escreva o item.', { kind: 'error' }); input.focus(); return; }
    N.refocusAfterRender('#item-new');
  };
  A['item-edit'] = function (el) {
    const lid = el.getAttribute('data-list'); const iid = el.getAttribute('data-item');
    const l = N.store.find('lists', lid); const it = l && l.items.find(function (x) { return x.id === iid; }); if (!it) return;
    const body = '<form id="form-item" novalidate autocomplete="off"><div class="field"><label class="field-label" for="f-text">Item</label>' +
      '<input class="input" id="f-text" name="text" type="text" maxlength="200" value="' + esc(it.text) + '" data-autofocus><p class="field-error" id="e-text" role="alert" hidden></p></div>' +
      '<div class="field"><button type="button" class="btn btn-ghost btn-danger-text" data-del>' + icon('trash', 18) + 'Excluir item</button></div></form>';
    const ctl = U.openSheet({ title: 'Editar item', body: body, compact: true, footer: '<button type="button" class="btn btn-ghost" data-sheet-close>Cancelar</button><button type="submit" form="form-item" class="btn btn-primary">Salvar</button>' });
    const form = ctl.el.querySelector('#form-item');
    form.addEventListener('input', function () { ctl.setDirty(true); });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); const r = N.store.updateListItem(lid, iid, { text: form.elements.text.value });
      if (!r.ok) { const p = form.querySelector('#e-text'); p.textContent = r.error || 'Escreva o item.'; p.hidden = false; form.elements.text.setAttribute('aria-invalid', 'true'); return; }
      ctl.setDirty(false); ctl.close('saved');
    });
    form.querySelector('[data-del]').addEventListener('click', function () {
      U.confirm({ title: 'Excluir este item?', message: '“' + it.text + '” será removido da lista.', confirmLabel: 'Excluir', danger: true }).then(function (ok) {
        if (ok) { N.store.removeListItem(lid, iid); ctl.setDirty(false); ctl.close('deleted'); }
      });
    });
  };
  A['list-menu'] = async function (el) {
    const id = el.getAttribute('data-id'); const l = N.store.find('lists', id); if (!l) return;
    const hasDone = l.items.some(function (i) { return i.done; });
    const actions = [{ id: 'edit', label: 'Editar nome e descrição', icon: 'edit' }];
    if (hasDone) actions.push({ id: 'clear', label: 'Remover itens concluídos', icon: 'check-circle' });
    actions.push({ id: 'duplicate', label: 'Duplicar lista', icon: 'copy' });
    actions.push(l.archived ? { id: 'restore', label: 'Restaurar lista', icon: 'restore' } : { id: 'archive', label: 'Arquivar lista', icon: 'archive' });
    actions.push({ id: 'delete', label: 'Excluir lista', icon: 'trash', danger: true });
    const pick = await U.actionSheet({ title: l.name, actions: actions });
    if (!pick) return;
    if (pick === 'edit') { N.forms.listInfo(id); return; }
    if (pick === 'clear') {
      const ok = await U.confirm({ title: 'Remover itens concluídos?', message: 'Os itens marcados serão removidos desta lista.', confirmLabel: 'Remover', danger: true });
      if (ok) { const r = N.store.clearDoneItems(id); U.toast(fmt.plural(r.removed, 'item removido', 'itens removidos') + '.'); }
      return;
    }
    const changed = await N.forms.itemAction('lists', id, pick);
    if (changed && (pick === 'delete' || pick === 'archive')) U.navigate('#/mais/listas');
    if (changed && pick === 'duplicate') { const copies = N.store.get().lists; U.navigate('#/mais/listas/' + encodeURIComponent(copies[copies.length - 1].id)); }
  };

  /* ------------------------------------------------------------ MINHA SEMANA */
  const QUESTIONS = [
    { f: 'resolver', q: 'O que preciso resolver nesta semana?', ph: 'Pendências, telefonemas, compras…' },
    { f: 'prioridades', q: 'Quais são minhas prioridades?', ph: 'As 2 ou 3 coisas mais importantes' },
    { f: 'naoEsquecer', q: 'O que não posso esquecer?', ph: 'Datas, entregas, combinados' },
    { f: 'paraMim', q: 'O que gostaria de reservar para mim?', ph: 'Um tempo de descanso, um passeio, um hobby' }
  ];
  const pendingPlan = {};
  const savePlan = function () {
    const keys = Object.keys(pendingPlan); if (!keys.length) return;
    keys.forEach(function (k) { const i = k.indexOf('|'); N.store.setWeekPlan(k.slice(0, i), k.slice(i + 1), pendingPlan[k], { silent: true }); delete pendingPlan[k]; });
    const s = document.getElementById('plan-status'); if (s) { s.textContent = 'Salvo neste aparelho'; s.classList.add('is-saved'); }
  };
  const savePlanSoon = U.debounce(savePlan, 700);
  N.flushers.push(function () { savePlanSoon.flush(); savePlan(); });
  N.inputs.plan = function (el) {
    pendingPlan[el.getAttribute('data-start') + '|' + el.getAttribute('data-field')] = el.value;
    const s = document.getElementById('plan-status'); if (s) { s.textContent = 'Salvando…'; s.classList.remove('is-saved'); }
    savePlanSoon();
  };
  N.changes.plan = function () { savePlanSoon.flush(); savePlan(); };

  function weekRow(e) {
    return '<button type="button" class="row" data-act="open" data-type="events" data-id="' + e.id + '"><span class="row-time">' + (e.allDay || !e.startTime ? 'Dia todo' : esc(e.startTime)) + '</span><span class="row-title">' + esc(e.title) + '</span></button>';
  }
  V.semana = {
    render: function (p) {
      const state = p.state; const ref = p.ref; const ws = state.settings.weekStart;
      const thisWeek = C.startOfWeek(C.dateStr(ref), ws);
      if (!N.ctx.week.start || !C.isValidDate(N.ctx.week.start)) N.ctx.week.start = thisWeek;
      const start = C.startOfWeek(N.ctx.week.start, ws); N.ctx.week.start = start;
      const s = Q.weekSummary(state, start, ref); const isThis = start === thisWeek;
      const rel = start === thisWeek ? 'Esta semana' : start === C.addDays(thisWeek, 7) ? 'Próxima semana' : start === C.addDays(thisWeek, -7) ? 'Semana passada' : 'Semana';

      let html = '<div class="ag-nav"><button type="button" class="icon-btn" data-act="week-nav" data-dir="-1" aria-label="Semana anterior">' + icon('chevron-left', 22) + '</button>' +
        '<div class="ag-label ag-label-col"><span class="ag-sub">' + rel + '</span><span>' + esc(fmt.range(s.start, s.end)) + '</span></div>' +
        '<button type="button" class="icon-btn" data-act="week-nav" data-dir="1" aria-label="Próxima semana">' + icon('chevron-right', 22) + '</button></div>';

      html += '<section class="card card-soft week-card" aria-labelledby="wk-h"><div class="day-top">' + U.ring(s.percent, 84, s.percent + '% das tarefas da semana concluídas') +
        '<div class="day-info"><h2 class="day-title" id="wk-h">Resumo da semana</h2><p class="day-status">' + (s.total ? s.done + ' de ' + fmt.plural(s.total, 'tarefa concluída', 'tarefas concluídas') : 'Nenhuma tarefa nesta semana') + '</p></div></div>' +
        '<ul class="stats"><li><strong>' + s.eventCount + '</strong><span>' + (s.eventCount === 1 ? 'compromisso' : 'compromissos') + '</span></li>' +
        '<li><strong>' + s.tasksPending.length + '</strong><span>' + (s.tasksPending.length === 1 ? 'pendente' : 'pendentes') + '</span></li>' +
        '<li><strong>' + s.remindersOpen.length + '</strong><span>' + (s.remindersOpen.length === 1 ? 'lembrete' : 'lembretes') + '</span></li></ul>' +
        '<div class="week-bars" aria-hidden="true">' + s.days.map(function (d) {
          const h = Math.min(d.events.length, 4); return '<div class="wb' + (d.date === C.dateStr(ref) ? ' is-today' : '') + '"><span class="wb-bar" style="height:' + (6 + h * 9) + 'px"></span><span class="wb-l">' + esc(fmt.wdLetter(d.date)) + '</span></div>';
        }).join('') + '</div></section>';

      // planejamento
      const plan = s.plan || {};
      html += '<section class="block"><div class="section-head"><h2 class="section-title">Planejamento</h2><span class="save-status" id="plan-status" aria-live="polite">' + (s.plan ? 'Salvo neste aparelho' : '') + '</span></div><div class="card plan-card">' +
        QUESTIONS.map(function (q) {
          return '<div class="field"><label class="field-label" for="plan-' + q.f + '">' + esc(q.q) + '</label><textarea class="input textarea" id="plan-' + q.f + '" rows="2" maxlength="2000" placeholder="' + esc(q.ph) + '" data-input="plan" data-change="plan" data-start="' + start + '" data-field="' + q.f + '">' + esc(plan[q.f] || '') + '</textarea></div>';
        }).join('') + '</div></section>';

      // compromissos
      const withEvents = s.days.filter(function (d) { return d.events.length; });
      html += '<section class="block">' + sectionHead('Compromissos', s.eventCount);
      html += withEvents.length ? '<div class="card rows">' + withEvents.map(function (d) {
        return '<div class="rows-day' + (d.date === C.dateStr(ref) ? ' is-today' : '') + '"><h3>' + esc(fmt.dayLabel(d.date, ref)) + '</h3>' + d.events.map(weekRow).join('') + '</div>';
      }).join('') + '</div>' : '<p class="quiet-note">Nenhum compromisso nesta semana. <button type="button" class="link-btn" data-act="new-event" data-date="' + (isThis ? C.dateStr(ref) : start) + '">Adicionar</button></p>';
      html += '</section>';

      html += '<section class="block">' + sectionHead('Tarefas pendentes', s.tasksPending.length);
      html += s.tasksPending.length ? '<div class="stack">' + s.tasksPending.map(function (t) { return P().taskCard(t, ref, { compact: true }); }).join('') + '</div>' : '<p class="quiet-note">' + (s.tasksDone.length ? 'Tudo concluído nesta semana. Parabéns!' : 'Nenhuma tarefa pendente.') + '</p>';
      html += '</section>';

      if (s.tasksDone.length) html += '<section class="block"><details class="fold"' + (N.ctx.weekDoneOpen ? ' open' : '') + ' data-fold="weekDoneOpen"><summary><span>Tarefas concluídas<span class="count">' + s.tasksDone.length + '</span></span>' + icon('chevron-down', 20, 'fold-ic') + '</summary><div class="stack">' +
        s.tasksDone.map(function (t) { return P().taskCard(t, ref, { compact: true, hidePriority: true }); }).join('') + '</div></details></section>';

      html += '<section class="block">' + sectionHead('Lembretes próximos', s.remindersOpen.length, { href: '#/tarefas/lembretes', label: 'Ver todos' });
      html += s.remindersOpen.length ? '<div class="stack">' + s.remindersOpen.map(function (r) { return P().reminderCard(r, ref, { compact: true, showDate: true }); }).join('') + '</div>' : '<p class="quiet-note">Nenhum lembrete pendente nesta semana.</p>';
      html += '</section>';

      html += '<section class="block">' + sectionHead('Notas importantes', s.notes.length, { href: '#/notas', label: 'Ver notas' });
      html += s.notes.length ? '<div class="notes-grid">' + s.notes.slice(0, 4).map(P().noteCard).join('') + '</div>' : '<p class="quiet-note">Favorite notas para vê-las aqui.</p>';
      html += '</section>';

      html += '<section class="block">' + sectionHead('Listas em andamento', s.lists.length, { href: '#/mais/listas', label: 'Ver listas' });
      html += s.lists.length ? '<div class="stack">' + s.lists.map(listCard).join('') + '</div>' : '<p class="quiet-note">Nenhuma lista em andamento.</p>';
      html += '</section>';

      // consultar semanas anteriores
      const others = Object.keys(state.weekPlans).filter(function (k) { return k !== start; }).sort().reverse();
      if (others.length) {
        html += '<section class="block">' + sectionHead('Planejamentos salvos', others.length) + '<ul class="menu-list">' + others.slice(0, 12).map(function (k) {
          const pl = state.weekPlans[k]; const first = ['resolver', 'prioridades', 'naoEsquecer', 'paraMim'].map(function (f) { return pl[f]; }).filter(Boolean)[0] || '';
          return '<li><button type="button" class="card menu-item" data-act="week-go" data-start="' + k + '"><span class="menu-ic">' + icon('sunrise', 20) + '</span><span class="menu-tx"><strong>' + esc(fmt.range(k, pl.end || C.addDays(k, 6))) + '</strong><small>' + esc(first.replace(/\s+/g, ' ').slice(0, 70)) + '</small></span>' + icon('chevron-right', 20, 'menu-go') + '</button></li>';
        }).join('') + '</ul></section>';
      }
      return { title: 'Minha Semana', tab: 'mais', back: '#/mais', html: html, actions: isThis ? '' : '<button type="button" class="btn btn-soft btn-sm" data-act="week-go" data-start="' + thisWeek + '">Esta semana</button>' };
    }
  };
  A['week-nav'] = function (el) { N.ctx.week.start = C.addDays(N.ctx.week.start, 7 * parseInt(el.getAttribute('data-dir'), 10)); N.render({ keepScroll: true }); };
  A['week-go'] = function (el) { N.ctx.week.start = el.getAttribute('data-start'); N.render(); window.scrollTo(0, 0); };

  /* ------------------------------------------------------------ ARQUIVADOS */
  const TYPE_ICON = { tasks: 'check-circle', events: 'calendar', reminders: 'bell', notes: 'note', lists: 'list' };
  V.arquivados = {
    render: function (p) {
      const all = Q.archivedItems(p.state); const f = N.ctx.archived.type;
      const by = {}; all.forEach(function (i) { by[i.type] = (by[i.type] || 0) + 1; });
      const types = ['tasks', 'events', 'notes', 'lists'];
      const list = f ? all.filter(function (i) { return i.type === f; }) : all;
      let html = '';
      if (all.length) html += '<div class="chips chips-scroll" role="group" aria-label="Filtrar por tipo">' + U.chip('Todos', !f, 'data-act="arch-filter" data-type=""', all.length) +
        types.filter(function (t) { return by[t]; }).map(function (t) { return U.chip(C.COLLECTION_LABELS[t], f === t, 'data-act="arch-filter" data-type="' + t + '"', by[t]); }).join('') + '</div>';
      if (!list.length) {
        html += '<div class="card empty-card">' + U.empty({ icon: 'archive', title: all.length ? 'Nada deste tipo arquivado' : 'Nada arquivado por aqui', text: 'Tarefas, compromissos, notas e listas que você arquivar ficam guardados aqui, sem atrapalhar o dia a dia.' }) + '</div>';
      } else {
        html += '<div class="stack">' + list.map(function (i) {
          const r = i.rec; const sub = i.type === 'tasks' ? (r.dueDate ? 'Vencimento: ' + fmt.dayMonth(r.dueDate) : 'Sem data') : i.type === 'events' ? fmt.dayMonth(r.date) + ' · ' + fmt.timeRange(r) :
            i.type === 'notes' ? (r.content || '').replace(/\s+/g, ' ').slice(0, 60) : Q.listProgress(r).done + ' de ' + fmt.plural(r.items.length, 'item', 'itens');
          return '<article class="card arch-item"><span class="arch-ic">' + icon(TYPE_ICON[i.type], 20) + '</span><span class="arch-main"><span class="item-title">' + esc(i.title) + '</span>' +
            '<span class="item-meta"><span class="tag tag-type">' + esc(C.TYPE_SINGULAR[i.type]) + '</span><span class="meta-when">' + esc(sub) + '</span></span>' +
            '<span class="arch-when">Arquivado em ' + esc(fmt.dateTimeShort(i.archivedAt)) + '</span></span>' +
            '<span class="arch-actions"><button type="button" class="btn btn-soft btn-sm" data-act="restore" data-type="' + i.type + '" data-id="' + i.id + '">' + icon('restore', 16) + 'Restaurar</button>' +
            '<button type="button" class="icon-btn icon-btn-sm" data-act="arch-delete" data-type="' + i.type + '" data-id="' + i.id + '" aria-label="Excluir definitivamente ' + esc(i.title) + '">' + icon('trash', 19) + '</button></span></article>';
        }).join('') + '</div>';
      }
      return { title: 'Arquivados', tab: 'mais', back: '#/mais', html: html, noFab: true };
    }
  };
  A['arch-filter'] = function (el) { N.ctx.archived.type = el.getAttribute('data-type'); N.render({ keepScroll: true }); };
  A['arch-delete'] = function (el) { N.forms.itemAction(el.getAttribute('data-type'), el.getAttribute('data-id'), 'delete'); };

  /* ------------------------------------------------------------ CONFIGURAÇÕES */
  function download(filename, text) {
    const blob = new Blob([text], { type: 'application/json' }); const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.rel = 'noopener'; document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1500);
  }
  function storageSize() {
    try { return (N.storage.getItem(C.STORAGE_KEY) || '').length * 2; } catch (e) { return 0; }
  }
  function installBlock() {
    const I = N.install;
    if (I.standalone()) return '<p class="muted">' + icon('check', 16) + ' O Nalia está instalado neste aparelho.</p>';
    if (I.available()) return '<p class="muted">Instale o Nalia para abri-lo como um aplicativo, direto da tela inicial.</p><button type="button" class="btn btn-primary btn-sm" data-act="install">' + icon('download', 18) + 'Instalar o Nalia</button>';
    if (I.isIOS()) return '<p class="muted">No iPhone ou iPad: toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p>';
    return '<p class="muted">Para instalar, use a opção “Instalar app” ou “Adicionar à tela inicial” do menu do navegador. Ela aparece quando o Nalia é aberto por um endereço seguro (https).</p>';
  }
  V.config = {
    render: function (p) {
      const s = p.state.settings; const demo = N.store.demoCount(); const cnt = Q.counts(p.state);
      const total = C.COLLECTIONS.reduce(function (n, t) { return n + p.state[t].length; }, 0);
      const perm = N.notif.permission();
      let notif;
      if (perm === 'unsupported') notif = '<p class="muted">Este navegador não oferece notificações do sistema. Os lembretes continuam aparecendo dentro do Nalia, em Hoje e em Tarefas.</p>';
      else if (perm === 'denied') notif = '<p class="muted">As notificações estão bloqueadas para o Nalia. Para ativar, libere-as nas configurações do navegador ou do aparelho. Enquanto isso, os avisos aparecem dentro do app.</p>';
      else if (N.notif.active()) notif = '<p class="muted">Ativados. Os avisos aparecem enquanto o Nalia está aberto ou ativo em segundo plano. Alguns aparelhos não permitem avisar com o app totalmente fechado.</p><div class="btn-row"><button type="button" class="btn btn-soft btn-sm" data-act="notif-test">Enviar aviso de teste</button><button type="button" class="btn btn-ghost btn-sm" data-act="notif-off">Desativar</button></div>';
      else notif = '<p class="muted">Ative para receber um aviso quando chegar a hora de um lembrete. Funciona com o app aberto ou ativo em segundo plano; em alguns aparelhos não é possível avisar com o app fechado. Sem isso, os lembretes continuam aparecendo no app.</p><button type="button" class="btn btn-primary btn-sm" data-act="enable-notif-settings">' + icon('bell', 18) + 'Ativar avisos</button>';
      const last = s.lastBackupAt ? 'Último backup: ' + fmt.dateTimeShort(s.lastBackupAt) + '.' : 'Você ainda não fez um backup.';
      const html =
        '<section class="card set-card"><h2 class="set-title">Você</h2><div class="field"><label class="field-label" for="set-name">Como posso te chamar?<span class="opt"> · opcional</span></label>' +
        '<input class="input" id="set-name" type="text" maxlength="40" value="' + esc(s.userName) + '" placeholder="Seu nome" data-change="set-name" autocomplete="given-name"><p class="field-hint">Usado na saudação da tela Hoje.</p></div></section>' +
        '<section class="card set-card"><h2 class="set-title">Aparência</h2><div class="field"><span class="field-label">Tema</span>' +
        U.seg([{ id: 'light', label: 'Claro' }, { id: 'dark', label: 'Escuro' }, { id: 'auto', label: 'Automático' }], s.theme, 'data-act="set-theme" data-value', 'Tema') + '</div>' +
        '<div class="field"><span class="field-label">A semana começa na</span>' + U.seg([{ id: '0', label: 'Domingo' }, { id: '1', label: 'Segunda' }], String(s.weekStart), 'data-act="set-weekstart" data-value', 'Início da semana') + '</div></section>' +
        '<section class="card set-card"><h2 class="set-title">Notificações</h2>' + notif + '</section>' +
        '<section class="card set-card"><h2 class="set-title">Seus dados</h2><p class="muted">Tudo fica salvo apenas neste aparelho, sem cadastro e sem servidor. Faça backups de vez em quando para não perder nada se trocar de celular ou limpar o navegador.</p>' +
        '<p class="data-stats">' + fmt.plural(total, 'registro', 'registros') + ' · ' + fmt.bytes(storageSize()) + ' · ' + esc(last) + '</p>' +
        '<ul class="action-rows">' +
        '<li><button type="button" class="action-row" data-act="export">' + icon('download', 20) + '<span><strong>Exportar backup</strong><small>Baixa um arquivo JSON com tudo</small></span></button></li>' +
        '<li><button type="button" class="action-row" data-act="import">' + icon('upload', 20) + '<span><strong>Restaurar backup</strong><small>Escolha um arquivo JSON do Nalia</small></span></button><input type="file" id="import-file" accept="application/json,.json" hidden></li>' +
        '<li><button type="button" class="action-row" data-act="clear-demo"' + (demo ? '' : ' disabled') + '>' + icon('leaf', 20) + '<span><strong>Limpar dados de demonstração</strong><small>' + (demo ? 'Remove os ' + demo + ' exemplos iniciais e mantém o que é seu' : 'Nenhum exemplo restante') + '</small></span></button></li>' +
        '<li><button type="button" class="action-row action-row-danger" data-act="erase">' + icon('trash', 20) + '<span><strong>Apagar todos os dados</strong><small>Remove tudo deste aparelho</small></span></button></li></ul></section>' +
        '<section class="card set-card"><h2 class="set-title">Instalação e uso offline</h2>' + installBlock() +
        '<p class="muted">' + (N.sw.supported ? (N.sw.ready ? 'O Nalia já está salvo para funcionar sem internet.' : 'Após o primeiro carregamento completo, o Nalia funciona sem internet.') : 'O modo offline completo precisa que o app seja aberto por um endereço https ou localhost.') + '</p></section>' +
        '<p class="about">Nalia ' + N.VERSION + ' · feito para organizar o seu dia com leveza.</p>';
      return { title: 'Configurações', tab: 'mais', back: '#/mais', html: html, noFab: true, noSearch: true };
    }
  };
  N.changes['set-name'] = function (el) { N.store.setSettings({ userName: el.value }, { silent: true }); el.value = N.store.get().settings.userName; U.toast('Nome salvo.'); };
  A['set-theme'] = function (el) { N.store.setSettings({ theme: el.getAttribute('data-value') }); };
  A['set-weekstart'] = function (el) { N.store.setSettings({ weekStart: parseInt(el.getAttribute('data-value'), 10) }); N.ctx.week.start = ''; };
  A['enable-notif-settings'] = function () {
    N.notif.request().then(function (p) {
      if (p === 'granted') U.toast('Avisos ativados.'); else if (p === 'denied') U.toast('As notificações ficaram bloqueadas.'); else if (p === 'unsupported') U.toast('Este navegador não oferece notificações.');
      N.render({ keepScroll: true });
    });
  };
  A['notif-off'] = function () { N.store.setSettings({ notifications: false }); U.toast('Avisos do sistema desativados.'); };
  A['notif-test'] = function () { N.notif.test().then(function (ok) { if (!ok) U.toast('Não foi possível mostrar o aviso de teste.', { kind: 'error' }); }); };
  A.install = function () { N.install.prompt(); };
  A.export = function () {
    try {
      const data = N.store.exportBackup(); download('nalia-backup-' + C.today() + '.json', JSON.stringify(data, null, 2));
      N.store.markBackupDone(); U.toast('Backup exportado.');
    } catch (e) { U.toast('Não foi possível gerar o backup.', { kind: 'error' }); }
  };
  A.import = function () { const f = document.getElementById('import-file'); if (f) { f.value = ''; f.click(); } };
  document.addEventListener('change', function (e) {
    const input = e.target; if (!input || input.id !== 'import-file') return;
    const file = input.files && input.files[0]; if (!file) return;
    if (file.size > 8 * 1024 * 1024) { showImportErrors(['O arquivo é grande demais para ser um backup do Nalia.']); return; }
    const reader = new FileReader();
    reader.onerror = function () { showImportErrors(['Não foi possível ler o arquivo.']); };
    reader.onload = function () {
      const v = N.store.validateBackup(String(reader.result));
      if (!v.ok) { showImportErrors(v.errors); return; }
      const s = v.summary; const current = C.COLLECTIONS.reduce(function (n, t) { return n + N.store.get()[t].length; }, 0);
      U.confirm({
        title: 'Restaurar este backup?',
        message: 'O backup' + (v.exportedAt ? ' de ' + fmt.dateTimeShort(v.exportedAt) : '') + ' tem ' + s.tasks + ' tarefas, ' + s.events + ' compromissos, ' + s.reminders + ' lembretes, ' + s.notes + ' notas e ' + s.lists + ' listas. ' +
          'Seus ' + current + ' registros atuais serão substituídos. Uma cópia de segurança do que existe hoje fica guardada no aparelho.',
        confirmLabel: 'Restaurar', cancelLabel: 'Cancelar', danger: true
      }).then(function (ok) {
        if (!ok) { U.toast('Nada foi alterado.'); return; }
        const r = N.store.restoreBackup(v);
        if (r.ok) { U.toast('Backup restaurado.'); N.ctx.week.start = ''; } else U.toast(r.error || 'Não foi possível restaurar.', { kind: 'error' });
      });
    };
    reader.readAsText(file);
  });
  function showImportErrors(errors) {
    U.openSheet({
      title: 'Não foi possível restaurar', compact: true, confirmDiscard: false,
      body: '<div class="prose"><p>Este arquivo não pôde ser usado, então <strong>nada foi alterado</strong> nos seus dados.</p><ul class="err-list">' + errors.slice(0, 6).map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></div>',
      footer: '<button type="button" class="btn btn-primary" data-sheet-close>Entendi</button>'
    });
  }
  A['clear-demo'] = async function () {
    const n = N.store.demoCount(); if (!n) return;
    const ok = await U.confirm({ title: 'Limpar os dados de demonstração?', message: 'Os ' + n + ' exemplos iniciais serão removidos. O que você criou ou editou continua aqui.', confirmLabel: 'Limpar exemplos', danger: true });
    if (ok) { const r = N.store.clearDemo(); U.toast(fmt.plural(r, 'exemplo removido', 'exemplos removidos') + '.'); }
  };
  A.erase = async function () {
    const ok = await U.confirm({ title: 'Apagar todos os dados?', message: 'Todas as tarefas, compromissos, lembretes, notas e listas deste aparelho serão removidos. Isso não pode ser desfeito. Faça um backup antes, se quiser guardar uma cópia.', confirmLabel: 'Apagar tudo', danger: true });
    if (ok) { N.store.eraseAll(); N.ctx.week.start = ''; U.toast('Tudo foi apagado.'); }
  };

  /* ------------------------------------------------------------ BUSCA */
  const SEARCH_TYPES = [{ id: 'tasks', label: 'Tarefas' }, { id: 'events', label: 'Compromissos' }, { id: 'reminders', label: 'Lembretes' }, { id: 'notes', label: 'Notas' }, { id: 'lists', label: 'Listas' }];
  function resultsHtml(state, ref) {
    const sc = N.ctx.search; const q = sc.q.trim();
    if (!q) return '<div class="card empty-card">' + U.empty({ icon: 'search', title: 'Encontre qualquer coisa', text: 'Digite para buscar em tarefas, compromissos, lembretes, notas e listas. Acentos e maiúsculas não importam.' }) + '</div>';
    const res = Q.searchAll(state, q, { types: sc.types, category: sc.category });
    if (!res.results.length) return '<div class="card empty-card">' + U.empty({ icon: 'search', title: 'Nada encontrado', text: 'Não achei nada para “' + q + '”' + (sc.types.length || sc.category ? ' com esses filtros' : '') + '. Tente outra palavra.' }) + '</div>';
    const groups = {}; res.results.forEach(function (r) { (groups[r.type] = groups[r.type] || []).push(r); });
    return '<p class="result-count" aria-live="polite">' + fmt.plural(res.results.length, 'resultado', 'resultados') + '</p>' + C.COLLECTIONS.filter(function (t) { return groups[t]; }).map(function (t) {
      return '<section class="block">' + sectionHead(C.COLLECTION_LABELS[t], groups[t].length) + '<div class="stack">' + groups[t].map(function (r) {
        const meta = [];
        if (r.date) meta.push(fmt.dayLabel(r.date, ref));
        if (r.type === 'lists') { const pr = Q.listProgress(r.rec); meta.push(pr.done + '/' + pr.total + ' itens'); }
        if (r.category) meta.push(C.categoryLabel(r.category));
        if (r.type === 'tasks' && r.rec.status === 'concluida') meta.push('Concluída');
        if (r.type === 'reminders' && r.rec.done) meta.push('Concluído');
        return '<button type="button" class="card result" data-act="open" data-type="' + r.type + '" data-id="' + r.id + '"><span class="result-ic">' + icon(TYPE_ICON[r.type], 20) + '</span>' +
          '<span class="result-main"><span class="item-title">' + U.highlight(r.title, res.tokens) + '</span>' +
          (r.snippet && r.snippet !== r.title ? '<span class="result-snippet">' + U.highlight(r.snippet, res.tokens) + '</span>' : '') +
          '<span class="item-meta"><span class="meta-when">' + esc(meta.join(' · ')) + '</span></span></span>' + icon('chevron-right', 18, 'menu-go') + '</button>';
      }).join('') + '</div></section>';
    }).join('');
  }
  V.busca = {
    render: function (p) {
      const sc = N.ctx.search;
      const back = N.prevHash && N.prevHash.indexOf('#/busca') !== 0 ? N.prevHash : '#/hoje';
      const html = '<form class="search-bar" role="search" data-submit="search-noop"><label class="sr-only" for="search-q">Buscar</label>' + icon('search', 20, 'search-ic') +
        '<input class="input" id="search-q" type="search" value="' + esc(sc.q) + '" placeholder="Buscar em todo o Nalia" data-input="search" autocomplete="off" enterkeyhint="search"></form>' +
        '<div class="chips chips-scroll" role="group" aria-label="Filtrar por tipo">' + U.chip('Tudo', !sc.types.length, 'data-act="search-type" data-type=""') +
        SEARCH_TYPES.map(function (t) { return U.chip(t.label, sc.types.indexOf(t.id) >= 0, 'data-act="search-type" data-type="' + t.id + '"'); }).join('') + '</div>' +
        '<div class="filter-row"><label class="select-pill"><span class="sr-only">Categoria</span><select data-change="search-cat" aria-label="Filtrar por categoria">' + U.options(C.NOTE_CATEGORIES, sc.category, 'Categoria') + '</select>' + icon('chevron-down', 16) + '</label>' +
        (sc.category || sc.types.length ? '<button type="button" class="link-btn" data-act="search-clear">Limpar filtros</button>' : '') + '</div>' +
        '<div id="search-results">' + resultsHtml(p.state, p.ref) + '</div>';
      return { title: 'Buscar', tab: 'busca', back: back, html: html, noFab: true, noSearch: true, after: function (el) { if (!sc.q && !N.ctx.searchFocused) { N.ctx.searchFocused = true; const i = el.querySelector('#search-q'); if (i) i.focus(); } } };
    }
  };
  const refreshResults = U.debounce(function () {
    const box = document.getElementById('search-results'); if (!box) return;
    box.innerHTML = resultsHtml(N.store.get(), C.now());
  }, 120);
  N.inputs.search = function (el) { N.ctx.search.q = el.value; refreshResults(); };
  N.submits['search-noop'] = function () { const i = document.getElementById('search-q'); if (i) i.blur(); };
  A['search-type'] = function (el) {
    const t = el.getAttribute('data-type'); const sc = N.ctx.search;
    if (!t) sc.types = []; else { const i = sc.types.indexOf(t); if (i >= 0) sc.types.splice(i, 1); else sc.types.push(t); }
    N.refocusAfterRender('[data-act="search-type"][data-type="' + t + '"]'); N.render({ keepScroll: true });
  };
  N.changes['search-cat'] = function (el) { N.ctx.search.category = el.value; N.refocusAfterRender('select[data-change="search-cat"]'); N.render({ keepScroll: true }); };
  A['search-clear'] = function () { N.ctx.search.types = []; N.ctx.search.category = ''; N.render({ keepScroll: true }); };
  window.addEventListener('hashchange', function () { if (N.route()[0] !== 'busca') N.ctx.searchFocused = false; });
})();
