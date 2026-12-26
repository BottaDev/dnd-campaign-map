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
  const MORE_PEOPLE = 8;                                    // participant chips shown before "Show N more"
  const MORE_ARCS = 3;                                      // the same for the arcs listed on another entry's page

  const arcsOf = m => (m && Array.isArray(m.arcs) ? m.arcs : []);
  // The sessions an arc really passes through, never "1–16" for five of them: three or more in a row read as a range.
  function sessionsText(ui, nos) {
    if (nos.length < 2) return nos.length ? ui.sessLabel(nos[0]) : "";
    const runs = [];
    nos.forEach(n => { const r = runs[runs.length - 1]; if (r && n === r[1] + 1) r[1] = n; else runs.push([n, n]); });
    return ui.t("common.sessionsList", { list: runs.flatMap(([a, b]) => (b - a > 1 ? [`${a}–${b}`] : a === b ? [a] : [a, b])).join(", ") });
  }
  const langOf = (arc, field) => (arc.enOnly.includes(field) ? "en" : undefined);
  const roleLabels = ui => Object.fromEntries(Object.keys(A.BEAT_ROLES).map(k => [k, ui.t(`arcs.role.${k}`)]));
  const badge = (ui, arc, id) => ui.badge(arc.statusTone, arc.statusLabel, id);
  // An arc as a row (the quest rows' markup): title, a second line, its status badge.
  const arcRow = (ui, arc, sub) => ui.relRow({ key: arc.id, href: ui.href("arc", arc.id), title: arc.title, sub,
    badge: arc.statusLabel, badgeCls: `cc-badge tone-${arc.statusTone}`, badgeIcon: ui.statusIcon(arc.statusTone) });
  const arcSub = (ui, arc) => ui.metaLine([arc.scopeLabel, sessionsText(ui, arc.sessionNos)]);
  const heading = (ui, text, n) => ui.h("h2", { className: "cc-h2" }, text, n != null ? " " : null, n != null ? ui.h("span", { className: "n" }, String(n)) : null);
  const part = (ui, cls, title, n, ...body) => ui.h("div", { className: `cc-arc-sec ${cls}` }, heading(ui, title, n), ...body);

  // Why an arc appeared in the section's search: a quiet label naming where the words were, and the words in their
  // sentence, marked. Found in its title or its summary, the card's own lines are marked instead.
  function why(ui, hit, words) {
    if (!hit || hit.field === "summary") return null;
    return ui.why(hit, words, null, field => (field === "session" ? null : ui.t(`arcs.field.${field}`)));   // a session is named by the page itself
  }

  // ── The section: #/arcs ────────────────────────────────────────────────────
  function renderSection(ui) {
    const { h, t, model: m } = ui, loc = { ...NO_FILTERS, sort: "updated", ...ui.local };
    const all = A.listArcs(m, {});
    const head = ui.sectionHead(t("arcs.title"), all.length ? t("arcs.sub", { active: A.activeArcs(m).length, count: all.length }) : null);
    if (!all.length) return h("div", { className: "cc-page cc-arcs" }, head, h("div", { className: "cc-empty" }, t("arcs.empty")));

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
    const select = (key, any, options) => h("label", { key, className: "cc-field" }, h("span", { className: "cc-flabel" }, t(`arcs.filter.${key}`)),
      h("span", { className: "cc-selwrap" }, h("select", { className: "cc-select", name: `arcs-${key}`, value: loc[key], onChange: e => set({ [key]: e.target.value }) },
        h("option", { value: "" }, any), ...options)));
    const counted = (vocab, ns, prop) => Object.keys(vocab).map(k => { const n = all.filter(a => a[prop] === k).length;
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
        select("status", t("arcs.all"), counted(A.ARC_STATUS, "status", "status")),
        select("scope", t("arcs.all"), counted(A.ARC_SCOPES, "scope", "scope")),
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
          query ? h("button", { className: "cc-search-x", type: "button", onClick: find.onClear, "aria-label": t("find.clear") }, "✕") : null),
        ui.isMobile ? null : sort,
        h("button", { type: "button", className: "cc-btn ghost" + (open || active ? " is-on" : ""), onClick: () => ui.setLocal({ filtersOpen: !open }),
          "aria-expanded": open ? "true" : "false", "aria-controls": "cc-arcs-filters", "aria-label": active ? t("chronicle.filtersActive", { count: active }) : t("chronicle.filters") },
          ui.icon("filter"), h("span", { className: "cc-hide-xs" }, t("chronicle.filters")), active ? h("span", { className: "cc-count" }, String(active)) : null)),
      open ? panel() : null);
    const results = status ? h("div", { className: "cc-results" }, h("span", { className: "cc-results-t", id: "cc-arcs-status" }, status)) : null;

    const card = arc => {
      const hit = r.hits.get(arc.id), role = loc.person ? A.roleOf(arc, loc.person) : null;
      const prots = arc.protagonistIds.map(id => m.personById.get(id));
      const reason = why(ui, hit, words), ids = ui.cardIds("arc", arc.id), who = `${ids.did}-who`, sums = `${ids.did}-foot`;
      const foot = ui.metaLine([sessionsText(ui, arc.sessionNos), t("arcs.beats", { count: arc.beats.length }),
        arc.lastUpdate ? t("arcs.updated", { n: arc.lastUpdate.session }) : "", role ? t(`arcs.${role}`) : ""]);
      // Named like the page's own cards: its title and its state; the rest describes it.
      return h("a", { key: arc.id, href: ui.href("arc", arc.id), "aria-current": ui.curOf("arc", arc.id), "aria-labelledby": ids.lid, "aria-describedby": [who, ids.did, sums].join(" "),
        className: `cc-qcard cc-arccard tone-${arc.statusTone}` + (ui.isOpen("arc", arc.id) ? " is-sel" : "") },
        h("span", { className: "cc-qcard-h" }, h("span", { className: "cc-ctitle", id: ids.tid }, words ? ui.hl(arc.title, words) : arc.title), badge(ui, arc, ids.kid)),
        arc.scopeLabel || prots.length ? h("span", { className: "cc-arc-who", id: who }, arc.scopeLabel ? h("span", { className: "cc-arc-scope" }, arc.scopeLabel) : null,
          ...prots.map(p => h("span", { key: p.id, className: "cc-arc-prot" }, h("span", { className: ui.sealCls(p, "sm"), style: ui.seal(p), "aria-hidden": "true" }, ui.mono(p)), p.name))) : null,
        h("span", { className: "cc-ctext", id: ids.did, lang: reason ? undefined : langOf(arc, "summary") }, reason || (words ? ui.hl(arc.summary, words) : arc.summary)),
        foot ? h("span", { className: "cc-cmeta", id: sums }, foot) : null,
        h("span", { className: "cc-go" }, ui.icon("next")));
    };

    const none = shown.length ? null : h("div", { className: "cc-empty" },
      h("p", { style: { margin: "0 0 4px" } }, t(r.searching ? "arcs.none" : "arcs.noneFiltered")),
      r.searching ? link(t("find.clear"), find.onClear) : null, " ",
      active ? link(t("chronicle.clearFilters"), clear) : null, " ",
      r.searching ? link(t("find.searchAll"), () => ui.openSearch(query.trim())) : null);

    return h("div", { className: "cc-page is-mid cc-arcs" }, head, toolbar, ui.isMobile ? sort : null, results,
      shown.length ? h("div", { className: "cc-list" }, shown.map(card)) : null, none);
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
  function spanOf(ui, arc, span) {
    const t = ui.t, Cal = A.calendar(), text = dateText(ui, span);
    if (text) {
      const key = typeof Cal.dateKey === "function" ? Cal.dateKey(span.from) : null;
      return key ? ui.h("a", { className: "cc-a", href: ui.viewHref("chronicle", "calendar", key) }, text) : text;
    }
    const d = arc.days;
    return !d.length ? null : d.length === 1 ? t("days.one", { n: d[0] }) : t("days.range", { a: d[0], b: d[d.length - 1] });
  }

  function renderDetail(ui, id) {
    const { h, t, model: m } = ui, arc = m.arcById && m.arcById.get(String(id));
    if (!arc) return null;
    const ev = x => m.eventById.get(x), person = x => m.personById.get(x);
    const sep = key => h("span", { key, className: "cc-sep" }, "·");

    const kick = h("div", { className: "cc-kick" }, ui.icon("arcs"), h("span", { className: "cc-kick-k" }, t("kinds.arc")),
      arc.scopeLabel ? [h("span", { key: "d", className: "cc-dot cc-kick-k" }), h("span", { key: "s" }, arc.scopeLabel)] : null, badge(ui, arc));
    const title = h("h1", { className: "cc-doc-h", tabIndex: -1, ref: ui.headRef }, arc.title);
    // What happened last, one tap away: the arc's latest moment (its event, not the whole session), named by its title.
    const last = arc.lastUpdate && ev(arc.lastUpdate.eventId);
    const byline = h("p", { className: "cc-byline" }, sessionsText(ui, arc.sessionNos), sep("a"), t("arcs.beats", { count: arc.beats.length }), " ",
      last ? h("a", { className: "cc-a cc-arc-last", href: ui.href("event", last.id) }, t("arcs.lastMoment", { n: last.session, title: ui.title(last) })) : null);
    const prots = arc.protagonistIds.length ? h("div", { className: "cc-chips cc-arc-prots" },
      arc.protagonistIds.map(pid => ui.chip({ ...ui.personChip(person(pid), t("arcs.protagonist")), key: pid }))) : null;
    const lead = arc.summary ? h("p", { className: "cc-lead", lang: langOf(arc, "summary") }, arc.summary) : null;
    const english = arc.enOnly.length ? h("p", { className: "cc-lore-note" }, t("arcs.inEnglish")) : null;

    // Where it stands: the arc's own words, else the latest moment recorded (a link), said as such — never inferred.
    const situation = arc.situation ? part(ui, "is-situation", t("arcs.situation"), null, h("p", { className: "cc-prose", lang: langOf(arc, "situation") }, arc.situation))
      : last ? part(ui, "is-situation", t("arcs.situation"), null, h("div", { className: "cc-where" },
        h("div", { className: "cc-where-k" }, t("arcs.lastRecorded")),
        h("p", { className: "cc-where-t" }, h("a", { className: "cc-a", href: ui.href("event", last.id) }, ui.title(last)), ` · ${ui.sessLabel(last.session)}`)),
        h("p", { className: "cc-muted cc-arc-fine" }, t("arcs.noSituation"))) : null;

    const evLinks = ids => (ids.length ? h("span", { className: "cc-arc-refs" }, ids.map(x => h("a", { key: x, className: "cc-a", href: ui.href("event", x) }, ui.title(ev(x))))) : null);
    const openCount = arc.open.length + arc.eventOpen.length;
    const open = openCount ? part(ui, "is-open", t("arcs.open"), openCount,
      arc.open.length ? h("ul", { className: "cc-bullets cc-arc-open" }, arc.open.map(o => h("li", { key: o.index },
        h("span", { className: "cc-arc-open-b" }, h("span", null, o.text), o.certainty === "suspected" ? ui.badge("other", t("arcs.hypothesis")) : null, evLinks(o.eventIds))))) : null,
      arc.eventOpen.length ? h("h3", { className: "cc-plot-k" }, t("arcs.fromEvents")) : null,
      arc.eventOpen.length ? h("div", { className: "cc-rows" }, arc.eventOpen.map((u, i) => h("div", { key: i, className: "cc-note" },
        h("div", { className: "cc-note-k" }, h("a", { href: ui.href("event", u.eventId) }, ui.title(ev(u.eventId)))), h("div", { className: "cc-note-t" }, u.text)))) : null) : null;

    const resolution = arc.status === "resolved" && arc.resolution
      ? part(ui, "is-resolution", t("arcs.resolution"), null, h("p", { className: "cc-prose", lang: langOf(arc, "resolution") }, arc.resolution)) : null;
    const timeline = arc.beats.length ? part(ui, "is-timeline", t("arcs.evolution"), arc.beats.length,
      h("div", { className: "cc-arc-tl" }, ui.beats(arc.beats, { roles: roleLabels(ui), suspected: t("arcs.unsure") }))) : null;

    const chips = arc.participantIds.map(pid => ui.chip({ ...ui.personChip(person(pid), t("arcs.inBeats", { count: arc.beatCounts[pid] })), key: pid }));
    const involved = chips.length ? part(ui, "is-people", t("arcs.alsoInvolved"), chips.length,
      h("div", { className: "cc-chips" }, chips.slice(0, MORE_PEOPLE)),
      chips.length > MORE_PEOPLE ? h("details", { key: arc.id, className: "cc-disc cc-arc-more" },
        h("summary", null, t("arcs.more", { count: chips.length - MORE_PEOPLE })),
        h("div", { className: "cc-disc-b" }, h("div", { className: "cc-chips" }, chips.slice(MORE_PEOPLE)))) : null) : null;
    const quests = arc.questIds.length ? part(ui, "is-quests", t("arcs.quests"), null,
      h("div", { className: "cc-rows" }, arc.questIds.map(q => ui.relRow({ ...ui.questRow(m.questById.get(q)), key: q })))) : null;
    const places = arc.placeIds.length ? part(ui, "is-places", t("arcs.places"), null,
      h("div", { className: "cc-chips" }, arc.placeIds.map(pid => ui.chip({ ...ui.placeChip(m.placeById.get(pid)), cls: "cc-chip plain", key: pid })))) : null;

    const d = A.dates(m, arc), span = spanOf(ui, arc, d.span);
    const fact = (key, label, body) => (body ? h("div", { key, className: "cc-fact" }, h("dt", null, label), h("dd", null, body)) : null);
    const evFact = (key, label, e) => fact(key, label, e ? [h("a", { key: "a", className: "cc-a", href: ui.href("event", e.id) }, ui.title(e)),
      h("span", { key: "s", className: "sub" }, ui.metaLine([whenText(ui, e), ui.sessLabel(e.session)]))] : null);
    const facts = d.first ? h("dl", { className: "cc-facts cc-arc-facts" }, evFact("f", t("arcs.first"), d.first),
      d.last && d.last !== d.first ? evFact("l", t("arcs.last"), d.last) : null, fact("w", t("arcs.span"), span)) : null;

    // Another arc's row says what ties the two: the moments they share (from the records), else its kind and sessions.
    const tie = a => { const both = arc.eventIds.filter(x => a.eventIds.includes(x)).map(x => ui.title(ev(x)));
      return both.length ? t("arcs.shares", { list: both.slice(0, 2).join(" · ") + (both.length > 2 ? ` +${both.length - 2}` : "") }) : arcSub(ui, a); };
    const rel = (cls, key, ids) => (ids.length ? part(ui, cls, t(key), null,
      h("div", { className: "cc-rows" }, ids.map(x => arcRow(ui, m.arcById.get(x), tie(m.arcById.get(x)))))) : null);

    return [{ kindLabel: t("kinds.arc") }, h("div", { className: "cc-arc" }, kick, title, byline, prots, lead, english,
      situation, open, resolution, timeline, involved, quests, places, facts,
      rel("is-parent", "arcs.parent", arc.parentId ? [arc.parentId] : []), rel("is-children", "arcs.children", arc.childIds), rel("is-related", "arcs.related", arc.relatedIds))];
  }

  // ── Blocks at the end of other pages: the arcs an entry belongs to (none → nothing), latest update first; beyond
  // MORE_ARCS they fold. `first(arc)` = the ones that go before the others.
  function block(ui, kind, ids, subOf, first) {
    const { h, t } = ui, set = new Set(ids || []);
    if (!set.size) return null;
    const all = A.listArcs(ui.model, {}).filter(a => set.has(a.id));
    if (!all.length) return null;
    const list = first ? [...all.filter(first), ...all.filter(a => !first(a))] : all, rest = list.slice(MORE_ARCS);
    const rows = arcs => h("div", { className: "cc-rows" }, arcs.map(a => arcRow(ui, a, subOf(a))));
    return h("div", { className: `cc-arc-block is-${kind}` }, heading(ui, t(`arcs.block.${kind}`), list.length), rows(list.slice(0, MORE_ARCS)),
      rest.length ? h("details", { key: `more:${list.map(a => a.id).join()}`, className: "cc-disc cc-arc-more" },
        h("summary", null, t("arcs.more", { count: rest.length })), h("div", { className: "cc-disc-b" }, rows(rest))) : null);
  }
  const blocks = {
    // Protagonist or participant — never confused: the arcs this person leads go first.
    character: (ui, p) => { const role = a => A.roleOf(a, p.id);
      return block(ui, "character", p.arcIds, a => ui.metaLine([ui.t(`arcs.${role(a)}`), a.scopeLabel]), a => role(a) === "protagonist"); },
    // The event's part in each arc: its role, whether its link with that arc is unconfirmed, and the arc's note.
    event: (ui, ev) => block(ui, "event", ev.arcIds, a => { const b = a.beats.find(x => x.eventId === ev.id);
      return [ui.metaLine([ui.t(`arcs.role.${b.role}`), b.certainty === "suspected" ? ui.t("arcs.unsure") : ""]), b.note].filter(Boolean).join(" — "); }),
    quest: (ui, q) => block(ui, "quest", q.arcIds, a => arcSub(ui, a)),
    place: (ui, pl) => block(ui, "place", pl.arcIds, a => arcSub(ui, a)),
    // The arcs with a beat in this session, and how many.
    session: (ui, s) => block(ui, "session", arcsOf(ui.model).filter(a => a.sessionNos.includes(s.no)).map(a => a.id),
      a => ui.t("arcs.beats", { count: a.beats.filter(b => ui.model.eventById.get(b.eventId).session === s.no).length })),
  };

  Views.register({
    id: "arcs", order: 20,
    section: { id: "arcs", has: m => arcsOf(m).length > 0, render: renderSection },
    details: { arc: { render: renderDetail } },
    blocks,
    // The universal search, Saved and history: the arc's status (icon + label), kind and sessions.
    searchRow(ui, kind, arc) {
      if (kind !== "arc") return null;
      return { title: arc.title, sub: ui.metaLine([arc.statusLabel, arc.scopeLabel, sessionsText(ui, arc.sessionNos)]),
        icon: ui.statusIcon(arc.statusTone), icoCls: `cc-hitico tone-${arc.statusTone}` };
    },
  });
})(typeof self !== "undefined" ? self : this);
