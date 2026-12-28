// ── Chronicle battles — view
// Browser only: the «Combates» / "Battle Log" section (#/battles), a battle's page in the reading pane
// (#/<section>/battle/<id>), the blocks on character, event, session, place, quest and arc pages, the action that leads from
// a character to their battles, and the universal search's row.
// Everything goes through the ui facade (docs/plans/SHARED_ARCHITECTURE.md §7, §12); the data comes from ChronicleBattles.
// The battle page and the blocks are pure functions of the model and the entity (the reading pane is memoized); only the
// section reads the visit state (ui.local: filters, order; ui.findVm("battles"): the words).
(function (root) {
  const Views = root.ChronicleViews, B = root.ChronicleBattles;
  if (!Views || !B) return;

  const OWN_FIELDS = ["context", "side", "participant", "later", "moment", "outcome", "consequence", "reward", "scale"];
  const AROUND = ["prelude", "aftermath"], KEY_ROLES = ["turn", "outcome"];
  const FOLD_OVER = 8;   // a fight over several sessions with more moments than this folds each session
  const LINE_WHY = 90;   // how much of the sentence a search found is told on a compact line
  const FILTERS = ["session", "person", "place", "result", "scale"];
  const NO_FILTERS = { session: "", person: "", place: "", result: "", scale: "" };
  const tb = (ui, key, params) => ui.t(`battles.${key}`, params);
  const person = (ui, id) => ui.model.personById.get(id);
  const evOf = (ui, id) => (id ? ui.model.eventById.get(id) || null : null);
  const calendar = () => { const c = B.calendar(); return c && typeof c.dateKey === "function" ? c : null; };

  // ── Icons ──────────────────────────────────────────────────────────────────
  // A result's icon is its tone's; a fate's is its own (B.FATE_ICON). Only what was won, lost or died takes a colour, on its icon: a
  // withdrawal or a prisoner is no alarm (docs/DESIGN_SYSTEM.md › Colour), and the word always says it.
  const iconOfTone = tone => (tone === "other" ? "unknown" : tone);
  const loud = tone => (["victory", "defeat", "died"].includes(tone) ? tone : undefined);

  // ── Shared wording ─────────────────────────────────────────────────────────
  const lower = text => text.charAt(0).toLowerCase() + text.slice(1);
  // The badge a battle wears: ongoing, else its main outcome, else "not recorded". The side comes first, so that a
  // withdrawal reads as that side's ("Haftifaflmorhen: retirada"), whoever's page the badge is on.
  function verdict(ui, b) {
    if (b.status === "ongoing") return { tone: "active", label: tb(ui, "status.ongoing") };
    const o = B.mainOutcome(b);
    if (!o) return { tone: "other", label: tb(ui, "noOutcome") };
    return { tone: o.tone, label: resultText(ui, b, o) };
  }
  const resultText = (ui, b, o) => tb(ui, "resultFrom", { side: B.sideOf(b, o.side).label, result: lower(tb(ui, `result.${o.result}`)) });
  // "Skirmish" for a minor one; a battle needs no word.
  const scaleText = (ui, b) => (b.scale === "minor" ? tb(ui, "scale.minor") : "");
  // Its days: the calendar's span when the calendar is loaded (with its precision), else the days its events record.
  function span(b) {
    const w = b.when && b.when.from != null ? b.when : null;
    if (w) return { from: w.from, to: w.to != null ? w.to : w.from, approx: w.precision === "approximate" };
    return b.days.length ? { from: b.days[0], to: b.days[b.days.length - 1], approx: false } : null;
  }
  // Without a date, what bounds it: its aftermath's day at the latest (it may have been fought that same day), its prelude's at the earliest.
  function boundText(ui, b) {
    const dayOf = id => { const e = evOf(ui, id); return e && e.campaignDay != null ? e.campaignDay : null; };
    const to = b.bound && dayOf(b.bound.before), from = b.bound && dayOf(b.bound.after), day = n => ui.t("days.one", { n });
    return to != null && from != null && from < to ? tb(ui, "between", { a: day(from), b: day(to) })
      : to != null ? tb(ui, "atLatest", { day: day(to) }) : from != null ? tb(ui, "notBefore", { day: day(from) }) : "";
  }
  function whenText(ui, b) {
    const s = span(b), bound = s ? "" : boundText(ui, b);
    if (!s) return bound ? tb(ui, "undated", { bound }) : ui.t("common.dateUnknown");
    const text = s.from === s.to ? ui.t("days.one", { n: s.from }) : ui.t("days.range", { a: s.from, b: s.to });
    return s.approx ? tb(ui, "approx", { text }) : text;
  }
  // The sessions it was fought in, or the one that tells of it (B.sessionsOf): said apart, never as one it was fought in.
  const sessionName = (ui, b, no) => (b.sessionNos.length ? ui.sessLabel(no) : tb(ui, "knownFrom", { n: no }));
  const sessionsText = (ui, b) => (b.sessionNos.length > 1 ? ui.t("common.sessionsList", { list: b.sessionNos.join(", ") })
    : B.sessionsOf(b).map(no => sessionName(ui, b, no)).join(", "));
  // What a line has room for: a battle without a date says what bounds it, and in full to who asks ("Date unknown · …").
  const whenShort = (ui, b) => (span(b) ? whenText(ui, b) : boundText(ui, b) || whenText(ui, b));
  // Facts on a line that may wrap: a battle's names are long, and ui.metaLine keeps each one unbroken.
  // A day or a session keeps its number beside it: "Día 40", "sesión 8".
  const whole = text => text && String(text).replace(/(\p{L}) (?=\d)/gu, "$1\u00a0");
  const facts = parts => parts.filter(Boolean).join(" · ");
  const placesText = (ui, b) => b.placeIds.map(id => ui.model.placeById.get(id).name).join(", ");
  // ── A battle's facts, one icon each: the same ones in the list and on the other pages.
  // How it ended, side by side: each recorded result with its icon, its word and whose it is; else its state.
  const verdicts = (ui, b) => (b.status === "ongoing" || !b.outcomes.length ? [verdict(ui, b)] : b.outcomes.map(o => ({ tone: o.tone, label: resultText(ui, b, o) })));
  const resultFacts = (ui, b) => verdicts(ui, b).map((v, i) => ui.fact(iconOfTone(v.tone), v.label, { key: `r${i}`, tone: loud(v.tone) }));
  const scaleFact = (ui, b) => (scaleText(ui, b) ? ui.fact("combat", scaleText(ui, b), { key: "scale" }) : null);
  const whenFact = (ui, b) => ui.fact("calendar", whole(whenShort(ui, b)), { key: "when", label: whole(whenText(ui, b)) });
  const sessionsFact = (ui, b) => (B.sessionsOf(b).length ? ui.fact("session", whole(sessionsText(ui, b)), { key: "session" }) : null);
  // Two places at most by their names; more, the first and how many more (all of them to who asks, and on its page).
  const placeFact = (ui, b) => { const names = placesText(ui, b), more = b.placeIds.length - 1;
    return names ? ui.fact("place", more > 1 ? `${ui.model.placeById.get(b.placeIds[0]).name} +${more}` : names, { key: "place", label: names }) : null; };
  const factsOf = (ui, b) => ui.facts([scaleFact(ui, b), ...resultFacts(ui, b), whenFact(ui, b), sessionsFact(ui, b), placeFact(ui, b)]);
  // What the records say of a person after the battle: the situation the DM recorded, else (or if newer) where they are last
  // named — for whoever did not simply survive it; the party's own story is told everywhere.
  function afterOf(ui, b, p) {
    const quiet = !p.later && (p.outcome === "survived" || person(ui, p.personId).kind === "pc");
    return { later: p.later, mention: quiet ? null : B.mentionOf(ui.model, b, p) };
  }
  // A battle as a row of a block: its title over its facts.
  const row = (ui, b, sub) => ui.relRow({ key: b.id, href: ui.href("battle", b.id), title: b.title, sub });
  const block = (ui, kind, rows) => (rows.length ? ui.h("section", { className: "cc-bt-block" },
    ui.h("h2", { className: "cc-h2" }, ui.icon("combat"), tb(ui, `block.${kind}`), ui.h("span", { className: "n" }, String(rows.length))),
    ui.h("div", { className: "cc-rows" }, rows)) : null);

  // Why a card appeared in a search: this feature's own fields get its labels, the shared ones the page's (ui.why). A card
  // that shows its summary (`card`) needs no label for it.
  function why(ui, hit, words, card) {
    if (!hit || !words) return null;
    return ui.why(hit, words, OWN_FIELDS.includes(hit.field) || !card ? null : "summary", field => (OWN_FIELDS.includes(field) ? tb(ui, `field.${field}`) : null), card ? undefined : LINE_WHY);
  }

  // ── The section: search, filters, order, cards ─────────────────────────────
  const filtersOf = ui => { const l = ui.local; return { session: l.session || "", person: l.person || "", place: l.place || "", result: l.result || "", scale: l.scale || "", order: l.order === "desc" ? "desc" : "asc" }; };
  const shownList = (ui, f, found) => B.list(ui.model, f).filter(b => !found.searching || found.hits.has(b.id));

  function section(ui) {
    const h = ui.h, m = ui.model, t = ui.t, all = B.all(m), find = ui.findVm("battles"), f = filtersOf(ui), query = find.query || "";
    const found = B.find(m, query), words = found.number == null && found.searching ? query : "";
    const shown = shownList(ui, f, found), active = FILTERS.filter(k => f[k]).length, narrowing = found.searching || active > 0;
    // The count, and what the list is narrowed to: the panel may be folded, and a character's page opens the list filtered.
    const resultLabel = r => (r === "ongoing" ? tb(ui, "status.ongoing") : r === "none" ? tb(ui, "noOutcome") : tb(ui, `result.${r}`)), nameOf = x => (x ? x.name : "");
    const chosen = { session: ui.sessLabel, person: id => nameOf(person(ui, id)), place: id => nameOf(m.placeById.get(id)), result: resultLabel, scale: s => tb(ui, `scale.${s}`) };
    const count = narrowing ? tb(ui, "found", { shown: shown.length, count: all.length }) : "", status = facts([count, ...FILTERS.filter(k => f[k]).map(k => chosen[k](f[k]))]);
    ui.findMsg("battles", !found.searching ? "" : shown.length ? count : tb(ui, "none"));
    // A filter change says the new count at once (typing is said by the page once it pauses).
    const say = () => { const n = shownList(ui, filtersOf(ui), B.find(ui.model, ui.findVm("battles").query || "")).length;
      ui.say(n ? tb(ui, "found", { shown: n, count: all.length }) : tb(ui, "noneFiltered")); };
    const set = patch => ui.setLocal(patch, say);

    const head = ui.sectionHead(t("nav.battles"), all.length ? tb(ui, "sub", { count: all.length }) : t("nav.desc.battles"), all.length ? ui.density() : null);
    if (!all.length) return h("div", { className: "cc-page cc-bt-page" }, head, h("div", { className: "cc-empty" }, tb(ui, "empty")));

    const open = !!ui.local.filtersOpen, opts = B.filterOptions(m);
    const people = opts.personIds.map(id => person(ui, id)).sort((a, b) => (a.kind === "pc" ? 0 : 1) - (b.kind === "pc" ? 0 : 1) || ui.cmp(a.name, b.name));
    const places = opts.placeIds.map(id => m.placeById.get(id)).sort((a, b) => ui.cmp(a.name, b.name));
    const select = (key, any, list) => h("label", { key, className: "cc-field" }, h("span", { className: "cc-flabel" }, tb(ui, `filter.${key}`)),
      h("span", { className: "cc-selwrap" }, h("select", { className: "cc-select", name: `battles-${key}`, value: f[key], onChange: e => set({ [key]: e.target.value }) }, ui.options(list, tb(ui, any)))));
    // The button goes with the filters it clears: the focus moves to the one that opens them.
    const clearFilters = cls => h("button", { type: "button", className: cls, onClick: e => { e.currentTarget.closest(".cc-bt-page").querySelector("[aria-controls=cc-bt-filters]").focus(); set(NO_FILTERS); } }, tb(ui, "clearFilters"));
    const orderBtn = (key, label, title) => h("button", { key, type: "button", className: f.order === key ? "is-on" : "", "aria-pressed": f.order === key ? "true" : "false", title,
      onClick: () => { if (f.order !== key) ui.setLocal({ order: key }); } }, label);
    const sort = h("div", { className: "cc-seg cc-lt", role: "group", "aria-label": tb(ui, "orderAria") },
      orderBtn("asc", tb(ui, "oldest"), tb(ui, "oldestTitle")), orderBtn("desc", tb(ui, "latest"), tb(ui, "latestTitle")));
    // The panel under the bar; as a sheet where there is no room for it there (phones, low windows).
    const panel = () => {
      const close = () => ui.setLocal({ filtersOpen: false });
      const fields = h("div", { key: "fields", className: "cc-fgrid" },
        select("session", "anySession", opts.sessions.map(no => ({ value: String(no), label: ui.sessLabel(no) }))),
        select("person", "anyPerson", people.map(p => ({ value: p.id, label: p.name }))),
        select("place", "anyPlace", places.map(p => ({ value: p.id, label: p.name }))),
        select("result", "anyResult", opts.results.map(r => ({ value: r, label: resultLabel(r) }))),
        opts.scales.length > 1 ? select("scale", "anyScale", opts.scales.map(s => ({ value: s, label: tb(ui, `scale.${s}`) }))) : null);
      if (ui.sheets) return ui.sheet({ id: "cc-bt-filters", cls: "cc-filters cc-bt-filters", title: tb(ui, "filters"), close, foot: [
        h("button", { key: "clear", type: "button", className: "cc-btn ghost", onClick: () => set(NO_FILTERS) }, tb(ui, "clearFilters")),
        h("button", { key: "show", type: "button", className: "cc-btn", onClick: close }, tb(ui, "show", { count: shown.length }))] }, fields);
      ui.layer({ id: "filters", close });
      return h("div", { className: "cc-filters cc-bt-filters", id: "cc-bt-filters" }, fields,
        active ? h("div", { className: "cc-factions" }, clearFilters("cc-linkbtn")) : null);
    };
    const toolbar = h("div", { className: "cc-toolbar" },
      h("div", { className: "cc-searchrow" },
        h("div", { className: "cc-search" },
          h("span", { className: "cc-search-ico" }, ui.icon("search")),
          h("input", { className: "cc-input", ref: find.inputRef, type: "search", value: query, onChange: find.onQuery, onKeyDown: find.onKey,
            placeholder: ui.isMobile || ui.route.kind ? tb(ui, "findShort") : ui.isWide ? tb(ui, "findPlaceholder") : t("find.short"), "aria-label": tb(ui, "findAria"),
            "aria-describedby": narrowing ? "cc-battles-status" : undefined, enterKeyHint: "search", autoComplete: "off", spellCheck: false }),
          query ? h("button", { type: "button", className: "cc-search-x", onClick: find.onClear, "aria-label": t("find.clear"), title: t("find.clear") }, "✕") : null),
        ui.isMobile ? null : sort,
        h("button", { type: "button", className: "cc-btn ghost" + (open || active ? " is-on" : ""), onClick: () => ui.setLocal({ filtersOpen: !open }),
          "aria-expanded": open ? "true" : "false", "aria-controls": "cc-bt-filters", "aria-label": facts([tb(ui, "filtersAria"), active ? tb(ui, "filtersOn", { count: active }) : ""]), title: tb(ui, "filters") },
          ui.icon("filter"), h("span", { className: "cc-hide-xs" }, tb(ui, "filters")), active ? h("span", { className: "cc-count" }, String(active)) : null)),
      open ? panel() : null);
    const results = narrowing ? h("div", { className: "cc-results" },
      h("span", { className: "cc-results-t cc-bt-found" }, h("span", { id: "cc-battles-status" }, status), active && !open ? clearFilters("cc-linkbtn") : null)) : null;

    // One line per battle (compact): what it is, how it ended for each side, when and where; the party's own at the end.
    const compact = b => {
      const ids = ui.cardIds("battle", b.id), v = verdict(ui, b), [first, ...others] = resultFacts(ui, b);
      return ui.line({ cls: "cc-bt-card" + (b.scale === "minor" ? " is-minor" : ""), data: { "data-battle": b.id }, href: ui.href("battle", b.id), ids, icon: ui.icon("combat"), kind: v.label,
        title: words ? ui.hl(b.title, words) : b.title, open: ui.isOpen("battle", b.id), current: ui.curOf("battle", b.id), why: why(ui, found.hits.get(b.id), words), end: [
          // Its verdict is read with the title (`kind`), not twice.
          h("span", { key: "f", className: "cc-bt-line1" }, ui.facts([h("span", { key: "v", "aria-hidden": "true" }, first), ...others, scaleFact(ui, b), whenFact(ui, b), placeFact(ui, b)])),
          h("span", { key: "who", className: "cc-bt-who" }, ui.seals(b.pcIds, "sm"))] });
    };
    // The same with its summary (detailed).
    const card = b => {
      const v = verdict(ui, b), pcs = b.pcIds.map(id => person(ui, id)), hit = found.hits.get(b.id), ids = ui.cardIds("battle", b.id), sums = `${ids.did}-foot`;
      const text = why(ui, hit, words, true) || (words ? ui.hl(b.summary, words) : b.summary);
      // Named like the page's own cards: its title and how it ended; the rest describes it.
      return h("a", { className: `cc-qcard cc-bt-card tone-${v.tone}` + (b.scale === "minor" ? " is-minor" : "") + (ui.isOpen("battle", b.id) ? " is-sel" : ""), href: ui.href("battle", b.id), "aria-current": ui.curOf("battle", b.id), "data-battle": b.id, "aria-labelledby": ids.lid, "aria-describedby": `${ids.did} ${sums}` },
        h("span", { className: "cc-qcard-h" }, h("span", { className: "cc-ctitle", id: ids.tid }, words ? ui.hl(b.title, words) : b.title), ui.badge(v.tone, v.label, ids.kid)),
        b.summary || hit ? h("span", { className: "cc-ctext", id: ids.did }, text) : null,
        h("span", { className: "cc-bt-foot" },
          ui.seals(b.pcIds, "sm", { quiet: true }),
          h("span", { className: "cc-cmeta", id: sums }, ui.facts([scaleFact(ui, b), ...resultFacts(ui, b).slice(1), whenFact(ui, b), sessionsFact(ui, b), placeFact(ui, b)]), pcs.length ? h("span", { className: "cc-sr" }, ` · ${pcs.map(p => p.name).join(", ")}`) : null)),
        h("span", { className: "cc-go" }, ui.icon("next")));
    };
    const none = shown.length ? null : h("div", { className: "cc-empty" },
      h("p", { style: { margin: "0 0 4px" } }, found.searching ? tb(ui, "none") : tb(ui, "noneFiltered")),
      found.searching ? h("button", { type: "button", className: "cc-linkbtn", onClick: find.onClear }, t("find.clear")) : null, " ",
      active ? clearFilters("cc-linkbtn") : null, " ",
      found.searching ? h("button", { type: "button", className: "cc-linkbtn", onClick: () => ui.openSearch(query.trim()) }, t("find.searchAll")) : null);
    return h("div", { className: "cc-page is-mid cc-bt-page" }, head, toolbar, ui.isMobile ? sort : null, results,
      shown.length ? h("ul", { className: "cc-list cc-bt-list", role: "list" }, shown.map(b => h("li", { key: b.id }, ui.view === "detailed" ? card(b) : compact(b)))) : null, none);
  }

  // ── A battle's page ────────────────────────────────────────────────────────
  function detail(ui, id) {
    const m = ui.model, b = m.battleById && m.battleById.get(String(id));
    if (!b) return null;
    const h = ui.h, t = ui.t, v = verdict(ui, b);
    const evLink = (eid, label) => { const e = evOf(ui, eid); return e ? h("a", { className: "cc-a", href: ui.href("event", e.id) }, label ? label(e) : ui.title(e)) : null; };
    // The event behind a statement, after it: a source, in smaller type than what it proves. On phones the whole entry is
    // its link (css: .cc-bt-ev), so its words sit in a span that stays above any other link's area.
    const source = (eid, label) => (evOf(ui, eid) ? h("span", { className: "cc-bt-ev" }, h("span", { className: "cc-bt-dash" }, "—\u00a0"), evLink(eid, e => h("span", null, label ? label(e) : ui.title(e)))) : null);
    const quoted = eid => source(eid, e => tb(ui, "quote", { text: ui.title(e) }));
    const dotted = (els, key, sep = "·") => els.flatMap((el, i) => (i ? [h("span", { key: `${key}${i}`, className: sep === "·" ? "cc-sep" : "cc-bt-comma" }, sep === "·" ? sep : `${sep} `), el] : [el]));
    const h2 = (key, label) => h("h2", { key, className: "cc-h2" }, label);
    const part = (key, cond, ...kids) => (cond ? h("div", { key, className: `cc-bt-part cc-bt-${key}` }, ...kids) : null);
    const said = key => e => tb(ui, key, { event: ui.title(e) });

    const sessions = B.sessionsOf(b).map(no => h("a", { key: `s${no}`, className: "cc-a", href: ui.href("session", no) }, sessionName(ui, b, no)));
    const places = b.placeIds.map(pid => h("a", { key: pid, className: "cc-a", href: ui.href("place", pid) }, m.placeById.get(pid).name));
    const Cal = calendar(), s = span(b), calHref = Cal && b.when && b.when.from != null ? ui.viewHref("chronicle", "calendar", Cal.dateKey(b.when.from)) : null;
    // When (the calendar's date and a link to its day when the calendar is loaded), at which sessions and where: three things, each after its mark.
    const dateLabel = Cal && s && typeof Cal.labelFor === "function" ? [...new Set([s.from, s.to])].map(d => Cal.labelFor(m, d, "date")).filter(Boolean).join(" – ") : "";
    const when = whenText(ui, b) + (dateLabel ? ` (${dateLabel})` : ""), boundId = !s && b.bound ? b.bound.before || b.bound.after : null;
    const byline = dotted([[[calHref ? h("a", { key: "w", className: "cc-a", href: calHref, title: tb(ui, "calendar") }, when)
      : boundId ? h("a", { key: "w", className: "cc-a", href: ui.href("event", boundId), title: said("evidence")(evOf(ui, boundId)) }, when) : h("span", { key: "w" }, when)], "calendar"],
      [sessions, "session"], [places.length ? places : [h("span", { key: "np" }, tb(ui, "noPlace"))], "place"]]
      .filter(([els]) => els.length).map(([els, icon]) => h("span", { key: icon, className: "cc-by" }, ui.icon(icon), dotted(els, icon))), "by");

    // How someone ended the battle: its icon and the words (never colour alone).
    const fateEl = (fate, label, key) => h("span", { key, className: "cc-bt-fate" + (loud(B.FATE_TONES[fate]) ? ` tone-${B.FATE_TONES[fate]}` : "") }, ui.icon(B.FATE_ICON[fate]), h("span", null, label));
    // The summary, before anything else: every recorded result with what proves it; when, in which sessions and where; then
    // how many are known to have been there and how everyone came out of it.
    const tally = B.tally(b), endings = B.endings(b);
    const outcomes = b.outcomes.length ? b.outcomes.map(o => h("li", { key: o.side, className: "cc-bt-out" }, ui.badge(o.tone, resultText(ui, b, o)), " ", quoted(o.evidence))) : [h("li", { key: "v", className: "cc-bt-out" }, ui.badge(v.tone, v.label))];
    // By outcome: its icon and how many, then the people, each with the event that tells it; whose side they were on when an
    // outcome befell several. An ongoing battle has ended for nobody yet: only what is recorded so far, if anything.
    const known = tally.count > 0 && (b.status !== "ongoing" || endings.some(g => g.fate !== "unknown"));
    const personLink = pid => h("a", { key: pid, className: "cc-a cc-bt-name", href: ui.href("character", pid) }, person(ui, pid).name);
    const told = new Set(), ended = !known ? null : endings.map(g => { const several = new Set(g.lines.map(l => l.side)).size > 1;
      return h("li", { key: g.fate, className: "cc-bt-end" }, fateEl(g.fate, tb(ui, `fate.${g.fate}`, { count: g.count })), h("span", { className: "cc-sr" }, ": "),
        h("ul", { className: "cc-bt-endl", role: "list" }, g.lines.map((l, i) => { l.personIds.forEach(pid => told.add(`${pid}|${l.eventId}`));
          const from = several && !l.personIds.some(pid => person(ui, pid).name === l.side.label) ? l.side.label : "";
          return h("li", { key: i }, from ? h("span", { className: "cc-bt-from" }, `${from}: `) : null, dotted(l.personIds.map(personLink), `n${i}`, ","), " ", quoted(l.eventId)); }))); });
    const count = tally.count ? ui.fact("character", tb(ui, "known", { count: tally.count }), { cls: "cc-bt-known" }) : null;
    const summary = h("section", { className: "cc-bt-sum", "aria-label": tb(ui, "summary") },
      h("ul", { className: "cc-bt-outs", role: "list", "aria-label": tb(ui, "outcome") }, outcomes),
      h("p", { className: "cc-byline is-marked" }, byline),
      ended ? h("div", { className: "cc-bt-ended" }, h("div", { className: "cc-bt-ended-h" }, h("h2", { className: "cc-plot-k" }, tb(ui, b.status === "ongoing" ? "soFar" : "atEnd")), count),
        h("ul", { className: "cc-bt-ends", role: "list" }, ended)) : count);

    // The linked facts under a participant: a part that is not a confirmed one, when they joined, withdrew or changed sides
    // (`next` = the side they went to), and what proves that they were there, or how it ended for them unless the summary
    // already says so.
    const linksOf = (p, next) => {
      const once = p.leftAt && p.leftAt === p.joinedAt && !next;
      return [p.involvement !== "confirmed" ? tb(ui, `involvement.${p.involvement}`) : null,
        once ? evLink(p.leftAt, said("inAndOut")) : evLink(p.joinedAt, said("joined")),
        once ? null : next ? evLink(p.leftAt, e => tb(ui, "changed", { side: next.side.label, event: ui.title(e) })) : evLink(p.leftAt, said("left")), p.outcome === "unknown" ? evLink(p.evidence, said("tookPart")) : told.has(`${p.personId}|${p.evidence}`) ? null : evLink(p.evidence, said("evidence"))];
    };
    const factsEl = (cls, list) => { const els = list.filter(Boolean); return els.length ? h("p", { className: `cc-bt-pnote ${cls}` }, dotted(els.map((x, i) => h("span", { key: i }, x)), "f")) : null; };
    // A participant: their portrait and name, how the battle ended for them, the facts that prove it beside, the note, and what later events document
    // (the situation the DM recorded on a line of its own; a mere mention is one more fact).
    const participant = p => {
      const who = person(ui, p.personId), at = B.sidesOf(b, p.personId), next = at[at.findIndex(x => x.participant === p) + 1] || null;
      const fate = p.outcome !== "unknown" ? p.outcome : p.leftAt ? "left" : "unknown";
      const how = next && fate === "left" ? fateEl("moved", tb(ui, "fate.moved", { count: 1 })) : fateEl(fate, tb(ui, `personal.${fate}`));
      const { later, mention } = next ? { later: p.later } : afterOf(ui, b, p), named = mention && evLink(mention.eventId, () => tb(ui, "mention", { n: mention.session }));
      const linked = factsEl("cc-bt-pfacts", [...linksOf(p, next), later ? null : named]);
      const after = later ? factsEl("cc-bt-later", [h("span", null, h("b", null, tb(ui, "then")), ` ${later.text} (`, evLink(later.eventId, () => ui.sessLabel(later.session)), ")"), named]) : null;
      const more = p.note || linked || after;
      return h("li", { key: p.personId, className: "cc-bt-p" + (p.involvement !== "confirmed" ? " is-uncertain" : "") + (more ? " is-told" : "") },
        h("a", { className: "cc-bt-one", href: ui.href("character", p.personId) }, h("span", { className: ui.sealCls(who, "sm"), style: ui.seal(who), "aria-hidden": "true" }, ui.mono(who)), h("span", { className: "cc-a" }, who.name)),
        how, linked, p.note ? h("p", { className: "cc-bt-pnote" }, p.note) : null, after);
    };
    const people = (key, list) => (list.length ? h("ul", { key, className: "cc-bt-ppl", role: "list" }, list.map(participant)) : null);
    const sides = b.sides.map(sd => {
      const hid = `cc-bt-${b.id}-${sd.id}`, isPc = p => person(ui, p.personId).kind === "pc", party = sd.participants.filter(isPc);
      return h("section", { key: sd.id, className: "cc-bt-side" + (sd.neutral ? " is-neutral" : ""), "aria-labelledby": hid },
        h("h3", { className: "cc-bt-side-h", id: hid }, h("span", null, sd.label), sd.neutral ? h("span", { className: "cc-badge tone-other" }, tb(ui, "neutral")) : null),
        // How it ended for the side, in the record's own words (the summary has the bare result and what proves it), unless its people's notes say just that.
        b.outcomes.filter(o => o.side === sd.id && o.note && !sd.participants.some(p => p.note === o.note)).map(o => h("p", { key: "o", className: "cc-bt-note cc-bt-out-n" }, h("b", null, `${tb(ui, `result.${o.result}`)}: `), o.note)),
        sd.note ? h("p", { className: "cc-bt-note" }, sd.note) : null,
        // The party's own first; whoever fought beside them did so in this battle, which makes nobody a member.
        party.length && party.length < sd.participants.length
          ? [people("pc", party), h("p", { key: "with", className: "cc-plot-k" }, tb(ui, "withParty")), people("with", sd.participants.filter(p => !isPc(p)))] : people("all", sd.participants));
    });

    const roles = Object.fromEntries(B.MOMENT_ROLES.map(r => [r, tb(ui, `role.${r}`)]));
    const core = b.moments.filter(x => !AROUND.includes(x.role)), bySession = [];
    core.forEach(x => { const no = evOf(ui, x.eventId).session, g = bySession[bySession.length - 1]; if (g && g.no === no) g.list.push(x); else bySession.push({ no, list: [x] }); });
    // A fold: its name and count, and for a session what turned it, so the story reads with every fold closed.
    const fold = (key, label, list, body, open) => h("details", { key, className: "cc-disc cc-bt-fold", open: open || undefined },
      h("summary", null, h("span", { className: "cc-bt-fold-h" }, h("span", null, label, " ", h("span", { className: "n" }, tb(ui, "moments", { count: list.length }))),
        KEY_ROLES.map(r => ({ r, of: list.filter(x => x.role === r) })).filter(x => x.of.length).map(({ r, of }) =>
          h("span", { key: r, className: "cc-bt-key" }, `${roles[r]}: ${of.map(x => tb(ui, "quote", { text: ui.title(evOf(ui, x.eventId)) })).join(", ")}`)))),
      h("div", { className: "cc-disc-b" }, body));
    const around = (role, key) => { const list = b.moments.filter(x => x.role === role); return list.length ? fold(key, tb(ui, key), list, ui.beats(list, { roles }), !core.length) : null; };
    const fight = !core.length ? h("p", { className: "cc-muted" }, tb(ui, b.moments.length ? "onlyAround" : "noMoments"))
      : bySession.length > 1 && core.length > FOLD_OVER ? bySession.map((g, i) => fold(`${g.no}:${i}`, ui.sessLabel(g.no), g.list, ui.beats(g.list, { roles, groupBySession: false })))
        : ui.beats(core, { roles });
    // One span per entry: the page's .cc-bullets lays an entry's children side by side.
    const notes = (list, withPeople) => list.map((x, i) => h("li", { key: i }, h("span", null, x.text, " ",
      withPeople && x.personIds.length ? h("span", { className: "cc-bt-refs" }, h("span", { className: "cc-bt-to" }, `(${tb(ui, "to")} `,
        dotted(x.personIds.map(pid => h("a", { key: pid, className: "cc-a", href: ui.href("character", pid) }, person(ui, pid).name)), `r${i}-`), ")"), " ", source(x.eventId)) : source(x.eventId))));
    const fromEvents = b.eventConsequences.map((x, i) => h("li", { key: `e${i}` }, h("span", null, x.text, " ", source(x.eventId))));
    const quests = b.questIds.map(q => ui.relRow({ ...ui.questRow(m.questById.get(q)), key: q }));
    const arcs = m.arcById ? b.arcIds.map(a => m.arcById.get(a)).filter(Boolean).map(a => { const r = ui.entityRow("arc", a, ""); return ui.relRow({ key: a.id, href: r.href, title: r.title, sub: r.sub }); }) : [];

    // Keyed by battle: another battle's page starts with its folds closed.
    const el = h("article", { key: b.id, className: "cc-bt" },
      h("div", { className: "cc-kick" }, ui.icon("combat"), h("span", { className: "cc-kick-k" }, scaleText(ui, b) || t("kinds.battle")), h("span", { className: "cc-dot cc-kick-k" }), h("span", null, tb(ui, `status.${b.status}`))),
      h("h1", { className: "cc-doc-h", tabIndex: -1, ref: ui.headRef }, b.title),
      summary,
      b.summary ? h("p", { className: "cc-lead" }, b.summary) : null,
      // How it ended first — what changed, what was won —, then who fought and how it went.
      part("consequences", b.consequences.length || fromEvents.length, h2("h", tb(ui, "consequences")),
        b.consequences.length ? h("ul", { className: "cc-bullets" }, notes(b.consequences)) : null,
        fromEvents.length ? h("p", { className: "cc-plot-k" }, tb(ui, "fromEvents")) : null,
        fromEvents.length ? h("ul", { className: "cc-bullets" }, fromEvents) : null),
      part("rewards", b.rewards.length, h2("h", tb(ui, "rewards")), h("ul", { className: "cc-bullets" }, notes(b.rewards, true))),
      part("sides", sides.length, h2("h", [tb(ui, "sides"), " ", h("span", { key: "n", className: "n" }, String(sides.length))]), h("div", { className: "cc-bt-sidegrid" }, sides)),
      part("development", true, h2("h", tb(ui, "development")), around("prelude", "before"), fight, around("aftermath", "after")),
      part("context", b.context, h2("h", tb(ui, "context")), h("p", { className: "cc-prose" }, b.context)),
      part("quests", quests.length, h2("h", tb(ui, "quests")), h("div", { className: "cc-rows" }, quests)),
      part("arcs", arcs.length, h2("h", tb(ui, "arcs")), h("div", { className: "cc-rows" }, arcs)));
    return [{ kindLabel: t("kinds.battle") }, el];
  }

  // ── Blocks on other pages ──────────────────────────────────────────────────
  const line = (ui, key, text) => ui.h("span", { key, className: "cc-bt-line" }, text);   // a line of a row
  const blocks = {
    // Each battle the person fought in: how it ended, the side they were on (both, after a change) and how it ended for them
    // there — in the battle, not today —, what is told of them in it, then what later events document.
    character: (ui, p) => { const list = B.forPerson(ui.model, p); return !list.length ? null : ui.h("section", { className: "cc-bt-block is-character cc-prof-p", "data-blk": "battles" }, ui.panelHead("combat", tb(ui, "block.character"), { n: list.length }), ui.h("div", { className: "cc-ptiles is-one" }, list.map(b => {
      const at = B.sidesOf(b, p.id), { fate, participant } = B.fateOf(b, p.id);
      const { later, mention } = afterOf(ui, b, at.map(x => x.participant).filter(x => x.later).pop() || participant);
      return ui.tile({ key: b.id, href: ui.href("battle", b.id), emblem: "combat", title: b.title }, ui.facts([scaleFact(ui, b), ...resultFacts(ui, b), ui.fact("side", tb(ui, "sideIs", { side: at.map(x => x.side.label).join(" → ") }), { key: "side" }),
        fate === "unknown" ? null : ui.fact(B.FATE_ICON[fate], tb(ui, "inBattle", { fate: lower(tb(ui, `personal.${fate}`)) }), { key: "fate", tone: loud(B.FATE_TONES[fate]) }), whenFact(ui, b)]),
        ...at.map(x => x.participant.note).filter(Boolean).map((note, i) => line(ui, `n${i}`, note)),
        later ? line(ui, "l", `${tb(ui, "then")} ${later.text} (${ui.sessLabel(later.session)})`) : null,
        mention ? line(ui, "m", tb(ui, "mention", { n: mention.session })) : null);
    }))); },
    // What the event was in it.
    event: (ui, ev) => block(ui, "event", B.forEvent(ui.model, ev).map(b => row(ui, b, ui.facts([scaleFact(ui, b), ui.fact("event", tb(ui, `role.${B.roleIn(b, ev.id)}`), { key: "role" }), ...resultFacts(ui, b), sessionsFact(ui, b)])))),
    // The session itself is not said again: only the others it was fought in, or that it only tells of it.
    session: (ui, s) => block(ui, "session", B.forSession(ui.model, s).map(b => row(ui, b, ui.facts([scaleFact(ui, b), ...resultFacts(ui, b), whenFact(ui, b), b.sessionNos.length === 1 ? null : sessionsFact(ui, b), placeFact(ui, b)])))),
    quest: (ui, q) => block(ui, "quest", B.forQuest(ui.model, q).map(b => row(ui, b, factsOf(ui, b)))),
    arc: (ui, a) => block(ui, "arc", B.forArc(ui.model, a).map(b => row(ui, b, factsOf(ui, b)))),
    // The battles fought anywhere inside the place too: those say where.
    place: (ui, pl) => block(ui, "place", B.forPlace(ui.model, pl).map(b => {
      const inside = b.placeIds.includes(pl.id) ? "" : b.placeIds.map(id => ui.model.placeById.get(id)).filter(x => x.ancestorIds.includes(pl.id)).map(x => x.name).join(", ");
      return row(ui, b, ui.facts([scaleFact(ui, b), ...resultFacts(ui, b), inside ? ui.fact("place", tb(ui, "inside", { place: inside }), { key: "inside" }) : null, whenFact(ui, b), sessionsFact(ui, b)]));
    })),
  };

  // A character's page goes to their battles from its top (the block with the detail is at its foot): to the only one there
  // is, else to the list filtered by them — the section's own filter, so it is named, counted and cleared like any other.
  function theirBattles(ui, p) {
    const theirs = B.forPerson(ui.model, p), label = tb(ui, "seeTheirs", { count: theirs.length });
    if (theirs.length < 2) return theirs.length ? ui.action(ui.href("battle", theirs[0].id), "combat", label) : null;
    return ui.h("button", { type: "button", className: "cc-act", onClick: () => { ui.setFind("battles", ""); ui.setLocal({ ...NO_FILTERS, person: p.id, filtersOpen: false }); ui.navigate(ui.viewHref("battles")); } }, ui.icon("combat"), label);
  }

  function searchRow(ui, kind, b) {
    if (kind !== "battle" || !b) return null;
    const v = verdict(ui, b);
    return { title: b.title, sub: facts([v.label, scaleText(ui, b), whole(whenText(ui, b)), whole(sessionsText(ui, b))]), icon: ui.icon(iconOfTone(v.tone)), icoCls: `cc-hitico tone-${v.tone}` };
  }

  Views.register({
    id: "battles", order: 30,
    section: { id: "battles", has: model => B.has(model), render: section },
    details: { battle: { render: detail } },
    actions: { character: theirBattles },
    blocks, searchRow,
  });
})(typeof self !== "undefined" ? self : this);
