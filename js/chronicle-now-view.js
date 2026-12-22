// ── Chronicle now — view: the campaign dashboard «Ahora» / "Now" (#/now)
// Browser only. Compact blocks, the most actionable first, every line a link to the entry it comes from; nothing here is
// stored or copied — ChronicleNow.nowOf(model) derives it from the model and the features present. What is not recorded
// is said to be so ("last seen at", "no priority recorded"), never presented as fact. The recap is linked, never repeated.
(function (root) {
  const Views = root.ChronicleViews, N = root.ChronicleNow;
  if (!Views || !N) return;

  const QUESTS = 5;                                   // active quests shown before "See all N"

  function renderSection(ui) {
    const { h, t, model: m } = ui, now = N.nowOf(m);
    const head = h("div", { className: "cc-sechead" },
      h("p", { className: "cc-kicker" }, t("characters.partyName")),
      h("h1", { className: "cc-sec-h" }, t("now.title")),
      now && now.through != null ? h("p", { className: "cc-sec-sub" }, t("now.through", { n: now.through })) : null,
      h("div", { className: "cc-orn", "aria-hidden": "true" }, h("i"), h("i"), h("i")));
    if (!now || now.through == null) return h("div", { className: "cc-page cc-now" }, head, h("div", { className: "cc-empty" }, t("now.empty")));

    const block = (key, title, ...body) => h("section", { key, className: `cc-now-b is-${key}`, "aria-labelledby": `cc-now-${key}` },
      h("h2", { className: "cc-h2", id: `cc-now-${key}` }, title), ...body);
    const evLink = id => { const e = m.eventById.get(id); return e ? h("a", { key: id, className: "cc-a", href: ui.href("event", id) }, ui.title(e)) : null; };
    const place = id => { const pl = m.placeById.get(id); return pl ? ui.chip({ ...ui.placeChip(pl), cls: "cc-chip plain", key: id }) : null; };
    const sessLink = n => h("a", { className: "cc-a", href: ui.href("session", n) }, ui.sessLabel(n));

    // 1 · Where and when: the narrative date, the latest session, its closing line (the log's own words).
    const d = now.date, Cal = root.ChronicleModel && root.ChronicleModel.peer("calendar");
    const dayText = d ? [t(d.precision === "approximate" ? "common.dayApprox" : "common.day", { n: d.day }), d.label].filter(Boolean).join(" · ") : t("common.dateUnknown");
    const dateEl = d && Cal && typeof Cal.dateKey === "function" ? h("a", { className: "cc-a", href: ui.viewHref("chronicle", "calendar", Cal.dateKey(d.day)) }, dayText) : dayText;
    const fact = (key, label, body) => h("div", { key, className: "cc-fact" }, h("dt", null, label), h("dd", null, body));
    const where = block("where", t("now.where"),
      h("dl", { className: "cc-facts cc-now-facts" },
        fact("date", t("now.date"), dateEl),
        fact("session", t("now.session"), [h("span", { key: "a" }, sessLink(now.through)), now.sessionTitle ? h("span", { key: "b" }, ` · ${now.sessionTitle}`) : null]),
        fact("party", t("now.partyAt"), now.together ? place(now.together) : t(now.split ? "now.split" : "now.unknownPlace"))),
      now.situation ? h("p", { className: "cc-now-sit" }, now.situation.text) : null,
      h("p", { className: "cc-now-src" }, t("now.situationSrc", { n: now.through }), " ",
        h("a", { className: "cc-a", href: ui.href("recap", now.through) }, t("now.recapLink"))));

    // 2 · The party: where each was last seen (never "is at"), what they did most recently, their open threads.
    const party = block("party", t("now.party"), h("ul", { className: "cc-now-pcs", role: "list" }, now.party.map(p => {
      const pc = m.personById.get(p.id), seen = p.lastSeen;
      const seenLine = seen ? h("span", { className: "cc-now-seen" }, t("now.lastSeen"), " ", place(seen.placeId),
        !p.current ? h("span", { className: "cc-muted" }, ` · ${ui.sessLabel(seen.session)}`) : null) : h("span", { className: "cc-muted" }, t("now.notSeen"));
      const recent = p.recentEventIds.map(evLink).filter(Boolean);
      const arcs = p.arcIds.map(id => m.arcById && m.arcById.get(id)).filter(Boolean);
      return h("li", { key: p.id, className: "cc-now-pc" },
        h("div", { className: "cc-now-pc-h" }, ui.chip({ ...ui.personChip(pc, ""), key: "c" }), seenLine),
        recent.length ? h("p", { className: "cc-now-recent" }, h("span", { className: "cc-why-k" }, t("now.recently", { n: p.lastSession }), h("span", { className: "cc-sr" }, ": ")),
          ...recent.flatMap((el, i) => (i ? [h("span", { key: `s${i}`, className: "cc-sep" }, "·"), el] : [el]))) : null,
        h("p", { className: "cc-now-threads" },
          p.questIds.length ? h("a", { className: "cc-a", href: ui.href("character", p.id) }, t("now.questsOf", { count: p.questIds.length })) : null,
          ...arcs.map(a => [h("span", { key: `s${a.id}`, className: "cc-sep" }, "·"), h("a", { key: a.id, className: "cc-a", href: ui.href("arc", a.id) }, a.title)]).flat()));
    })));

    // 3 · Pending: commitments (overdue first, the calendar's narrative arithmetic), then the active quests by latest update.
    const commitments = now.commitments.map(({ id, state }) => {
      const c = m.commitmentById.get(id), rem = state.remaining;
      const sub = state.display === "overdue" ? t("now.overdue") : rem ? t(rem.precision === "exact" ? "now.daysLeft" : "now.daysLeftApprox", { count: rem.days }) : t("now.dueUnknown");
      return ui.relRow({ key: id, href: ui.href("commitment", id), title: c.title, sub, badge: state.label, badgeCls: `cc-badge tone-${state.tone}`, badgeIcon: ui.statusIcon(state.tone) });
    });
    const quests = now.quests.slice(0, QUESTS).map(x => {
      const q = m.questById.get(x.id);
      return ui.relRow({ ...ui.questRow(q), key: x.id, sub: x.lastSession != null ? t(x.lastSession === now.through ? "now.updatedNow" : "now.updated", { n: x.lastSession }) : "" });
    });
    const pending = block("pending", t("now.pending"),
      commitments.length ? h("div", { className: "cc-now-list" }, h("h3", { className: "cc-now-h3" }, t("now.commitments")), ...commitments) : null,
      quests.length ? h("div", { className: "cc-now-list" }, h("h3", { className: "cc-now-h3" }, t("now.quests", { count: now.quests.length })), ...quests) : h("p", { className: "cc-muted" }, t("now.noQuests")),
      h("p", { className: "cc-now-src" }, t("now.noPriority"), " ",
        now.quests.length > QUESTS ? h("a", { className: "cc-a", href: "#/quests" }, t("now.allQuests", { count: now.quests.length })) : null));

    // 4 · Open stories (arcs under way) — only when the arcs are there.
    const arcs = now.arcs.length ? block("arcs", t("now.arcs"), ...now.arcs.map(x => {
      const a = m.arcById.get(x.id), hl = x.highlight && m.eventById.get(x.highlight.eventId);
      const sub = ui.metaLine([x.lastUpdate ? t("now.updated", { n: x.lastUpdate.session }) : "", hl ? `${t(`arcs.role.${x.highlight.role}`)}: ${ui.title(hl)}` : "",
        x.open ? t("now.openItems", { count: x.open }) : ""]);
      return ui.relRow({ key: x.id, href: ui.href("arc", x.id), title: a.title, sub, badge: a.statusLabel, badgeCls: `cc-badge tone-${a.statusTone}`, badgeIcon: ui.statusIcon(a.statusTone) });
    })) : null;

    // 5 · Battles with consequences still open: under way, and the documented captures/escapes (never the full log).
    const fights = now.ongoing.length || now.fates.length ? block("battles", t("now.battles"),
      ...now.ongoing.map(id => { const b = m.battleById.get(id); return ui.relRow({ key: id, href: ui.href("battle", id), title: b.title, sub: t("now.ongoing"), badge: t("now.ongoingBadge"), badgeCls: "cc-badge tone-active", badgeIcon: ui.statusIcon("active") }); }),
      ...now.fates.map((f, i) => { const b = m.battleById.get(f.battleId), p = m.personById.get(f.personId);
        return ui.relRow({ key: `f${i}`, href: ui.href("battle", f.battleId), title: `${p ? p.name : f.personId} — ${t(`now.fate.${f.outcome}`)}`,
          sub: ui.metaLine([b.title, f.session != null ? t("now.documented", { n: f.session }) : ""]) }); })) : null;

    // 6 · To remember: the latest log's active effects, as written.
    const remember = now.effects.length ? block("remember", t("now.remember"),
      h("ul", { className: "cc-now-fx" }, now.effects.map((e, i) => h("li", { key: i }, e))),
      h("p", { className: "cc-now-src" }, t("now.effectsSrc", { n: now.through }))) : null;

    // 7 · Quick links — only to what exists.
    const LINK = {
      recap: l => [ui.href("recap", l.session), "recap", t("now.link.recap")],
      session: l => [ui.href("session", l.session), "sessions", t("now.link.session", { n: l.session })],
      quests: () => ["#/quests", "quests", t("now.link.quests")],
      party: () => ["#/characters", "characters", t("now.link.party")],
      calendar: () => [ui.viewHref("chronicle", "calendar"), "calendar", t("now.link.calendar")],
      arcs: () => ["#/arcs", "arcs", t("now.link.arcs")],
      battles: () => ["#/battles", "battles", t("now.link.battles")],
    };
    const links = h("nav", { className: "cc-now-links", "aria-label": t("now.links") },
      now.links.map(l => { const [href, icon, label] = LINK[l.key](l); return h("a", { key: l.key, className: "cc-act", href }, ui.icon(icon), label); }));

    return h("div", { className: "cc-page cc-now" }, head, where, party, pending, arcs, fights, remember, links);
  }

  Views.register({ id: "now", order: 50, section: { id: "now", has: N.has, render: renderSection } });
})(typeof self !== "undefined" ? self : this);
