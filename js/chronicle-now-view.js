// ── Chronicle now — view: the campaign dashboard «Ahora» / "Now" (#/now)
// Browser only. Compact blocks, the most actionable first, every line a link to the entry it comes from; nothing here is
// stored or copied — ChronicleNow.nowOf(model) derives it from the model and the features present. What is not recorded
// is said to be so ("last place", "not recorded where…"), never presented as fact; a block with nothing recorded is left
// out. The recap is linked, never repeated: the log's texts are cut to three lines and lead to the session.
(function (root) {
  const Views = root.ChronicleViews, N = root.ChronicleNow;
  if (!Views || !N) return;

  function renderSection(ui) {
    const { h, t, model: m } = ui, now = N.nowOf(m);
    if (!now || now.through == null) return h("div", { className: "cc-page cc-now" }, ui.sectionHead(t("now.title")), h("div", { className: "cc-empty" }, t("now.empty")));
    const n = now.through, ROWS = ui.isMobile ? 3 : 4;     // rows of quests, arcs and objectives; the heading links to the whole list
    const head = ui.sectionHead(t("now.title"), [t("now.through", { n }), now.sessionTitle].filter(Boolean).join(" · "));

    // A block: its heading (with a note, or a link to the whole list, on the same line) and its rows.
    const block = (key, title, o, ...body) => h("section", { key, className: `cc-now-b is-${key}`, "aria-labelledby": `cc-now-${key}` },
      h("div", { className: "cc-now-h" }, h("h2", { className: "cc-h2", id: `cc-now-${key}` }, title, o.note ? h("span", { className: "n" }, o.note) : null),
        o.all ? h("a", { className: "cc-act", href: ui.viewHref(o.all[0]), "aria-label": o.all[2] }, o.all[1]) : null), ...body);
    const a = (href, label, key) => h("a", { key: key || href, className: "cc-a", href }, label);
    const evLink = id => { const e = m.eventById.get(id); return e ? a(ui.href("event", id), ui.title(e)) : null; };
    const questLink = id => a(ui.href("quest", id), m.questById.get(id).title);
    const nameOf = id => (m.personById.get(id) || { name: id }).name;
    const names = ids => new Intl.ListFormat(ui.lang, { type: "conjunction" }).format(ids.map(nameOf));
    // Links in a row, told apart by a dot.
    const dots = els => els.filter(Boolean).flatMap((el, i) => (i ? [h("span", { key: `s${i}`, className: "cc-sep", "aria-hidden": "true" }, "·"), el] : [el]));
    const rows = (...els) => h("div", { className: "cc-now-list" }, ...els);
    const parts = list => list.filter(Boolean).join(" · ");     // plain spaces: these lines hold sentences, which must wrap

    // 1 · The situation: the narrative date, the party as a whole, how the latest session ended (the log's own words).
    const d = now.date, Cal = root.ChronicleModel && root.ChronicleModel.peer("calendar");
    const dayText = d ? [t(d.precision === "approximate" ? "common.dayApprox" : "common.day", { n: d.day }), d.label].filter(Boolean).join(" · ") : t("common.dateUnknown");
    const date = d && Cal && typeof Cal.dateKey === "function" ? a(ui.viewHref("chronicle", "calendar", Cal.dateKey(d.day)), dayText) : dayText;
    const g = now.group, first = g.places[0], log = g.confirmed ? "Log" : "";
    const stateText = !g.places.length ? t("now.group.nowhere")
      : g.state === "together" || g.state === "samePlace" ? t(`now.group.${g.state}${log}`, { place: m.placeById.get(first.placeId).name })
      : t(`now.group.${g.state}`, { n: g.places.length });
    // Who is with whom; when somebody is missing, the line below says who, and the cards say where the others were.
    const groups = g.state === "together" || g.state === "unknown" ? "" : g.places.flatMap(p => p.groups).map(x => names(x.characterIds)).join(" · ");
    const fact = (key, label, body, ...subs) => h("div", { key, className: "cc-fact" }, h("dt", null, label),
      h("dd", null, body, ...subs.filter(Boolean).map((x, i) => h("span", { key: i, className: "sub" }, x))));
    // Where to read on, right under the closing line; the other sections are tabs or under «Más».
    const LINK = { session: ["sessions", ui.href("session", n)], recap: ["recap", ui.href("recap", n)], calendar: ["calendar", ui.viewHref("chronicle", "calendar")] };
    const links = h("nav", { className: "cc-now-links", "aria-label": t("now.links") },
      now.links.map(k => h("a", { key: k, className: "cc-act", href: LINK[k][1] }, ui.icon(LINK[k][0]), t(`now.link.${k}`, { n }))));
    const where = block("where", t("now.where"), {},
      h("dl", { className: "cc-facts cc-now-facts" },
        fact("date", t("now.date"), date, d && d.recorded ? t("calendar.recordedAs", { date: d.recorded }) : ""),
        fact("group", t("now.party"), [h("span", { key: "s", className: "cc-now-state" }, stateText), groups ? h("span", { key: "g" }, `: ${groups}`) : null],
          g.places.length ? t(g.confirmed ? "now.group.srcLog" : "now.group.src", { n }) : "",
          g.places.length && g.unknown.length ? t("now.group.missing", { n, names: names(g.unknown) }) : "")),
      now.situation ? h("p", { className: "cc-now-sit" }, h("span", { className: "cc-now-k" }, t("now.closing", { n }), h("span", { className: "cc-sr" }, ": ")), now.situation.text) : null,
      links);

    // 2 · Deadlines: the open commitments (overdue first) in the calendar's words, "no known deadline" included; what the
    // latest session settled, in a line.
    const dueRow = ({ id, state, ownerIds }) => ui.relRow({ key: id, href: ui.href("commitment", id), title: m.commitmentById.get(id).title,
      sub: parts([ownerIds.length ? names(ownerIds) : "", state.dueText || t("calendar.dueUnknown"), state.leftText]),
      ...(state.display === "pending" ? {} : { badge: state.label, badgeCls: `cc-badge tone-${state.tone}`, badgeIcon: ui.statusIcon(state.tone) }) });
    const deadlines = now.commitments.length || now.settled.length ? block("deadlines", t("now.deadlines"), {},
      now.commitments.length ? rows(...now.commitments.map(dueRow)) : null,
      now.settled.length ? h("p", { className: "cc-now-src" }, t("now.settled", { n }), " ",
        ...dots(now.settled.map(x => h("span", { key: x.id }, a(ui.href("commitment", x.id), m.commitmentById.get(x.id).title), ` (${x.state.label})`)))) : null) : null;

    // 3 · The party: where each was left, their situation in the log's words, and only the goals, arcs and deadlines that are theirs.
    const line = (key, label, ...body) => h("div", { key, className: `is-${key}` }, h("dt", null, label), " ", h("dd", null, ...body));
    const card = p => {
      const pl = p.place, old = no => (no != null && no !== n ? ` (${ui.sessLabel(no)})` : ""), many = p.effects.length, lines = [];
      lines.push(line("scene", t("now.scene"), p.eventId ? evLink(p.eventId) : t("now.notSeen"), old(p.session)));
      if (many) lines.push(line("state", t(many > 1 ? "now.stateOf" : "now.state", { count: many }), h("a", { href: ui.href("session", n) }, p.effects[0])));
      if (p.goalIds.length) lines.push(line("goal", t("now.goal", { count: p.goalIds.length }), ...dots(p.goalIds.map(questLink))));
      p.shared.forEach((x, i) => lines.push(line(`shared${i}`, t("now.with", { names: names(x.withIds) }), ...dots(x.questIds.map(questLink)))));
      if (p.arcIds.length) lines.push(line("arc", t("now.arc", { count: p.arcIds.length }), ...dots(p.arcIds.map(id => a(ui.href("arc", id), m.arcById.get(id).title)))));
      const c = p.commitmentIds.length ? now.commitments.find(x => x.id === p.commitmentIds[0]) : null;
      // Which one, and whether it is late: when it is due stands above, in the block of deadlines.
      if (c) lines.push(line("due", t("now.due"), a(ui.href("commitment", c.id), m.commitmentById.get(c.id).title), c.state.display === "pending" ? "" : ` · ${c.state.label}`));
      return h("li", { key: p.id, className: "cc-now-pc" },
        h("div", { className: "cc-now-pc-h" }, h("h3", null, ui.chip({ ...ui.personChip(m.personById.get(p.id)), sub: "" })),
          pl ? h("a", { className: "cc-now-seen", href: ui.href("place", pl.placeId) }, h("span", { className: "cc-now-k" }, t(pl.confirmed ? "now.atClose" : "now.lastPlace"), old(pl.session), h("span", { className: "cc-sr" }, ": ")),
            h("span", { className: "cc-now-seen-p" }, m.placeById.get(pl.placeId).name)) : h("span", { className: "cc-now-seen" }, h("span", { className: "cc-now-k" }, t("now.noPlace")))),
        h("dl", { className: "cc-now-lines" }, lines));
    };
    const party = block("party", t("now.party"), {}, h("ul", { className: "cc-now-pcs", role: "list" }, now.party.map(card)));

    // 4 · What the active quests' records ask for, when they say it (never a next step of our own).
    const objectives = now.objectives.length ? block("objectives", t("now.objectives"), {},
      h("ul", { className: "cc-now-fx" }, now.objectives.slice(0, ROWS).map((o, i) => h("li", { key: i }, o.text, " · ", questLink(o.questId))))) : null;

    // 5 · The party's quests (nobody's own), the latest updated first: no priority is recorded, so none is shown.
    const shared = now.quests.filter(x => !x.onCard), count = now.quests.length;
    const quests = block("quests", t("now.quests"), count ? { all: ["quests", t("now.allQuestsShort", { count }), t("now.allQuests", { count })] } : {},
      shared.length ? rows(...shared.slice(0, ROWS).map(x => ui.relRow({ key: x.id, href: ui.href("quest", x.id), title: m.questById.get(x.id).title,
        sub: x.lastSession != null ? t(x.lastSession === n ? "now.updatedNow" : "now.updated", { n: x.lastSession }) : "" })))
        : h("p", { className: "cc-now-src" }, t(count ? "now.onCards" : "now.noQuests")));

    // 6 · Open stories: the arcs under way that are no member's own (theirs are on their cards).
    const wide = now.arcs.filter(x => !x.onCard), arcCount = now.arcs.length;
    const arcs = wide.length ? block("arcs", t("now.arcs"), { all: ["arcs", t("now.allArcsShort", { count: arcCount }), t("now.allArcs", { count: arcCount })] }, rows(...wide.slice(0, ROWS).map(x => {
      const mark = x.highlight && m.eventById.get(x.highlight.eventId);
      return ui.relRow({ key: x.id, href: ui.href("arc", x.id), title: m.arcById.get(x.id).title,
        sub: parts([x.lastUpdate ? t("now.updated", { n: x.lastUpdate.session }) : "", mark ? `${t(`arcs.role.${x.highlight.role}`)}: ${ui.title(mark)}` : "",
          x.open ? t("now.openItems", { count: x.open }) : ""]) });
    }))) : null;

    // 7 · What battles left open: those under way, and where someone captured or escaped stands since, with the event that says it.
    const fights = now.ongoing.length || now.fates.length ? block("battles", t("now.battles"), {}, rows(
      ...now.ongoing.map(id => ui.relRow({ key: id, href: ui.href("battle", id), title: m.battleById.get(id).title, sub: t("now.ongoing") })),
      ...now.fates.map(f => ui.relRow({ key: `${f.battleId}:${f.personId}`, href: ui.href("event", f.later.eventId), title: `${nameOf(f.personId)} · ${t(`battles.personal.${f.outcome}`)}`,
        sub: parts([f.later.text, ui.sessLabel(f.later.session), f.mention && f.mention.session > f.later.session ? t("now.mentioned", { n: f.mention.session }) : ""]) })))) : null;

    // 8 · To remember: the latest log's active effects that are nobody's alone, as written.
    const remember = now.effects.length ? block("remember", t("now.remember"), { note: t("now.effectsSrc", { n }) },
      h("ul", { className: "cc-now-fx" }, now.effects.map((e, i) => h("li", { key: i }, e)))) : null;

    return h("div", { className: "cc-page cc-now" }, head, where, deadlines, party, objectives, quests, arcs, fights, remember);
  }

  Views.register({ id: "now", order: 50, section: { id: "now", has: N.has, render: renderSection } });
})(typeof self !== "undefined" ? self : this);
