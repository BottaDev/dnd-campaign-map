// ── Chronicle now — view: the campaign dashboard «Ahora» / "Now" (#/now)
// Browser only. A reference desk, in the order it is asked at the table: the date, what has a recorded deadline, the party
// by the places it was left in, what to remember, the last session, and then the longer lists; each a link to the entry it
// comes from. Nothing here is stored or copied — ChronicleNow.nowOf(model) derives it from the model and the features
// present. What is not recorded is said to be so, never presented as fact; a block with nothing recorded is left out.
// Everything is said once: what folds says how much it holds, and what the reader folds or opens is kept for the visit
// (ui.local.open).
(function (root) {
  const Views = root.ChronicleViews, N = root.ChronicleNow;
  if (!Views || !N) return;

  const LONG = 130;      // characters of the log's closing line that a phone shows before cutting it (about three lines)

  function renderSection(ui) {
    const { h, t, model: m } = ui, now = N.nowOf(m), PAGE = "cc-page is-wide cc-now";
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
    // What leads to one page: its title, a quiet line under it and, at the end, when it last changed.
    const row = (key, href, title, sub, side) => h("a", { key, className: "cc-linkrow", href }, h("span", { className: "cc-now-row-b" }, h("span", { className: "cc-linkrow-t" }, title), small(sub)), side);
    const rows = (...els) => h("div", { className: "cc-now-list" }, ...els);

    // What folds: a disclosure (a group of commitments, a list) or a button that opens what it names in place. Each starts
    // as `byDefault` says and remembers the reader's choice.
    const opened = ui.local.open || {}, isOpen = (key, byDefault) => (key in opened ? opened[key] : !!byDefault);
    const keep = (key, on, byDefault) => { if (isOpen(key, byDefault) !== on) ui.setLocal(l => ({ open: { ...l.open, [key]: on } })); };
    const disc = (key, byDefault, cls, summary, ...body) => h("details", { key, className: `cc-disc ${cls}`, open: isOpen(key, byDefault),
      onToggle: e => keep(key, e.currentTarget.open, byDefault) }, h("summary", null, summary), ...body);
    const toggle = (key, dom, ...label) => h("button", { type: "button", className: "cc-now-more", "aria-expanded": isOpen(key) ? "true" : "false", "aria-controls": dom, onClick: () => keep(key, !isOpen(key)) },
      h("span", null, ...label), h("span", { className: "cc-caret", "aria-hidden": "true" }));

    // A block: its heading, with a note, and its content; a fold is the same block, whose heading opens and closes it.
    const h2 = (key, title, note) => h("h2", { className: "cc-h2", id: `cc-now-${key}` }, title, note != null ? h("span", { className: "n" }, note) : null);
    const block = (key, title, note, ...body) => h("section", { key, className: `cc-now-b is-${key}`, "aria-labelledby": `cc-now-${key}` }, h2(key, title, note), ...body);
    // The long lists: folded on a phone, where the heading and its note (how many, or what came of them) stand for them.
    const fold = (key, title, note, ...body) => h("section", { key, className: `cc-now-b is-${key}`, "aria-labelledby": `cc-now-${key}` }, disc(key, !ui.isMobile, "is-block", h2(key, title, note), ...body));
    const seeAll = (section, label) => h("a", { key: "all", className: "cc-act", href: ui.viewHref(section) }, label);

    // The head: the narrative date (its day on the calendar), and through which session all of this holds.
    const d = now.date, Cal = root.ChronicleModel && root.ChronicleModel.peer("calendar");
    const dayText = d ? parts([t(d.precision === "approximate" ? "common.dayApprox" : "common.day", { n: d.day }), d.label]) : t("common.dateUnknown");
    const head = ui.sectionHead(t("now.title"), h("span", { className: "cc-sec-facts" },
      h("span", { className: "cc-sec-fact" }, d && Cal && typeof Cal.dateKey === "function" ? a(ui.viewHref("chronicle", "calendar", Cal.dateKey(d.day)), dayText) : dayText),
      d && d.recorded ? h("span", { className: "cc-sec-note" }, t("calendar.recordedAs", { date: d.recorded })) : null, h("span", { className: "cc-sec-note is-end" }, t("now.through", { n }))));

    // 1 · The open commitments, in the calendar's words. Those with a recorded deadline first, the deadline before anything
    // else — it is the only urgency the records know —, the overdue on top; those without one apart, as a quiet list. The
    // ones that belong together are one group: whose, when and what is owed can be read folded; open, each is a link, with
    // whatever it does not share with the others, over who demands them and the event that set them.
    const byId = new Map(now.commitments.map(c => [c.id, c])), stateOf = id => byId.get(id).state, late = s => (s.display === "pending" ? "" : s.label);
    const whose = ids => (ids.length ? names(ids) : t("calendar.whoUnknown"));
    const setAt = id => { const e = m.eventById.get(id); return e ? parts([ui.title(e), sess(e.session)]) : ""; };
    const dueText = s => s.dueText || t("calendar.dueUnknown");
    const when = s => (s.dueText ? h("span", { className: `cc-due${s.display === "overdue" ? " is-late" : ""}` }, ui.statusIcon(s.display === "overdue" ? "late" : "pending"), h("span", null, parts([s.dueText, s.leftText]))) : null);
    const badge = x => (late(x) ? ui.badge(x.tone, x.label) : null);
    const dueRow = (id, sub, said) => row(id, ui.href("commitment", id), m.commitmentById.get(id).title, sub, said ? null : badge(stateOf(id)));
    const titled = (title, note) => h("span", { className: "cc-ctitle" }, title, " ", h("span", { className: "n" }, note));
    const dueGroup = x => {
      const key = `due:${x.key}`, shut = !isOpen(key, !ui.isMobile), own = id => (x.sameDue ? "" : ` (${parts([dueText(stateOf(id)), late(stateOf(id))])})`);
      return disc(key, !ui.isMobile, "is-group cc-plate",
        h("span", { className: "cc-now-g" }, x.sameDue ? when(stateOf(x.ids[0])) : null, titled(x.title, parts([t("calendar.groupCount", { count: x.ids.length }), whose(x.ownerIds)])), x.sameDue && stateOf(x.ids[0]).dueText ? null : badge(x),
          shut ? h("span", { className: "cc-now-g-l" }, x.ids.map(id => h("span", { key: id }, m.commitmentById.get(id).title, own(id)))) : null),
        rows(...x.ids.map(id => dueRow(id, parts([x.sameDue ? "" : parts([dueText(stateOf(id)), stateOf(id).leftText]), x.sourceId ? "" : setAt(byId.get(id).sourceId)]), stateOf(id).dueText))),
        h("p", { className: "cc-now-src is-links" }, ...dots([
          h("span", { key: "by" }, x.by.kind === "quest" ? t("kinds.quest") : t("calendar.imposedBy"), " ", x.by.kind === "quest" ? questLink(x.by.id) : a(ui.href("character", x.by.id), nameOf(x.by.id))),
          x.sourceId && evLink(x.sourceId) ? h("span", { key: "set" }, t("calendar.setBy"), " ", evLink(x.sourceId), ` (${sess(m.eventById.get(x.sourceId).session)})`) : null])));
    };
    const dueCard = x => { const c = byId.get(x.ids[0]);
      return h("a", { key: c.id, className: "cc-plate is-press cc-now-g", href: ui.href("commitment", c.id) }, when(c.state), titled(m.commitmentById.get(c.id).title, whose(c.ownerIds)), c.state.dueText ? null : badge(c.state)); };
    const timed = x => x.ids.some(id => stateOf(id).dueText), dated = now.deadlines.filter(timed), undated = now.deadlines.filter(x => !timed(x)).flatMap(x => x.ids);
    const someday = undated.length ? disc("undated", !ui.isMobile || !dated.length, "is-plain", h("h3", { className: "cc-flabel" }, t("calendar.dueUnknown"), " ", h("span", { className: "n" }, undated.length)),
      rows(...undated.map(id => dueRow(id, whose(byId.get(id).ownerIds))))) : null;
    const deadlines = now.deadlines.length || now.settled.length ? block("deadlines", t("now.deadlines"), now.commitments.length || null,
      now.deadlines.length ? h("div", { className: `cc-now-due${dated.length && someday ? " is-two" : ""}` },
        dated.length ? h("div", { className: "cc-now-dated" }, dated.map(x => (x.by ? dueGroup(x) : dueCard(x)))) : null, someday) : null,
      now.settled.length ? h("p", { className: "cc-now-src is-links" }, t("now.settled", { n }), " ",
        ...dots(now.settled.map(x => h("span", { key: x.id }, dueLink(x.id), ` (${x.state.label})`)))) : null) : null;

    // 2 · The party, under its own name, by the places it was left in: each place is said once, over the cards of whoever is
    // there, and says so when they are not one group. A card shut: who, how they stand, and how much more it holds; its button opens the rest.
    const g = now.group, pcOf = new Map(now.party.map(p => [p.id, p])), log = g.confirmed ? "Log" : "", onePlace = g.state === "together" || g.state === "samePlace";
    const stateText = !g.places.length ? t("now.group.nowhere") : t(`now.group.${g.state}${onePlace ? log : ""}`, { n: g.places.length });
    // Who is with whom, only where it is not plain: groups of one are told apart by saying so, larger ones by name.
    const apart = p => { const ones = p.groups.every(x => x.characterIds.length === 1);
      return p.groups.length < 2 ? "" : [ones ? "" : p.groups.map(x => names(x.characterIds)).join(" · "), onePlace ? "" : t(`now.group.apart${log}`)].filter(Boolean).join(", "); };
    const old = no => (no != null && no !== n ? ` (${sess(no)})` : "");
    const card = (id, at) => {
      const p = pcOf.get(id), pc = m.personById.get(id), key = `pc:${id}`, on = isOpen(key), dom = `cc-now-pc-${id}`, scene = p.eventId ? m.eventById.get(p.eventId) : null;
      const quests = [...p.goalIds.map(q => [t("now.goal"), q]), ...p.shared.flatMap(x => x.questIds.map(q => [t(x.theirs ? "now.theirs" : "now.with", { names: names(x.withIds) }), q]))];
      const holds = parts([["due", p.commitmentIds], ["quests", quests], ["arcs", p.arcIds]].map(([k, list]) => (list.length ? t(`now.holds.${k}`, { count: list.length }).replace(/ /g, "\u00a0") : "")));
      const lateOf = c => (late(stateOf(c)) ? ` · ${late(stateOf(c))}` : ""), missed = p.commitmentIds.filter(lateOf);
      const line = (k, label, ...body) => h("div", { key: k }, h("dt", { className: "cc-flabel" }, label), h("dd", null, ...body));
      const list = (cls, ...els) => h("dl", { key: cls, className: `is-${cls}` }, ...els);
      return h("li", { key: id, className: `cc-now-pc${on ? " is-open" : ""}` },
        h("div", { className: `cc-plate is-press${on ? " is-open" : ""}` },
          h("h4", null, h("a", { className: "cc-now-pc-n", href: ui.href("character", id) }, h("span", { className: ui.sealCls(pc, "md"), style: ui.seal(pc), "aria-hidden": "true" }, ui.mono(pc)), h("span", { className: "cc-ctitle" }, pc.name))),
          p.place && p.place.placeId !== at ? h("p", { className: "cc-now-src is-links" }, t(p.place.confirmed ? "now.atClose" : "now.lastPlace"), old(p.place.session), ": ", a(ui.href("place", p.place.placeId), m.placeById.get(p.place.placeId).name)) : null,
          on ? null : h("p", { className: "cc-now-pc-s" }, p.effects.length ? p.effects.join(" ") : `${t("now.scene")}${old(p.session)}: ${scene ? ui.title(scene) : t("now.notSeen")}`),
          !on && missed.length ? h("p", { className: "cc-due is-late" }, ui.statusIcon("late"), h("span", null, missed.map(c => m.commitmentById.get(c).title + lateOf(c)).join(", "))) : null,
          toggle(key, dom, h("span", { className: "cc-sr" }, `${pc.name}: `), holds || t("now.scene"))),
        h("div", { id: dom, className: "cc-now-pc-d", hidden: !on, role: "group", "aria-label": pc.name }, on ? [
          h("p", { key: "who", className: "cc-ctitle", "aria-hidden": "true" }, pc.name),
          p.effects.length ? list("state", line("state", t("now.state"), h("ul", { className: "cc-now-fx" }, p.effects.map((x, i) => h("li", { key: i }, x))), a(ui.href("session", n), t("now.effectsSrc", { n })))) : null,
          p.commitmentIds.length ? list("due", line("due", t("now.due", { count: p.commitmentIds.length }), h("ul", { role: "list" }, p.commitmentIds.map(c => h("li", { key: c }, dueLink(c), lateOf(c)))))) : null,
          list("rest", ...quests.map(([label, q]) => line(q, label, questLink(q))), ...p.arcIds.map(x => line(x, t("now.arc"), a(ui.href("arc", x), m.arcById.get(x).title))),
            line("scene", t("now.scene"), scene ? evLink(p.eventId) : t("now.notSeen"), old(p.session)))] : null));
    };
    const at = (key, ids, title, note, placeId) => h("li", { key, className: "cc-now-at", style: { "--n": ids.length } },
      h("h3", null, title, note ? small(note) : null), h("ul", { role: "list" }, ids.map(id => card(id, placeId))));
    const places = g.places.map(p => at(p.placeId, p.groups.flatMap(x => x.characterIds), h("a", { href: ui.href("place", p.placeId) }, ui.placeIcon(m.placeById.get(p.placeId)),
      h("span", null, g.confirmed ? null : small(`${t("now.lastPlace")}: `), h("b", null, m.placeById.get(p.placeId).name))), apart(p), p.placeId));
    if (g.unknown.length) places.push(at("unknown", g.unknown, small(t("now.group.missing", { n })), "", null));
    const party = h("section", { key: "party", className: "cc-now-b is-party", "aria-labelledby": "cc-now-party" },
      h("div", { className: "cc-now-bh" }, h2("party", t("characters.partyName"), stateText), g.places.length ? h("p", { className: "cc-now-src" }, t(`now.group.src${log}`, { n })) : null),
      h("ul", { className: `cc-now-pcs${now.party.length === 4 ? " is-four" : ""}`, role: "list" }, places));

    // 3 · To remember: the latest log's active effects that are nobody's alone, as written — the party's own situation.
    const remember = now.effects.length ? block("remember", t("now.remember"), t("now.effectsSrc", { n }),
      h("ul", { className: "cc-now-fx" }, now.effects.map((e, i) => h("li", { key: i }, e)))) : null;

    // 4 · Where the last session ended, in the log's words, and where to read on. On a phone a long one is cut, and opens in place.
    const end = now.situation ? now.situation.text : "", cut = ui.isMobile && end.length > LONG;
    const last = block("last", t("now.last"), parts([n, now.sessionTitle]),
      end ? h("div", { className: `cc-now-end${cut && !isOpen("closing") ? " is-cut" : ""}` },
        cut ? toggle("closing", "cc-now-closing", t("now.closing")) : h("h3", { className: "cc-flabel" }, t("now.closing")), h("p", { id: "cc-now-closing" }, end)) : null,
      h("nav", { className: "cc-now-links", "aria-label": t("now.links") },
        ui.action(ui.href("session", n), "sessions", t("now.link.session", { n })), ui.action(ui.href("recap", n), "recap", t("now.link.recap"))));

    // 5 · What the active quests' records ask for, when they say it (never a next step of our own).
    const objectives = now.objectives.length ? fold("objectives", t("now.objectives"), now.objectives.length,
      h("ul", { className: "cc-now-fx" }, now.objectives.map((o, i) => h("li", { key: i }, o.text, " · ", questLink(o.questId))))) : null;

    // 6 · The party's quests (nobody's own), the latest updated first: no priority is recorded, so none is shown.
    const updated = no => (no != null ? h("span", { className: "cc-now-src is-end" }, t("now.updated", { n: no })) : null);
    const shared = now.quests.filter(x => !x.onCard), count = now.quests.length;
    const quests = fold("quests", t("now.quests"), shared.length,
      shared.length ? rows(...shared.map(x => row(x.id, ui.href("quest", x.id), m.questById.get(x.id).title, "", updated(x.lastSession)))) : h("p", { className: "cc-now-src" }, t(count ? "now.onCards" : "now.noQuests")),
      count ? seeAll("quests", t("now.allQuests", { count })) : null);

    // 7 · Open stories: the arcs under way that are no member's own (theirs are on their cards).
    const wide = now.arcs.filter(x => !x.onCard);
    const arcs = wide.length ? fold("arcs", t("now.arcs"), wide.length, rows(...wide.map(x => {
      const mark = x.highlight && m.eventById.get(x.highlight.eventId);
      return row(x.id, ui.href("arc", x.id), m.arcById.get(x.id).title, parts([mark ? `${t(`arcs.role.${x.highlight.role}`)}: ${ui.title(mark)}` : "", x.open ? t("now.openItems", { count: x.open }) : ""]),
        updated(x.lastUpdate && x.lastUpdate.session));
    })), seeAll("arcs", t("now.allArcs", { count: now.arcs.length }))) : null;

    // 8 · What battles left open: those under way, and where someone captured or escaped stands since, with the event that
    // says it. Its heading says it in the battle log's own words, so that it can be read folded.
    const fights = now.ongoing.length || now.fates.length ? fold("battles", t("now.battles"),
      [now.ongoing.length ? t("now.underWay", { n: now.ongoing.length }) : "", ...now.fateCounts.map(x => t(`battles.fate.${x.outcome}`, { count: x.count }))].filter(Boolean).join(", "), rows(
      ...now.ongoing.map(id => row(id, ui.href("battle", id), m.battleById.get(id).title, t("now.ongoing"))),
      ...now.fates.map(f => row(`${f.battleId}:${f.personId}`, ui.href("event", f.later.eventId), `${nameOf(f.personId)} · ${t(`battles.personal.${f.outcome}`)}`,
        parts([f.later.text, sess(f.later.session), f.mention && f.mention.session > f.later.session ? t("now.mentioned", { n: f.mention.session }) : ""]))))) : null;

    // Side by side where both fit, in the order they are read; one alone takes the whole width. On a wide screen the stories
    // and the aftermath each go on under their own column, so that a short one leaves no hole above the next.
    const pack = (key, cls, els) => { const have = els.filter(Boolean); return have.length ? h("div", { key, className: `${cls}${have.length > 1 ? " is-two" : ""}` }, ...have) : null; };
    const stack = (key, ...els) => pack(key, "cc-now-stack", els), cols = (key, ...els) => pack(key, "cc-now-cols", els);
    const under = ui.isWide && !!arcs && !!fights;
    return h("div", { className: PAGE }, head, deadlines, party, cols("a", stack("l", remember, last, under ? arcs : null), stack("r", objectives, quests, under ? fights : null)), under ? null : cols("b", arcs, fights));
  }

  Views.register({ id: "now", order: 50, section: { id: "now", has: N.has, render: renderSection } });
})(typeof self !== "undefined" ? self : this);
