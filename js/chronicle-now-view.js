// ── Chronicle now — view: «Ahora» / "Now" (#/now), the situation at a glance in the order it is asked at the table
// Browser only. Each thing is a link to the entry it comes from; ChronicleNow.nowOf(model) derives all of it. What is not
// recorded is said to be so, never presented as fact; a block with nothing recorded is left out; what has a deadline or is
// under way lies behind no tab and no fold. What the reader opens is kept for the visit (ui.local: `open` by key, `tab`).
(function (root) {
  const Views = root.ChronicleViews, N = root.ChronicleNow;
  if (!Views || !N) return;

  // The month as a ring: a tick for each of its days, those gone in gold, today lit, the next recorded deadline in ember, and
  // the campaign's day inside. Only drawn: the words beside it say all of it.
  function wheel(h, month, day, word, title) {
    const tick = d => {
      const now = d === month.date, due = d === month.due, a = ((d - 1) / month.days) * 2 * Math.PI - Math.PI / 2;
      const at = r => `${(80 + r * Math.cos(a)).toFixed(1)} ${(80 + r * Math.sin(a)).toFixed(1)}`;
      return h("path", { key: d, className: [d < month.date && "is-past", now && "is-now", due && "is-due"].filter(Boolean).join(" ") || undefined, d: `M${at(now || due ? 57 : 64)}L${at(74)}` });
    };
    return h("span", { key: "wheel", className: "cc-now-wheel", "aria-hidden": "true", title },
      h("svg", { viewBox: "0 0 160 160", focusable: "false" }, h("circle", { cx: 80, cy: 80, r: 79 }), h("circle", { className: "is-hub", cx: 80, cy: 80, r: 50 }), Array.from({ length: month.days }, (x, i) => tick(i + 1))),
      h("span", { className: "cc-now-wheel-d" }, h("span", null, word), h("b", null, day)));
  }

  // Camps of one stand side by side on a phone; the one left without a pair takes the whole row.
  function widen(camps) {
    let single = null;
    camps.forEach(c => { if (c.size > 1) { if (single) single.wide = true; single = null; } else single = single ? null : c; });
    if (single) single.wide = true;
    return camps;
  }

  let lit;     // the light on the block a number led to

  function renderSection(ui) {
    const { h, t, model: m, M } = ui, now = N.nowOf(m), PAGE = "cc-page is-desk cc-now";
    if (!now || now.through == null) return h("div", { className: PAGE }, ui.sectionHead(t("now.title")), h("section", { className: "cc-panel" }, h("div", { className: "cc-empty" }, t("now.empty"))));
    const n = now.through, phone = ui.isMobile, narrow = ui.sheets;      // a phone, upright or on its side

    const a = (href, label, key) => h("a", { key: key || href, className: "cc-a", href }, label);
    const sr = (...text) => h("span", { className: "cc-sr" }, ...text);
    const sess = no => ui.sessLabel(no).replace(/ /g, "\u00a0");      // a session never loses its number at the end of a line
    const person = id => m.personById.get(id), nameOf = id => (person(id) || { name: id }).name;
    const names = ids => new Intl.ListFormat(ui.lang, { type: "conjunction" }).format(ids.map(nameOf));
    const parts = list => list.filter(Boolean).join(" · ");           // plain spaces: these lines hold sentences, which must wrap
    // What is short on screen is whole for a screen reader and the mouse.
    const inFew = (short, full) => (short === full ? short : h("span", { key: "f", title: full }, h("span", { "aria-hidden": "true" }, short), sr(full)));
    const crest = () => h("span", { className: "cc-seal is-party cc-now-crest", "aria-hidden": "true" });

    // What opens in place: a button that names it and remembers the reader's choice; and a fold, for a phone.
    const opened = ui.local.open || {}, isOpen = key => !!opened[key];
    const keep = (key, on) => { if (isOpen(key) !== on) ui.setLocal(l => ({ open: { ...l.open, [key]: on } })); };
    const toggle = (key, dom, cls, ...label) => h("button", { key: "more", type: "button", className: `cc-now-more ${cls}`, "aria-expanded": isOpen(key) ? "true" : "false", "aria-controls": dom, onClick: () => keep(key, !isOpen(key)) }, ...label, h("span", { className: "cc-caret", "aria-hidden": "true" }));
    // To a block of this page: into view, with the focus on it, lit once.
    const goTo = dom => {
      const el = document.getElementById(dom), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
      el.scrollIntoView({ block: el.offsetHeight > el.closest(".cc-main").clientHeight ? "start" : "nearest", behavior: still ? "auto" : "smooth" }); el.focus({ preventScroll: true });
      if (lit) lit.cancel();
      lit = still ? null : el.animate({ opacity: [0, 1, 0] }, { duration: 900, pseudoElement: "::after" });
    };
    const block = (key, cls, ...body) => h("section", { key, id: `cc-now-${key}`, className: `cc-now-b is-${key} ${cls}`, tabIndex: -1, "aria-labelledby": `cc-now-${key}-h` }, ...body);

    // The head: the narrative date (its day on the calendar) on the wheel of its month, what the logs wrote for that day where
    // it is another date, and through which session all of this holds.
    const d = now.date, Cal = M.peer("calendar"), about = d && d.precision === "approximate", drawn = !!(d && now.month && d.label);
    const day = d ? t(about ? "common.dayApprox" : "common.day", { n: d.day }) : t("common.dateUnknown");
    const dateIn = drawn ? [h("span", { key: "d", className: "cc-sr" }, `${day}, `), d.label] : [day, d && d.label ? h("span", { key: "l", className: "cc-now-date-l" }, " ", d.label) : null];
    const head = h("section", { key: "head", className: "cc-panel is-featured cc-now-head" }, drawn ? wheel(h, now.month, d.day, `${about ? "≈ " : ""}${t("now.day")}`, t(now.month.due ? "now.wheelDue" : "now.wheel", { day: now.month.date, days: now.month.days, due: now.month.due })) : null,
      h("div", { className: "cc-now-when" }, h("h1", { className: "cc-now-h" }, t("now.title")),
        d && Cal && typeof Cal.dateKey === "function" ? h("a", { className: "cc-now-date", href: ui.viewHref("chronicle", "calendar", Cal.dateKey(d.day)) }, ...dateIn) : h("span", { className: "cc-now-date" }, ...dateIn),
        d && d.recorded ? h("p", { className: "cc-now-wrote" }, t("calendar.recordedAs", { date: d.recorded })) : null,
        h("p", { className: "cc-now-through" }, ui.emblem("session"), t("now.through", { n }))));

    // How much there is, counted without any filter, each number the way to exactly what it counts (ui.linkTo clears what was
    // left there): the open commitments below, the active quests, the arcs under way, and the places of the party, below too.
    const g = now.group, toQuests = ui.linkTo("quests", { status: "active" }), toArcs = ui.linkTo("arcs", m.arcs && m.arcs.some(x => x.status !== "active") ? { status: "active" } : null);
    const stat = (key, emblem, tone, count, to) => {
      if (!count) return null;
      const cls = `cc-tile cc-now-stat tone-${tone}`, inner = [ui.emblem(emblem, { key: "e" }), h("b", { key: "n", "aria-hidden": "true" }, count), h("span", { key: "w", "aria-hidden": "true" }, t(`now.count.${key}`, { count })), h("span", { key: "sr", className: "cc-sr" }, t(`now.count.${key}Full`, { count }))];
      return h("li", { key }, typeof to === "string" ? h("button", { type: "button", className: cls, onClick: () => goTo(to) }, inner) : h("a", { className: cls, ...to }, inner));
    };
    const stats = h("nav", { key: "stats", className: "cc-now-stats", "aria-label": t("now.glance") }, h("ul", { role: "list" },
      stat("commitments", "commitment", "urgent", now.commitments.length, "cc-now-deadlines"), stat("quests", "quest", "info", now.quests.length, toQuests),
      stat("arcs", "arc", "story", now.arcs.length, toArcs), stat(g.confirmed ? "places" : "lastPlaces", "place", "good", g.places.length, "cc-now-party")));

    // 1 · What has a recorded deadline (or is recorded as overdue), never folded: the only urgency the records know. For each
    // group, once, who demands it, when and who answers for it; then a tile for each thing owed, the way to its page. Its short
    // name is on screen; the recorded title, whole, for a screen reader and the mouse.
    const byId = new Map(now.commitments.map(c => [c.id, c])), stateOf = id => byId.get(id).state, late = s => (s.display === "pending" ? "" : s.label);
    const owed = id => {
      const c = m.commitmentById.get(id), short = c.short || c.title, no = c.icon === "page" ? (/\d+/.exec(short) || [""])[0] : "";      // a numbered page has its number on it
      return { href: ui.href("commitment", id), title: c.title, long: short.length > 28, emblem: ui.emblem(c.icon || "commitment", { key: "e", mark: no && no.length < 4 ? no : undefined }),
        name: h("span", { key: "n", className: "cc-now-name" }, short, short === c.title ? null : sr(`: ${c.title}`)) };
    };
    const whose = (ids, said) => {
      const label = t("calendar.responsible", { count: ids.length || 1 });
      return h("span", { key: "who", className: `cc-now-who${ids.length ? "" : " is-unknown"}` },
        ids.length ? h("span", { className: said ? "cc-now-who-l" : "cc-sr" }, h("span", null, label), sr(": "), h("b", null, ids.map(nameOf).join(t("common.listSep")))) : [h("span", { key: "sr", className: "cc-sr" }, `${label}: `), t("calendar.whoUnknown")],
        ids.length ? h("span", { className: "cc-figs" }, ids.map(id => ui.figure(person(id)))) : null);
    };
    // What is late says so in words too, where the deadline's own do not (one recorded as overdue with no known day).
    const dueOf = s => (!s.dueText && late(s) ? ui.badge(s.tone, s.label) : ui.dueFact(s));
    const pressing = id => !!stateOf(id).dueText || !!late(stateOf(id));
    const dueGroup = x => {
      const cls = `cc-now-g${x.ids.some(id => late(stateOf(id))) ? " is-late" : ""}`, first = stateOf(x.ids[0]);
      if (!x.by) { const c = owed(x.ids[0]); return h("article", { key: x.key, className: `${cls} is-one` }, h("a", { className: "cc-tile cc-now-gh", href: c.href, title: c.title }, c.emblem, h("span", { className: "cc-now-gt" }, dueOf(first), h("h3", null, c.name)), whose(x.ownerIds, true))); }
      const quest = x.by.kind === "quest", things = x.ids.map(owed);
      return h("article", { key: x.key, className: cls },
        h("div", { className: "cc-now-gh" }, quest ? h("span", { className: "cc-sig" }, ui.emblem("quest")) : ui.figure(person(x.by.id)),
          h("div", { className: "cc-now-gt" }, x.sameDue ? dueOf(first) : null, h("h3", null, h("a", { href: ui.href(quest ? "quest" : "character", x.by.id) }, x.title))), whose(x.ownerIds, true)),
        h("ul", { className: `cc-now-demands${things.some(c => c.long) ? " is-long" : ""}`, role: "list", style: { "--n": Math.min(things.length, 4) } }, x.ids.map((id, i) => {
          const c = things[i], s = stateOf(id);
          return h("li", { key: id }, h("a", { className: `cc-tile cc-now-demand${late(s) ? " is-late" : ""}`, href: c.href, title: c.title }, c.emblem, x.sameDue ? c.name : h("span", { className: "cc-now-demand-b" }, c.name, dueOf(s))));
        })));
    };
    const dated = now.deadlines.filter(x => x.ids.some(pressing)), undated = now.deadlines.filter(x => !x.ids.some(pressing)).flatMap(x => x.ids);
    // What is owed with no deadline known: in the same place, under a line that says how many; folded on a phone only while
    // something with a deadline stands over it.
    const minis = () => h("ul", { key: "minis", className: "cc-now-minis", role: "list" }, undated.map(id => { const c = owed(id); return h("li", { key: id }, h("a", { className: "cc-tile cc-now-mini", href: c.href, title: c.title }, c.emblem, c.name, whose(byId.get(id).ownerIds))); }));
    const noDate = h("span", { className: "cc-now-l" }, inFew(t("fact.noDeadline"), t("fact.noDeadlineFull")));
    const someday = !undated.length ? null
      : phone && dated.length ? h("details", { key: "undated", className: "cc-disc cc-now-undated", open: isOpen("undated"), onToggle: e => keep("undated", e.currentTarget.open) },
        h("summary", null, noDate, h("span", { className: "cc-ph-n" }, undated.length), h("span", { className: "cc-now-peek", "aria-hidden": "true" }, undated.slice(0, 4).map(id => h("span", { key: id }, owed(id).emblem)))), minis())
      : h("div", { key: "undated", className: "cc-now-undated" }, noDate, minis());
    // The one who demands it all, faint behind the panel.
    const lone = dated.length === 1 && dated[0].by && dated[0].by.kind === "character" ? person(dated[0].by.id) : null;
    const deadlines = now.deadlines.length || now.settled.length ? block("deadlines", `cc-panel${dated.length ? " is-ember is-featured" : ""}${dated.length === 1 && dated[0].by && undated.length && undated.length < 3 ? " is-beside" : ""}`,
      lone ? h("span", { className: "cc-now-wmark", "aria-hidden": "true" }, ui.emblem(ui.personEmblem(lone))) : null,
      dated.length === 1 ? h("h2", { id: "cc-now-deadlines-h", className: "cc-sr" }, `${t("now.deadlines")} (${now.commitments.length})`) : ui.panelHead("commitment", t("now.deadlines"), { id: "cc-now-deadlines-h", n: now.commitments.length || null }),
      dated.length ? h("div", { className: "cc-now-dated" }, dated.map(dueGroup)) : null, someday,
      now.settled.length ? h("p", { className: "cc-now-src is-links" }, t("now.settled", { n }), " ", now.settled.map((x, i) => h("span", { key: x.id }, i ? " · " : "", a(ui.href("commitment", x.id), m.commitmentById.get(x.id).title), ` (${x.state.label})`))) : null) : null;

    // 2 · A battle still under way, when the log records one: never behind a tab.
    const item = (key, href, emblem, title, sub, end, tone) => h("li", { key }, h("a", { className: `cc-tile cc-now-item tone-${tone}`, href }, ui.emblem(emblem), h("span", { className: "cc-now-item-b" }, h("span", { className: "cc-now-name" }, title), sub ? h("span", { className: "cc-now-src" }, sub) : null), end));
    const ongoing = now.ongoing.length ? block("ongoing", "cc-panel", ui.panelHead("combat", t("now.ongoing"), { id: "cc-now-ongoing-h", tone: "danger", n: now.ongoing.length }),
      h("ul", { className: "cc-now-items", role: "list" }, now.ongoing.map(id => item(id, ui.href("battle", id), "combat", m.battleById.get(id).title, "", null, "danger")))) : null;

    // 3 · The party: a camp for each place, with whoever is there; those it does not record as together, told apart by a dashed
    // line and its words. Each one is the way to their page; the numbers of what is theirs are a button of its own, which opens
    // it in place with what the log says of them.
    const pcOf = new Map(now.party.map(p => [p.id, p])), log = g.confirmed ? "Log" : "", onePlace = g.state === "together" || g.state === "samePlace";
    const old = no => (no != null && no !== n ? ` (${sess(no)})` : "");
    const missing = g.unknown.length ? t("now.group.missingN", { count: g.unknown.length }) : "";
    const stateText = !g.places.length ? t("now.group.nowhere") : t(`now.group.${g.state}${onePlace ? log : ""}`, { n: g.places.length });
    // In few words: in how many places (the last known, when the log does not say it), and how many it leaves nowhere.
    const stateFew = !g.places.length || (onePlace && !missing) ? stateText : [g.confirmed ? t("now.group.severalShort", { count: g.places.length }) : t("now.count.lastPlaces", { count: g.places.length }), missing].filter(Boolean).join(" · ");
    // With whom, of those left in one place as more than one group (all of them together: the heading says it).
    const beside = new Map(g.places.flatMap(p => (p.groups.length < 2 && g.state === "together" ? [] : p.groups.flatMap(x => x.characterIds.map(id => [id,
      x.characterIds.length > 1 ? t("now.group.beside", { names: names(x.characterIds.filter(o => o !== id)) }) : p.groups.length > 1 ? t(`now.group.apart${log}`) : ""])))));
    const member = (id, campId) => {
      const p = pcOf.get(id), pc = person(id), key = `pc:${id}`, role = M.classOf(pc), pl = p.place && m.placeById.get(p.place.placeId), missed = p.commitmentIds.filter(c => late(stateOf(c)));
      const pips = [["commitments", "commitment", p.commitmentIds], ["quests", "quest", p.questIds], ["arcs", "arc", p.arcIds]].filter(([, , list]) => list.length);
      return h("li", { key: id, className: `cc-now-pc${isOpen(key) ? " is-open" : ""}`, "data-pc": id, style: pc.color ? { "--who": pc.color } : undefined },
        ui.figure(pc), h("h4", null, h("a", { className: "cc-now-pc-n", href: ui.href("character", id) }, pc.name)), role ? h("span", { className: "cc-now-pc-k" }, role) : null,
        // Whoever the latest session leaves nowhere has the last place known; whoever is in a place inside the camp's, that one.
        pl && pl.id !== campId ? h("p", { className: "cc-now-at" }, campId ? null : `${t("now.lastPlace")}${old(p.place.session)}: `, pl.name) : null,
        missed.length ? ui.fact("late", late(stateOf(missed[0])), { tone: "danger", label: missed.map(c => `${m.commitmentById.get(c).title} · ${late(stateOf(c))}`).join(", ") }) : null,
        toggle(key, `cc-now-pc-${id}`, "is-pc", sr(`${pc.name}: `), !pips.length ? t("now.more")
          : h("span", { className: "cc-pips" }, pips.map(([k, em, list]) => { const full = t(`fact.${k}Full`, { count: list.length }); return h("span", { key: k, className: "cc-pip", title: full }, ui.emblem(em), h("span", { "aria-hidden": "true" }, list.length), sr(`${full}. `)); }))));
    };
    const sheet = id => {
      const p = pcOf.get(id), pc = person(id), on = isOpen(`pc:${id}`), pl = p.place && m.placeById.get(p.place.placeId), scene = p.eventId ? m.eventById.get(p.eventId) : null, note = beside.get(id);
      // Theirs first; a goal recorded as somebody else's that also names them goes last, said to be so, and out of the number.
      const quests = [...p.goalIds.map(q => [t("now.goal"), q]), ...[...p.shared].sort((x, y) => x.theirs - y.theirs).flatMap(x => x.questIds.map(q => [t(x.theirs ? "now.theirs" : "now.with", { names: names(x.withIds) }), q]))];
      // What is theirs first, a tile each; the log's own lines, which are long, in a fold after them.
      const tile = (k, href, emblem, label, name, more) => h("li", { key: k }, h("a", { className: "cc-tile cc-now-mini", href }, emblem, h("span", { className: "cc-now-item-b" }, label ? h("span", { className: "cc-now-src" }, label, " ") : null, h("span", { className: "cc-now-name" }, name, more))));
      const list = (cls, ...els) => h("ul", { key: cls, className: `cc-now-minis is-${cls}`, role: "list" }, ...els), rows = p.effects.length;
      return h("li", { key: `d:${id}`, id: `cc-now-pc-${id}`, className: "cc-panel cc-now-pc-d", hidden: !on, style: pc.color ? { "--who": pc.color } : undefined }, on ? h("div", { role: "group", "aria-label": pc.name },
        h("p", { className: "cc-now-pc-t", "aria-hidden": "true" }, ui.figure(pc), pc.name),
        p.commitmentIds.length ? h("div", { key: "due", className: "is-due" }, h("p", { className: "cc-now-l" }, t("now.due", { count: p.commitmentIds.length })),
          list("owed", p.commitmentIds.map(c => { const o = owed(c), s = late(stateOf(c)); return tile(c, o.href, o.emblem, "", o.name, s ? ` · ${s}` : ""); }))) : null,
        list("rest", quests.map(([label, q]) => tile(q, ui.href("quest", q), ui.emblem("quest"), label, m.questById.get(q).title)), p.arcIds.map(x => tile(x, ui.href("arc", x), ui.emblem("arc"), t("now.arc"), m.arcById.get(x).title)),
          pl ? tile("place", ui.href("place", pl.id), ui.emblem(ui.placeEmblem(pl)), t(p.place.confirmed ? "now.atClose" : "now.lastPlace"), pl.name, [note ? `, ${note}` : "", old(p.place.session)]) : null,
          scene ? tile("scene", ui.href("event", scene.id), ui.emblem("session"), t("now.scene"), ui.title(scene), old(p.session)) : h("li", { key: "scene", className: "cc-now-src" }, `${t("now.scene")}: ${t("now.notSeen")}`, old(p.session))),
        rows ? h("details", { key: "state", className: "cc-disc is-state", open: isOpen(`st:${id}`), onToggle: e => keep(`st:${id}`, e.currentTarget.open) }, h("summary", null, t("now.state"), h("span", { className: "cc-ph-n" }, rows)),
          h("ul", { className: "cc-now-fx" }, p.effects.map((x, i) => h("li", { key: i }, x))), a(ui.href("session", n), t("now.effectsSrc", { n }))) : null) : null);
    };
    const camps = widen([...g.places.map(p => ({ key: p.placeId, place: m.placeById.get(p.placeId), groups: p.groups.map(x => x.characterIds) })), ...(g.unknown.length ? [{ key: "?", place: null, groups: [g.unknown] }] : [])]
      .map(c => ({ ...c, size: c.groups.flat().length })));
    // A row holds four; of five or six, three, or all on a wide page. On a phone two, where a name is too long for four.
    const size = now.party.length, most = size < 5 ? 4 : ui.isWide && !ui.route.kind ? 6 : 3, tight = size < 5 && !now.party.some(p => /[^\s-]{9}/.test(nameOf(p.id))), cols = k => ({ "--n": Math.min(k, most) });
    const camp = c => {
      const em = c.place ? ui.placeEmblem(c.place) : "unknown", sure = !c.place || c.groups.flat().every(id => pcOf.get(id).place.confirmed);
      const mark = [ui.emblem(em, { key: "e" }), h("span", { key: "n" }, sure ? null : h("small", null, t("now.lastPlace")), c.place ? c.place.name : t("now.group.missing", { n })), h("span", { key: "w", className: "cc-now-wm", "aria-hidden": "true" }, ui.emblem(em))];
      return [h("li", { key: c.key, className: `cc-now-camp${c.size > 1 ? " is-many" : c.wide ? " is-wide" : ""}${c.groups.length > 1 && c.size > 2 ? " is-tall" : ""}`, "data-at": em, style: cols(c.size) },
        h("h3", null, c.place ? h("a", { className: "cc-now-camp-h", href: ui.href("place", c.place.id) }, mark) : h("span", { className: "cc-now-camp-h" }, mark)),
        h("div", { className: "cc-now-in" }, c.groups.flatMap((ids, i) => [i ? h("span", { key: `a${i}`, className: "cc-now-apart" }, h("span", null, t(`now.group.apart${log}`))) : null,
          h("ul", { key: i, className: "cc-now-grp", role: "list", style: { ...cols(ids.length), "--m": ids.length === 4 ? 2 : Math.min(ids.length, 3) } }, ids.map(id => member(id, c.place && c.place.id)))]))), ...c.groups.flat().map(sheet)];
    };
    // Where it comes from: the log's own word needs no more on screen than the session in the head; anything less is said.
    const party = block("party", "", h("div", { className: "cc-ph" }, crest(), h("h2", { className: "cc-ph-t", id: "cc-now-party-h" }, t("characters.partyName")),
      h("span", { className: "cc-ph-n" }, inFew(stateFew, [stateText, onePlace || !g.places.length ? "" : missing].filter(Boolean).join(" · "))), g.places.length ? h("span", { className: g.confirmed ? "cc-sr" : "cc-now-src" }, t(`now.group.src${log}`, { n })) : null,
      now.spots ? h("span", { className: "cc-ph-e" }, h("a", { className: "cc-act", ...ui.linkTo("map") }, ui.icon("map"), h("span", null, t("nav.map")))) : null),
      h("ul", { className: `cc-now-camps${tight ? " is-tight" : ""}`, role: "list", style: cols(size) }, camps.flatMap(camp)));

    // 4 · The last session, a volume of the log: its number and title, the way to it; the recap; and where it ended, in the
    // log's words, in place.
    const end = now.situation ? now.situation.text : "", s = m.sessionByNo.get(n), played = s && s.playedOn ? ui.fmtPlayed(s.playedOn) : "";
    const last = block("last", "cc-panel", h("div", { className: "cc-now-vol" }, h("b", { className: "cc-now-no", "aria-hidden": "true" }, n),
        h("div", { className: "cc-now-vol-b" }, h("h2", { className: "cc-now-l", id: "cc-now-last-h" }, t("now.last")),
          h("a", { className: "cc-now-vol-t", href: ui.href("session", n) }, now.sessionTitle ? sr(`${sess(n)}: `) : null, now.sessionTitle || sess(n)),
          h("p", { className: "cc-now-vol-f" }, played ? h("span", null, inFew(played, t("fact.playedFull", { date: played }))) : null, s && s.eventIds.length ? h("span", null, t("fact.eventsFull", { count: s.eventIds.length })) : null))),
      h("div", { className: "cc-now-links" }, h("a", { className: "cc-btn", href: ui.href("recap", n) }, ui.icon("recap"), t("recap.short")), end ? toggle("closing", "cc-now-closing", "cc-btn ghost", h("span", null, t("now.closing"))) : null),
      end ? h("p", { id: "cc-now-closing", className: "cc-now-closing", hidden: !isOpen("closing") }, end) : null);

    // 5 · To remember: the latest log's active effects that are nobody's alone, as written, with whom each one names (the party's
    // seal when it names nobody: it is everybody's), and the last long rest when none of them tells it.
    const rest = now.rest;
    const effect = (text, i) => {
      const ids = N.namedIn(m, text), key = `fx:${n}:${i}`, first = M.firstClause(text), cut = first.cut && text.length > 160, dom = `cc-now-fx-${i}`;      // a long one, by its first words, opens here
      return h("li", { key: i, className: "cc-well" }, ids.length && ids.length < now.party.length ? h("span", { className: "cc-figs" }, ids.map(id => ui.figure(person(id)))) : crest(),
        h("p", { id: dom }, cut && !isOpen(key) ? `${first.text}…` : text, rest && rest.effect === text ? [" ", ui.restFact(rest.text, true)] : null), cut ? toggle(key, dom, "is-fx", sr(t("now.more"))) : null);
    };
    const remember = now.effects.length || rest ? block("remember", "cc-panel", ui.panelHead("note", t("now.remember"), { id: "cc-now-remember-h" }), h("ul", { className: "cc-now-rem", role: "list" }, now.effects.map(effect),
      rest && !rest.effect ? h("li", { key: "rest", className: "cc-well cc-now-rest" }, crest(), h("p", null, h("span", { "aria-hidden": "true" }, `${t("session.lastRest")}:`), ui.restFact(rest.text))) : null)) : null;

    // 6 · The longer lists, as tabs over one place, only those with something in them: how battles left whoever was captured or
    // escaped, with the event that says where they stand since; the open stories that are no member's own (theirs are with
    // them); the party's quests, the latest updated first: no priority is recorded, so none is shown; and what the active
    // quests' records ask for, when they say it (never a next step of our own).
    const updated = no => (no != null ? ui.factOf("updated", { n: no }) : null), Bat = M.peer("battles"), wide = now.arcs.filter(x => !x.onCard), shared = now.quests.filter(x => !x.onCard);
    const items = els => h("ul", { key: "l", className: "cc-now-items", role: "list" }, els), all = (to, label) => h("a", { key: "all", className: "cc-act", ...to }, label);
    const fate = f => {
      const p = person(f.personId), mark = (Bat && Bat.FATE_ICON && Bat.FATE_ICON[f.outcome]) || "unknown";
      return h("li", { key: `${f.battleId}:${f.personId}` }, h("a", { className: "cc-tile cc-now-fate", href: ui.href("event", f.later.eventId) }, ui.figure(p, { mark }), h("span", { className: "cc-now-item-b" }, h("span", { className: "cc-now-name" }, p.name), h("span", { className: `cc-now-out tone-${mark}` }, t(`battles.personal.${f.outcome}`), f.session != null ? [" ", ui.factOf("session", { n: f.session })] : null),
        // What the records say later, with its own session: never beside the outcome, which is another's.
        h("span", { className: "cc-now-src" }, parts([`${t("characters.later", { session: ui.sessLabel(f.later.session) })}: ${f.later.text}`, f.mention && f.mention.session > f.later.session ? t("now.mentioned", { n: f.mention.session }) : ""])))));
    };
    const tabs = [
      { id: "fates", emblem: "combat", label: t(phone ? "now.battlesShort" : "now.battles"), n: now.fates.length, body: () => h("ul", { className: "cc-now-fates", role: "list" }, now.fates.map(fate)) },
      { id: "arcs", emblem: "arc", label: t(phone ? "now.arcsShort" : "now.arcs"), n: wide.length, body: () => [items(wide.map(x => item(x.id, ui.href("arc", x.id), "arc", m.arcById.get(x.id).title, x.open ? t("now.openItems", { count: x.open }) : "", updated(x.lastUpdate && x.lastUpdate.session), "story"))), all(toArcs, t("now.allArcs", { count: now.arcs.length }))] },
      { id: "quests", emblem: "quest", label: t(phone ? "now.questsShort" : "now.quests"), n: shared.length, body: () => [items(shared.map(x => item(x.id, ui.href("quest", x.id), "quest", m.questById.get(x.id).title, "", updated(x.lastSession), "info"))), all(toQuests, t("now.allQuests", { count: now.quests.length }))] },
      { id: "objectives", emblem: "note", label: t("now.objectives"), n: now.objectives.length, body: () => h("ul", { className: "cc-now-fx" }, now.objectives.map((o, i) => h("li", { key: i }, o.text, " · ", a(ui.href("quest", o.questId), m.questById.get(o.questId).title)))) },
    ].filter(x => x.n), tab = (tabs.find(x => x.id === ui.local.tab) || tabs[0] || {}).id;
    const open = tabs.length ? block("open", "cc-panel", h("h2", { id: "cc-now-open-h", className: "cc-sr" }, t("now.open")), ui.tabs({ id: "cc-now-tab", label: t("now.open"), on: tab, pick: id => ui.setLocal({ tab: id }), tabs }),
      tabs.map(x => ui.tabPanel({ id: "cc-now-tab", tab: x.id, on: x.id === tab }, x.id === tab ? x.body() : null))) : null;

    // In the order they are read, on screen as in the page: on a phone the party comes before the last session, the numbers last.
    const row = (key, ...els) => { const have = els.filter(Boolean); return have.length ? h("div", { key, className: `cc-now-row is-${key}${have.length > 1 ? " is-two" : ""}` }, ...have) : null; };
    return h("div", { className: PAGE }, row("top", head, narrow ? null : stats), ...(narrow ? [deadlines, ongoing, party, last, stats] : [row("due", deadlines, last), ongoing, party]), row("more", remember, open));
  }

  Views.register({ id: "now", order: 50, section: { id: "now", has: N.has, render: renderSection } });
})(typeof self !== "undefined" ? self : this);
