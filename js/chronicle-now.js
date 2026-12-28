// ── Chronicle now — the campaign dashboard «Now»: where the story stands
// Pure data module (no DOM; window.ChronicleNow in the page, module.exports in Node). Notes: docs/now.md; contracts:
// docs/plans/SHARED_ARCHITECTURE.md (§3, v1.3 peer(), v1.5).
//
// Everything here is DERIVED from the model at read time: nothing is copied into data, so a new session moves every
// block by itself and nothing goes stale. What it shows is recorded text (the latest session log's closing line and
// active effects) or recorded links; what is not recorded is said to be unknown — never inferred:
//   - where the party is: the log's own word (partyAt) or each member's latest scene ("last seen", never "is at");
//     being last seen in one place is not being together (groupState);
//   - whose quest it is: from whom the quest names, or its recorded protagonists — not from who was there (questRole);
//     a goal recorded as somebody else's is not "shared" with the others it names;
//   - no priority and no next step exist in the data, so none is shown (a quest's recorded objectives are);
//   - the other features (calendar, arcs, battles) are read only through ChronicleModel.peer: absent = block omitted;
//     the words for a deadline or a fate are theirs, never written again here, and so is which commitments go together.
(function (root, factory) {
  const Model = root.ChronicleModel || (typeof require === "function" ? require("./chronicle-model.js") : null);
  const api = factory(Model);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleNow = api;
})(typeof self !== "undefined" ? self : this, function (Model) {
  "use strict";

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
  // Taking part in an event of a quest does not make it one's own. The other sections read it through peer("now"). The first
  // that applies:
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
  // Said once for the whole quest, whatever its status: `personal` = somebody's own goal (whoever else it names), `group` =
  // the whole party's, `named` = it names some of them and records nobody's as its own; null = it names no member.
  function questOwner(model, quest) {
    const roles = partyOf(model).map(p => [p.id, questRole(model, quest, p.id)]);
    const found = [["personal", "personal"], ["group", "group"], ["direct", "named"]].find(([role]) => roles.some(r => r[1] === role));
    return found ? { kind: found[1], ids: roles.filter(r => r[1] === found[0]).map(r => r[0]) } : null;
  }

  // The party members a line of the log names (by name or alias, whole words), in the party's order; and the one it names
  // alone, or null: nobody, or several.
  function namedIn(model, text) {
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return partyOf(model).filter(p => {
      const names = uniq([p.name, p.nameEn, ...p.aliases, ...p.aliasesEn]).filter(nonEmpty).map(esc);
      return new RegExp(`(^|[^\\p{L}\\p{N}])(${names.join("|")})(?![\\p{L}\\p{N}])`, "u").test(text);
    }).map(p => p.id);
  }
  const namedAlone = (model, text) => { const ids = namedIn(model, text); return ids.length === 1 ? ids[0] : null; };

  // The narrative date: the calendar's current date when it is loaded (with what the logs wrote, when it differs), else
  // the latest dated event's own day and recorded in-world label.
  function dateOf(model, cal) {
    const c = cal && typeof cal.currentDate === "function" ? cal.currentDate(model) : null;
    if (c && c.day != null) {
      const info = typeof cal.dateInfo === "function" ? cal.dateInfo(model, c.day) : null;
      const label = info ? info.date : typeof cal.labelFor === "function" ? cal.labelFor(model, c.day, "date") : "";
      return { day: c.day, label: label || "", recorded: (info && info.recorded) || "", precision: c.precision || "exact", session: c.source ? c.source.session : null };
    }
    const dated = model.events.filter(e => typeof e.campaignDay === "number"), e = dated[dated.length - 1];
    return e ? { day: e.campaignDay, label: e.igLabel || "", recorded: "", precision: e.dayApprox ? "approximate" : "exact", session: e.session } : null;
  }

  // The month the story is in, for the wheel at the head: how many days it has and which one today is, by the calendar's own
  // definition; `due` = the date of the next recorded deadline (the last day it can fall on), when that is in this month too.
  function monthOf(model, cal, date, commitments) {
    const at = date && cal && typeof cal.monthAt === "function" ? cal.monthAt(model, date.day) : null;
    if (!at) return null;
    const next = Math.min(...commitments.map(c => c.state.due && c.state.due.to).filter(day => day != null && day >= date.day)), due = next - at.first + 1;
    return { name: at.name, days: at.days, date: at.date, due: due <= at.days ? due : null };
  }

  // Whose commitment it is: only whoever is recorded as responsible. Being named in it is not owing it.
  const ownersOf = c => arr(c.responsibleIds);

  // The open commitments as the calendar groups them — the only grouping there is; one row each when it does not. What a
  // group says is what all of its commitments share: `ownerIds` always (the calendar only joins the same people's), and
  // where `sameDue` or `sourceId` (the event that set them) say they differ (false, null) each one says its own.
  function deadlinesOf(model, cal, open, entries) {
    const byId = new Map(entries.map(x => [x.id, x]));
    const groups = typeof cal.groupCommitments === "function" ? cal.groupCommitments(model, entries.map(x => open.find(c => c.id === x.id)))
      : entries.map(x => ({ key: x.id, by: null, items: [x] }));
    return groups.map(g => {
      const items = g.items.map(c => byId.get(c.id)), one = f => items.every(x => f(x) === f(items[0])), first = items[0], s = first.state, single = items.length === 1;
      return { key: g.key, by: single ? null : g.by, title: g.title || "", ids: items.map(x => x.id),
        display: single ? s.display : g.display, label: single ? s.label : g.label, tone: single ? s.tone : g.tone,
        sameDue: one(x => `${x.state.dueText || ""}|${x.state.leftText || ""}`),
        ownerIds: first.ownerIds, sourceId: one(x => x.sourceId) ? first.sourceId : null };
    });
  }

  function nowOf(model) {
    if (!model || !Array.isArray(model.sessions)) return null;
    if (cache.has(model)) return cache.get(model);
    const cal = peer("calendar"), arcs = peer("arcs"), battles = peer("battles");
    const s = Model.latestSession(model), logged = s && !s.isStub ? s : null, through = logged ? logged.no : null;
    const members = membersOf(model, through), named = q => members.map(p => questRole(model, q, p.id));

    // Active quests, the latest updated first. `onCard` (arcs too): somebody's own, so it is on their card; the
    // page lists the others once, below the cards — nothing twice.
    const quests = model.quests.filter(q => q.status === "active")
      .map(q => ({ id: q.id, lastSession: q.lastSession == null ? null : q.lastSession, onCard: named(q).some(r => r === "personal" || r === "direct") }))
      .sort((a, b) => (b.lastSession == null ? -1 : b.lastSession) - (a.lastSession == null ? -1 : a.lastSession)
        || model.questById.get(a.id).titleEn.localeCompare(model.questById.get(b.id).titleEn));
    const objectives = quests.flatMap(x => model.questById.get(x.id).objectives.filter(nonEmpty).map(text => ({ questId: x.id, text })));

    // Commitments still open, in the calendar's own order with the overdue first; those settled in the latest session.
    const open = cal && typeof cal.openCommitments === "function" ? cal.openCommitments(model) : [];
    const commitments = open.map(c => ({ id: c.id, ownerIds: ownersOf(c).slice(), sourceId: (c.setBy && c.setBy.eventId) || null, state: cal.commitmentState(model, c) }))
      .sort((a, b) => (b.state.display === "overdue") - (a.state.display === "overdue"));
    const deadlines = commitments.length ? deadlinesOf(model, cal, open, commitments) : [];
    const settled = cal && logged && typeof cal.settledIn === "function"
      ? cal.settledIn(model, through).map(c => ({ id: c.id, state: cal.commitmentState(model, c) })) : [];

    // Arcs under way: their latest update and their latest revelation or turning point, if recorded.
    const active = arcs ? arcs.activeArcs(model) : [];
    const arcList = active.map(a => {
      const marks = a.beats.filter(b => b.role === "revelation" || b.role === "turning");
      return { id: a.id, onCard: members.some(p => arcs.roleOf(a, p.id) === "protagonist"), lastUpdate: a.lastUpdate, highlight: marks.length ? marks[marks.length - 1] : null, open: a.open.length + a.eventOpen.length };
    });

    // The latest log's active effects: those naming one member go on their card, the others stay for the whole party.
    const effects = (logged ? logged.effects.filter(nonEmpty) : []).map(text => ({ text, owner: namedAlone(model, text) }));

    // A member's card: where they were left, then only what is theirs — never every quest or arc they took part in. In
    // `shared`, the quests that name them with others: `theirs` = the goal is recorded as those others' (`withIds`), and
    // the member is only named in it; else it is shared with everyone it names. `questIds` = their own: their goals and the
    // shared ones, never somebody else's — what the number beside their name counts, wherever it shows.
    const party = members.map(p => {
      const shared = new Map();
      quests.forEach(x => {
        const q = model.questById.get(x.id);
        if (questRole(model, q, p.id) !== "direct") return;
        const owners = model.now && model.now.protagonists.get(x.id), theirs = !!owners;
        const withIds = members.map(o => o.id).filter(id => id !== p.id && (owners || q.characterIds).includes(id)), key = `${theirs}|${withIds.join()}`;
        if (!shared.has(key)) shared.set(key, { withIds, theirs, questIds: [] });
        shared.get(key).questIds.push(x.id);
      });
      const goalIds = quests.filter(x => questRole(model, model.questById.get(x.id), p.id) === "personal").map(x => x.id);
      return { ...p,
        effects: effects.filter(e => e.owner === p.id).map(e => e.text),
        goalIds, shared: [...shared.values()], questIds: [...goalIds, ...[...shared.values()].filter(x => !x.theirs).flatMap(x => x.questIds)],
        arcIds: active.filter(a => arcs.roleOf(a, p.id) === "protagonist").map(a => a.id),
        commitmentIds: commitments.filter(c => c.ownerIds.includes(p.id)).map(c => c.id) };
    });

    // Battles: those still under way, and whoever was captured or got away with a recorded situation since — a result
    // of the past alone is history, not the present (the battle log tells it).
    const ongoing = battles ? battles.ongoing(model).map(b => b.id) : [];
    const fates = battles ? battles.pendingFates(model).filter(f => f.later && nonEmpty(f.later.text)) : [];
    // How many of them ended each way, the commonest first: what their block says while it is folded.
    const fateCounts = [...new Set(fates.map(f => f.outcome))].map(outcome => ({ outcome, count: fates.filter(f => f.outcome === outcome).length })).sort((a, b) => b.count - a.count);

    const date = dateOf(model, cal);
    const out = {
      through, sessionTitle: logged ? logged.title : "",
      date, month: monthOf(model, cal, date, commitments),
      situation: logged && nonEmpty(logged.endedHere) ? { text: logged.endedHere, session: logged.no } : null,
      // The last long rest, as the latest log gives it, and its day by the calendar's reading of the logs' dates (null when
      // it reads none).
      rest: logged && nonEmpty(logged.igRest) ? { text: logged.igRest, session: logged.no, day: cal && typeof cal.readDay === "function" ? cal.readDay(model, logged.igRest) : null } : null,
      group: groupState(model, members), party,
      commitments, deadlines, settled, objectives, quests, arcs: arcList, ongoing, fates, fateCounts,
      effects: effects.filter(e => !e.owner).map(e => e.text),
      // The markers of the whole map: one per exact position of a recorded event, whatever filter is on.
      spots: new Set(model.events.filter(e => e.hasCoords).map(e => `${e.xp},${e.yp}`)).size,
    };
    cache.set(model, out);
    return out;
  }

  // The last the records say of somebody: their latest event. Its characterIds were there; its npcIds are everyone it NAMES,
  // there or not: whoever is only named gets no place from it (`placeId` null, `present` false), and no page says they were
  // seen. When a later session's log names them and none of its events does, that log is the last word (`eventId` null).
  function lastOf(model, id) {
    const p = model.personById.get(id), e = p ? p.eventIds.map(x => model.eventById.get(x)).filter(Boolean).pop() : null;
    const logged = p && p.kind !== "pc" && p.sessionNos.length ? p.sessionNos[p.sessionNos.length - 1] : null;
    if (logged != null && (!e || logged > e.session)) return { eventId: null, session: logged, present: false, placeId: null };
    if (!e) return null;
    const present = e.characterIds.includes(id);
    return { eventId: e.id, session: e.session, present, placeId: present ? e.locationId || null : null };
  }

  // ── The cast, as the Characters section lists and filters it ───────────────
  // One record per character, gathered from the base model and the other features — nothing written on the people:
  //   ties           the party members they have a recorded relation with (`labels` = what they are to that member, in the
  //                  log's words; `suspected` when no tie between the two is confirmed; one that was refuted is no tie)
  //   fates          how they ended each battle that records it, in story order; `later` = what was documented after it, so
  //                  nobody reads an old outcome as how they are today
  //   inLast         the latest session with a log names them, there or not: never "seen", "alive" nor "active"
  //   commitmentIds  the open commitments that name them, whoever answers for it
  const castCache = new WeakMap(), FATES = ["dead", "captured", "escaped", "defeated", "left", "survived"], CAST_FILTERS = ["kind", "tie", "fate", "now"];
  function castOf(model) {
    if (castCache.has(model)) return castCache.get(model);
    const cal = peer("calendar"), battles = peer("battles"), pcs = partyOf(model), s = Model.latestSession(model), last = s && !s.isStub ? s : null;
    const open = cal && typeof cal.openCommitments === "function" ? cal.openCommitments(model) : [];
    const fought = battles && typeof battles.fateOf === "function" ? arr(model.battles) : [];
    const edgesOf = (a, b) => arr(a.relationEdges).filter(e => e.otherId === b.id).map(e => model.graph && model.graph.edgeById.get(e.edgeId)).filter(e => e && e.origin === "relation");
    const tie = (c, p) => {
      const labels = c.relations.filter(r => r.id === p.id).map(r => r.label), edges = edgesOf(c, p), held = edges.filter(e => e.state !== "refuted");
      return !labels.length || (edges.length && !held.length) ? null : { id: c.id, labels, suspected: held.length > 0 && held.every(e => e.certainty === "suspected") };
    };
    const fate = (b, p) => {
      const f = battles.fateOf(b, p.id), ev = f && model.eventById.get(f.participant.evidence || b.eventIds[b.eventIds.length - 1]);
      return f && FATES.includes(f.fate) ? { battleId: b.id, fate: f.fate, session: ev ? ev.session : null, later: f.participant.later || null } : null;
    };
    const people = model.people.map(p => ({
      id: p.id, kind: p.kind === "pc" ? "party" : p.category,
      ties: pcs.filter(c => c.id !== p.id).map(c => tie(c, p)).filter(Boolean),
      fates: fought.filter(b => b.personIds.includes(p.id)).map(b => fate(b, p)).filter(Boolean).sort((a, b) => (a.session || 0) - (b.session || 0)),
      inLast: !!last && (last.npcIds.includes(p.id) || last.characterIds.includes(p.id)),
      commitmentIds: open.filter(c => c.personIds.includes(p.id)).map(c => c.id),
    }));
    const out = { through: last ? last.no : null, people, byId: new Map(people.map(x => [x.id, x])) };
    castCache.set(model, out);
    return out;
  }
  // The values one character answers to, per filter: what castFilter compares and castOptions counts.
  const answers = {
    kind: x => [x.kind],
    tie: x => (x.ties.length ? ["any", ...x.ties.map(k => k.id)] : []),
    fate: x => uniq(x.fates.map(f => f.fate)),
    now: x => [x.inLast ? "session" : "", x.commitmentIds.length ? "commitment" : ""].filter(Boolean),
  };
  // Who meets every filter chosen ({ kind, tie, fate, now }: "" = any), among `ids` (a search's matches) when given.
  function castFilter(model, filters, ids) {
    const f = filters || {}, among = ids && new Set(ids);
    return castOf(model).people.filter(x => (!among || among.has(x.id)) && CAST_FILTERS.every(k => !f[k] || answers[k](x).includes(f[k]))).map(x => x.id);
  }
  // What each filter offers with the others as they stand: only values that match somebody, each with how many (the one
  // chosen stays in the list even when the others leave it nobody).
  function castOptions(model, filters, ids) {
    const f = filters || {}, cast = castOf(model);
    const order = { kind: Object.keys(Model.PERSON_CATEGORIES).sort((a, b) => Model.PERSON_CATEGORIES[a].order - Model.PERSON_CATEGORIES[b].order), tie: ["any", ...partyOf(model).map(p => p.id)], fate: FATES, now: ["session", "commitment"] };
    return Object.fromEntries(CAST_FILTERS.map(k => {
      const rest = castFilter(model, { ...f, [k]: "" }, ids).map(id => answers[k](cast.byId.get(id)));
      return [k, order[k].map(value => ({ value, count: rest.filter(a => a.includes(value)).length })).filter(o => o.count || o.value === f[k])];
    }));
  }
  // A party member's record in the dashboard (what is their own), for whoever draws their card elsewhere.
  const memberOf = (model, id) => { const n = nowOf(model); return (n && n.party.find(p => p.id === id)) || null; };

  // There is something to show as soon as one session is recorded.
  const has = model => { const n = nowOf(model); return !!n && n.through != null; };

  const extension = { id: "now", order: 50, build, validate, api: { questRole, questOwner, memberOf, lastOf, castOf, castFilter, castOptions } };
  if (Model && typeof Model.use === "function") Model.use(extension);

  return { extension, nowOf, has, membersOf, groupState, questRole, questOwner, namedIn, namedAlone, memberOf, lastOf, castOf, castFilter, castOptions };
});
