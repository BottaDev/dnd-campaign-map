// ── Chronicle now — the campaign dashboard «Now»: where the story stands
// Pure data module (no DOM; window.ChronicleNow in the page, module.exports in Node). Plan:
// docs/plans/CAMPAIGN_DASHBOARD_PLAN.md; contracts: docs/plans/SHARED_ARCHITECTURE.md (§3, v1.3 peer()).
//
// Everything here is DERIVED from the model at read time: nothing is copied into data, so a new session moves every
// block by itself and nothing goes stale. What it shows is recorded text (the latest session log's closing line and
// active effects) or recorded links; what is not recorded is said to be unknown — never inferred:
//   - "where": the place of the latest event each party member takes part in ("last seen at"), never "is at";
//   - no priority and no next step exist in the data, so none is shown (the page says so once);
//   - the other features (calendar, arcs, battles) are read only through ChronicleModel.peer: absent = block omitted.
(function (root, factory) {
  const Model = root.ChronicleModel || (typeof require === "function" ? require("./chronicle-model.js") : null);
  const api = factory(Model);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleNow = api;
})(typeof self !== "undefined" ? self : this, function (Model) {
  "use strict";

  // The kinds of moment a party member's "recently" prefers (then any event of that session).
  const NOTABLE = ["revelation", "decision", "quest", "combat", "vision", "discovery"];
  const RECENT = 3;                                  // events per party member
  const peer = id => (Model && typeof Model.peer === "function" ? Model.peer(id) : null);
  const nonEmpty = v => typeof v === "string" && v.trim() !== "";
  const cache = new WeakMap();

  // The narrative date: the calendar's current date when it is loaded (its label only when it has one), else the
  // latest dated event's own day and recorded in-world label.
  function dateOf(model, cal) {
    if (cal && typeof cal.currentDate === "function") {
      const c = cal.currentDate(model);
      if (c && c.day != null) return { day: c.day, label: (typeof cal.labelFor === "function" && cal.labelFor(model, c.day, "date")) || "",
        precision: c.precision || "exact", session: c.source ? c.source.session : null };
    }
    const dated = model.events.filter(e => typeof e.campaignDay === "number");
    const e = dated[dated.length - 1];
    return e ? { day: e.campaignDay, label: e.igLabel || "", precision: e.dayApprox ? "approximate" : "exact", session: e.session } : null;
  }

  function partyOf(model, through, arcs) {
    const active = new Set(model.quests.filter(q => q.status === "active").map(q => q.id));
    const activeArcs = arcs ? arcs.activeArcs(model) : [];
    return model.people.filter(p => p.kind === "pc").map(pc => {
      const evs = pc.eventIds.map(id => model.eventById.get(id)).filter(Boolean);          // story order
      const located = evs.filter(e => e.locationId && model.placeById.has(e.locationId));
      const last = located[located.length - 1] || null;
      const lastSession = evs.length ? evs.reduce((n, e) => Math.max(n, e.session), -Infinity) : null;
      const inLast = evs.filter(e => e.session === lastSession);
      const notable = inLast.filter(e => NOTABLE.includes(e.type));
      return {
        id: pc.id,
        lastSeen: last ? { placeId: last.locationId, eventId: last.id, session: last.session } : null,
        lastSession,
        // Seen in the latest session itself, or only earlier (then the page says since when).
        current: lastSession != null && lastSession === through,
        recentEventIds: (notable.length ? notable : inLast).slice(-RECENT).map(e => e.id),
        questIds: pc.questIds.filter(id => active.has(id)),
        arcIds: activeArcs.filter(a => arcs.roleOf(a, pc.id)).map(a => a.id),
      };
    });
  }

  function nowOf(model) {
    if (!model || !Array.isArray(model.sessions)) return null;
    if (cache.has(model)) return cache.get(model);
    const cal = peer("calendar"), arcs = peer("arcs"), battles = peer("battles");
    const s = Model.latestSession(model), logged = s && !s.isStub ? s : null, through = logged ? logged.no : null;
    const party = partyOf(model, through, arcs);
    // Split: the party members seen in the latest session were last seen in more than one place.
    const here = [...new Set(party.filter(p => p.current && p.lastSeen).map(p => p.lastSeen.placeId))];

    const quests = model.quests.filter(q => q.status === "active")
      .map(q => ({ id: q.id, lastSession: q.lastSession == null ? null : q.lastSession, characterIds: q.characterIds.slice(), commitmentIds: (q.commitmentIds || []).slice() }))
      .sort((a, b) => (b.lastSession == null ? -1 : b.lastSession) - (a.lastSession == null ? -1 : a.lastSession)
        || model.questById.get(a.id).titleEn.localeCompare(model.questById.get(b.id).titleEn));

    // Commitments still pending: overdue first, then the nearest deadline (the calendar's own narrative arithmetic).
    const commitments = cal && typeof cal.openCommitments === "function" ? cal.openCommitments(model).map(c => ({ id: c.id, state: cal.commitmentState(model, c) }))
      .sort((a, b) => (b.state.display === "overdue") - (a.state.display === "overdue")
        || (a.state.remaining ? a.state.remaining.days : Infinity) - (b.state.remaining ? b.state.remaining.days : Infinity)) : [];

    // Arcs under way: their latest update and their latest revelation or turning point, if recorded.
    const arcList = arcs ? arcs.activeArcs(model).map(a => {
      const marks = a.beats.filter(b => b.role === "revelation" || b.role === "turning");
      return { id: a.id, lastUpdate: a.lastUpdate, highlight: marks.length ? marks[marks.length - 1] : null, open: a.open.length + a.eventOpen.length };
    }) : [];

    // Battles: only those still under way, and the documented captures/escapes (never the full log).
    const ongoing = battles ? battles.ongoing(model).map(b => b.id) : [];
    const fates = battles ? battles.pendingFates(model) : [];

    const has = k => Array.isArray(model[k]) && model[k].length > 0;
    const links = [
      through != null ? { key: "recap", session: through } : null,
      through != null ? { key: "session", session: through } : null,
      quests.length ? { key: "quests" } : null,
      party.length ? { key: "party" } : null,
      cal ? { key: "calendar" } : null,
      arcs && has("arcs") ? { key: "arcs" } : null,
      battles && has("battles") ? { key: "battles" } : null,
    ].filter(Boolean);

    const out = {
      through, sessionTitle: logged ? logged.title : "",
      date: dateOf(model, cal),
      situation: logged && nonEmpty(logged.endedHere) ? { text: logged.endedHere, session: logged.no } : null,
      effects: logged ? logged.effects.filter(nonEmpty) : [],
      party, together: here.length === 1 ? here[0] : null, split: here.length > 1,
      quests, commitments, arcs: arcList, ongoing, fates, links,
    };
    cache.set(model, out);
    return out;
  }

  // There is something to show as soon as one session is recorded.
  const has = model => { const n = nowOf(model); return !!n && n.through != null; };

  const extension = { id: "now", order: 50 };
  if (Model && typeof Model.use === "function") Model.use(extension);

  return { extension, nowOf, has, NOTABLE, RECENT };
});
