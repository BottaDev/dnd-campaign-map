// ── Chronicle calendar — view
// Browser only: registers the calendar's mode of the Chronicle (#/chronicle/calendar[/<dateKey>]), the commitment page
// (#/<section>/commitment/<id>), the blocks/actions it adds to other entries and its search rows with ChronicleViews
// (docs/plans/SHARED_ARCHITECTURE.md §7, §12). Everything goes through the ui facade; dates through ChronicleCalendar.
//
// The calendar shows the Chronicle's filtered events by narrative day. Two views: the agenda (every recorded day, gaps
// folded, the selected day opened in place — the default, and the only safe one while the calendar definition is not
// confirmed, decision D1) and the month grid (built from the definition, keyboard-navigable). The selected day is in the
// URL (replace navigation, so Back leaves the calendar instead of walking through days); the view, the month on screen
// and the grid's focus are this visit's state (ui.local).
(function (root) {
  const Views = root.ChronicleViews, Cal = root.ChronicleCalendar;
  if (!Views || !Cal) return;

  // The grid cell to focus once it is drawn (after a keyboard move): UI bookkeeping, never data.
  let focusNext = null;
  const cellRef = day => el => { if (el && focusNext === day) { focusNext = null; el.focus(); } };

  const calHref = (ui, day) => ui.viewHref("chronicle", "calendar", day == null ? null : Cal.dateKey(day));
  const goDay = (ui, day) => ui.navigate(calHref(ui, day), { replace: true });
  const plain = e => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);
  // The day index of the Chronicle's filtered events, once per model and filter result.
  let memo = null;
  const indexOf = (ui, events) => {
    if (!memo || memo.model !== ui.model || memo.events !== events) memo = { model: ui.model, events, idx: Cal.dayIndex(ui.model, events) };
    return memo.idx;
  };

  // ── Texts shared by the pages ─────────────────────────────────────────────
  const dayWord = (ui, d, approx) => ui.t(approx ? "common.dayApprox" : "common.day", { n: d });
  // A commitment's words come from its state (dueText, leftText): the same ones wherever it is listed. Whole sentences,
  // so they are joined as they are (metaLine would keep each on one line).
  const dueLine = (ui, st) => st.dueText || ui.t("calendar.dueUnknown");
  const commitmentRow = (ui, c) => {
    const st = Cal.commitmentState(ui.model, c);
    return ui.relRow({ key: c.id, href: ui.href("commitment", c.id), title: c.title, sub: [dueLine(ui, st), st.leftText].filter(Boolean).join(" · "),
      badge: st.label, badgeCls: `cc-badge tone-${st.tone}`, badgeIcon: ui.statusIcon(st.tone) });
  };
  const commitmentRows = (ui, ids) => ui.h("div", { className: "cc-rows" }, ids.map(id => commitmentRow(ui, ui.model.commitmentById.get(id))));
  const commitmentsBlock = (ui, ids) => !ids || !ids.length ? null
    : ui.h("section", { className: "cc-cal-block" }, ui.h("h2", { className: "cc-h2" }, ui.icon("calendar"), ui.t("calendar.blockH")), commitmentRows(ui, ids));
  // What a day says of its commitments, in the agenda's row and the grid's cell: { cls, icon, text } per kind — deadlines
  // that fall on it, and commitments settled on it (never their old deadline).
  const dayMarks = (ui, x) => [["due", "pending", x.dueIds], ["done", x.doneIds.some(id => ui.model.commitmentById.get(id).status === "fulfilled") ? "done" : "other", x.doneIds]]
    .filter(([, , ids]) => ids.length).map(([k, tone, ids]) => ({ cls: `cc-cal-mark tone-${tone}`, icon: ui.statusIcon(tone), text: ui.t(`calendar.${k}Mark`, { count: ids.length }) }));

  // ── The calendar mode ────────────────────────────────────────────────────
  function renderMode(ui, arg) {
    const m = ui.model, h = ui.h, t = ui.t, cal = m && m.calendar;
    if (!cal) return null;
    const def = cal.def, parsed = arg != null ? Cal.parseDateKey(arg, def) : null;
    // An unknown key: back to the bare calendar (replace), never an error page.
    if (arg != null && !parsed) { Promise.resolve().then(() => ui.navigate(calHref(ui, null), { replace: true })); }
    const cur = cal.current.day;
    const sel = parsed && parsed.type === "day" ? parsed.day : parsed ? null : cur;
    const local = ui.local;
    const view = parsed && parsed.type === "month" ? "month" : local.view || (def.confirmed && !ui.isMobile ? "month" : "agenda");
    const events = ui.filteredEvents(), idx = indexOf(ui, events);
    const ctx = { ui, m, h, t, cal, def, arg, parsed, cur, sel, view, events, idx };

    const setView = v => {
      if (v === view) return;
      ui.setLocal({ view: v, month: null });
      if (parsed && parsed.type === "month") goDay(ui, null);           // a month link: leave it for the agenda
    };
    const seg = h("div", { className: "cc-seg cc-cal-views", role: "group", "aria-label": t("calendar.viewsAria") },
      ["agenda", "month"].map(v => h("button", { key: v, type: "button", className: v === view ? "is-on" : "", "aria-pressed": v === view ? "true" : "false",
        onClick: () => setView(v) }, t(`calendar.${v}`))));
    const today = cur != null ? h("button", { type: "button", className: "cc-btn ghost cc-cal-today", title: t("calendar.todayTitle"),
      onClick: () => { ui.setLocal({ month: null, focus: cur }); if (view === "month") focusNext = cur; goDay(ui, cur); } }, ui.icon("target"), t("calendar.today")) : null;
    const sess = cal.current.source && cal.current.source.session;
    const now = cur != null
      ? h("p", { className: "cc-cal-now" }, ui.icon("calendar"), h("span", null, t("calendar.current", { date: Cal.labelFor(m, cur) }),
        sess != null ? h("span", { className: "cc-cal-sub" }, ` · ${t("calendar.currentFrom", { n: sess })}`) : null))
      : h("p", { className: "cc-cal-now" }, t("calendar.currentNone"));

    const undated = events.filter(e => e.when && e.when.from == null);
    return h("div", { className: "cc-cal", "data-cal-view": view },
      h("div", { className: "cc-cal-bar" }, now, h("div", { className: "cc-cal-tools" }, seg, today)),
      h("p", { className: "cc-cal-note" }, t("calendar.narrative")),
      view === "month" && !def.confirmed ? h("p", { className: "cc-cal-note is-provisional", role: "note" }, ui.icon("warn"), h("span", null, t("calendar.provisional"))) : null,
      !events.length && ui.activeFilterCount ? h("div", { className: "cc-empty" }, t("calendar.filteredAll")) : null,
      !idx.size ? h("div", { className: "cc-empty" }, t("calendar.noDated")) : view === "month" ? monthView(ctx) : agendaView(ctx),
      undated.length ? h("details", { className: "cc-disc cc-cal-undated" },
        h("summary", null, ui.icon("calendar"), t("calendar.undated", { count: undated.length })),
        h("div", { className: "cc-disc-b cc-evlist" }, undated.map(ev => ui.eventCard(ev, { key: ev.id })))) : null);
  }

  // The agenda: every day with something recorded (events, a session told on it, a deadline), runs of days without a
  // record folded into one line, the selected day opened in place.
  function agendaView(c) {
    const { ui, h, t, idx, sel, cur, m } = c, items = [];
    let prev = null;
    idx.forEach((entry, day) => {
      if (prev != null && day - prev > 1 && prev < cur) {
        const a = prev + 1, b = Math.min(day, cur + 1) - 1;
        if (b >= a) items.push(h("li", { key: `gap${a}`, className: "cc-cal-gap" }, t("calendar.gap", { count: b - a + 1, a, b })));
      }
      prev = day;
      const on = day === sel, count = entry.eventIds.length;
      const label = Cal.labelFor(m, day, "date");
      items.push(h("li", { key: day, className: "cc-cal-row" + (on ? " is-sel" : "") + (day === cur ? " is-cur" : "") },
        h("a", { className: "cc-cal-dayl", href: calHref(ui, day), "aria-current": on ? "date" : undefined,
          onClick: e => { if (!plain(e)) return; e.preventDefault(); goDay(ui, day); } },
          h("span", { className: "cc-cal-dn" }, ui.t("common.day", { n: day })),
          h("span", { className: "cc-cal-dl" }, ui.metaLine([label, entry.sessionNos.length ? sessionsText(ui, entry.sessionNos) : ""])),
          h("span", { className: "cc-flex" }),
          day === cur ? h("span", { className: "cc-cal-curtag" }, t("calendar.isToday")) : null,
          dayMarks(ui, entry).map(x => h("span", { key: x.cls, className: x.cls }, x.icon, x.text)),
          h("span", { className: "cc-cal-n" + (count ? "" : " is-zero") }, t("calendar.dayEvents", { count }))),
        on ? dayPanel(c, day, entry) : null));
    });
    return h("ol", { className: "cc-cal-agenda" }, items);
  }
  const sessionsText = (ui, nos) => nos.length === 1 ? ui.sessLabel(nos[0]) : ui.t("common.sessionsList", { list: nos.join(", ") });

  // A day: its events grouped by the session that told them (the real night it was played, clearly a real date), the
  // events still under way from an earlier day, the sessions set on it, and the deadlines that fall on it.
  function dayPanel(c, day, entry) {
    const { ui, h, t, m } = c;
    const e = entry || { eventIds: [], spanIds: [], sessionNos: [], dueIds: [], doneIds: [] };
    const evs = e.eventIds.map(id => m.eventById.get(id));
    const groups = [];
    evs.forEach(ev => { const g = groups[groups.length - 1]; if (g && g.no === ev.session) g.evs.push(ev); else groups.push({ no: ev.session, evs: [ev] }); });
    const openAll = groups.length <= 2;
    const card = ev => ui.eventCard(ev, { key: ev.id, meta: ui.metaLine([ev.typeLabel, ev.when.to > ev.when.from ? ui.t("days.range", { a: ev.when.from, b: ev.when.to }) : ev.when.precision !== "exact" ? dayWord(ui, day, true) : ""]) });
    const hidden = (m.calendar.index.get(day) || { eventIds: [] }).eventIds.length - evs.length;
    const id = `cc-cal-d${day}`;
    const told = e.sessionNos.filter(no => !groups.some(g => g.no === no));
    return h("section", { key: `day${day}`, className: "cc-cal-day", "aria-labelledby": id, "data-day": day },
      h("h2", { className: "cc-cal-dayh", id }, Cal.labelFor(m, day)),
      !evs.length ? h("p", { className: "cc-muted" }, hidden > 0 ? t("calendar.filteredOut", { count: hidden }) : t("calendar.noRecord")) : null,
      groups.map((g, i) => {
        const s = m.sessionByNo.get(g.no);
        return h("details", { key: `s${g.no}:${i}`, className: "cc-disc cc-cal-sess", open: openAll || i === groups.length - 1 },
          h("summary", null, ui.icon("sessions"), h("span", { className: "cc-cal-sl" }, ui.sessLabel(g.no),
            s && s.title ? h("span", { className: "cc-cal-st" }, ` · ${s.title}`) : null),
            h("span", { className: "n" }, ui.metaLine([s && s.playedOn ? ui.t("common.playedLower", { date: ui.fmtPlayed(s.playedOn) }) : "", t("calendar.dayEvents", { count: g.evs.length })]))),
          h("div", { className: "cc-disc-b cc-evlist" }, g.evs.map(card)));
      }),
      e.spanIds.length ? h("div", { className: "cc-cal-under" }, h("h3", { className: "cc-cal-h3" }, t("calendar.underWayH")),
        h("div", { className: "cc-evlist" }, e.spanIds.map(id2 => m.eventById.get(id2)).filter(ev => c.events.includes(ev)).map(card))) : null,
      told.length ? h("p", { className: "cc-cal-told" }, told.map(no => t("calendar.sessionOnly", { session: ui.sessLabel(no) })).join(" ")) : null,
      e.dueIds.length ? h("div", { className: "cc-cal-dues" }, h("h3", { className: "cc-cal-h3" }, t("calendar.dueH")),
        commitmentRows(ui, e.dueIds)) : null,
      e.doneIds.length ? h("div", { className: "cc-cal-dues" }, h("h3", { className: "cc-cal-h3" }, t("calendar.doneH")), commitmentRows(ui, e.doneIds)) : null);
  }

  // The month grid: the definition's month as rows of `weekLength` days from the 1st (no weekday names: the weekday
  // of the epoch is unknown). Roving tabindex; arrows ±1 / ±a week, Home/End the month's ends, PgUp/PgDn ±a month
  // (with Shift ±a year), Enter/Space select (the button's own click).
  function monthView(c) {
    const { ui, h, t, m, def, idx, sel, cur, parsed, arg } = c, local = ui.local;
    const anchor = sel != null ? sel : cur != null ? cur : m.calendar.first;
    const fromLocal = local.month && local.monthFor === (arg || null) ? local.month : null;
    const ym = parsed && parsed.type === "month" && !fromLocal ? parsed : fromLocal || Cal.resolveDay(def, anchor);
    const g = Cal.monthGrid(def, ym.year, ym.month);
    if (!g) return null;
    const first = g.days[0].day, last = g.days[g.days.length - 1].day, inMonth = d => d != null && d >= first && d <= last;
    const focusDay = inMonth(local.focus) ? local.focus : inMonth(sel) ? sel : inMonth(cur) ? cur : first;
    const show = (to, focus) => ui.setLocal({ month: { year: to.year, month: to.month }, monthFor: arg || null, focus: focus == null ? null : focus });
    const move = to => {
      const target = Cal.resolveDay(def, to);
      focusNext = to;
      if (inMonth(to)) ui.setLocal({ focus: to }); else show(target, to);
    };
    // The same date in the month (or year) before/after, clamped to that month's length.
    const shiftMonth = (day, back, year) => {
      const tgt = year ? (back ? g.prevYear : g.nextYear) : back ? g.prev : g.next;
      const grid = Cal.monthGrid(def, tgt.year, tgt.month);
      move(grid.days[Math.min(Cal.resolveDay(def, day).date, grid.days.length) - 1].day);
    };
    const onKey = day => e => {
      const k = e.key, w = g.weekLength;
      const to = k === "ArrowLeft" ? day - 1 : k === "ArrowRight" ? day + 1 : k === "ArrowUp" ? day - w : k === "ArrowDown" ? day + w
        : k === "Home" ? first : k === "End" ? last : null;
      if (to != null) { e.preventDefault(); move(to); return; }
      if (k === "PageUp" || k === "PageDown") { e.preventDefault(); shiftMonth(day, k === "PageUp", e.shiftKey); }
    };
    const has = g.days.some(d => { const x = idx.get(d.day); return x && (x.eventIds.length || x.dueIds.length || x.doneIds.length || x.spanIds.length); });
    const cell = d => {
      const x = idx.get(d.day) || { eventIds: [], spanIds: [], sessionNos: [], dueIds: [], doneIds: [] }, n = x.eventIds.length, marks = dayMarks(ui, x);
      const isSel = d.day === sel, isCur = d.day === cur;
      const aria = [`${d.date} ${g.name} ${g.year}`, ui.t("common.day", { n: d.day }), t("calendar.dayEvents", { count: n }),
        ...marks.map(k => k.text), x.spanIds.length ? t("calendar.underWay", { count: x.spanIds.length }) : "",
        isCur ? t("calendar.isToday") : ""].filter(Boolean).join(", ");
      return h("div", { key: d.day, role: "gridcell", "aria-selected": isSel ? "true" : "false", className: "cc-cal-gc" },
        h("button", { type: "button", ref: cellRef(d.day), tabIndex: d.day === focusDay ? 0 : -1, "data-day": d.day, "aria-label": aria,
          "aria-current": isCur ? "date" : undefined,
          className: "cc-cal-cell" + (n ? " is-has" : "") + (isSel ? " is-sel" : "") + (isCur ? " is-cur" : "") + (x.sessionNos.length ? " is-told" : "") + (x.spanIds.length ? " is-span" : ""),
          onClick: () => { ui.setLocal({ focus: d.day, month: null }); goDay(ui, d.day); }, onKeyDown: onKey(d.day),
          onFocus: () => { if (local.focus !== d.day && inMonth(d.day)) ui.setLocal({ focus: d.day }); } },
          h("span", { className: "cc-cal-date", "aria-hidden": "true" }, d.date),
          n ? h("span", { className: "cc-cal-cn", "aria-hidden": "true" }, n) : null,
          marks.length ? h("span", { className: "cc-cal-marks", "aria-hidden": "true" }, marks.map(k => h("span", { key: k.cls, className: k.cls }, k.icon))) : null,
          h("span", { className: "cc-cal-bars", "aria-hidden": "true" })));
    };
    const rows = [];
    for (let i = 0; i < g.days.length; i += g.weekLength) rows.push(h("div", { key: i, role: "row", className: "cc-cal-week" }, g.days.slice(i, i + g.weekLength).map(cell)));
    const nav = (key, to, label, glyph) => h("button", { key, type: "button", className: "cc-iconbtn sm", title: label, "aria-label": label,
      onClick: () => show(to, null) }, glyph);
    const hid = `cc-cal-m${g.key}`;
    // An empty month points at the nearest month with something recorded.
    const near = has ? null : (() => {
      const days = [...idx.keys()]; if (!days.length) return null;
      const mid = first + Math.floor(g.days.length / 2), best = days.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
      return Cal.resolveDay(def, best);
    })();
    return h("div", { className: "cc-cal-month" },
      h("div", { className: "cc-cal-mhead" },
        nav("py", g.prevYear, t("calendar.prevYear"), "«"), nav("pm", g.prev, t("calendar.prevMonth"), ui.icon("back")),
        h("h2", { className: "cc-cal-mh", id: hid, "aria-live": "polite" }, `${g.name} ${g.year}`),
        nav("nm", g.next, t("calendar.nextMonth"), ui.icon("next")), nav("ny", g.nextYear, t("calendar.nextYear"), "»")),
      h("div", { role: "grid", className: "cc-cal-grid", "aria-labelledby": hid, "aria-describedby": `${hid}-k` }, rows),
      h("p", { id: `${hid}-k`, className: "cc-cal-keys" }, t("calendar.gridKeys")),
      near ? h("div", { className: "cc-empty" }, t("calendar.emptyMonth", { month: `${g.name} ${g.year}` }), " ",
        h("button", { type: "button", className: "cc-linkbtn", onClick: () => show(near, null) }, t("calendar.goMonth", { month: `${near.monthName} ${near.year}` }))) : null,
      sel != null ? dayPanel(c, sel, idx.get(sel)) : h("p", { className: "cc-muted cc-cal-pick" }, t("calendar.pickDay")));
  }

  // ── The commitment page ─────────────────────────────────────────────────
  function renderCommitment(ui, id) {
    const m = ui.model, h = ui.h, t = ui.t, c = m.commitmentById && m.commitmentById.get(String(id));
    if (!c) return null;
    const st = Cal.commitmentState(m, c), ev = eid => (eid ? m.eventById.get(eid) : null);
    const set = ev(c.setBy.eventId), done = ev(c.resolution.eventId);
    const fact = (k, dt, ...dd) => h("div", { key: k, className: "cc-fact" }, h("dt", null, dt), h("dd", null, ...dd));
    const sub = text => (text ? h("span", { className: "sub" }, text) : null);
    const evLink = (e, day) => e ? h("a", { className: "cc-a", href: ui.href("event", e.id) }, ui.title(e)) : day != null ? ui.t("common.day", { n: day }) : null;
    const whenOf = (e, day) => (day != null ? Cal.labelFor(m, day) : e && e.when.from != null ? Cal.labelFor(m, e.when.from) : "");
    // Who must keep it and who imposes it are named in the facts; the chips are everybody else involved.
    const person = pid => m.personById.get(pid), named = [...c.responsibleIds, c.setBy.personId].filter(Boolean);
    const names = ids => ids.flatMap((pid, i) => [i ? ", " : null, h("a", { key: pid, className: "cc-a", href: ui.href("character", pid) }, person(pid).name)]);
    const people = c.personIds.filter(pid => !named.includes(pid)).map(person);
    const anchor = st.due.day != null ? st.due.day : set && set.when.from;
    const el = h("article", { className: "cc-commit" },
      h("div", { className: "cc-kick" }, ui.icon("calendar"), h("span", null, t("kinds.commitment")), h("span", { className: "cc-dot" }),
        h("span", null, dueLine(ui, st))),
      h("h1", { className: "cc-doc-h", tabIndex: -1, ref: ui.headRef }, c.title),
      h("div", { className: "cc-cal-status" }, ui.badge(st.tone, st.label), st.computed ? h("span", { className: "cc-cal-sub" }, st.leftText) : null),
      anchor != null ? h("div", { className: "cc-actrow" }, ui.action(calHref(ui, anchor), "calendar", t("calendar.viewOnCalendar"))) : null,
      c.summary ? h("p", { className: "cc-lead" }, c.summary) : null,
      h("dl", { className: "cc-facts" },
        c.responsibleIds.length ? fact("resp", t("calendar.responsible", { count: c.responsibleIds.length }), ...names(c.responsibleIds)) : null,
        c.setBy.personId ? fact("by", t("calendar.imposedBy"), ...names([c.setBy.personId])) : null,
        fact("dl", t("calendar.deadline"), Cal.dueWhen(m, st.due) || t("calendar.dueUnknown"), st.due.day != null && st.due.from === st.due.to ? sub(Cal.labelFor(m, st.due.day, "date")) : null,
          st.due.precision === "approximate" ? sub(t("calendar.approx")) : null, c.deadline.text ? sub(t("calendar.inSource", { text: c.deadline.text })) : null),
        st.remaining ? fact("left", t("calendar.left"), st.leftText, sub(t("calendar.asOf", { n: st.current }))) : null,
        set || c.setBy.day != null ? fact("set", t("calendar.setBy"), evLink(set, c.setBy.day), sub(whenOf(set, c.setBy.day))) : null,
        done || c.resolution.day != null || c.resolution.note ? fact("done", t("calendar.settled"), evLink(done, c.resolution.day) || c.resolution.note,
          done || c.resolution.day != null ? sub(whenOf(done, c.resolution.day)) : null, (done || c.resolution.day != null) && c.resolution.note ? sub(c.resolution.note) : null) : null),
      people.length ? h("section", null, h("h2", { className: "cc-h2" }, t(named.length ? "calendar.whoElse" : "calendar.who")), h("div", { className: "cc-chips" }, people.map(p => ui.chip({ ...ui.personChip(p), key: p.id })))) : null,
      c.questIds.length ? h("section", null, h("h2", { className: "cc-h2" }, t("calendar.quests")),
        h("div", { className: "cc-rows" }, c.questIds.map(qid => ui.relRow({ ...ui.questRow(m.questById.get(qid)), key: qid })))) : null,
      c.linkedEventIds.length ? h("section", null, h("h2", { className: "cc-h2" }, t("calendar.events")),
        h("div", { className: "cc-rows" }, c.linkedEventIds.map(eid => ui.evRowEl({ ...ui.evRow(m.eventById.get(eid)), key: eid })))) : null);
    return [{ kindLabel: t("kinds.commitment") }, el];
  }

  Views.register({
    id: "calendar", order: 10,
    modes: { chronicle: { calendar: { label: ui => ui.t("calendar.mode"), icon: "calendar", render: renderMode } } },
    details: { commitment: { render: renderCommitment } },
    blocks: {
      event: (ui, ev) => commitmentsBlock(ui, ev.commitmentIds),
      character: (ui, p) => commitmentsBlock(ui, p.commitmentIds),
      quest: (ui, q) => commitmentsBlock(ui, q.commitmentIds),
      // A session's time in the story: "Days 32–35 · 4 days", from its log (or its events).
      session: (ui, s) => {
        const sp = Cal.sessionSpan(ui.model, s.no), h = ui.h;
        if (sp.from == null) return null;
        const range = sp.from === sp.to ? ui.t("common.day", { n: sp.from }) : ui.t("days.range", { a: sp.from, b: sp.to });
        return h("section", { className: "cc-cal-block" }, h("h2", { className: "cc-h2" }, ui.icon("calendar"), ui.t("calendar.span")),
          h("p", { className: "cc-cal-span" }, ui.metaLine([(sp.precision === "exact" ? "" : "≈ ") + range, ui.t("calendar.spanDays", { count: sp.to - sp.from + 1 })])),
          h("div", { className: "cc-actrow" }, ui.action(calHref(ui, sp.from), "calendar", ui.t("calendar.viewOnCalendar"))));
      },
    },
    actions: {
      event: (ui, ev) => (ev.when && ev.when.from != null ? ui.action(calHref(ui, ev.when.from), "calendar", ui.t("calendar.viewOnCalendar")) : null),
    },
    searchRow(ui, kind, c) {
      if (kind !== "commitment") return null;
      const st = Cal.commitmentState(ui.model, c);
      return { title: c.title, sub: ui.metaLine([st.label, dueLine(ui, st)]), icon: ui.statusIcon(st.tone), icoCls: `cc-hitico tone-${st.tone}` };
    },
  });
})(typeof self !== "undefined" ? self : this);
