// ── Chronicle calendar — view
// Browser only: registers the calendar's mode of the Chronicle (#/chronicle/calendar[/<dateKey>]), the commitment page
// (#/<section>/commitment/<id>), the blocks/actions it adds to other entries and its search rows with ChronicleViews
// (docs/plans/SHARED_ARCHITECTURE.md §7, §12). Everything goes through the ui facade; dates through ChronicleCalendar.
//
// The calendar shows the Chronicle's filtered events by narrative day — the filters are the Chronicle's own, the party's
// chips included; what they hide is counted, never silently missing, and deadlines are never filtered. Two views: the agenda (every recorded day, the
// newest first, gaps folded, the selected day opened in place — the default on phones, and everywhere while the calendar
// definition is not confirmed) and the month grid (built from the definition, keyboard-navigable; numbered by campaign
// day until it is confirmed). The selected day is in the URL (replace navigation, so Back leaves the calendar instead of
// walking through days); what it asks for is marked with data-reveal, so the page brings it into view; the view, the month on screen and
// the grid's focus are this visit's state (ui.local).
(function (root) {
  const Views = root.ChronicleViews, Cal = root.ChronicleCalendar;
  if (!Views || !Cal) return;

  // The grid cell to focus once it is drawn (after a keyboard move): UI bookkeeping, never data.
  let focusNext = null;
  const cellRef = day => el => { if (el && focusNext === day) { focusNext = null; el.focus(); } };

  const calHref = (ui, day) => ui.viewHref("chronicle", "calendar", day == null ? null : Cal.dateKey(day));
  const goDay = (ui, day) => ui.navigate(calHref(ui, day), { replace: true });
  const NOTHING = { eventIds: [], spanIds: [], sessionNos: [], dueIds: [], doneIds: [] };
  // More events than this in a day and it opens as an index: its sessions folded, one line per event.
  const DENSE = 6;
  const plain = e => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);
  // The day index of the Chronicle's filtered events, once per model and filter result.
  let memo = null;
  const indexOf = (ui, events) => {
    if (!memo || memo.model !== ui.model || memo.events !== events) memo = { model: ui.model, events, idx: Cal.dayIndex(ui.model, events) };
    return memo.idx;
  };

  // ── Texts shared by the pages ─────────────────────────────────────────────
  const dayWord = (ui, d, approx) => ui.t(approx ? "common.dayApprox" : "common.day", { n: d });
  // What the logs wrote for those days where the date shown is another one ("" when it is the same): said once, quietly.
  const wroteText = (ui, ...days) => { const w = [...new Set(days.map(d => Cal.dateInfo(ui.model, d).recorded).filter(Boolean))]; return w.length ? ui.t("calendar.recordedAs", { date: w.join(" – ") }) : ""; };
  // A commitment's words come from its state (dueText, leftText): the same ones wherever it is listed. Whole sentences,
  // so they are joined as they are (metaLine would keep each on one line).
  const dueLine = (ui, st) => st.dueText || ui.t("calendar.dueUnknown");
  // People by name, a list of every party member as "the whole party".
  const names = (ui, ids) => (ids.length > 1 && ui.model.pcs.length === ids.length && ids.every(id => ui.model.pcs.some(p => p.id === id)) ? ui.t("calendar.wholeParty")
    : ids.map(id => ui.model.personById.get(id).name).join(", "));
  // Whose a commitment is: who is recorded as having to keep it; while it is not settled, that nobody is recorded is said.
  // Those it only names are on its page.
  const whose = (ui, ids, display) => (ids.length ? names(ui, ids) : ["fulfilled", "cancelled"].includes(display) ? "" : ui.t("calendar.whoUnknown"));
  // A line may end with the dot between two parts, never start with it.
  const dotted = text => text.replace(/ · /g, "\u00a0· ");
  const sentence = parts => dotted(parts.filter(Boolean).join(" · "));
  // A list of commitments, always in the calendar's one order (Cal.orderCommitments), those that belong together under one
  // heading (Cal.groupCommitments) that says once what they share: whose they are, the deadline, the state. A row then
  // says only what is its own.
  const commitmentRows = (ui, ids) => {
    const h = ui.h, row = (c, g) => {
      const st = Cal.commitmentState(ui.model, c);
      return ui.relRow({ key: c.id, href: ui.href("commitment", c.id), title: c.title,
        sub: sentence([g ? "" : whose(ui, c.responsibleIds, st.display), g && g.dueText ? "" : dueLine(ui, st), g && g.leftText ? "" : st.leftText]),
        ...(g && g.allSame ? {} : { badge: st.label, badgeCls: `cc-badge tone-${st.tone}`, badgeIcon: ui.statusIcon(st.tone) }) });
    };
    return h("div", { className: "cc-rows cc-cal-commits" }, Cal.groupCommitments(ui.model, Cal.orderCommitments(ui.model, ids.map(id => ui.model.commitmentById.get(id)))).map(g => {
      if (!g.by) return row(g.items[0], null);
      const allSame = g.items.every(c => Cal.commitmentState(ui.model, c).label === g.label);
      return h("div", { key: g.key, className: "cc-cal-cgroup", role: "group", "aria-label": g.title },
        h("div", { className: "cc-cal-cgh" }, h("p", { className: "cc-cal-cgt" }, g.title), allSame ? ui.badge(g.tone, g.label) : null,
          h("p", { className: "cc-cal-cgs" }, sentence([ui.t("calendar.groupCount", { count: g.items.length }), whose(ui, g.responsibleIds, g.display), g.dueText, g.leftText]))),
        g.items.map(c => row(c, { ...g, allSame })));
    }));
  };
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
    // An unknown key asks for nothing: the calendar, on its current date.
    const def = cal.def, parsed = arg != null ? Cal.parseDateKey(arg, def) : null;
    const cur = cal.current.day;
    const sel = parsed && parsed.type === "day" ? parsed.day : parsed ? null : cur;
    const local = ui.local;
    const view = parsed && parsed.type === "month" ? "month" : local.view || (def.confirmed && !ui.isMobile ? "month" : "agenda");
    const events = ui.filteredEvents(), idx = indexOf(ui, events), filtered = events.length < m.events.length;
    const ctx = { ui, m, h, t, cal, def, arg, parsed, cur, sel, view, events, idx, filtered };

    const setView = v => {
      if (v === view) return;
      ui.setLocal({ view: v, month: null }, () => { if (v === "agenda") ui.reveal(); });
      if (parsed && parsed.type === "month") goDay(ui, null);           // a month link: leave it for the agenda
    };
    const seg = h("div", { className: "cc-seg cc-cal-views", role: "group", "aria-label": t("calendar.viewsAria") },
      ["agenda", "month"].map(v => h("button", { key: v, type: "button", className: v === view ? "is-on" : "", "aria-pressed": v === view ? "true" : "false",
        onClick: () => setView(v) }, t(`calendar.${v}`))));
    const today = cur != null ? h("button", { type: "button", className: "cc-btn ghost cc-cal-today", title: t("calendar.todayTitle"),
      onClick: () => { if (view === "month") focusNext = cur; ui.setLocal({ view, month: null, focus: cur }, () => ui.reveal()); goDay(ui, cur); } }, ui.icon("target"), t("calendar.today")) : null;
    const sess = cal.current.source && cal.current.source.session;
    const now = cur != null
      ? h("p", { className: "cc-cal-now" }, ui.icon("calendar"), h("span", null, dotted(t("calendar.current", { date: Cal.labelFor(m, cur) })),
        sess != null ? [" ", h("span", { key: "from", className: "cc-cal-sub" }, t("calendar.currentFrom", { n: sess }))] : null))
      : h("p", { className: "cc-cal-now" }, t("calendar.currentNone"));

    // Whose events: the Chronicle's own party filter, one tap away (the rest of its filters stay in its panel). What a
    // filter leaves out is counted day by day; deadlines and commitments are never filtered, and that is said.
    const party = h("div", { className: "cc-cal-party", role: "group", "aria-label": t("calendar.partyAria") }, ui.icon("filter"), ui.partyChips().map(p =>
      h("button", { key: p.id, type: "button", className: p.cls, "aria-pressed": p.on ? "true" : "false", onClick: p.onToggle },
        h("span", { className: `${p.sealCls} sm`, style: ui.seal(m.personById.get(p.id)), "aria-hidden": "true" }, p.mono), p.name)));
    const filterNote = filtered ? h("p", { className: "cc-cal-note cc-cal-filtered" }, m.commitments.length ? t("calendar.filterKeeps") : "",
      h("button", { type: "button", className: "cc-linkbtn", 
        // The button goes with the filters: the focus stays with the chips.
        onClick: e => { const chip = e.currentTarget.closest(".cc-cal").querySelector(".cc-cal-party button"); ui.resetFilters(); if (chip) chip.focus({ preventScroll: true }); } }, t("chronicle.clearFilters"))) : null;
    // What is still owed as of the current date, whatever the filters and whether or not its day is known.
    const open = Cal.openCommitments(m);
    const undated = events.filter(e => e.when && e.when.from == null);
    const month = idx.size && view === "month" ? monthView(ctx) : null;
    // Two rows before the days. On a phone and in a low window the first is the page's own bar and holds the Chronicle's
    // filters, search included; on a phone the month carries its own arrows, as the heading of its grid.
    const tools = h("div", { className: "cc-cal-tools" }, seg, today), filters = ui.sheets ? ui.filtersButton() : null;
    const bars = [h("div", { key: "bar", className: filters ? "cc-toolbar cc-cal-bar" : "cc-cal-bar" }, month && !ui.isMobile ? month.nav : null, tools, filters),
      ui.isMobile ? h("div", { key: "line", className: "cc-cal-line" }, party, now) : h("div", { key: "line", className: "cc-cal-line" }, now, party)];
    return h("div", { className: "cc-cal", "data-cal-view": view }, bars, filterNote, ui.isMobile && month ? month.nav : null,
      !events.length && filtered ? h("div", { className: "cc-empty" }, t("calendar.filteredAll")) : null,
      !idx.size ? h("div", { className: "cc-empty" }, t("calendar.noDated")) : month ? month.grid : agendaView(ctx),
      open.length ? h("details", { className: "cc-disc cc-cal-open" }, h("summary", null, ui.statusIcon("pending"), t("calendar.openH", { count: open.length })),
        h("div", { className: "cc-disc-b" }, commitmentRows(ui, open.map(c => c.id)))) : null,
      month ? month.rest : null,
      undated.length ? h("details", { className: "cc-disc cc-cal-undated" },
        h("summary", null, ui.icon("calendar"), t("calendar.undated", { count: undated.length })),
        h("div", { className: "cc-disc-b cc-evlist" }, undated.map(ev => ui.eventCard(ev, { key: ev.id })))) : null,
      h("p", { className: "cc-cal-note cc-cal-kinds" }, t("calendar.narrative")));
  }

  // The agenda: the days with something on them (events, a session told on it, a deadline), the runs of days without a
  // record as one line each, the selected day opened in place.
  const agendaView = c => c.h("ol", { className: "cc-cal-agenda" }, Cal.agendaRows(c.m, c.sel).map(row => (row.day != null ? agendaDay(c, row.day) : agendaGap(c, row))));
  function agendaDay(c, day) {
    const { ui, h, t, m, cur } = c, on = day === c.sel, x = c.idx.get(day) || NOTHING, marks = dayMarks(ui, x);
    const recorded = Cal.dayKind(m, day) === "recorded", n = countText(ui, x, totalOf(m, day)) || (recorded && !marks.length ? t("calendar.dayEvents", { count: 0 }) : "");
    return h("li", { key: day, className: "cc-cal-row" + (on ? " is-sel" : "") + (day === cur ? " is-cur" : "") },
      h("a", { className: "cc-cal-dayl", href: calHref(ui, day), "aria-current": on ? "date" : undefined, "data-reveal": on || undefined,
        onClick: e => { if (!plain(e)) return; e.preventDefault(); goDay(ui, day); } },
        h("span", { className: "cc-cal-dn" }, ui.t("common.day", { n: day })),
        h("span", { className: "cc-cal-dl" }, ui.metaLine([Cal.labelFor(m, day, "date"), x.sessionNos.length ? sessionsText(ui, x.sessionNos) : ""])),
        h("span", { className: "cc-flex" }),
        day === cur ? h("span", { className: "cc-cal-curtag" }, t("calendar.isToday")) : null,
        marks.map(k => h("span", { key: k.cls, className: k.cls }, k.icon, k.text)),
        n ? h("span", { className: "cc-cal-n" + (x.eventIds.length ? "" : " is-zero") }, n) : null),
      on ? dayPanel(c, day, x) : null);
  }
  // Days without a record, with what the session numbers around them already tell; a selected one opens here.
  function agendaGap(c, g) {
    const { ui, h, t, sel } = c, on = sel != null && g.from <= sel && sel <= g.to;
    const why = g.missing ? (g.missing[0] === g.missing[1] ? t("sessions.gapOne", { n: g.missing[0] }) : t("sessions.gapRange", { a: g.missing[0], b: g.missing[1] }))
      : g.between ? t("calendar.gapBetween", { a: g.between[0], b: g.between[1] }) : "";
    return h("li", { key: `gap${g.from}`, className: "cc-cal-row" + (on ? " is-sel" : "") },
      h("p", { className: "cc-cal-gap", "data-reveal": on || undefined }, ui.metaLine([t("calendar.gap", { count: g.to - g.from + 1, a: g.from, b: g.to }), why])),
      on ? dayPanel(c, sel, NOTHING) : null);
  }
  const sessionsText = (ui, nos) => nos.length === 1 ? ui.sessLabel(nos[0]) : ui.t("common.sessionsList", { list: nos.join(", ") });
  // How many events a day has — "12 of 66" while the filters hide some —, or how many go on in it ("" when neither).
  const totalOf = (m, day) => (m.calendar.index.get(day) || NOTHING).eventIds.length;
  const eventsText = (ui, n, total) => (n < total ? ui.t("chronicle.resultsSome", { count: n, total }) : ui.t("calendar.dayEvents", { count: n }));
  const countText = (ui, x, total) => total ? eventsText(ui, x.eventIds.length, total) : x.spanIds.length ? ui.t("calendar.underWay", { count: x.spanIds.length }) : "";

  // A day: first the deadlines that fall on it and the commitments settled on it; then its events by the session that told
  // them (the real night it was played, clearly a real date), the latest first as in the Chronicle, and inside each one by
  // scene (Cal.dayScenes: the place and who was there); then the events still under way from an earlier day and the
  // sessions set on it without an event. A day with many events (DENSE) opens as an index: its sessions folded, each with
  // its places, and one line per event instead of a card. A day without events says why: hidden by the filters, not
  // reached by the story yet, before its first record, or no record.
  function dayPanel(c, day, e) {
    const { ui, h, t, m, view } = c;
    const groups = Cal.dayScenes(m, e.eventIds), dense = e.eventIds.length > DENSE, folds = ui.local.folds || {};
    const oddDay = ev => ev.when.to > ev.when.from ? t("days.range", { a: ev.when.from, b: ev.when.to }) : ev.when.precision !== "exact" ? dayWord(ui, day, true) : "";
    const card = ev => ui.eventCard(ev, { key: ev.id, meta: ui.metaLine([ev.typeLabel, oddDay(ev)]) });
    const line = ev => { const r = ui.evRow(ev);
      return h("a", { key: ev.id, className: `${r.cls} cc-cal-ev`, href: r.href, "data-ev": ev.id, "aria-current": ui.curOf("event", ev.id) },
        h("span", { className: `${r.icoCls} sm` }, r.icon), h("span", { className: "cc-evrow-t" }, r.title), h("span", { className: "cc-cal-evk" }, ui.metaLine([ev.typeLabel, oddDay(ev)]))); };
    const placeName = s => (s.placeId ? m.placeById.get(s.placeId).name : "");
    const scene = s => h("div", { key: s.eventIds[0], className: "cc-cal-scene" },
      s.placeId || s.personIds.length ? h("h3", { className: "cc-cal-sceneh" }, s.placeId ? h("span", { className: "cc-cal-sceneico" }, ui.placeIcon(m.placeById.get(s.placeId))) : null,
        h("span", null, sentence([placeName(s), names(ui, s.personIds)]))) : null,
      h("div", { className: dense ? "cc-cal-evs" : "cc-evlist" }, s.eventIds.map(id2 => (dense ? line : card)(m.eventById.get(id2)))));
    const all = (m.calendar.index.get(day) || NOTHING).eventIds, hidden = all.length - e.eventIds.length, id = `cc-cal-d${day}`;
    const told = e.sessionNos.filter(no => !all.some(x => m.eventById.get(x).session === no));   // whatever the filters hide
    // The agenda's row, just above, already counts "12 of 66".
    const why = e.eventIds.length ? (hidden && view !== "agenda" ? t("calendar.filteredSome", { count: hidden }) : "") : hidden ? t("calendar.filteredOut", { count: hidden }) : { future: t("calendar.notReached"), before: t("calendar.beforeFirst"), blank: t("calendar.noRecord") }[Cal.dayKind(m, day)];
    const block = (key, ids) => ids.length ? h("div", { className: "cc-cal-dues" }, h("h3", { className: "cc-cal-h3" }, t(key)), commitmentRows(ui, ids)) : null;
    return h("section", { key: `day${day}`, className: "cc-cal-day", "aria-labelledby": id, "data-day": day },
      // The agenda's row is the heading the eye reads.
      h("h2", { className: view === "agenda" ? "cc-sr" : "cc-cal-dayh", id }, dotted(Cal.labelFor(m, day))),
      wroteNote(ui, day),
      why ? h("p", { className: "cc-muted" }, why) : null,
      block("calendar.dueH", e.dueIds), block("calendar.doneH", e.doneIds),
      groups.map(g => {
        const s = m.sessionByNo.get(g.no), key = `${day}:${g.no}`, open = folds[key] != null ? folds[key] : !dense || groups.length === 1;
        const total = all.filter(x => m.eventById.get(x).session === g.no).length, places = [...new Set(g.scenes.map(placeName).filter(Boolean))];
        return h("details", { key: `s${g.no}:${g.eventIds[0]}`, className: "cc-disc cc-cal-sess", open,
          // Kept for the visit, so Back from an event finds its session as the reader left it.
          onToggle: ev => { const now = ev.currentTarget.open; if (now !== open) ui.setLocal(l => ({ folds: { ...l.folds, [key]: now } })); } },
          h("summary", null, ui.icon("sessions"), h("span", { className: "cc-cal-sb" },
            h("span", { className: "cc-cal-sl" }, ui.sessLabel(g.no), s && s.title ? h("span", { className: "cc-cal-st" }, `\u00a0· ${s.title}`) : null), " ",
            h("span", { className: "n" }, ui.metaLine([s && s.playedOn ? ui.t("common.playedLower", { date: ui.fmtPlayed(s.playedOn) }) : "", eventsText(ui, g.eventIds.length, total)])),
            dense && places.length ? h("span", { className: "cc-cal-where" }, " ", sentence(places)) : null)),
          h("div", { className: "cc-disc-b" }, g.scenes.map(scene)));
      }),
      e.spanIds.length ? h("div", { className: "cc-cal-under" }, h("h3", { className: "cc-cal-h3" }, t("calendar.underWayH")),
        h("div", { className: "cc-evlist" }, e.spanIds.map(id2 => card(m.eventById.get(id2))))) : null,
      told.length ? h("p", { className: "cc-cal-told" }, told.map(no => t("calendar.sessionOnly", { session: ui.sessLabel(no) })).join(" ")) : null);
  }
  // What the logs wrote for the day, where its date is another one, and — folded, asked for — why.
  function wroteNote(ui, day) {
    const h = ui.h, wrote = wroteText(ui, day), why = wrote && Cal.recordedWhy(ui.model, day);
    if (!wrote) return null;
    return !why ? h("p", { className: "cc-cal-wrote" }, wrote) : h("details", { className: "cc-cal-wrote" },
      h("summary", null, wrote, " ", h("span", { className: "cc-cal-whyq" }, ui.t("calendar.whyQ"))), h("p", null, ui.t("calendar.whyA", why)));
  }

  // The month grid: the definition's month as rows of `weekLength` days from the 1st (no weekday names: the weekday
  // of the epoch is unknown). Roving tabindex; arrows ±1 / ±a week, Home/End the month's ends, PgUp/PgDn ±a month
  // (with Shift ±a year), Enter/Space select (the button's own click); nothing leads beyond the days the calendar can
  // key. Until the definition is confirmed its months are only a frame: heading and cells name campaign days, and one
  // note says which month the canon calendar would call it.
  // Gives its three parts: the month's own controls (for the view's bar), the grid, and what follows it.
  function monthView(c) {
    const { ui, h, t, m, def, idx, sel, cur, parsed, arg, filtered } = c, local = ui.local, sure = def.confirmed;
    const anchor = sel != null ? sel : cur != null ? cur : m.calendar.first;
    const fromLocal = local.month && local.monthFor === (arg || null) ? local.month : null;
    const ym = parsed && parsed.type === "month" && !fromLocal ? parsed : fromLocal || Cal.resolveDay(def, anchor);
    const g = Cal.monthGrid(def, ym.year, ym.month);
    if (!g) return null;
    const keyed = grid => grid.days.filter(d => d.key), days = keyed(g);
    const first = days[0].day, last = days[days.length - 1].day, inMonth = d => d != null && d >= first && d <= last;
    const titleOf = grid => (sure ? `${grid.name} ${grid.year}` : t("days.range", { a: keyed(grid)[0].day, b: keyed(grid).pop().day }));
    const focusDay = inMonth(local.focus) ? local.focus : inMonth(sel) ? sel : inMonth(cur) ? cur : first;
    // What comes into view: the whole month asked for by a link; a day chosen in the grid itself is already there.
    const chosenHere = inMonth(sel) && local.focus === sel;
    const show = (to, focus) => ui.setLocal({ month: { year: to.year, month: to.month }, monthFor: arg || null, focus: focus == null ? null : focus });
    const move = to => {
      if (!Cal.dateKey(to)) return;
      const target = Cal.resolveDay(def, to);
      focusNext = to;
      if (inMonth(to)) ui.setLocal({ focus: to }); else show(target, to);
    };
    // The same date in the month (or year) before/after, clamped to that month's length.
    const shiftMonth = (day, back, year) => {
      const tgt = year ? (back ? g.prevYear : g.nextYear) : back ? g.prev : g.next;
      if (!tgt) return;
      const there = keyed(Cal.monthGrid(def, tgt.year, tgt.month)), date = Cal.resolveDay(def, day).date;
      move((there.filter(d => d.date <= date).pop() || there[0]).day);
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
      const x = idx.get(d.day) || NOTHING, n = x.eventIds.length, marks = dayMarks(ui, x), kind = Cal.dayKind(m, d.day), total = totalOf(m, d.day);
      const isSel = d.day === sel, isCur = d.day === cur;
      const aria = [sure ? `${d.date} ${g.name} ${g.year}` : "", ui.t("common.day", { n: d.day }),
        countText(ui, x, total) || (kind === "future" ? t("calendar.future") : kind === "recorded" ? t("calendar.dayEvents", { count: 0 }) : t("calendar.blank")),
        ...marks.map(k => k.text), isCur ? t("calendar.isToday") : ""].filter(Boolean).join(", ");
      return h("div", { key: d.day, role: "gridcell", "aria-selected": isSel ? "true" : "false", className: "cc-cal-gc" },
        h("button", { type: "button", ref: cellRef(d.day), tabIndex: d.day === focusDay ? 0 : -1, "data-day": d.day, "aria-label": aria, disabled: !d.key, "data-reveal": (isSel && chosenHere) || undefined,
          "aria-current": isCur ? "date" : undefined,
          className: "cc-cal-cell" + (n ? " is-has" : "") + (isSel ? " is-sel" : "") + (isCur ? " is-cur" : "") + (x.sessionNos.length ? " is-told" : "") + (x.spanIds.length ? " is-span" : "") + (kind === "future" ? " is-future" : ""),
          onClick: () => { ui.setLocal({ view: "month", focus: d.day, month: null }); goDay(ui, d.day); }, onKeyDown: onKey(d.day),
          onFocus: () => { if (local.focus !== d.day && inMonth(d.day)) ui.setLocal({ focus: d.day }); } },
          h("span", { className: "cc-cal-date", "aria-hidden": "true" }, sure ? d.date : d.day),
          total ? h("span", { className: "cc-cal-cn" + (n ? "" : " is-zero"), "aria-hidden": "true" }, n) : null,
          marks.length ? h("span", { className: "cc-cal-marks", "aria-hidden": "true" }, marks.map(k => h("span", { key: k.cls, className: k.cls }, k.icon))) : null,
          h("span", { className: "cc-cal-bars", "aria-hidden": "true" })));
    };
    const rows = [];
    for (let i = 0; i < g.days.length; i += g.weekLength) rows.push(h("div", { key: i, role: "row", className: "cc-cal-week" }, g.days.slice(i, i + g.weekLength).map(cell)));
    const nav = (key, to, label, glyph) => h("button", { key, type: "button", className: "cc-iconbtn sm", title: label, "aria-label": label, disabled: !to,
      onClick: () => show(to, null) }, glyph);
    const hid = `cc-cal-m${g.key}`;
    // An empty month points at the nearest month with something recorded.
    const near = has ? null : (() => {
      const all = [...idx.keys()]; if (!all.length) return null;
      const mid = first + Math.floor(days.length / 2), best = Cal.resolveDay(def, all.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a)));
      return Cal.monthGrid(def, best.year, best.month);
    })();
    return {
      nav: h("div", { className: "cc-cal-mhead" },
        nav("py", g.prevYear, t("calendar.prevYear"), "«"), nav("pm", g.prev, t("calendar.prevMonth"), ui.icon("back")),
        h("h2", { className: "cc-cal-mh", id: hid, "aria-live": "polite" }, titleOf(g)),
        nav("nm", g.next, t("calendar.nextMonth"), ui.icon("next")), nav("ny", g.nextYear, t("calendar.nextYear"), "»")),
      grid: h("div", { className: "cc-cal-month", "data-reveal": (parsed && !chosenHere) || undefined },
        sure ? null : h("p", { className: "cc-cal-note is-provisional", role: "note" }, ui.icon("warn"), h("span", null, t("calendar.provisional", { month: `${g.name} ${g.year}` }))),
        h("div", { role: "grid", className: "cc-cal-grid", "aria-labelledby": hid, "aria-describedby": `${hid}-k` }, rows)),
      rest: h("div", { className: "cc-cal-month" }, h("p", { className: "cc-cal-note cc-cal-legend" }, sentence([t(filtered ? "calendar.legendFiltered" : "calendar.legend"), t("calendar.legendFuture")])),
      h("p", { id: `${hid}-k`, className: "cc-cal-keys" }, dotted(t("calendar.gridKeys"))),
      near ? h("div", { className: "cc-empty" }, t("calendar.emptyMonth", { month: titleOf(g) }), " ",
        h("button", { type: "button", className: "cc-linkbtn", onClick: () => show(near, null) }, t("calendar.goMonth", { month: titleOf(near) }))) : null,
      inMonth(sel) ? dayPanel(c, sel, idx.get(sel) || NOTHING) : h("p", { className: "cc-muted cc-cal-pick" }, t("calendar.pickDay"))) };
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
    const dayOf = (e, day) => (day != null ? day : e ? e.when.from : null), said = new Set();
    // What the logs wrote for a day, the first time the page gives its date.
    const wrote = day => { const w = day == null || said.has(day) ? "" : wroteText(ui, day); said.add(day); return sub(w); };
    // Who must keep it and who imposes it are named in the facts; the chips are everybody else involved.
    const person = pid => m.personById.get(pid), named = [...c.responsibleIds, c.setBy.personId].filter(Boolean);
    const names = ids => ids.flatMap((pid, i) => [i ? ", " : null, h("a", { key: pid, className: "cc-a", href: ui.href("character", pid) }, person(pid).name)]);
    const people = c.personIds.filter(pid => !named.includes(pid)).map(person);
    const anchor = st.due.day != null ? st.due.day : set && set.when.from;
    const el = h("article", { className: "cc-commit" },
      h("div", { className: "cc-kick" }, ui.icon("calendar"), h("span", { className: "cc-kick-k" }, t("kinds.commitment")), h("span", { className: "cc-dot cc-kick-k" }),
        h("span", null, dueLine(ui, st))),
      h("h1", { className: "cc-doc-h", tabIndex: -1, ref: ui.headRef }, c.title),
      h("div", { className: "cc-cal-status" }, ui.badge(st.tone, st.label), st.computed ? h("span", { className: "cc-cal-sub" }, st.leftText) : null),
      anchor != null ? h("div", { className: "cc-actrow" }, ui.action(calHref(ui, anchor), "calendar", t("calendar.viewOnCalendar"))) : null,
      c.summary ? h("p", { className: "cc-lead" }, c.summary) : null,
      h("dl", { className: "cc-facts" },
        c.responsibleIds.length ? fact("resp", t("calendar.responsible", { count: c.responsibleIds.length }), ...names(c.responsibleIds))
          : whose(ui, [], st.display) ? fact("resp", t("calendar.responsible", { count: 1 }), whose(ui, [], st.display)) : null,
        c.setBy.personId ? fact("by", t("calendar.imposedBy"), ...names([c.setBy.personId])) : null,
        fact("dl", t("calendar.deadline"), Cal.dueWhen(m, st.due) || t("calendar.dueUnknown"), ...(st.due.day != null && st.due.from === st.due.to ? [sub(Cal.labelFor(m, st.due.day, "date")), wrote(st.due.day)] : []),
          st.due.precision === "approximate" ? sub(t("calendar.approx")) : null, c.deadline.text ? sub(t("calendar.inSource", { text: c.deadline.text })) : null),
        st.remaining ? fact("left", t("calendar.left"), st.leftText, sub(t("calendar.asOf", { n: st.current }))) : null,
        set || c.setBy.day != null ? fact("set", t("calendar.setBy"), evLink(set, c.setBy.day), sub(Cal.labelFor(m, dayOf(set, c.setBy.day))), wrote(dayOf(set, c.setBy.day))) : null,
        done || c.resolution.day != null || c.resolution.note ? fact("done", t("calendar.settled"), evLink(done, c.resolution.day) || c.resolution.note,
          sub(Cal.labelFor(m, dayOf(done, c.resolution.day))), wrote(dayOf(done, c.resolution.day)), (done || c.resolution.day != null) && c.resolution.note ? sub(c.resolution.note) : null) : null),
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
      // A session's time in the story: "Days 32–35 · 4 days" and its dates, from its log (or its events).
      session: (ui, s) => {
        const sp = Cal.sessionSpan(ui.model, s.no), h = ui.h;
        if (sp.from == null) return null;
        const dates = [...new Set([sp.from, sp.to].map(d => Cal.labelFor(ui.model, d, "date")).filter(Boolean))].join(" – "), wrote = wroteText(ui, sp.from, sp.to);
        const range = sp.from === sp.to ? ui.t("common.day", { n: sp.from }) : ui.t("days.range", { a: sp.from, b: sp.to });
        return h("section", { className: "cc-cal-block" }, h("h2", { className: "cc-h2" }, ui.icon("calendar"), ui.t("calendar.span")),
          h("p", { className: "cc-cal-span" }, ui.metaLine([(sp.precision === "exact" ? "" : "≈ ") + range, ui.t("calendar.spanDays", { count: sp.to - sp.from + 1 })])),
          dates ? h("p", { className: "cc-cal-wrote" }, dates) : null, wrote ? h("p", { className: "cc-cal-wrote" }, wrote) : null,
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
