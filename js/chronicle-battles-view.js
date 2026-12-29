// ── Chronicle battles — view
// Browser only: the «Combates» / "Battle Log" section (#/battles), a battle's page in the reading pane
// (#/<section>/battle/<id>), the blocks on character, event, session, place, quest and arc pages, the action that leads from
// a character to their battles, and the universal search's row.
// Everything goes through the ui facade (docs/plans/SHARED_ARCHITECTURE.md §7, §12); the data comes from ChronicleBattles.
// The blocks are pure functions of the model and the entity (the reading pane is memoized). The visit state (ui.local) holds the
// section's filters and order, and which part of a battle's page is open (`at`); the words are in ui.findVm("battles").
(function (root) {
  const Views = root.ChronicleViews, B = root.ChronicleBattles;
  if (!Views || !B) return;

  const OWN_FIELDS = ["context", "side", "participant", "later", "moment", "outcome", "consequence", "reward", "scale"];
  const AROUND = ["prelude", "aftermath"], KEY_ROLES = ["turn", "outcome"];
  const PARTY_RESULTS = ["victory", "defeat", "retreat"];
  const NOTES_OPEN = 120;   // what is told of a side's people folds when it is longer than this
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
  // People as figures side by side, with their names for a screen reader; without a size, as large as their place says (css).
  const figs = (ui, ids, size, key) => (ids.length ? ui.h("span", { key, className: "cc-figs", style: size ? { "--fig": `${size}px` } : undefined }, ids.map(id => ui.figure(person(ui, id))),
    ui.h("span", { className: "cc-sr" }, ids.map(id => person(ui, id).name).join(", "))) : null);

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
  // The party's own, when the record calls that side just that, reads as said: «Victoria del grupo».
  const resultText = (ui, b, o) => { const side = B.sideOf(b, o.side).label;
    return side === tb(ui, "party") && PARTY_RESULTS.includes(o.result) ? tb(ui, `partyResult.${o.result}`) : tb(ui, "resultFrom", { side, result: lower(tb(ui, `result.${o.result}`)) }); };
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
  const row = (ui, b, sub) => ui.relRow({ key: b.id, href: ui.href("battle", b.id), title: b.title, sub, emblem: B.emblemOf(b), tone: verdict(ui, b).tone });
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
    if (!all.length) return h("div", { className: "cc-page is-desk cc-bt-page" }, head, h("div", { className: "cc-empty cc-panel" }, tb(ui, "empty")));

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

    // How many ended it each way, the gravest first: an emblem and a number, said whole to a screen reader.
    const pips = b => { const ends = endsOf(b); return ends.length ? h("span", { key: "came", className: "cc-pips cc-bt-pips" }, ends.map((g, i) => { const said = tb(ui, `fate.${g.fate}`, { count: g.count }), e = B.FATE_EMBLEM[g.fate];
      return h("span", { key: g.fate, className: `cc-pip tone-${e}`, title: said }, ui.emblem(e), h("span", { "aria-hidden": "true" }, g.count), h("span", { className: "cc-sr" }, `${i ? ", " : ""}${said}`)); })) : null; };
    // One line per battle (compact): its result's emblem, how it ended for each side, when and where, how many came out of it
    // each way; the party's own at the end.
    const compact = b => {
      const ids = ui.cardIds("battle", b.id), v = verdict(ui, b), [first, ...others] = resultFacts(ui, b);
      return ui.line({ cls: `cc-tile cc-bt-card tone-${v.tone}` + (b.scale === "minor" ? " is-minor" : ""), data: { "data-battle": b.id }, href: ui.href("battle", b.id), ids, icoCls: "cc-sig", icon: ui.emblem(B.emblemOf(b)), kind: v.label,
        title: words ? ui.hl(b.title, words) : b.title, open: ui.isOpen("battle", b.id), current: ui.curOf("battle", b.id), why: why(ui, found.hits.get(b.id), words), end: [
          // Its verdict is read with the title (`kind`), not twice.
          h("span", { key: "f", className: "cc-bt-line1" }, ui.facts([h("span", { key: "v", "aria-hidden": "true" }, first), ...others, scaleFact(ui, b), whenFact(ui, b), placeFact(ui, b)])),
          pips(b), h("span", { key: "who", className: "cc-bt-who" }, figs(ui, b.pcIds))] });
    };
    // The same as a panel of its own (detailed): the result large, what it was about in a clause, and everyone under how they ended it.
    const card = b => {
      const v = verdict(ui, b), hit = found.hits.get(b.id), ids = ui.cardIds("battle", b.id), sums = `${ids.did}-foot`, came = `${ids.did}-came`, ends = endsOf(b), c = ui.M.firstClause(b.summary || "");
      const text = why(ui, hit, words, true) || (words ? ui.hl(b.summary, words) : c.cut ? `${c.text.replace(/[.\s]+$/, "")}…` : c.text);
      // Named like the page's own cards: its title and how it ended; the rest describes it.
      return h("a", { className: `cc-tile cc-bt-card is-full tone-${v.tone}` + (b.scale === "minor" ? " is-minor" : "") + (ui.isOpen("battle", b.id) ? " is-sel" : ""), href: ui.href("battle", b.id), "aria-current": ui.curOf("battle", b.id), "data-battle": b.id,
        "aria-labelledby": ids.lid, "aria-describedby": [b.summary || hit ? ids.did : "", sums, ends.length ? came : ""].filter(Boolean).join(" ") },
        h("span", { className: "cc-sig is-lg", "aria-hidden": "true" }, ui.emblem(B.emblemOf(b))),
        h("span", { className: "cc-bt-card-b" },
          h("span", { className: "cc-ctitle", id: ids.tid }, words ? ui.hl(b.title, words) : b.title), h("span", { className: "cc-bt-res", id: ids.kid }, v.label),
          h("span", { className: "cc-cmeta", id: sums }, ui.facts([scaleFact(ui, b), ...resultFacts(ui, b).slice(1), whenFact(ui, b), sessionsFact(ui, b), placeFact(ui, b)])),
          b.summary || hit ? h("span", { className: "cc-ctext", id: ids.did }, text) : null),
        ends.length ? h("span", { className: "cc-bt-came", id: came }, ends.map(g => { const e = B.FATE_EMBLEM[g.fate];
          return h("span", { key: g.fate, className: `cc-bt-came-g tone-${e}` }, h("span", { className: "cc-bt-came-k" }, ui.emblem(e), h("span", null, tb(ui, `fate.${g.fate}`, { count: g.count }))), h("span", { className: "cc-sr" }, ": "),
            figs(ui, g.lines.flatMap(l => l.personIds), 40), h("span", { className: "cc-sr" }, ". ")); })) : null);
    };
    const none = shown.length ? null : h("div", { className: "cc-empty cc-panel" },
      h("p", { style: { margin: "0 0 4px" } }, found.searching ? tb(ui, "none") : tb(ui, "noneFiltered")),
      found.searching ? h("button", { type: "button", className: "cc-linkbtn", onClick: find.onClear }, t("find.clear")) : null, " ",
      active ? clearFilters("cc-linkbtn") : null, " ",
      found.searching ? h("button", { type: "button", className: "cc-linkbtn", onClick: () => ui.openSearch(query.trim()) }, t("find.searchAll")) : null);
    return h("div", { className: "cc-page is-desk cc-bt-page" }, head, toolbar, ui.isMobile ? sort : null, results,
      shown.length ? h("ul", { className: "cc-list cc-bt-list", role: "list" }, shown.map(b => h("li", { key: b.id }, ui.view === "detailed" ? card(b) : compact(b)))) : null, none);
  }

  // How everyone came out of it, by outcome (B.endings). A battle under way has ended for nobody yet: only what is recorded so far.
  const endsOf = b => { const g = B.endings(b); return b.status !== "ongoing" || g.some(x => x.fate !== "unknown") ? g : []; };

  // ── A battle's page ────────────────────────────────────────────────────────
  // Its result, large; when, where and in which sessions; then its parts, one at a time (ui.tabs): how everyone came out of it,
  // the sides, how it went, what came of it. A part with nothing to tell has no tab, and a single one needs none.
  function detail(ui, id) {
    const m = ui.model, b = m.battleById && m.battleById.get(String(id));
    if (!b) return null;
    const h = ui.h, t = ui.t, v = verdict(ui, b);
    const evLink = (eid, label) => { const e = evOf(ui, eid); return e ? h("a", { className: "cc-a", href: ui.href("event", e.id) }, label ? label(e) : ui.title(e)) : null; };
    const quote = eid => tb(ui, "quote", { text: ui.title(evOf(ui, eid)) });
    // The event behind a statement, after it: a source, in smaller type than what it proves.
    const quoted = eid => (evOf(ui, eid) ? h("span", { className: "cc-bt-ev" }, evLink(eid, () => quote(eid))) : null);
    const dotted = (els, key) => els.flatMap((el, i) => (i ? [h("span", { key: `${key}${i}`, className: "cc-sep" }, "·"), el] : [el]));
    const part = (key, cond, ...kids) => (cond ? h("div", { key, className: `cc-bt-part cc-bt-${key}` }, ...kids) : null);
    const said = key => e => tb(ui, key, { event: ui.title(e) });
    const tones = o => `tone-${o.tone}`;

    const short = ui.isMobile && b.sessionNos.length > 1;     // several sessions beside the day, on a phone's one line
    const sessions = B.sessionsOf(b).map(no => h("a", { key: `s${no}`, className: "cc-a" + (short ? " cc-bt-short" : ""), href: ui.href("session", no), "aria-label": short ? sessionName(ui, b, no) : undefined }, short ? t("common.sessionShort", { n: no }) : sessionName(ui, b, no)));
    const places = b.placeIds.map(pid => h("a", { key: pid, className: "cc-a", href: ui.href("place", pid) }, m.placeById.get(pid).name));
    const Cal = calendar(), s = span(b), calHref = Cal && b.when && b.when.from != null ? ui.viewHref("chronicle", "calendar", Cal.dateKey(b.when.from)) : null;
    // When (the calendar's date and a link to its day when the calendar is loaded), at which sessions and where: three things, each after its mark.
    const dateLabel = Cal && s && typeof Cal.labelFor === "function" ? [...new Set([s.from, s.to])].map(d => Cal.labelFor(m, d, "date")).filter(Boolean).join(" – ") : "";
    const when = whenText(ui, b) + (dateLabel ? ` (${dateLabel})` : ""), boundId = !s && b.bound ? b.bound.before || b.bound.after : null;
    const byline = dotted([[[calHref ? h("a", { key: "w", className: "cc-a", href: calHref, title: tb(ui, "calendar") }, when)
      : boundId ? h("a", { key: "w", className: "cc-a", href: ui.href("event", boundId), title: said("evidence")(evOf(ui, boundId)) }, when) : h("span", { key: "w" }, when)], "calendar"],
      [sessions, "session"], [places.length ? places : [h("span", { key: "np" }, tb(ui, "noPlace"))], "place"]]
      .filter(([els]) => els.length).map(([els, icon]) => h("span", { key: icon, className: "cc-by" }, ui.icon(icon), dotted(els, icon))), "by");

    // The banner: how it ended, in words as large as its emblem, whose result it is and the event that tells it; the other sides'
    // recorded results under it. A side without one is not said to have won or lost here.
    const outcomes = b.outcomes.length && b.status !== "ongoing" ? b.outcomes : null;
    const banner = ui.entryHead({ emblem: B.emblemOf(b), tone: v.tone, cls: "cc-bt-banner", title: b.title,
      kick: [h("span", { key: "k", className: "cc-kick-k" }, scaleText(ui, b) || t("kinds.battle")), h("span", { key: "d", className: "cc-dot cc-kick-k" }), h("span", { key: "s" }, tb(ui, `status.${b.status}`))] },
      h("ul", { className: "cc-bt-outs", role: "list", "aria-label": tb(ui, "outcome") }, outcomes ? outcomes.map((o, i) => h("li", { key: o.side, className: `cc-bt-out ${tones(o)}` },
        i ? ui.emblem(o.tone) : null, h("span", { className: "cc-bt-res" }, resultText(ui, b, o)), " ", quoted(o.evidence))) : h("li", { key: "v", className: "cc-bt-out" }, h("span", { className: "cc-bt-res" }, v.label))));

    // ── How each one came out ── a board: one group per outcome, its emblem, its words and how many; everyone in it as a figure
    // with their name, and the event that tells it. Whose side they were on, when an outcome befell several.
    const mark = fate => B.FATE_EMBLEM[fate];
    const token = (pid, fate, more) => ui.token(person(ui, pid), { mark: fate === "survived" || fate === "unknown" ? null : mark(fate) }, more);
    const ends = endsOf(b), told = new Set(), known = b.personIds.length;
    const board = ends.map(g => { const several = new Set(g.lines.map(l => l.side)).size > 1;
      return h("li", { key: g.fate, className: `cc-bt-end tone-${mark(g.fate)}`, style: { "--n": g.count } },
        h("div", { className: "cc-bt-fate" }, h("span", { className: "cc-sig", "aria-hidden": "true" }, ui.emblem(mark(g.fate))), h("span", null, tb(ui, `fate.${g.fate}`, { count: g.count }))), h("span", { className: "cc-sr" }, ": "),
        h("ul", { className: "cc-bt-endl", role: "list" }, g.lines.map((l, i) => { l.personIds.forEach(pid => told.add(`${pid}|${l.eventId}`));
          const from = several && !l.personIds.some(pid => person(ui, pid).name === l.side.label) ? l.side.label : "";
          return h("li", { key: i, style: { "--n": l.personIds.length } }, from ? h("span", { className: "cc-bt-from" }, from, h("span", { className: "cc-sr" }, ": ")) : null,
            h("div", { className: "cc-bt-toks" }, l.personIds.map(pid => token(pid, g.fate))), quoted(l.eventId)); }))); });
    // What later events document of them, apart from how the battle ended: the situation the DM recorded, or only where they are last named.
    const laters = [...new Set(ends.flatMap(g => g.lines.flatMap(l => l.personIds)))].map(pid => {
      const at = B.sidesOf(b, pid).map(x => x.participant).filter(x => x.later).pop() || B.fateOf(b, pid).participant;
      return { p: person(ui, pid), ...afterOf(ui, b, at) }; }).filter(x => x.later || x.mention);
    const later = laters.length ? h("section", { key: "later", className: "cc-bt-laters" }, h("h2", { className: "cc-prof-h" }, tb(ui, "afterwards")),
      h("ul", { className: "cc-bt-later-l", role: "list" }, laters.map(({ p, later: l, mention }) => h("li", { key: p.id, className: "cc-bt-later" }, ui.figure(p, { size: 40 }),
        h("div", null, h("a", { className: "cc-a cc-bt-later-n", href: ui.href("character", p.id) }, p.name), l ? h("p", null, l.text) : null,
          h("span", { className: "cc-bt-refs" }, l ? evLink(l.eventId, () => ui.sessLabel(l.session)) : null, l && mention ? h("span", { className: "cc-sep" }, "·") : null, mention ? evLink(mention.eventId, () => tb(ui, "mention", { n: mention.session })) : null)))))) : null;
    const count = known ? ui.fact("character", tb(ui, "known", { count: known }), { cls: "cc-bt-known" }) : null;
    // What it was about: after everyone's outcome or, while it has ended for nobody, before the parts.
    const story = b.summary ? h("div", { key: "sum", className: "cc-bt-story" }, ui.more(b.summary, { key: b.id, cls: "cc-lead" })) : null;
    const outcome = !ends.length ? [] : [h("div", { key: "ended", className: "cc-bt-ended" }, h("div", { className: "cc-bt-ended-h" }, h("h2", { className: "cc-prof-h" }, tb(ui, b.status === "ongoing" ? "soFar" : "atEnd")), count),
      h("ul", { className: "cc-bt-ends", role: "list" }, board)), later, story].filter(Boolean);

    // ── The sides ── the first against the others (whoever is neutral, under them): each its name, its recorded result, its people
    // as figures, who joined or withdrew and when; then what each one did, folded when it is long.
    const pname = pid => person(ui, pid).name;
    const movesOf = p => {
      const at = B.sidesOf(b, p.personId), next = at[at.findIndex(x => x.participant === p) + 1] || null, once = p.leftAt && p.leftAt === p.joinedAt && !next;
      const one = (key, emblem, eid, label) => (evOf(ui, eid) ? h("li", { key: `${p.personId}:${key}` }, ui.emblem(emblem), h("span", null, h("b", null, pname(p.personId)), " ", evLink(eid, e => lower(label(e))))) : null);
      return [once ? one("both", "join", p.leftAt, said("inAndOut")) : one("in", "join", p.joinedAt, said("joined")),
        once ? null : next ? one("side", "faction", p.leftAt, e => tb(ui, "changed", { side: next.side.label, event: ui.title(e) })) : one("out", "retreat", p.leftAt, said("left")),
        told.has(`${p.personId}|${p.evidence}`) ? null : one("told", "note", p.evidence, said(p.outcome === "unknown" ? "tookPart" : "evidence"))].filter(Boolean);
    };
    const participant = p => {
      const at = B.sidesOf(b, p.personId), next = at[at.findIndex(x => x.participant === p) + 1] || null, own = p.outcome !== "unknown" ? p.outcome : p.leftAt ? "left" : "unknown", fate = next && own === "left" ? "moved" : own;
      return h("li", { key: p.personId, className: "cc-bt-p" + (p.involvement !== "confirmed" ? " is-uncertain" : "") },
        token(p.personId, fate, h("span", { className: "cc-sr" }, `, ${fate === "moved" ? tb(ui, "fate.moved", { count: 1 }) : tb(ui, `personal.${fate}`)}`)),
        p.involvement !== "confirmed" ? h("span", { className: "cc-bt-inv" }, tb(ui, `involvement.${p.involvement}`)) : null);
    };
    const people = (key, list) => (list.length ? h("ul", { key, className: "cc-bt-ppl", role: "list" }, list.map(participant)) : null);
    const sideEl = sd => {
      const hid = `cc-bt-${b.id}-${sd.id}`, isPc = p => person(ui, p.personId).kind === "pc", party = sd.participants.filter(isPc), res = outcomes ? outcomes.filter(o => o.side === sd.id) : [];
      const moves = sd.participants.flatMap(movesOf), notes = sd.participants.filter(p => p.note && !res.some(o => o.note === p.note));
      const list = notes.length ? h("ul", { className: "cc-bt-told", role: "list" }, notes.map(p => h("li", { key: p.personId }, h("b", null, `${pname(p.personId)}: `), p.note))) : null;
      return h("section", { key: sd.id, className: "cc-bt-side" + (sd.neutral ? " is-neutral" : ""), "aria-labelledby": hid },
        h("h2", { className: "cc-bt-side-h", id: hid }, h("span", null, sd.label), sd.neutral ? h("span", { className: "cc-badge tone-other" }, tb(ui, "neutral")) : null),
        // How it ended for the side, in the record's own words; without a recorded result, just that.
        res.length ? res.map(o => h("p", { key: o.result, className: `cc-bt-side-r ${tones(o)}` }, ui.emblem(o.tone), h("span", null, h("b", null, tb(ui, `result.${o.result}`)), o.note ? ` · ${o.note}` : "")))
          : sd.neutral || !outcomes ? null : h("p", { className: "cc-bt-side-r is-none" }, tb(ui, "noOutcome")),
        sd.note ? h("p", { className: "cc-bt-note" }, sd.note) : null,
        // The party's own first; whoever fought beside them did so in this battle, which makes nobody a member.
        party.length && party.length < sd.participants.length
          ? [people("pc", party), h("p", { key: "with", className: "cc-plot-k" }, tb(ui, "withParty")), people("with", sd.participants.filter(p => !isPc(p)))] : people("all", sd.participants),
        moves.length ? h("ul", { className: "cc-bt-moves", role: "list" }, moves) : null,
        notes.reduce((n, p) => n + p.note.length, 0) > NOTES_OPEN ? h("details", { className: "cc-disc is-plain" }, h("summary", null, h("span", null, tb(ui, "whatEach"), " ", h("span", { className: "n" }, notes.length))), list) : list);
    };
    const against = b.sides.filter(sd => !sd.neutral), beside = b.sides.filter(sd => sd.neutral);
    const sides = b.sides.length ? h("div", { key: "g", className: "cc-bt-sidegrid" + (against.length > 1 ? " is-vs" : "") }, against.length ? sideEl(against[0]) : null,
      against.length > 1 ? h("span", { className: "cc-bt-vs", "aria-hidden": "true" }, tb(ui, "vs")) : null,
      against.length > 1 ? h("div", { className: "cc-bt-others" }, against.slice(1).map(sideEl)) : null, beside.map(sideEl)) : null;

    // ── How it went ── its moments with what each one was; a session's fold says what turned it.
    const roles = Object.fromEntries(B.MOMENT_ROLES.map(r => [r, tb(ui, `role.${r}`)])), markOf = ref => { const e = B.momentEmblem(b, ref.role); return e ? ui.emblem(e) : null; };
    const beats = (list, o) => ui.beats(list, { roles, mark: markOf, ...o });
    const core = b.moments.filter(x => !AROUND.includes(x.role)), bySession = [];
    core.forEach(x => { const no = evOf(ui, x.eventId).session, g = bySession[bySession.length - 1]; if (g && g.no === no) g.list.push(x); else bySession.push({ no, list: [x] }); });
    const fold = (key, label, list, body, open) => h("details", { key, className: "cc-disc cc-bt-fold", open: open || undefined },
      h("summary", null, h("span", { className: "cc-bt-fold-h" }, h("span", null, label, " ", h("span", { className: "n" }, tb(ui, "moments", { count: list.length }))),
        KEY_ROLES.map(r => ({ r, of: list.filter(x => x.role === r) })).filter(x => x.of.length).map(({ r, of }) =>
          h("span", { key: r, className: "cc-bt-key" }, markOf({ role: r }), h("span", null, `${roles[r]}: ${of.map(x => quote(x.eventId)).join(", ")}`))))),
      h("div", { className: "cc-disc-b" }, body));
    const around = (role, key) => { const list = b.moments.filter(x => x.role === role); return list.length ? fold(key, tb(ui, key), list, beats(list), !core.length) : null; };
    const fight = !core.length ? h("p", { key: "none", className: "cc-muted" }, tb(ui, b.moments.length ? "onlyAround" : "noMoments"))
      : bySession.length > 1 && core.length > FOLD_OVER ? bySession.map((g, i) => fold(`${g.no}:${i}`, ui.sessLabel(g.no), g.list, beats(g.list, { groupBySession: false })))
        : beats(core);
    const development = [b.context ? h("div", { key: "ctx", className: "cc-well cc-bt-context" }, h("h2", { className: "cc-plot-k" }, tb(ui, "context")), h("p", { className: "cc-prose" }, b.context)) : null,
      around("prelude", "before"), fight, around("aftermath", "after")];

    // ── What came of it ── each consequence and reward in the record's words, and the event that tells it: the tile opens it.
    const came = (emblem, list) => h("ul", { className: "cc-bt-tiles", role: "list" }, list.map((x, i) => { const e = evOf(ui, x.eventId), whose = x.personIds || [];
      const body = [ui.emblem(emblem, { key: "e" }), h("span", { key: "b", className: "cc-bt-tile-b" }, h("span", null, x.text),
        whose.length ? h("span", { className: "cc-bt-to" }, figs(ui, whose, 26), h("span", { "aria-hidden": "true" }, `${tb(ui, "to")} ${whose.map(pname).join(", ")}`)) : null,
        e ? h("span", { className: "cc-bt-src" }, quote(e.id)) : null)];
      return h("li", { key: i }, e ? h("a", { className: "cc-tile", href: ui.href("event", e.id) }, body) : h("div", { className: "cc-well" }, body)); }));
    const headed = (emblem, key, list) => (list.length ? h("section", { key, className: `cc-bt-${key}` }, h("h2", { className: "cc-prof-h" }, tb(ui, key)), came(emblem, list)) : null);
    const changed = b.consequences.length + b.eventConsequences.length + b.rewards.length;
    const consequences = [headed("consequence", "consequences", b.consequences), headed("consequence", "fromEvents", b.eventConsequences), headed("reward", "rewards", b.rewards)];

    const pages = [
      outcome.length ? { id: "outcome", label: tb(ui, "role.outcome"), emblem: "survived", body: outcome } : null,
      sides ? { id: "sides", label: tb(ui, "sides"), emblem: "combat", n: b.sides.length, body: [sides] } : null,
      { id: "development", label: tb(ui, "development"), emblem: "turning", n: b.moments.length || null, body: development },
      changed ? { id: "consequences", label: tb(ui, "consequences"), emblem: "consequence", n: changed, body: consequences } : null].filter(Boolean);
    const at = ui.route.tab, tab = pages.some(p => p.id === at) ? at : pages[0].id, tid = `cc-bt-${b.id}`;     // the open one is in the address; the first has none
    const parts = pages.length < 2 ? part(pages[0].id, true, ...pages[0].body)
      : [ui.tabs({ id: tid, label: tb(ui, "parts"), on: tab, cls: "cc-doctabs cc-bt-tabs", pick: x => ui.openTab(x === pages[0].id ? null : x), tabs: pages.map(({ id: pid, label, emblem, n }) => ({ id: pid, label, emblem, n, href: ui.tabHref(pid === pages[0].id ? null : pid) })) }),
        ...pages.map(p => ui.tabPanel({ id: tid, tab: p.id, on: p.id === tab, cls: `cc-bt-part cc-bt-${p.id}` }, ...p.body))];
    const quests = b.questIds.map(q => ui.relRow({ ...ui.questRow(m.questById.get(q)), key: q, emblem: "quest" }));
    const arcs = m.arcById ? b.arcIds.map(a => m.arcById.get(a)).filter(Boolean).map(a => { const r = ui.entityRow("arc", a, ""); return ui.relRow({ key: a.id, href: r.href, title: r.title, sub: r.sub, emblem: "arc" }); }) : [];
    const h2 = (icon, label) => h("h2", { key: "h", className: "cc-h2" }, ui.icon(icon), label);

    // Keyed by battle: another battle's page starts with its folds closed.
    const el = h("article", { key: b.id, className: "cc-bt" }, banner, h("p", { className: "cc-byline is-marked" }, byline), ends.length ? null : story, parts,
      part("quests", quests.length, h2("quest", tb(ui, "quests")), h("div", { className: "cc-rows" }, quests)),
      part("arcs", arcs.length, h2("arc", tb(ui, "arcs")), h("div", { className: "cc-rows" }, arcs)));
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
