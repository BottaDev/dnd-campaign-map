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
  const arr = v => (Array.isArray(v) ? v : []);
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const uniq = a => [...new Set(a)];
  const cache = new WeakMap();

  // ── The two optional fields only this page reads (contract v1.5) ──────────
  // sessions.json partyAt [{characterIds[], locationId}] = where the log leaves each member; quests.json protagonistIds[]
  // = whose own goal the quest is. Read from raw into model.now (the base entities get nothing); what validate() reports
  // is skipped here, so the page never breaks on a bad record.
  const partyOf = model => model.people.filter(p => p.kind === "pc");
  function build(model, raw) {
    const pcs = new Set(partyOf(model).map(p => p.id)), partyAt = new Map(), protagonists = new Map();
    Object.entries(isObj(raw.sessions) ? raw.sessions : {}).forEach(([no, s]) => {
      const seen = new Set();
      const groups = arr(s && s.partyAt).filter(g => isObj(g) && model.placeById.has(g.locationId))
        .map(g => ({ placeId: g.locationId, characterIds: arr(g.characterIds).filter(id => pcs.has(id) && !seen.has(id) && seen.add(id)) }))
        .filter(g => g.characterIds.length);
      if (groups.length) partyAt.set(Number(no), groups);
    });
    arr(raw.quests).forEach(q => {
      const quest = isObj(q) ? model.questById.get(q.id) : null;
      const ids = quest ? uniq(arr(q.protagonistIds)).filter(id => pcs.has(id) && quest.characterIds.includes(id)) : [];
      if (ids.length) protagonists.set(q.id, ids);
    });
    model.now = { partyAt, protagonists };
  }
  function validate(raw, model, report) {
    const err = (code, msg) => report("error", `now.${code}`, msg);
    const pcs = new Set(partyOf(model).map(p => p.id));
    Object.entries(isObj(raw.sessions) ? raw.sessions : {}).forEach(([no, s]) => {
      if (!isObj(s) || s.partyAt == null) return;
      const S = `Session ${no}: partyAt`, seen = new Set();
      if (!Array.isArray(s.partyAt)) return err("party-at-shape", `${S} must be an array of {characterIds, locationId}`);
      s.partyAt.forEach((g, i) => {
        if (!isObj(g) || !Array.isArray(g.characterIds) || !g.characterIds.length) return err("party-at-shape", `${S}[${i}] needs characterIds (at least one) and a locationId`);
        if (!model.placeById.has(g.locationId)) err("party-at-place", `${S}[${i}]: unknown place "${g.locationId == null ? "" : g.locationId}"`);
        g.characterIds.forEach(id => {
          if (!pcs.has(id)) err("party-at-person", `${S}[${i}]: "${id}" is not a party member`);
          else if (seen.has(id)) err("party-at-person", `${S}[${i}]: "${id}" is listed twice — each member is in one place`);
          seen.add(id);
        });
      });
    });
    arr(raw.quests).forEach(q => {
      if (!isObj(q) || q.protagonistIds == null) return;
      const Q = `Quest "${q.id}": protagonistIds`;
      if (!Array.isArray(q.protagonistIds)) return err("protagonist-unknown", `${Q} must be an array of party members`);
      q.protagonistIds.forEach(id => {
        if (!pcs.has(id)) err("protagonist-unknown", `${Q}: "${id}" is not a party member`);
        else if (!arr(q.characterIds).includes(id)) err("protagonist-not-named", `${Q}: "${id}" is not in the quest's characterIds`);
      });
    });
  }

  // ── Where the records leave the party ──────────────────────────────────────
  // Per member: their latest scene (an event), the place the latest log gives them (partyAt: `confirmed`) or the one of
  // their latest scene with a place ("last seen", never "is at"), and the group they were left in: the same entry of
  // partyAt, or the same latest scene of the latest session. `group` null = the latest session does not say where.
  function membersOf(model, through) {
    const log = new Map(), at = model.now && model.now.partyAt.get(through);
    arr(at).forEach((g, i) => g.characterIds.forEach(id => log.set(id, { placeId: g.placeId, key: `log:${i}` })));
    return partyOf(model).map(pc => {
      const evs = pc.eventIds.map(id => model.eventById.get(id)).filter(Boolean);          // story order
      const scene = evs[evs.length - 1] || null, placed = evs.filter(e => e.locationId).pop() || null, here = log.get(pc.id);
      const inLatest = !!scene && through != null && scene.session >= through;
      return {
        id: pc.id,
        eventId: scene ? scene.id : null, session: scene ? scene.session : null,
        place: here ? { placeId: here.placeId, eventId: null, session: through, confirmed: true }
          : placed ? { placeId: placed.locationId, eventId: placed.id, session: placed.session, confirmed: false } : null,
        current: !!here || inLatest,
        group: here ? here.key : inLatest && scene.locationId ? scene.id : null,
      };
    });
  }
  // The party as a whole. Members share a group only when the log says so or their latest scene is the same event; equal
  // or nested places (a temple in its city) are one place, but being last seen in one place is not being together:
  //   together   one group holds everyone            samePlace  one place, separate groups
  //   partial    several places, one holds most      several    several places, none holds most
  //   unknown    nobody placed, or one place and somebody missing (listed in `unknown`)
  function groupState(model, members) {
    const groups = new Map(), unknown = [];
    members.forEach(m => {
      if (!m.group) { unknown.push(m.id); return; }
      if (!groups.has(m.group)) groups.set(m.group, { placeId: m.place.placeId, eventId: m.place.eventId, characterIds: [] });
      groups.get(m.group).characterIds.push(m.id);
    });
    const above = id => model.placeById.get(id).ancestorIds;
    const near = (a, b) => a === b || above(a).includes(b) || above(b).includes(a);
    const size = p => p.groups.reduce((n, g) => n + g.characterIds.length, 0);
    let places = [];
    groups.forEach(g => {
      const same = places.filter(p => p.groups.some(x => near(x.placeId, g.placeId)));
      const all = [...same.flatMap(p => p.groups), g];
      places = places.filter(p => !same.includes(p));
      // One place holding nested ones goes by the widest: the only place all of its groups were certainly in.
      places.push({ placeId: all.map(x => x.placeId).sort((a, b) => above(a).length - above(b).length)[0], groups: all });
    });
    places.sort((a, b) => size(b) - size(a));
    const state = !places.length ? "unknown"
      : places.length > 1 ? (size(places[0]) > members.length / 2 ? "partial" : "several")
      : unknown.length ? "unknown" : places[0].groups.length > 1 ? "samePlace" : "together";
    return { state, confirmed: places.length > 0 && members.every(m => !m.group || m.place.confirmed), places, unknown };
  }

  // ── Whose quest is it ──────────────────────────────────────────────────────
  // Taking part in an event of a quest does not make it one's own. The first that applies:
  //   personal    recorded as its protagonist, else the only party member the quest names
  //   group       the quest names the whole party
  //   direct      named with some others
  //   secondary   not named, but in one of its events without the whole party
  //   incidental  not named, only in events where everyone was
  function questRole(model, quest, pcId) {
    const party = partyOf(model).map(p => p.id), named = party.filter(id => quest.characterIds.includes(id));
    const own = model.now && model.now.protagonists.get(quest.id);
    if (own ? own.includes(pcId) : named.length === 1 && named[0] === pcId) return "personal";
    if (named.includes(pcId)) return named.length === party.length ? "group" : "direct";
    const evs = quest.eventIds.map(id => model.eventById.get(id)).filter(e => e && e.characterIds.includes(pcId));
    if (!evs.length) return null;
    return evs.some(e => party.some(id => !e.characterIds.includes(id))) ? "secondary" : "incidental";
  }

  // The one party member a line of the log names (by name or alias, whole words), or null: nobody, or several.
  function namedAlone(model, text) {
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const named = partyOf(model).filter(p => {
      const names = uniq([p.name, p.nameEn, ...p.aliases, ...p.aliasesEn]).filter(nonEmpty).map(esc);
      return new RegExp(`(^|[^\\p{L}\\p{N}])(${names.join("|")})(?![\\p{L}\\p{N}])`, "u").test(text);
    });
    return named.length === 1 ? named[0].id : null;
  }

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

  function cardsOf(model, through, arcs) {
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
    const party = cardsOf(model, through, arcs);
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

  const extension = { id: "now", order: 50, build, validate };
  if (Model && typeof Model.use === "function") Model.use(extension);

  return { extension, nowOf, has, membersOf, groupState, questRole, namedAlone, NOTABLE, RECENT };
});
