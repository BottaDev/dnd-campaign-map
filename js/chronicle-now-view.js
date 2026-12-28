// ── Chronicle now — view: the campaign dashboard «Ahora» / "Now" (#/now)
// Browser only. The situation at a glance, in the order it is asked at the table: the date and how much there is of
// everything (each number, the way to what it counts), what has a recorded deadline, how each member stands and where,
// what to remember, the last session, and then the longer lists, folded; each a link to the entry it comes from. Nothing
// here is stored or copied — ChronicleNow.nowOf(model) derives it from the model and the features present. What is not
// recorded is said to be so, never presented as fact; a block with nothing recorded is left out. Its commitments are the
// chronicle's record of what was promised, never a list to tick off.
// A fact is an icon and the few words that say it (ui.fact), whole for a screen reader. Everything is said once: what
// folds says how much it holds, and what the reader folds or opens is kept for the visit (ui.local.open).
(function (root) {
  const Views = root.ChronicleViews, N = root.ChronicleNow;
  if (!Views || !N) return;

  function renderSection(ui) {
    const { h, t, model: m, M } = ui, now = N.nowOf(m), PAGE = "cc-page is-wide cc-now";
    if (!now || now.through == null) return h("div", { className: PAGE }, ui.sectionHead(t("now.title")), h("div", { className: "cc-empty" }, t("now.empty")));
    const n = now.through;

    const a = (href, label, key) => h("a", { key: key || href, className: "cc-a", href }, label);
    const evLink = id => { const e = m.eventById.get(id); return e ? a(ui.href("event", id), ui.title(e)) : null; };
    const questLink = id => a(ui.href("quest", id), m.questById.get(id).title);
    const dueLink = id => a(ui.href("commitment", id), m.commitmentById.get(id).title);
    const sess = no => ui.sessLabel(no).replace(/ /g, "\u00a0");      // a session never loses its number at the end of a line
    const nameOf = id => (m.personById.get(id) || { name: id }).name;
    const names = ids => new Intl.ListFormat(ui.lang, { type: "conjunction" }).format(ids.map(nameOf));
    // Things in a row, told apart by a dot.
    const dots = els => els.filter(Boolean).flatMap((el, i) => (i ? [h("span", { key: `s${i}`, className: "cc-sep", "aria-hidden": "true" }, "·"), el] : [el]));
    const parts = list => list.filter(Boolean).join(" · ");     // plain spaces: these lines hold sentences, which must wrap
    const small = (text, key) => (text ? h("span", { key, className: "cc-now-src" }, text) : null);
    // What leads to one page: its icon, its title, a quiet line under it and, at the end, what tells it from the others.
    const row = (key, href, icon, title, sub, side) => h("a", { key, className: "cc-linkrow", href }, icon, h("span", { className: "cc-now-row-b" }, h("span", { className: "cc-linkrow-t" }, title), small(sub)), side);
    const rows = (...els) => h("div", { className: "cc-now-list" }, ...els);

    // What folds: a disclosure (a list) or a button that opens what it names in place. Each starts as `byDefault` says and
    // remembers the reader's choice.
    const opened = ui.local.open || {}, isOpen = (key, byDefault) => (key in opened ? opened[key] : !!byDefault);
    const keep = (key, on, byDefault, then) => { if (isOpen(key, byDefault) !== on) ui.setLocal(l => ({ open: { ...l.open, [key]: on } }), then); else if (then) then(); };
    const disc = (key, byDefault, cls, summary, ...body) => h("details", { key, className: `cc-disc ${cls}`, open: isOpen(key, byDefault),
      onToggle: e => keep(key, e.currentTarget.open, byDefault) }, h("summary", null, summary), ...body);
    const caret = h("span", { className: "cc-caret", "aria-hidden": "true" });
    const toggle = (key, dom, ...label) => h("button", { type: "button", className: "cc-now-more", "aria-expanded": isOpen(key) ? "true" : "false", "aria-controls": dom, onClick: () => keep(key, !isOpen(key)) }, ...label, caret);
    // To a block of this page: it comes to the top, with the focus on it.
    const goTo = dom => { const at = document.getElementById(dom), el = at && (at.closest("summary") || at); if (el) { el.scrollIntoView({ block: "start" }); el.focus({ preventScroll: true }); } };

    // A block: its heading, with a note, and its content; a fold is the same block, whose heading opens and closes it.
    const h2 = (key, title, note, icon) => h("h2", { className: "cc-h2", id: `cc-now-${key}` }, icon ? ui.icon(icon) : null, title, note != null ? h("span", { className: "n" }, note) : null);
    const block = (key, title, note, ...body) => h("section", { key, className: `cc-now-b is-${key}`, "aria-labelledby": `cc-now-${key}` }, h2(key, title, note), ...body);
    // The long lists: folded on a phone, where the icon of what they list, their heading and its note (how many, or what
    // came of them) stand for them.
    const fold = (key, icon, title, note, ...body) => h("section", { key, className: `cc-now-b is-${key}`, "aria-labelledby": `cc-now-${key}` }, disc(key, !ui.isMobile, "is-block", h2(key, title, note, icon), ...body));
    const seeAll = (to, label) => h("a", { key: "all", className: "cc-act", ...to }, label);

    // The head: the narrative date (its day on the calendar), through which session all of this holds, and what the logs
    // wrote for that day where it is another date.
    const d = now.date, Cal = root.ChronicleModel && root.ChronicleModel.peer("calendar");
    const day = d ? t(d.precision === "approximate" ? "common.dayApprox" : "common.day", { n: d.day }) : t("common.dateUnknown");
    const date = d && d.label ? [" ", h("span", { key: "d", className: "cc-now-date" }, d.label)] : null;
    // On a phone those words stand with the date's link, whose page shows them.
    const wrote = d && d.recorded ? t("calendar.recordedAs", { date: d.recorded }) : "", linked = d && Cal && typeof Cal.dateKey === "function", tucked = wrote && linked && ui.isMobile;
    const head = ui.sectionHead(t("now.title"), h("span", { className: "cc-sec-facts" },
      h("span", { className: "cc-sec-fact" }, linked ? h("a", { className: "cc-a", href: ui.viewHref("chronicle", "calendar", Cal.dateKey(d.day)), title: tucked ? wrote : undefined }, day, date, tucked ? h("span", { className: "cc-sr" }, `, ${wrote}`) : null) : [day, date]),
      wrote && !tucked ? h("span", { className: "cc-sec-note cc-now-wrote" }, wrote) : null,
      h("span", { className: "cc-sec-note is-end" }, ui.factOf("session", { n }, { label: t("now.through", { n }) }))));

    // How much there is, counted without any filter, each number the way to exactly what it counts (ui.linkTo clears what was
    // left there): the open commitments below, the active quests, the arcs under way and the map with its markers.
    const toQuests = ui.linkTo("quests", { status: "active" }), toArcs = ui.linkTo("arcs", m.arcs && m.arcs.some(x => x.status !== "active") ? { status: "active" } : null);
    const counter = (key, icon, count, go) => { const inner = [ui.icon(icon), h("b", { key: "n", "aria-hidden": "true" }, count), h("span", { key: "w", "aria-hidden": "true" }, t(`now.count.${key}`)), h("span", { key: "sr", className: "cc-sr" }, t(`now.count.${key}Full`, { count }))];
      return count ? h("li", { key }, typeof go === "function" ? h("button", { type: "button", className: "cc-now-count", onClick: go }, inner) : h("a", { className: "cc-now-count", ...go }, inner)) : null; };
    const counters = h("nav", { key: "counters", className: "cc-now-counts", "aria-label": t("now.glance") }, h("ul", { role: "list" },
      counter("commitments", "commitment", now.commitments.length, () => goTo("cc-now-deadlines")), counter("quests", "quest", now.quests.length, toQuests),
      counter("arcs", "arc", now.arcs.length, toArcs), counter("places", "map", now.spots, ui.linkTo("map"))));

    // 1 · What has a recorded deadline (or is recorded as overdue), never folded: the only urgency the records know. Each
    // group is one block — when, who demands it and who answers for it said once, and what is owed, each its own page.
    const byId = new Map(now.commitments.map(c => [c.id, c])), stateOf = id => byId.get(id).state, late = s => (s.display === "pending" ? "" : s.label);
    const what = id => h("span", { className: "cc-now-ico" }, ui.icon(m.commitmentById.get(id).icon || "commitment"));
    const whose = (ids, size) => (ids.length ? h("span", { className: "cc-now-who" }, h("span", { className: "cc-sr" }, `${t("calendar.responsible", { count: ids.length })}: `), ui.seals(ids, size || "md"))
      : h("span", { className: "cc-now-src" }, h("span", { className: "cc-sr" }, `${t("calendar.responsible", { count: 1 })}: `), t("calendar.whoUnknown")));
    // What is late says so in words too, where the deadline's own do not (one recorded as overdue with no known day).
    const dueOf = s => (s.dueText ? ui.dueFact(s) : late(s) ? ui.badge(s.tone, s.label) : ui.dueFact(s));
    const dueRow = (id, said) => row(id, ui.href("commitment", id), what(id), m.commitmentById.get(id).title, "", said ? null : dueOf(stateOf(id)));
    const pressing = id => !!stateOf(id).dueText || !!late(stateOf(id));
    const dueGroup = x => { const one = x.ids.length === 1 && !x.by, s = stateOf(x.ids[0]), who = ui.href("character", x.by && x.by.id), overdue = x.ids.some(id => late(stateOf(id)));
      const title = one ? h("a", { href: ui.href("commitment", x.ids[0]) }, m.commitmentById.get(x.ids[0]).title) : h("a", { href: x.by.kind === "quest" ? ui.href("quest", x.by.id) : who }, x.title);
      return h("article", { key: x.key, className: `cc-plate cc-now-g${overdue ? " is-late" : ""}` },
        h("div", { className: "cc-now-gh" }, x.sameDue || one ? dueOf(s) : null, h("h3", null, one ? what(x.ids[0]) : null, title)), whose(x.ownerIds),
        one ? null : rows(...x.ids.map(id => dueRow(id, x.sameDue))));
    };
    const dated = now.deadlines.filter(x => x.ids.some(pressing)), undated = now.deadlines.filter(x => !x.ids.some(pressing)).flatMap(x => x.ids);
    const bare = () => rows(...undated.map(id => row(id, ui.href("commitment", id), what(id), m.commitmentById.get(id).title, "", whose(byId.get(id).ownerIds, "sm"))));
    const deadlines = now.deadlines.length || now.settled.length ? h("section", { key: "deadlines", id: "cc-now-deadlines", className: "cc-now-b is-deadlines", tabIndex: -1, "aria-labelledby": "cc-now-deadlines-h" },
      h("h2", { id: "cc-now-deadlines-h", className: dated.length ? "cc-sr" : "cc-h2" }, t("now.deadlines"), " ", h("span", { className: "n" }, now.commitments.length)),
      dated.length ? h("div", { className: "cc-now-dated" }, dated.map(dueGroup)) : undated.length ? bare() : null,
      now.settled.length ? h("p", { className: "cc-now-src is-links" }, t("now.settled", { n }), " ",
        ...dots(now.settled.map(x => h("span", { key: x.id }, dueLink(x.id), ` (${x.state.label})`)))) : null) : null;

    // 2 · The party, whoever is in one place side by side. A card shut: who, of what class, where, how the log leaves them (its first
    // words, … where it goes on) and how much more it holds; the whole card is the button that opens the rest, the name and
    // the portrait the way to the character.
    const g = now.group, pcOf = new Map(now.party.map(p => [p.id, p])), log = g.confirmed ? "Log" : "", onePlace = g.state === "together" || g.state === "samePlace";
    // What is short on screen (each card says who was left apart) is whole for a screen reader and the mouse.
    const inFew = (short, full) => h("span", { key: "f", title: full }, h("span", { "aria-hidden": "true" }, short), h("span", { className: "cc-sr" }, full));
    const stateText = !g.places.length ? t("now.group.nowhere") : t(`now.group.${g.state}${onePlace ? log : ""}`, { n: g.places.length });
    const old = no => (no != null && no !== n ? ` (${sess(no)})` : "");
    // With whom, of those left in one place as more than one group (all of them together: the heading says it).
    const beside = new Map(g.places.flatMap(p => (p.groups.length < 2 && g.state === "together" ? [] : p.groups.flatMap(x => x.characterIds.map(id => [id,
      x.characterIds.length > 1 ? t("now.group.beside", { names: names(x.characterIds.filter(o => o !== id)) }) : p.groups.length > 1 ? t(`now.group.apart${log}`) : ""])))));
    // Whoever the latest session leaves nowhere is said to be so, before the last place known.
    const where = p => { const pl = p.place && m.placeById.get(p.place.placeId), missing = g.unknown.includes(p.id) ? t("now.group.missing", { n }) : "";
      return pl ? { icon: ui.placeIcon(pl), lead: p.place.confirmed ? "" : `${missing ? `${missing}. ` : ""}${t("now.lastPlace")}${old(p.place.session)}: `, place: pl, note: beside.get(p.id) || "" } : { lead: missing || t("now.group.missing", { n }) }; };
    const card = id => {
      const p = pcOf.get(id), pc = m.personById.get(id), key = `pc:${id}`, on = isOpen(key), dom = `cc-now-pc-${id}`, scene = p.eventId ? m.eventById.get(p.eventId) : null, w = where(p), role = M.classOf(pc);
      // Theirs first; a goal recorded as somebody else's that also names them goes last, said to be so, and out of the number.
      const quests = [...p.goalIds.map(q => [t("now.goal"), q]), ...[...p.shared].sort((a, b) => a.theirs - b.theirs).flatMap(x => x.questIds.map(q => [t(x.theirs ? "now.theirs" : "now.with", { names: names(x.withIds) }), q]))];
      const lateOf = c => (late(stateOf(c)) ? ` · ${late(stateOf(c))}` : ""), missed = p.commitmentIds.filter(lateOf);
      const holds = ui.facts([["commitments", p.commitmentIds], ["quests", p.questIds], ["arcs", p.arcIds]].map(([k, list]) => (list.length ? ui.factOf(k, { count: list.length }) : null)));
      const first = p.effects.length ? M.firstClause(p.effects[0]) : null, more = first && (first.cut || p.effects.length > 1);
      const line = (k, label, ...body) => h("div", { key: k }, h("dt", { className: "cc-flabel" }, label), h("dd", null, ...body));
      const list = (cls, ...els) => h("dl", { key: cls, className: `is-${cls}` }, ...els);
      return h("li", { key: id, className: `cc-now-pc${on ? " is-open" : ""}`, "data-pc": id },
        h("div", { className: `cc-plate is-press${on ? " is-open" : ""}` },
          h("span", { className: ui.sealCls(pc, "md"), style: ui.seal(pc), "aria-hidden": "true" }, ui.mono(pc)),
          h("div", { className: "cc-now-pc-h" }, h("h3", null, h("a", { className: "cc-now-pc-n", href: ui.href("character", id) }, pc.name)), role ? h("span", { className: "cc-now-pc-k" }, role) : null),
          h("p", { className: "cc-now-at" }, w.icon || ui.icon("place"), h("span", null, w.lead, w.place ? w.place.name : null, w.note ? `, ${w.note}` : null)),
          on ? null : h("p", { className: "cc-now-pc-s" }, first ? first.text + (more ? "…" : "") : `${t("now.scene")}${old(p.session)}: ${scene ? ui.title(scene) : t("now.notSeen")}`),
          !on && missed.length ? h("p", { className: "cc-due is-late" }, ui.icon("late"), h("span", null, missed.map(c => m.commitmentById.get(c).title + lateOf(c)).join(", "))) : null,
          toggle(key, dom, h("span", { key: "who", className: "cc-sr" }, `${pc.name}: `), holds || small(t("now.scene")))),
        h("div", { id: dom, className: "cc-now-pc-d", hidden: !on, role: "group", "aria-label": pc.name }, on ? [
          h("p", { key: "who", className: "cc-ctitle", "aria-hidden": "true" }, pc.name),
          p.effects.length ? list("state", line("state", t("now.state"), h("ul", { className: "cc-now-fx" }, p.effects.map((x, i) => h("li", { key: i }, x))), a(ui.href("session", n), t("now.effectsSrc", { n })))) : null,
          p.commitmentIds.length ? list("due", line("due", t("now.due", { count: p.commitmentIds.length }), h("ul", { role: "list" }, p.commitmentIds.map(c => h("li", { key: c }, what(c), dueLink(c), lateOf(c)))))) : null,
          list("rest", ...quests.map(([label, q]) => line(q, label, questLink(q))), ...p.arcIds.map(x => line(x, t("now.arc"), a(ui.href("arc", x), m.arcById.get(x).title))),
            w.place ? line("place", t(p.place.confirmed ? "now.atClose" : "now.lastPlace"), a(ui.href("place", w.place.id), w.place.name), old(p.place.session)) : null,
            line("scene", t("now.scene"), scene ? evLink(p.eventId) : t("now.notSeen"), old(p.session)))] : null));
    };
    const order = [...g.places.flatMap(p => p.groups.flatMap(x => x.characterIds)), ...g.unknown];
    // Where it comes from: the log's own word needs no more on screen than the session in the head; anything less is said.
    const party = h("section", { key: "party", className: "cc-now-b is-party", "aria-labelledby": "cc-now-party" },
      h("div", { className: "cc-now-bh" }, h2("party", t("characters.partyName"), g.state === "several" ? inFew(t("now.group.severalShort", { n: g.places.length }), stateText) : stateText),
        g.places.length ? h("p", { className: g.confirmed ? "cc-sr" : "cc-now-src" }, t(`now.group.src${log}`, { n })) : null),
      h("ul", { className: `cc-now-pcs${order.length === 4 ? " is-four" : ""}`, role: "list" }, order.map(card)));

    // 3 · To remember: the latest log's active effects that are nobody's alone, as written: the party's own situation.
    const remember = now.effects.length ? block("remember", t("now.remember"), null, h("ul", { className: "cc-now-fx" }, now.effects.map((e, i) => h("li", { key: i }, e)))) : null;

    // 4 · The last session: its number, title, date and how much it holds, and the last long rest its log records; the way to
    // that log. Where it ended, in the log's words, opens in place.
    const end = now.situation ? now.situation.text : "", s = m.sessionByNo.get(n), played = s && s.playedOn ? ui.fmtPlayed(s.playedOn) : "";
    const last = block("last", t("now.last"), null,
      rows(row("s", ui.href("session", n), h("span", { className: "cc-now-ico" }, ui.icon("session")), now.sessionTitle || sess(n), "",
        ui.facts([ui.factOf("session", { n }), played ? ui.factOf("played", { date: played }) : null, s && s.eventIds.length ? ui.factOf("events", { count: s.eventIds.length }) : null,
          now.rest ? ui.fact("rest", now.rest.text.split(/\s+[—–-]\s+/)[0], { label: `${t("session.lastRest")}: ${now.rest.text}` }) : null]))),
      h("div", { className: "cc-now-links" }, end ? toggle("closing", "cc-now-closing", h("span", { key: "l" }, t("now.closing"))) : null, ui.action(ui.href("recap", n), "recap", t("now.recap"))),
      end ? h("p", { id: "cc-now-closing", className: "cc-now-closing", hidden: !isOpen("closing") }, end) : null);

    // Right under what has a deadline, what is owed with none known: how many, and one press away whose each is, or that
    // nobody is recorded as answering for it.
    const someday = dated.length && undated.length ? fold("undated", "commitment", inFew(t("fact.noDeadline"), `${t("calendar.blockH")}: ${t("calendar.dueUnknown")}`), undated.length, bare()) : null;

    // 5 · What the active quests' records ask for, when they say it (never a next step of our own).
    const objectives = now.objectives.length ? fold("objectives", "quest", t("now.objectives"), now.objectives.length,
      h("ul", { className: "cc-now-fx" }, now.objectives.map((o, i) => h("li", { key: i }, o.text, " · ", questLink(o.questId))))) : null;

    // 6 · The party's quests (nobody's own), the latest updated first: no priority is recorded, so none is shown.
    const updated = no => (no != null ? ui.factOf("updated", { n: no }) : null), ico = (name, tone) => h("span", { className: `cc-now-ico${tone ? ` tone-${tone}` : ""}` }, ui.icon(name));
    const shared = now.quests.filter(x => !x.onCard), count = now.quests.length;
    const quests = fold("quests", "quest", t("now.quests"), shared.length,
      shared.length ? rows(...shared.map(x => row(x.id, ui.href("quest", x.id), ico("quest"), m.questById.get(x.id).title, "", updated(x.lastSession)))) : h("p", { className: "cc-now-src" }, t(count ? "now.onCards" : "now.noQuests")),
      count ? seeAll(toQuests, t("now.allQuests", { count })) : null);

    // 7 · Open stories: the arcs under way that are no member's own (theirs are on their cards).
    const wide = now.arcs.filter(x => !x.onCard);
    const arcs = wide.length ? fold("arcs", "arc", t("now.arcs"), wide.length, rows(...wide.map(x => row(x.id, ui.href("arc", x.id), ico("arc"), m.arcById.get(x.id).title,
      x.open ? t("now.openItems", { count: x.open }) : "", updated(x.lastUpdate && x.lastUpdate.session)))), seeAll(toArcs, t("now.allArcs", { count: now.arcs.length }))) : null;

    // 8 · What battles left open: those under way, and where someone captured or escaped stands since, with the event that
    // says it. Its heading counts them by how they ended, so that it can be read folded.
    const fights = now.ongoing.length || now.fates.length ? fold("battles", "combat", t("now.battles"),
      ui.facts([now.ongoing.length ? ui.fact("combat", now.ongoing.length, { label: t("now.underWay", { n: now.ongoing.length }) }) : null, ...now.fateCounts.map(x => ui.fact(x.outcome, x.count, { label: t(`battles.fate.${x.outcome}`, { count: x.count }) }))]), rows(
      ...now.ongoing.map(id => row(id, ui.href("battle", id), ico("combat"), m.battleById.get(id).title, t("now.ongoing"))),
      ...now.fates.map(f => row(`${f.battleId}:${f.personId}`, ui.href("event", f.later.eventId), ico(f.outcome, f.outcome), `${nameOf(f.personId)} · ${t(`battles.personal.${f.outcome}`)}`,
        parts([f.later.text, f.mention && f.mention.session > f.later.session ? t("now.mentioned", { n: f.mention.session }) : ""]), ui.factOf("session", { n: f.later.session }))))) : null;

    // Side by side where both fit, in the order they are read; one alone takes the whole width.
    const pack = (key, cls, els) => { const have = els.filter(Boolean); return have.length ? h("div", { key, className: `${cls}${have.length > 1 ? " is-two" : ""}` }, ...have) : null; };
    const stack = (key, ...els) => pack(key, "cc-now-stack", els), cols = (key, ...els) => pack(key, "cc-now-cols", els);
    return h("div", { className: PAGE }, head, counters, deadlines, someday, party, cols("a", remember, last), cols("b", stack("l", objectives, quests), stack("r", arcs, fights)));
  }

  Views.register({ id: "now", order: 50, section: { id: "now", has: N.has, render: renderSection } });
})(typeof self !== "undefined" ? self : this);
