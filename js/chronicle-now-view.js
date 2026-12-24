// ── Chronicle now — view: the campaign dashboard «Ahora» / "Now" (#/now)
// Browser only. What is true now first (date, party, open commitments), then where the last session ended, a card per
// member, and the longer lists below, each a link to the entry it comes from; nothing here is stored or copied —
// ChronicleNow.nowOf(model) derives it from the model and the features present. What is not recorded is said to be so
// ("last place", "not recorded where…"), never presented as fact; a block with nothing recorded is left out. A long text
// of the log is cut to a few lines and opens in place; what is folded says what it holds and how many. What the reader
// folds or opens is kept for the visit (ui.local.open).
(function (root) {
  const Views = root.ChronicleViews, N = root.ChronicleNow;
  if (!Views || !N) return;

  const LONG = 130;      // characters: about three lines of a card. A longer text is cut, and its label opens it

  function renderSection(ui) {
    const { h, t, model: m } = ui, now = N.nowOf(m);
    if (!now || now.through == null) return h("div", { className: "cc-page cc-now" }, ui.sectionHead(t("now.title")), h("div", { className: "cc-empty" }, t("now.empty")));
    const n = now.through, head = ui.sectionHead(t("now.title"), t("now.through", { n }));

    const a = (href, label, key) => h("a", { key: key || href, className: "cc-a", href }, label);
    const evLink = id => { const e = m.eventById.get(id); return e ? a(ui.href("event", id), ui.title(e)) : null; };
    const questLink = id => a(ui.href("quest", id), m.questById.get(id).title);
    const dueLink = id => a(ui.href("commitment", id), m.commitmentById.get(id).title);
    const nameOf = id => (m.personById.get(id) || { name: id }).name;
    const names = ids => new Intl.ListFormat(ui.lang, { type: "conjunction" }).format(ids.map(nameOf));
    // Things in a row, told apart by a dot.
    const dots = els => els.filter(Boolean).flatMap((el, i) => (i ? [h("span", { key: `s${i}`, className: "cc-sep", "aria-hidden": "true" }, "·"), el] : [el]));
    const rows = (...els) => h("div", { className: "cc-now-list" }, ...els);
    const parts = list => list.filter(Boolean).join(" · ");     // plain spaces: these lines hold sentences, which must wrap

    // What folds. A disclosure (a group of commitments, a list) and a line of a card, or of the log, that its own label
    // opens in place; both start as `byDefault` says and remember the reader's choice.
    const opened = ui.local.open || {}, isOpen = (key, byDefault) => (key in opened ? opened[key] : !!byDefault);
    const keep = (key, on, byDefault) => { if (isOpen(key, byDefault) !== on) ui.setLocal(l => ({ open: { ...l.open, [key]: on } })); };
    const disc = (key, byDefault, cls, summary, ...body) => h("details", { key, className: `cc-now-disc ${cls}`, open: isOpen(key, byDefault),
      onToggle: e => keep(key, e.currentTarget.open, byDefault) }, h("summary", null, ...summary), ...body);
    const line = (key, label, ...body) => h("div", { key, className: `is-${key}` }, h("dt", null, label), " ", h("dd", null, ...body));
    // What leads to one page: its label over its title, and all of it the link (the CSS stretches it).
    const tile = (kind, id, label, ...body) => h("div", { key: `${kind}:${id}`, className: `is-${kind} is-tile` }, h("dt", null, label), " ", h("dd", null, ...body));
    // Closed, the button is the whole of the line, not only its label: nothing else in it can be pressed.
    const more = (key, id, label, shut, all) => {
      const on = isOpen(id), dom = `cc-now-${id}`;
      return h("div", { key, className: `is-${key} ${on ? "is-open" : "is-cut"}` },
        h("dt", null, h("button", { type: "button", className: "cc-now-more", "aria-expanded": on ? "true" : "false", "aria-controls": dom, onClick: () => keep(id, !on) }, label)), " ",
        h("dd", { id: dom }, on ? all : shut));
    };
    // The log's own words: cut when they are long or several.
    const words = (key, id, label, texts, max, src) => (texts.length === 1 && texts[0].length <= max ? line(key, label, texts[0])
      : more(key, id, label, texts[0], [texts.length > 1 ? h("ul", { key: "all", className: "cc-now-fx" }, texts.map((x, i) => h("li", { key: i }, x))) : h("span", { key: "all" }, texts[0], " "), src]));

    // A block: its heading, with a note, and its content; a fold is the same block, whose heading opens and closes it.
    const h2 = (key, title, note) => h("h2", { className: "cc-h2", id: `cc-now-${key}` }, title, note != null ? h("span", { className: "n" }, note) : null);
    const block = (key, title, note, ...body) => h("section", { key, className: `cc-now-b is-${key}`, "aria-labelledby": `cc-now-${key}` }, h2(key, title, note), ...body);
    // The lists below the cards: folded on a phone, where the heading and its note (how many, or what came of them) stand for them.
    const fold = (key, title, note, ...body) => h("section", { key, className: `cc-now-b is-${key}`, "aria-labelledby": `cc-now-${key}` },
      disc(key, !ui.isMobile, "is-block", [h2(key, title, note)], ...body));
    const seeAll = (section, label) => h("a", { key: "all", className: "cc-act", href: ui.viewHref(section) }, label);

    // 1 · The situation: the narrative date (its day on the calendar) and the party as a whole.
    const d = now.date, Cal = root.ChronicleModel && root.ChronicleModel.peer("calendar");
    const dayText = d ? [t(d.precision === "approximate" ? "common.dayApprox" : "common.day", { n: d.day }), d.label].filter(Boolean).join(" · ") : t("common.dateUnknown");
    const date = d && Cal && typeof Cal.dateKey === "function" ? a(ui.viewHref("chronicle", "calendar", Cal.dateKey(d.day)), dayText) : dayText;
    const g = now.group, first = g.places[0], log = g.confirmed ? "Log" : "";
    const stateText = !g.places.length ? t("now.group.nowhere")
      : g.state === "together" || g.state === "samePlace" ? t(`now.group.${g.state}${log}`, { place: m.placeById.get(first.placeId).name })
      : t(`now.group.${g.state}`, { n: g.places.length });
    // Who is with whom, group by group. In one place, the state already names it; else a line for each place, which says
    // so when those in it are not one group. Whoever has no place is named below, and their card says where they were last.
    const groupsAt = p => p.groups.map(x => names(x.characterIds)).join(" · "), onePlace = g.state === "together" || g.state === "samePlace";
    const placed = onePlace ? [] : g.places.map(p => h("li", { key: p.placeId }, h("span", { className: "cc-now-k" }, `${m.placeById.get(p.placeId).name}:`), " ",
      p.groups.length > 1 ? t(g.confirmed ? "now.group.apartLog" : "now.group.apart", { names: groupsAt(p) }) : groupsAt(p)));
    const sub = text => (text ? h("span", { className: "sub" }, text) : null);
    const fact = (key, label, ...body) => h("div", { key, className: "cc-fact" }, h("dt", null, label), h("dd", null, ...body));
    const where = block("where", t("now.where"), null,
      h("dl", { className: "cc-facts cc-now-facts" },
        fact("date", t("now.date"), date, sub(d && d.recorded ? t("calendar.recordedAs", { date: d.recorded }) : "")),
        fact("group", t("now.party"), h("span", { className: "cc-now-state" }, stateText), g.state === "samePlace" ? `: ${groupsAt(first)}` : null,
          sub(g.places.length ? t(g.confirmed ? "now.group.srcLog" : "now.group.src", { n }) : ""),
          placed.length ? h("ul", { className: "cc-now-at", role: "list" }, placed) : null,
          sub(g.places.length && g.unknown.length ? t("now.group.missing", { n, names: names(g.unknown) }) : ""))));

    // 2 · The open commitments, overdue first, in the calendar's words, "no known deadline" included. The ones that belong
    // together are one group, folded: whose, when and what is owed can be read as it is. Open, each has its own row — its
    // page, its state and whatever differs from the others — under who demands them and the event that set them.
    const byId = new Map(now.commitments.map(c => [c.id, c]));
    const whenOf = s => parts([s.dueText || t("calendar.dueUnknown"), s.leftText]), late = s => (s.display === "pending" ? "" : s.label);
    const badge = s => (late(s) ? { badge: s.label, badgeCls: `cc-badge tone-${s.tone}`, badgeIcon: ui.statusIcon(s.tone) } : {});
    const dueRow = (id, sub) => ui.relRow({ key: id, href: ui.href("commitment", id), title: m.commitmentById.get(id).title, sub, ...badge(byId.get(id).state) });
    const whose = ids => (ids.length ? names(ids) : t("calendar.whoUnknown"));
    const setAt = id => { const e = m.eventById.get(id); return e ? parts([ui.title(e), ui.sessLabel(e.session)]) : ""; };
    const dueGroup = x => {
      const c0 = byId.get(x.ids[0]), key = `due:${x.key}`;
      const owed = id => { const c = byId.get(id), its = x.sameDue ? "" : parts([c.state.dueText || t("calendar.dueUnknown"), late(c.state)]);
        return h("span", { key: id }, m.commitmentById.get(id).title, its ? ` (${its})` : ""); };
      return disc(key, false, `is-group tone-${x.tone}`, [
        h("span", { key: "b", className: "cc-now-g" },
          h("span", { className: "cc-now-g-t" }, x.title, " ", h("span", { className: "n" }, t("calendar.groupCount", { count: x.ids.length }))),
          h("span", { className: "cc-row-sub" }, parts([whose(x.ownerIds), x.sameDue ? whenOf(c0.state) : ""])),
          late(x) ? h("span", { className: `cc-badge tone-${x.tone}` }, ui.statusIcon(x.tone), x.label) : null,
          isOpen(key) ? null : h("span", { className: "cc-now-g-l" }, x.ids.map(owed)))],
      h("div", { className: "cc-now-g-b" },
        h("dl", { className: "cc-now-lines" },
          x.by.kind === "quest" ? tile("by", x.by.id, t("kinds.quest"), questLink(x.by.id)) : tile("by", x.by.id, t("calendar.imposedBy"), a(ui.href("character", x.by.id), nameOf(x.by.id))),
          x.sourceId && evLink(x.sourceId) ? tile("set", x.sourceId, t("calendar.setBy"), evLink(x.sourceId), ` · ${ui.sessLabel(m.eventById.get(x.sourceId).session)}`) : null),
        rows(...x.ids.map(id => { const c = byId.get(id); return dueRow(id, parts([late(c.state) ? "" : c.state.label, x.sameDue ? "" : whenOf(c.state), x.sourceId ? "" : setAt(c.sourceId)])); }))));
    };
    const single = x => { const c = byId.get(x.ids[0]); return dueRow(c.id, parts([whose(c.ownerIds), whenOf(c.state)])); };
    const deadlines = now.deadlines.length || now.settled.length ? block("deadlines", t("now.deadlines"), now.commitments.length || null,
      now.deadlines.length ? h("div", { className: "cc-now-due" }, now.deadlines.map(x => (x.by ? dueGroup(x) : single(x)))) : null,
      now.settled.length ? h("p", { className: "cc-now-src" }, t("now.settled", { n }), " ",
        ...dots(now.settled.map(x => h("span", { key: x.id }, dueLink(x.id), ` (${x.state.label})`)))) : null) : null;

    // 3 · Where the last session ended, in the log's words, and where to read on.
    const last = block("last", t("now.last"), parts([n, now.sessionTitle]),
      now.situation ? h("dl", { className: "cc-now-lines cc-now-sit" }, words("closing", "closing", t("now.closing"), [now.situation.text], ui.isMobile ? LONG : LONG * 2)) : null,
      h("nav", { className: "cc-now-links", "aria-label": t("now.links") },
        ui.action(ui.href("session", n), "sessions", t("now.link.session", { n })), ui.action(ui.href("recap", n), "recap", t("now.link.recap"))));

    // 4 · The party: where each was left and how they stand (now), what they owe, their own goals told apart from shared
    // ones, their arcs, and last their latest scene, which is already past.
    const card = p => {
      const pl = p.place, old = no => (no != null && no !== n ? ` (${ui.sessLabel(no)})` : ""), many = p.effects.length, lines = [];
      if (many) lines.push(words("state", `state-${p.id}`, t(many > 1 ? "now.stateOf" : "now.state", { count: many }), p.effects, LONG, a(ui.href("session", n), t("now.effectsSrc", { n }))));
      // Every commitment of theirs. With a group among them, one line that opens in place: closed, it gives the group by its
      // name and count and still names the late ones. When they are due stands above.
      const mine = now.deadlines.map(x => ({ x, ids: x.ids.filter(id => p.commitmentIds.includes(id)) })).filter(o => o.ids.length), due = count => t("now.due", { count });
      const lateOf = id => { const s = late(byId.get(id).state); return s ? ` · ${s}` : ""; }, owed = id => m.commitmentById.get(id).title + lateOf(id);
      const said = ({ x, ids }) => (ids.length === 1 ? ids.map(owed) : [`${x.title}\u00a0(${ids.length})`, ...ids.filter(lateOf).map(owed)]);
      if (mine.some(o => o.ids.length > 1)) lines.push(more("due", `owed-${p.id}`, due(p.commitmentIds.length), parts(mine.flatMap(said)),
        h("ul", { className: "cc-now-fx" }, mine.flatMap(o => o.ids).map(id => h("li", { key: id }, dueLink(id), lateOf(id))))));
      else mine.forEach(({ ids: [id] }) => lines.push(tile("due", id, due(1), dueLink(id), lateOf(id))));
      p.goalIds.forEach(id => lines.push(tile("goal", id, t("now.goal"), questLink(id))));
      p.shared.forEach(x => x.questIds.forEach(id => lines.push(tile("shared", id, t(x.theirs ? "now.theirs" : "now.with", { names: names(x.withIds) }), questLink(id)))));
      p.arcIds.forEach(id => lines.push(tile("arc", id, t("now.arc"), a(ui.href("arc", id), m.arcById.get(id).title))));
      lines.push(tile("scene", p.id, t("now.scene"), p.eventId ? evLink(p.eventId) : t("now.notSeen"), old(p.session)));
      return h("li", { key: p.id, className: "cc-now-pc" },
        h("div", { className: "cc-now-pc-h" }, h("h3", null, ui.chip({ ...ui.personChip(m.personById.get(p.id)), sub: "" })),
          pl ? h("a", { className: "cc-now-seen", href: ui.href("place", pl.placeId) }, h("span", { className: "cc-now-k" }, t(pl.confirmed ? "now.atClose" : "now.lastPlace"), old(pl.session), h("span", { className: "cc-sr" }, ": ")),
            h("span", { className: "cc-now-seen-p" }, m.placeById.get(pl.placeId).name)) : h("span", { className: "cc-now-seen" }, h("span", { className: "cc-now-k" }, t("now.noPlace")))),
        h("dl", { className: "cc-now-lines" }, lines));
    };
    const party = block("party", t("now.party"), null, h("ul", { className: "cc-now-pcs", role: "list" }, now.party.map(card)));

    // 5 · To remember: the latest log's active effects that are nobody's alone, as written — the party's own situation.
    const remember = now.effects.length ? block("remember", t("now.remember"), t("now.effectsSrc", { n }),
      h("ul", { className: "cc-now-fx" }, now.effects.map((e, i) => h("li", { key: i }, e)))) : null;

    // 6 · What the active quests' records ask for, when they say it (never a next step of our own).
    const objectives = now.objectives.length ? fold("objectives", t("now.objectives"), now.objectives.length,
      h("ul", { className: "cc-now-fx" }, now.objectives.map((o, i) => h("li", { key: i }, o.text, " · ", questLink(o.questId))))) : null;

    // 7 · The party's quests (nobody's own), the latest updated first: no priority is recorded, so none is shown.
    const shared = now.quests.filter(x => !x.onCard), count = now.quests.length;
    const quests = fold("quests", t("now.quests"), shared.length,
      shared.length ? rows(...shared.map(x => ui.relRow({ key: x.id, href: ui.href("quest", x.id), title: m.questById.get(x.id).title,
        ...(x.lastSession != null ? { badge: t("now.updated", { n: x.lastSession }), badgeCls: "cc-row-sub cc-now-when" } : {}) })))
        : h("p", { className: "cc-now-src" }, t(count ? "now.onCards" : "now.noQuests")),
      count ? seeAll("quests", t("now.allQuests", { count })) : null);

    // 8 · Open stories: the arcs under way that are no member's own (theirs are on their cards).
    const wide = now.arcs.filter(x => !x.onCard);
    const arcs = wide.length ? fold("arcs", t("now.arcs"), wide.length, rows(...wide.map(x => {
      const mark = x.highlight && m.eventById.get(x.highlight.eventId);
      return ui.relRow({ key: x.id, href: ui.href("arc", x.id), title: m.arcById.get(x.id).title,
        sub: parts([x.lastUpdate ? t("now.updated", { n: x.lastUpdate.session }) : "", mark ? `${t(`arcs.role.${x.highlight.role}`)}: ${ui.title(mark)}` : "",
          x.open ? t("now.openItems", { count: x.open }) : ""]) });
    })), seeAll("arcs", t("now.allArcs", { count: now.arcs.length }))) : null;

    // 9 · What battles left open: those under way, and where someone captured or escaped stands since, with the event that
    // says it. Its heading says it in the battle log's own words, so that it can be read folded.
    const fights = now.ongoing.length || now.fates.length ? fold("battles", t("now.battles"),
      [now.ongoing.length ? t("now.underWay", { n: now.ongoing.length }) : "", ...now.fateCounts.map(x => t(`battles.fate.${x.outcome}`, { count: x.count }))].filter(Boolean).join(", "), rows(
      ...now.ongoing.map(id => ui.relRow({ key: id, href: ui.href("battle", id), title: m.battleById.get(id).title, sub: t("now.ongoing") })),
      ...now.fates.map(f => ui.relRow({ key: `${f.battleId}:${f.personId}`, href: ui.href("event", f.later.eventId), title: `${nameOf(f.personId)} · ${t(`battles.personal.${f.outcome}`)}`,
        sub: parts([f.later.text, ui.sessLabel(f.later.session), f.mention && f.mention.session > f.later.session ? t("now.mentioned", { n: f.mention.session }) : ""]) })))) : null;

    // Side by side where both fit, in the order they are read.
    const cols = (...els) => h("div", { className: "cc-now-cols" }, ...els.filter(Boolean));
    return h("div", { className: "cc-page cc-now" }, head, where, cols(deadlines, last), party, remember,
      cols(h("div", { key: "l", className: "cc-now-folds" }, objectives, quests), arcs || fights ? h("div", { key: "r", className: "cc-now-folds" }, arcs, fights) : null));
  }

  Views.register({ id: "now", order: 50, section: { id: "now", has: N.has, render: renderSection } });
})(typeof self !== "undefined" ? self : this);
