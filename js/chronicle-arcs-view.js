// ── Chronicle arcs — view
// Browser only: registers the arcs' section (#/arcs), their entry (#/<section>/arc/<id>), the blocks they add to the
// character, event, quest, place and session pages, and their rows in the universal search, Saved and history
// (docs/plans/SHARED_ARCHITECTURE.md §7 / §12). Everything is drawn through the ui facade (ui.h, ui.t, ui.* helpers);
// the data comes from the model (ChronicleArcs built it). The entry and the blocks are pure functions of the model and
// the entity (the reading pane is memoized); only the section reads this visit's filters (ui.local).
(function (root) {
  const Views = root.ChronicleViews, A = root.ChronicleArcs;
  if (!Views || !A) return;

  // The section's filters, this visit only (never stored): status, kind of arc and character, "" = any.
  const NO_FILTERS = { status: "", scope: "", person: "" };
  const MORE_PEOPLE = 9;                                    // figures of participants shown before "Show N more"
  const MORE_ARCS = 3;                                      // the same for the arcs listed on another entry's page
  const LINE_WHY = 90;                                      // how much of the sentence a search found is told on a compact line
  const FOLD_OVER = 6;                                      // an arc with more moments than this folds each session but the latest
  // The icon of its state, of what a moment does to it (a plain step has none: a dot on the line) and of its kind of event.
  const STATUS_ICON = { active: "active", suspended: "interrupted", resolved: "done", abandoned: "unknown" };
  const ROLE_ICON = { revelation: "revelation", conflict: "conflict", decision: "decision", turning: "turning" };
  const OVER = ["resolved", "abandoned"];     // what is over goes after what is open, under a heading of its own
  const KIND_ICON = { downtime: "rest", other: "event" };
  const kindIcon = ev => KIND_ICON[ev.type] || ev.type;

  const arcsOf = m => (m && Array.isArray(m.arcs) ? m.arcs : []);
  // The sessions an arc really passes through, never "1–16" for five of them: three or more in a row read as a range.
  function sessionsText(ui, nos) {
    if (nos.length < 2) return nos.length ? ui.sessLabel(nos[0]) : "";
    const runs = [];
    nos.forEach(n => { const r = runs[runs.length - 1]; if (r && n === r[1] + 1) r[1] = n; else runs.push([n, n]); });
    return ui.t("common.sessionsList", { list: runs.flatMap(([a, b]) => (b - a > 1 ? [`${a}–${b}`] : a === b ? [a] : [a, b])).join(", ") });
  }
  const langOf = (arc, field) => (arc.enOnly.includes(field) ? "en" : undefined);
  const badge = (ui, arc, id) => ui.h("span", { className: `cc-badge tone-${arc.statusTone}`, id }, ui.icon(STATUS_ICON[arc.status]), arc.statusLabel);
  // ── An arc's facts, one icon each: the same ones in the list, on its page and on the others'.
  // Its state: an icon and its word, in the quiet ink. Only what is over takes a colour: six arcs under way are no news.
  const stateFact = (ui, arc, label) => ui.fact(STATUS_ICON[arc.status], arc.statusLabel, { key: "state", cls: "cc-arc-state", tone: arc.status === "resolved" ? "good" : undefined, label });
  // A count and its word ("9 momentos"); where there is no room the word goes (css: .cc-arc-w), and it is still read and named.
  const counted = (ui, icon, key, count) => { const text = ui.t(`arcs.${key}`, { count }), at = text.indexOf(" ");
    return ui.fact(icon, at < 0 ? text : [text.slice(0, at), ui.h("span", { key: "w", className: "cc-arc-w" }, text.slice(at))], { key, cls: `cc-arc-${key}`, label: text }); };
  const openOf = arc => arc.open.length + arc.eventOpen.length;
  const beatsFact = (ui, arc, n) => counted(ui, "event", "beats", n == null ? arc.beats.length : n);
  const openFact = (ui, arc) => (openOf(arc) ? counted(ui, "open", "openCount", openOf(arc)) : null);
  const sessionsFact = (ui, arc) => (arc.sessionNos.length ? ui.fact("session", sessionsText(ui, arc.sessionNos), { key: "sessions" }) : null);
  // On another page's rows, what kind of arc it is goes with its state: written when nobody leads it (as in the list), and
  // otherwise in the state's whole wording (its title, and what a screen reader hears).
  const stateFacts = (ui, arc) => (arc.protagonistIds.length || !arc.scopeLabel
    ? [stateFact(ui, arc, ui.metaLine([arc.statusLabel, arc.scopeLabel]))]
    : [stateFact(ui, arc), ui.h("span", { key: "scope" }, arc.scopeLabel)]);
  const roleFact = (ui, arc, personId) => ui.fact("character", ui.t(`arcs.${A.roleOf(arc, personId)}`), { key: "role", cls: "cc-arc-as" });
  // An arc as a row on another page: its title over its facts.
  const arcRow = (ui, arc, sub) => ui.relRow({ key: arc.id, href: ui.href("arc", arc.id), title: arc.title, sub, emblem: "arc" });
  // Whose it is, as figures: who leads it, else the emblem of an arc.
  const leads = (ui, arc) => { const ps = arc.protagonistIds.map(id => ui.model.personById.get(id));
    return !ps.length ? ui.h("span", { className: "cc-sig", "aria-hidden": "true" }, ui.emblem("arc")) : ps.length === 1 ? ui.figure(ps[0]) : ui.h("span", { className: "cc-figs" }, ps.map(p => ui.figure(p))); };
  const heading = (ui, text, n, icon) => ui.h("h2", { className: "cc-h2" }, icon ? ui.icon(icon) : null, text, n != null ? " " : null, n != null ? ui.h("span", { className: "n" }, String(n)) : null);
  const PART_ICONS = { open: "open", resolution: "done", timeline: "turning", people: "character", quests: "quest", places: "place" };
  const part = (ui, cls, title, n, ...body) => ui.h("div", { className: `cc-arc-sec ${cls}` }, heading(ui, title, n, PART_ICONS[/is-(\w+)/.exec(cls)[1]] || "arc"), ...body);

  // Why an arc appeared in the section's search: a quiet label naming where the words were, and the words in their
  // sentence, marked. Found in its title, or in the summary a card shows (`card`), those lines are marked instead.
  function why(ui, hit, words, card) {
    if (!hit || (card && hit.field === "summary")) return null;
    return ui.why(hit, words, null, field => (field === "session" ? null : ui.t(`arcs.field.${field}`)), card ? undefined : LINE_WHY);   // a session is named by the page itself
  }

  // ── The section: #/arcs ────────────────────────────────────────────────────
  function renderSection(ui) {
    const { h, t, model: m } = ui, loc = { ...NO_FILTERS, sort: "updated", ...ui.local };
    const all = A.listArcs(m, {});
    const head = ui.sectionHead(t("arcs.title"), all.length ? t("arcs.sub", { active: A.activeArcs(m).length, count: all.length }) : null, all.length ? ui.density() : null);
    if (!all.length) return h("div", { className: "cc-page is-desk cc-arcs" }, head, h("div", { className: "cc-empty cc-panel" }, t("arcs.empty")));

    // The section's own search (the shared field behaviour) and the filters apply together: status AND kind AND
    // character AND the words; the order applies to what is left.
    const find = ui.findVm("arcs"), query = find.query || "", r = A.findArcs(m, query), words = r.number == null ? query : "";
    const visible = l => A.listArcs(m, { status: l.status, scope: l.scope, personId: l.person, sort: l.sort }).filter(a => !r.searching || r.hits.has(a.id));
    const shown = visible(loc), active = Object.keys(NO_FILTERS).filter(k => loc[k]).length;
    // A filter's new count is said at once (the words' count waits for typing to pause: ui.findMsg).
    const set = patch => { const n = visible({ ...loc, ...patch }).length; ui.setLocal(patch, () => ui.say(t("arcs.shown", { count: n }))); };
    // The button goes with the filters it clears: the focus moves to the one that opens them.
    const clear = e => { e.currentTarget.closest(".cc-arcs").querySelector("[aria-controls=cc-arcs-filters]").focus(); set(NO_FILTERS); };
    const status = r.searching || active ? t("arcs.found", { shown: shown.length, count: all.length }) : "";
    ui.findMsg("arcs", !r.searching ? "" : shown.length ? status : t("arcs.none"));

    // The filters, in the Battle Log's panel. Every status and every kind is listed with how many arcs have it; one
    // that no arc has cannot be chosen, so the panel says what exists and never leads to an empty list by itself.
    const open = !!loc.filtersOpen;
    const select = (key, any, list) => h("label", { key, className: "cc-field" }, h("span", { className: "cc-flabel" }, t(`arcs.filter.${key}`)),
      h("span", { className: "cc-selwrap" }, h("select", { className: "cc-select", name: `arcs-${key}`, value: loc[key], onChange: e => set({ [key]: e.target.value }) },
        h("option", { value: "" }, any), ...list)));
    const options = (vocab, ns, prop) => Object.keys(vocab).map(k => { const n = all.filter(a => a[prop] === k).length;
      return h("option", { key: k, value: k, disabled: !n }, `${t(`arcs.${ns}.${k}`)} (${n})`); });
    const people = [...new Set(all.flatMap(a => [...a.protagonistIds, ...a.participantIds]))].map(id => m.personById.get(id))
      .sort((a, b) => (a.kind === "pc" ? 0 : 1) - (b.kind === "pc" ? 0 : 1) || ui.cmp(a.name, b.name));
    const link = (label, onClick) => h("button", { className: "cc-linkbtn", type: "button", onClick }, label);
    const order = (key, label) => h("button", { key, type: "button", className: loc.sort === key ? "is-on" : "", "aria-pressed": loc.sort === key ? "true" : "false",
      onClick: () => { if (loc.sort !== key) set({ sort: key }); } }, label);
    const sort = h("div", { className: "cc-seg cc-lt cc-arcs-sort", role: "group", "aria-label": t("arcs.sortAria") }, order("updated", t("arcs.sortUpdated")), order("start", t("arcs.sortStart")));
    // The panel under the bar; as a sheet where there is no room for it there (phones, low windows).
    const panel = () => {
      const close = () => ui.setLocal({ filtersOpen: false });
      const fields = h("div", { key: "fields", className: "cc-fgrid" },
        select("status", t("arcs.all"), options(A.ARC_STATUS, "status", "status")),
        select("scope", t("arcs.all"), options(A.ARC_SCOPES, "scope", "scope")),
        select("person", t("arcs.anyone"), people.map(p => h("option", { key: p.id, value: p.id }, p.name))));
      if (ui.sheets) return ui.sheet({ id: "cc-arcs-filters", cls: "cc-filters cc-arcs-filters", title: t("chronicle.filters"), close, foot: [
        h("button", { key: "clear", type: "button", className: "cc-btn ghost", onClick: () => set(NO_FILTERS) }, t("chronicle.clearFilters")),
        h("button", { key: "show", type: "button", className: "cc-btn", onClick: close }, t("arcs.show", { count: shown.length }))] }, fields);
      ui.layer({ id: "filters", close });
      return h("div", { className: "cc-filters cc-arcs-filters", id: "cc-arcs-filters" }, fields,
        active ? h("div", { className: "cc-factions" }, link(t("chronicle.clearFilters"), clear)) : null);
    };
    const toolbar = h("div", { className: "cc-toolbar" },
      h("div", { className: "cc-searchrow" },
        h("div", { className: "cc-search" },
          h("span", { className: "cc-search-ico" }, ui.icon("search")),
          h("input", { className: "cc-input", ref: find.inputRef, type: "search", value: query, onChange: find.onQuery, onKeyDown: find.onKey,
            placeholder: t(ui.isMobile || ui.route.kind ? "arcs.findShort" : ui.isWide ? "arcs.findPlaceholder" : "find.short"), "aria-label": t("arcs.findAria"),
            "aria-describedby": status ? "cc-arcs-status" : undefined, enterKeyHint: "search", autoComplete: "off", spellCheck: false }),
          query ? h("button", { className: "cc-search-x", type: "button", onClick: find.onClear, "aria-label": t("find.clear"), title: t("find.clear") }, "✕") : null),
        ui.isMobile ? null : sort,
        h("button", { type: "button", className: "cc-btn ghost" + (open || active ? " is-on" : ""), onClick: () => ui.setLocal({ filtersOpen: !open }),
          "aria-expanded": open ? "true" : "false", "aria-controls": "cc-arcs-filters", "aria-label": active ? t("chronicle.filtersActive", { count: active }) : t("chronicle.filters"), title: t("chronicle.filters") },
          ui.icon("filter"), h("span", { className: "cc-hide-xs" }, t("chronicle.filters")), active ? h("span", { className: "cc-count" }, String(active)) : null)),
      open ? panel() : null);
    const results = status ? h("div", { className: "cc-results" }, h("span", { className: "cc-results-t", id: "cc-arcs-status" }, status)) : null;

    // One line per arc (compact): whose it is, its title, where it stands in four facts; the kind of arc when it is nobody's.
    const line = arc => {
      const ids = ui.cardIds("arc", arc.id), names = arc.protagonistIds.map(id => m.personById.get(id).name).join(", ");
      return ui.line({ key: arc.id, cls: "cc-tile cc-arccard", href: ui.href("arc", arc.id), ids, icoCls: "cc-arc-lead", icon: leads(ui, arc), kind: arc.statusLabel, title: words ? ui.hl(arc.title, words) : arc.title,
        open: ui.isOpen("arc", arc.id), current: ui.curOf("arc", arc.id), why: why(ui, r.hits.get(arc.id), words), end: [
          // The state is read with the title (`kind`), not twice.
          h("span", { key: "f", className: "cc-arc-line" }, ui.facts([h("span", { key: "s", "aria-hidden": "true" }, stateFact(ui, arc)), beatsFact(ui, arc), openFact(ui, arc),
            arc.lastUpdate ? ui.factOf("updated", { n: arc.lastUpdate.session }) : null, loc.person ? roleFact(ui, arc, loc.person) : null])),
          h("span", { key: "who", className: "cc-arc-whose" }, names || arc.scopeLabel || null)] });
    };
    // The same as a chapter of its own (detailed): what it is about in a clause. Named like the page's own cards, by its title and
    // its state; the rest describes it.
    const card = arc => {
      const names = arc.protagonistIds.map(id => m.personById.get(id).name).join(", "), c = ui.M.firstClause(arc.summary || "");
      const reason = why(ui, r.hits.get(arc.id), words, true), ids = ui.cardIds("arc", arc.id), who = `${ids.did}-who`, sums = `${ids.did}-foot`;
      return h("a", { key: arc.id, href: ui.href("arc", arc.id), "aria-current": ui.curOf("arc", arc.id), "aria-labelledby": ids.lid, "aria-describedby": [who, ids.did, sums].join(" "),
        className: "cc-tile cc-arccard is-full" + (OVER.includes(arc.status) ? " is-over" : "") + (ui.isOpen("arc", arc.id) ? " is-sel" : "") },
        h("span", { className: "cc-arc-water", "aria-hidden": "true" }, ui.emblem("arc")),
        h("span", { className: "cc-arc-lead" }, leads(ui, arc)),
        h("span", { className: "cc-arccard-b" },
          names || arc.scopeLabel ? h("span", { className: "cc-arc-who", id: who }, ui.metaLine([names, arc.scopeLabel])) : null,
          h("span", { className: "cc-ctitle", id: ids.tid }, words ? ui.hl(arc.title, words) : arc.title),
          h("span", { className: "cc-ctext", id: ids.did, lang: reason ? undefined : langOf(arc, "summary") }, reason || (words ? ui.hl(arc.summary, words) : c.cut ? `${c.text.replace(/[.\s]+$/, "")}…` : c.text)),
          h("span", { className: "cc-arc-foot" }, badge(ui, arc, ids.kid),
            h("span", { className: "cc-cmeta", id: sums }, ui.facts([sessionsFact(ui, arc), beatsFact(ui, arc), openFact(ui, arc), loc.person ? roleFact(ui, arc, loc.person) : null])))));
    };
    // What is open, then what is over, when there is something of each; the order chosen holds in both.
    const draw = ui.view === "detailed" ? card : line, over = shown.filter(a => OVER.includes(a.status)), going = shown.filter(a => !OVER.includes(a.status));
    const listOf = (arcs, id) => h("div", { className: "cc-arc-list" + (ui.view === "detailed" ? " is-full" : ""), role: id ? "group" : undefined, "aria-labelledby": id }, arcs.map(draw));
    const group = (key, arcs) => h("section", { key, className: "cc-arc-group" }, h("h2", { className: "cc-plot-k", id: `cc-arcs-${key}` }, t(`arcs.group.${key}`), " ", h("span", { className: "n" }, arcs.length)), listOf(arcs, `cc-arcs-${key}`));

    const none = shown.length ? null : h("div", { className: "cc-empty cc-panel" },
      h("p", { style: { margin: "0 0 4px" } }, t(r.searching ? "arcs.none" : "arcs.noneFiltered")),
      r.searching ? link(t("find.clear"), find.onClear) : null, " ",
      active ? link(t("chronicle.clearFilters"), clear) : null, " ",
      r.searching ? link(t("find.searchAll"), () => ui.openSearch(query.trim())) : null);

    return h("div", { className: "cc-page is-desk cc-arcs" }, head, toolbar, ui.isMobile ? sort : null, results,
      ...(going.length && over.length ? [group("open", going), group("over", over)] : shown.length ? [listOf(shown)] : []), none);
  }

  // ── An arc's page: #/<section>/arc/<id> ────────────────────────────────────
  // Where it stands; what stays open; how it unfolded (the shared event timeline); who else, which quests, where; first
  // and latest appearance; its place among the other arcs.
  // A span of days as the campaign calendar writes it (ChronicleCalendar.labelFor); "" when it cannot say. Dates are never
  // computed here.
  function dateText(ui, span) {
    const Cal = A.calendar();
    if (!span || span.from == null || span.precision === "unknown" || !Cal || typeof Cal.labelFor !== "function") return "";
    const a = Cal.labelFor(ui.model, span.from), b = span.to != null && span.to !== span.from ? Cal.labelFor(ui.model, span.to) : "";
    return (span.precision === "approximate" ? "≈ " : "") + (b ? `${a} – ${b}` : a);
  }
  const whenText = (ui, ev) => dateText(ui, ev.when) || ui.dayText(ev);
  // The in-world span, linked to its day in the campaign calendar when it is loaded; else the events' own campaign days.
  function spanFact(ui, arc, span) {
    const t = ui.t, Cal = A.calendar(), said = dateText(ui, span), key = said && typeof Cal.dateKey === "function" ? Cal.dateKey(span.from) : null, d = arc.days;
    const text = said || (!d.length ? "" : d.length === 1 ? t("days.one", { n: d[0] }) : t("days.range", { a: d[0], b: d[d.length - 1] }));
    return text ? ui.fact("calendar", text, { key: "span", cls: "cc-arc-span", label: `${t("arcs.span")}: ${text}`, href: key ? ui.viewHref("chronicle", "calendar", key) : undefined }) : null;
  }

  // ── How it unfolded: its moments in the story's order, by session. The mark on the line is what the moment did to the arc
  // (its role; a plain step is a dot), beside the day its kind of event; then its title and the arc's note.
  const roleText = (ui, b) => ui.t(`arcs.role.${b.role}`);
  function beat(ui, b, i) {
    const h = ui.h, ev = ui.model.eventById.get(b.eventId), role = ROLE_ICON[b.role], day = ui.dayText(ev), unsure = b.certainty === "suspected";
    return h("li", { key: `${ev.id}:${i}`, className: `cc-beat ${ui.evFamily(ev)}` + (unsure ? " is-suspected" : ""), "data-role": b.role },
      role ? h("span", { className: "cc-beat-m cc-arc-mark", "aria-hidden": "true" }, ui.emblem(b.role)) : null,
      h("a", { className: "cc-beat-a" + (ui.isOpen("event", ev.id) ? " is-sel" : ""), href: ui.href("event", ev.id), "aria-current": ui.curOf("event", ev.id) },
        h("span", { className: "cc-beat-k" }, ui.facts([h("span", { key: "r", className: "cc-arc-role" }, roleText(ui, b)),
          ui.fact(kindIcon(ev), day, { key: "k", label: ui.metaLine([ev.typeLabel, day]) }), unsure ? h("span", { key: "u" }, ui.t("arcs.unsure")) : null])),
        h("span", { className: "cc-beat-t" }, ui.title(ev)),
        h("span", { className: "cc-beat-n" }, b.note || ev.summary),
        // What the event records that it changed: the consequence, beside its cause.
        (ev.consequences || []).map((x, j) => h("span", { key: j, className: "cc-beat-n cc-arc-then" }, ui.icon("next"), h("span", null, h("b", null, `${ui.t("arcs.changed")}: `), x)))));
  }
  function timeline(ui, arc) {
    const h = ui.h, t = ui.t, m = ui.model, groups = [];
    arc.beats.forEach(b => { const no = m.eventById.get(b.eventId).session, g = groups[groups.length - 1]; if (g && g.no === no) g.list.push(b); else groups.push({ no, list: [b] }); });
    const beats = g => h("ol", { className: "cc-beats-l" }, g.list.map((b, i) => beat(ui, b, i)));
    const session = (g, label) => h("a", { className: "cc-beats-h", href: ui.href("session", g.no) }, label);
    if (arc.beats.length <= FOLD_OVER || groups.length < 2)
      return h("ol", { className: "cc-beats" }, groups.map((g, i) => h("li", { key: `${g.no}:${i}`, className: "cc-beats-s" }, session(g, ui.sessLabel(g.no)), beats(g))));
    // Many moments: each session folds, all but the latest, and says what weighed in it, so that the story reads with every fold closed.
    const titleOf = no => { const s = m.sessionByNo && m.sessionByNo.get(no); return ui.metaLine([ui.sessLabel(no), s && s.title]); };
    return groups.map((g, i) => h("details", { key: `${arc.id}:${g.no}:${i}`, className: "cc-disc cc-arc-fold", open: i === groups.length - 1 || undefined },
      h("summary", null, h("span", { className: "cc-arc-fold-h" },
        h("span", null, ui.sessLabel(g.no), " ", h("span", { className: "n" }, t("arcs.beats", { count: g.list.length }))),
        g.list.filter(b => ROLE_ICON[b.role]).map((b, j) => h("span", { key: j, className: "cc-arc-key", "data-role": b.role }, ui.emblem(b.role),
          h("span", null, h("span", { className: "cc-arc-role" }, `${roleText(ui, b)}: `), ui.title(m.eventById.get(b.eventId))))))),
      h("div", { className: "cc-disc-b" }, beats(g), session(g, [ui.icon("session"), h("span", { key: "t" }, titleOf(g.no))]))));
  }

  function renderDetail(ui, id) {
    const { h, t, model: m } = ui, arc = m.arcById && m.arcById.get(String(id));
    if (!arc) return null;
    const ev = x => m.eventById.get(x), person = x => m.personById.get(x);

    // Who leads it, large (else the emblem of an arc), over its book; its kind and its name; under it, who they are.
    const prots = arc.protagonistIds.map(person);
    const head = ui.entryHead({ cls: "cc-arc-head", water: "arc", title: arc.title, emblem: prots.length ? null : "arc", figure: prots.length ? h("span", { className: "cc-figs" + (prots.length > 1 ? " is-many" : "") }, prots.map(p => ui.figure(p))) : null,
      kick: [h("span", { key: "k", className: "cc-kick-k" }, t("kinds.arc")), arc.scopeLabel ? [h("span", { key: "d", className: "cc-dot cc-kick-k" }), h("span", { key: "s" }, arc.scopeLabel)] : null] },
      prots.length ? h("p", { className: "cc-byline cc-arc-prots" }, `${t(prots.length > 1 ? "arcs.protagonists" : "arcs.protagonist")}: `, prots.flatMap((p, i) => [i ? ", " : null, h("a", { key: p.id, className: "cc-a", href: ui.href("character", p.id) }, p.name)])) : null);
    // Where it stands at a glance: its state, the sessions it passes through (the first and the last among them), its moments,
    // what is open and when it happens in the world.
    const d = A.dates(m, arc), strip = h("p", { className: "cc-arc-strip" }, ui.facts([stateFact(ui, arc), sessionsFact(ui, arc), beatsFact(ui, arc), openFact(ui, arc), spanFact(ui, arc, d.span)]));
    // What happened last, one tap away: the arc's latest moment (its event, not the whole session), named by its title.
    const last = arc.lastUpdate && ev(arc.lastUpdate.eventId);
    const byline = last ? h("p", { className: "cc-byline" }, h("a", { className: "cc-a cc-arc-last", href: ui.href("event", last.id) }, t("arcs.lastMoment", { n: last.session, title: ui.title(last) }))) : null;
    const more = (field, cls) => ui.more(arc[field], { key: `${arc.id}:${field}`, cls, lang: langOf(arc, field) });     // a long text, short, with the way to the whole of it
    const lead = arc.summary ? more("summary", "cc-lead") : null;
    const english = arc.enOnly.length ? h("p", { className: "cc-lore-note" }, t("arcs.inEnglish")) : null;

    // Where it stands: the arc's own words, else the latest moment recorded (a link), said as such — never inferred.
    const situation = arc.situation ? part(ui, "is-situation cc-well", t("arcs.situation"), null, more("situation", "cc-prose"))
      : last ? part(ui, "is-situation cc-well", t("arcs.situation"), null, h("div", { className: "cc-where" },
        h("div", { className: "cc-where-k" }, t("arcs.lastRecorded")),
        h("p", { className: "cc-where-t" }, h("a", { className: "cc-a", href: ui.href("event", last.id) }, ui.title(last)), ` · ${ui.sessLabel(last.session)}`)),
        h("p", { className: "cc-muted cc-arc-fine" }, t("arcs.noSituation"))) : null;

    const evLinks = ids => (ids.length ? h("span", { className: "cc-arc-refs" }, ids.map(x => h("a", { key: x, className: "cc-a", href: ui.href("event", x) }, ui.title(ev(x))))) : null);
    const open = openOf(arc) ? part(ui, "is-open", t("arcs.open"), openOf(arc),
      arc.open.length ? h("ul", { className: "cc-arc-open", role: "list" }, arc.open.map(o => h("li", { key: o.index, className: "cc-arc-q" },
        ui.icon("open"), h("span", { className: "cc-arc-open-b" }, h("span", null, o.text), o.certainty === "suspected" ? ui.badge("other", t("arcs.hypothesis")) : null, evLinks(o.eventIds))))) : null,
      arc.eventOpen.length ? h("h3", { className: "cc-plot-k" }, t("arcs.fromEvents")) : null,
      arc.eventOpen.length ? h("ul", { className: "cc-arc-open", role: "list" }, arc.eventOpen.map((u, i) => h("li", { key: i, className: "cc-arc-q" },
        ui.icon("open"), h("span", { className: "cc-arc-open-b" }, h("span", null, u.text), evLinks([u.eventId]))))) : null) : null;

    const resolution = arc.status === "resolved" && arc.resolution
      ? part(ui, "is-resolution", t("arcs.resolution"), null, h("p", { className: "cc-prose", lang: langOf(arc, "resolution") }, arc.resolution)) : null;
    const unfolded = arc.beats.length ? part(ui, "is-timeline", t("arcs.evolution"), arc.beats.length, h("div", { className: "cc-arc-tl" }, timeline(ui, arc))) : null;

    // Whoever its moments name, and in how many.
    const chips = arc.participantIds.map(pid => ui.token(person(pid), { sub: h("span", { title: t("arcs.inBeats", { count: arc.beatCounts[pid] }) }, h("span", { "aria-hidden": "true" }, `×${arc.beatCounts[pid]}`), h("span", { className: "cc-sr" }, `(${t("arcs.inBeats", { count: arc.beatCounts[pid] })})`)) }));
    const involved = chips.length ? part(ui, "is-people", t("arcs.alsoInvolved"), chips.length,
      h("div", { className: "cc-toks" }, chips.slice(0, MORE_PEOPLE)),
      chips.length > MORE_PEOPLE ? h("details", { key: arc.id, className: "cc-disc cc-arc-more" },
        h("summary", null, t("arcs.more", { count: chips.length - MORE_PEOPLE })),
        h("div", { className: "cc-disc-b" }, h("div", { className: "cc-toks" }, chips.slice(MORE_PEOPLE)))) : null) : null;
    const quests = arc.questIds.length ? part(ui, "is-quests", t("arcs.quests"), null,
      h("div", { className: "cc-rows" }, arc.questIds.map(q => ui.relRow({ ...ui.questRow(m.questById.get(q)), key: q, emblem: "quest" })))) : null;
    const places = arc.placeIds.length ? part(ui, "is-places", t("arcs.places"), null,
      h("div", { className: "cc-rows cc-arc-places" }, arc.placeIds.map(pid => { const pl = m.placeById.get(pid); return ui.relRow({ key: pid, href: ui.href("place", pid), title: pl.name, emblem: ui.placeEmblem(pl) }); }))) : null;

    const fact = (key, label, body) => (body ? h("div", { key, className: "cc-def" }, h("dt", null, label), h("dd", null, body)) : null);
    const evFact = (key, label, e) => fact(key, label, e ? [h("a", { key: "a", className: "cc-a", href: ui.href("event", e.id) }, ui.title(e)),
      h("span", { key: "s", className: "sub" }, ui.metaLine([whenText(ui, e), ui.sessLabel(e.session)]))] : null);
    const facts = d.first ? h("dl", { className: "cc-defs cc-arc-facts" }, evFact("f", t("arcs.first"), d.first),
      d.last && d.last !== d.first ? evFact("l", t("arcs.last"), d.last) : null) : null;

    // Another arc's row says what ties the two: the moments they share (from the records), else its kind and sessions.
    const tie = a => { const both = arc.eventIds.filter(x => a.eventIds.includes(x)).map(x => ui.title(ev(x)));
      return both.length ? t("arcs.shares", { list: both.slice(0, 2).join(" · ") + (both.length > 2 ? ` +${both.length - 2}` : "") }) : ui.facts([stateFact(ui, a), sessionsFact(ui, a)]); };
    const rel = (cls, key, ids) => (ids.length ? part(ui, cls, t(key), null,
      h("div", { className: "cc-rows" }, ids.map(x => arcRow(ui, m.arcById.get(x), tie(m.arcById.get(x)))))) : null);

    // Its parts, one at a time, the open one in the address (ui.tabs): where it stands, how it unfolded, and who and what it ties.
    const links = [involved, quests, places, rel("is-parent", "arcs.parent", arc.parentId ? [arc.parentId] : []), rel("is-children", "arcs.children", arc.childIds), rel("is-related", "arcs.related", arc.relatedIds)].filter(Boolean);
    const pages = [{ id: "now", label: t("arcs.tab.now"), emblem: "arc", body: [byline, lead, english, situation, open, resolution, facts] },
      unfolded ? { id: "story", label: t("arcs.evolution"), emblem: "turning", n: arc.beats.length, body: [unfolded] } : null,
      links.length ? { id: "links", label: t("arcs.tab.links"), emblem: "bond", body: links } : null].filter(Boolean);
    const at = pages.some(p => p.id === ui.route.tab) ? ui.route.tab : "now", tid = `cc-arc-${arc.id}`;
    const parts = pages.length < 2 ? pages[0].body : [ui.tabs({ id: tid, label: t("arcs.tab.aria"), on: at, cls: "cc-doctabs", pick: x => ui.openTab(x === "now" ? null : x),
      tabs: pages.map(({ id: pid, label, emblem, n }) => ({ id: pid, label, emblem, n, href: ui.tabHref(pid === "now" ? null : pid) })) }),
      ...pages.map(p => ui.tabPanel({ id: tid, tab: p.id, on: p.id === at, cls: `cc-arc-part is-${p.id}` }, ...p.body))];
    return [{ kindLabel: t("kinds.arc") }, h("div", { className: "cc-arc" }, head, strip, ...parts)];
  }

  // ── Blocks at the end of other pages: the arcs an entry belongs to (none → nothing), latest update first; beyond
  // MORE_ARCS they fold.
  function block(ui, kind, ids, subOf) {
    const { h, t } = ui, set = new Set(ids || []);
    if (!set.size) return null;
    const list = A.listArcs(ui.model, {}).filter(a => set.has(a.id)), lead = list.slice(0, MORE_ARCS), rest = list.slice(MORE_ARCS);
    if (!list.length) return null;
    const rows = arcs => h("div", { className: "cc-rows" }, arcs.map(a => arcRow(ui, a, subOf(a))));
    return h("div", { className: `cc-arc-block is-${kind}` }, heading(ui, t(`arcs.block.${kind}`), list.length, "arc"), rows(lead),
      rest.length ? h("details", { key: `more:${list.map(a => a.id).join()}`, className: "cc-disc cc-arc-more" },
        h("summary", null, t("arcs.more", { count: rest.length })), h("div", { className: "cc-disc-b" }, rows(rest))) : null);
  }
  // On a character's page, as tiles: the arcs they lead first — never confused with those they only take part in, or that
  // name them —; the heading counts a party member's own (the active ones they lead: the number on their tab) and the rest.
  function personBlock(ui, p) {
    const { h, t } = ui, set = new Set(p.arcIds || []), list = A.listArcs(ui.model, {}).filter(a => set.has(a.id));
    if (!list.length) return null;
    const role = a => A.roleOf(a, p.id), leads = list.filter(a => role(a) === "protagonist"), rest = list.filter(a => !leads.includes(a)), own = p.kind === "pc" ? leads.filter(a => a.status === "active").length : null;
    const n = own == null ? list.length : [own ? t("arcs.countOwn", { count: own }) : t("arcs.countNoneOwn"), list.length > own ? t("arcs.countIn", { count: list.length - own }) : ""].filter(Boolean).join(" · ");
    const tile = a => ui.tile({ key: a.id, href: ui.href("arc", a.id), emblem: "arc", tone: a.statusTone, title: a.title, cls: "cc-arc-tile" }, ui.facts([roleFact(ui, a, p.id), ...stateFacts(ui, a), openFact(ui, a)]));
    return h("section", { className: "cc-arc-block is-character cc-prof-p", "data-blk": "arcs" }, ui.panelHead("arc", t("arcs.block.character"), { n }),
      [["leads", leads], ["takesPart", rest]].filter(x => x[1].length).map(([key, arcs], i, all) => h("section", { key, className: "cc-prof-s", "data-grp": key },
        all.length > 1 ? h("h3", { className: "cc-prof-h" }, t(`arcs.${key}`), " ", h("span", { className: "n" }, arcs.length)) : null, h("div", { className: "cc-ptiles" }, arcs.map(tile)))));
  }
  const blocks = {
    character: personBlock,
    // The event's part in each arc: its role, whether its link with that arc is unconfirmed, and the arc's note.
    event: (ui, ev) => block(ui, "event", ev.arcIds, a => { const b = a.beats.find(x => x.eventId === ev.id);
      return [ui.facts([ui.fact(ROLE_ICON[b.role] || "event", roleText(ui, b), { key: "role" }), b.certainty === "suspected" ? ui.h("span", { key: "u" }, ui.t("arcs.unsure")) : null, ...stateFacts(ui, a)]),
        b.note ? ui.h("span", { key: "n", className: "cc-arc-note" }, b.note) : null]; }),
    quest: (ui, q) => block(ui, "quest", q.arcIds, a => ui.facts([...stateFacts(ui, a), sessionsFact(ui, a), openFact(ui, a)])),
    place: (ui, pl) => block(ui, "place", pl.arcIds, a => ui.facts([...stateFacts(ui, a), sessionsFact(ui, a), openFact(ui, a)])),
    // The arcs with a beat in this session, and how many.
    session: (ui, s) => block(ui, "session", arcsOf(ui.model).filter(a => a.sessionNos.includes(s.no)).map(a => a.id),
      a => ui.facts([beatsFact(ui, a, a.beats.filter(b => ui.model.eventById.get(b.eventId).session === s.no).length), ...stateFacts(ui, a)])),
  };

  Views.register({
    id: "arcs", order: 20,
    section: { id: "arcs", filters: NO_FILTERS, has: m => arcsOf(m).length > 0, render: renderSection },
    details: { arc: { render: renderDetail } },
    blocks,
    // The universal search, Saved and history: the arc's status (icon + label), kind and sessions.
    searchRow(ui, kind, arc) {
      if (kind !== "arc") return null;
      return { title: arc.title, sub: ui.metaLine([arc.statusLabel, arc.scopeLabel, sessionsText(ui, arc.sessionNos)]),
        icon: ui.icon(STATUS_ICON[arc.status]), icoCls: `cc-hitico tone-${arc.statusTone}` };
    },
  });
})(typeof self !== "undefined" ? self : this);
