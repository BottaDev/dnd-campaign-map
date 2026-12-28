// ── Chronicle battles — the battle log: battles, their sides, moments and outcomes
// Pure data module (no DOM; window.ChronicleBattles in the page, module.exports in Node), registered with
// ChronicleModel.use (docs/plans/SHARED_ARCHITECTURE.md §3, docs/plans/BATTLE_LOG_PLAN.md, docs/battles.md).
//
// data/battles.json (optional; 404 = none) is an array of battles, English, `id` first. A battle stores only what its
// events cannot say — its sides, the role each event plays in it, its outcomes (each from a named side), consequences and
// rewards. Its sessions, places, dates, quests and arcs are derived from its events; a fight is one battle record however
// many events and sessions it spans. A battle known only from what came before or after it has no date: just the events
// that bound it (`bound`) and the sessions that tell of it (`knownFrom`), and its place when recorded (`locationIds`).
// Sides belong to one battle only: they are never permanent ally/enemy links.
// Spanish text lives under `battles` in data/i18n/es-AR.json, by id, positional arrays aligned with the English.
(function (root, factory) {
  const Model = root.ChronicleModel || (typeof require === "function" ? require("./chronicle-model.js") : null);
  const api = factory(Model, root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleBattles = api;
})(typeof self !== "undefined" ? self : this, function (Model, root) {
  "use strict";

  // ── Vocabularies (labels: locales/battles.<code>.js) ───────────────────────
  // Each result has a tone of its own (.tone-*, css/tokens.css) with its icon (STATUS_ICON_SHAPES): a victory is not a task
  // done, nor a retreat one pending. The colours are the four states' (--success, --danger, --warning, --info).
  const STATUS = { ongoing: "active", finished: "done", unknown: "other" };
  // How much of a fight it was, as recorded: a battle unless the record says a skirmish. Never derived from who won, who
  // fought or how long its text is.
  const SCALES = ["major", "minor"];
  const RESULTS = { victory: "victory", defeat: "defeat", retreat: "retreat", interrupted: "interrupted", inconclusive: "undecided", ambiguous: "ambiguous" };
  const INVOLVEMENT = ["confirmed", "indirect", "unknown"];
  const PERSONAL_OUTCOMES = ["survived", "defeated", "dead", "captured", "escaped", "unknown"];
  // prelude / aftermath are context around the fight: shown, but they do not date or place it.
  const MOMENT_ROLES = ["prelude", "start", "join", "action", "turn", "revelation", "outcome", "aftermath"];
  const CORE_ROLES = MOMENT_ROLES.filter(r => r !== "prelude" && r !== "aftermath");
  const CERTAINTY = (Model && Model.CERTAINTY) || ["confirmed", "suspected"];
  // How a person ended the battle, in the order a summary tells it: their recorded outcome, else "left" (a recorded
  // `leftAt` with no outcome), else "unknown". Each with its own tone and icon.
  const FATE_TONES = { survived: "survived", dead: "died", captured: "captured", defeated: "defeat", escaped: "escaped", left: "other", unknown: "other" };
  const FATE_ICON = { survived: "survived", dead: "died", captured: "captured", defeated: "defeat", escaped: "escaped", left: "retreat", moved: "side", unknown: "unknown" };
  // Its emblem (ChronicleIcons.EMBLEM_SHAPES) goes by the icon's name: the mark over a figure's edge, and with it its colour (.tone-<it>).
  const FATE_EMBLEM = { ...FATE_ICON, moved: "faction" };
  // What a moment was, on the timeline: what surrounds the fight has no emblem (a dot), and its outcome wears the result's (momentEmblem).
  const ROLE_EMBLEM = { start: "combat", join: "join", action: "sword", turn: "turning", revelation: "revelation" };
  const FATE_ORDER = Object.keys(FATE_TONES);
  // The fields a record may hold: anything else (hp, initiative…) is outside the battle log's scope.
  const FIELDS = {
    battle: ["id", "title", "status", "scale", "summary", "context", "locationIds", "sides", "moments", "outcomes", "consequences", "rewards"],
    side: ["id", "label", "neutral", "note", "participants"],
    participant: ["id", "involvement", "joinedAt", "leftAt", "outcome", "evidence", "note", "later"],
    later: ["eventId", "text", "closed"],
    moment: ["eventId", "role", "note", "certainty"],
    outcome: ["side", "result", "note", "evidence"],
    consequence: ["text", "eventId"],
    reward: ["text", "eventId", "personIds"],
  };
  const FATES = ["captured", "escaped"];   // personal outcomes that leave a thread open (pendingFates)
  const PROVEN = ["defeated", "dead", ...FATES];   // outcomes a record should prove with an event (surviving needs none)
  // The events that make up a battle's story, in its order: its own, else those around it.
  const storyOf = b => (b.coreEventIds.length ? b.coreEventIds : b.eventIds);

  const arr = v => (Array.isArray(v) ? v : []);
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const str = v => (v == null ? "" : String(v));
  const uniq = a => [...new Set(a)];
  const NO_INDEX = Infinity;

  // The calendar, when it is loaded (a soft dependency, reached through ChronicleModel.peer — docs/plans/SHARED_ARCHITECTURE.md
  // v1.3): its spanOf / dateKey / labelFor. Never loaded from here.
  const calendar = () => { const c = Model && typeof Model.peer === "function" ? Model.peer("calendar") : null; return c && typeof c.spanOf === "function" ? c : null; };

  // ── build(): data/battles.json → model.battles ─────────────────────────────
  // Tolerant: what validate() reports as an error is skipped here (an unknown event, person or side), so the page
  // never breaks on a bad record; the validator and the Taller say what is wrong.
  function build(model, raw, ctx) {
    const records = Array.isArray(raw.battles) ? raw.battles : [];
    const battles = [], battleById = new Map();
    const ev = id => model.eventById.get(str(id)) || null;
    const person = id => model.personById.get(str(id)) || null;
    const chrono = id => { const e = ev(id); return e ? e.chronoIndex : NO_INDEX; };

    records.forEach(r => {
      if (!isObj(r) || !ctx.nonEmpty(r.id) || battleById.has(r.id) || !ctx.nonEmpty(r.title)) return;
      const id = r.id, at = ctx.textsOf("battles", id, r);
      const text = (...path) => at("text", null, path).text;

      // Moments: recorded order kept for the translation's positions, then sorted by the story's order.
      const moments = arr(r.moments).map((m, i) => ({ m, i })).filter(({ m }) => isObj(m) && ev(m.eventId))
        .map(({ m, i }) => ({ eventId: m.eventId, role: MOMENT_ROLES.includes(m.role) ? m.role : "action",
          note: text("moments", i, "note"), certainty: m.certainty === "suspected" ? "suspected" : "confirmed", index: i }))
        .filter((m, i, all) => all.findIndex(x => x.eventId === m.eventId) === i)
        .sort((a, b) => chrono(a.eventId) - chrono(b.eventId) || a.index - b.index);
      const eventIds = moments.map(m => m.eventId);
      const coreEventIds = moments.filter(m => CORE_ROLES.includes(m.role)).map(m => m.eventId);
      const core = coreEventIds.map(ev);
      // No moment of the fight itself is recorded: only what surrounds it. That bounds it in the story (before its
      // aftermath, after its prelude) without dating it, and says which sessions tell of it.
      const around = core.length ? [] : moments, edge = (role, last) => { const l = around.filter(m => m.role === role); return l.length ? l[last ? l.length - 1 : 0].eventId : null; };
      const bound = around.length ? { before: edge("aftermath"), after: edge("prelude", true) } : null;
      const linked = core.length ? core : around.map(m => ev(m.eventId));   // where its quests and arcs are read

      const sides = arr(r.sides).map((s, si) => {
        if (!isObj(s) || !ctx.nonEmpty(s.id)) return null;
        const participants = arr(s.participants).map((p, pi) => (isObj(p) && person(p.id) ? {
          personId: p.id,
          involvement: INVOLVEMENT.includes(p.involvement) ? p.involvement : "confirmed",
          outcome: PERSONAL_OUTCOMES.includes(p.outcome) ? p.outcome : "unknown",
          joinedAt: ev(p.joinedAt) ? p.joinedAt : null, leftAt: ev(p.leftAt) ? p.leftAt : null,
          evidence: ev(p.evidence) ? p.evidence : null,
          note: text("sides", si, "participants", pi, "note"),
          // The last situation the records document after the battle, in the DM's words: never "still".
          later: isObj(p.later) && ev(p.later.eventId) && ctx.nonEmpty(p.later.text) ? { eventId: p.later.eventId, session: ev(p.later.eventId).session,
            text: text("sides", si, "participants", pi, "later", "text"), closed: p.later.closed === true } : null,
        } : null)).filter(Boolean).filter((p, i, all) => all.findIndex(x => x.personId === p.personId) === i);
        const named = participants.map(p => person(p.personId).name).join(", ");
        const label = text("sides", si, "label");
        return { id: s.id, label: label || named, ownLabel: !!label, neutral: s.neutral === true, note: text("sides", si, "note"),
          participants, personIds: uniq(participants.map(p => p.personId)) };
      }).filter(Boolean).filter((s, i, all) => all.findIndex(x => x.id === s.id) === i);
      const sideById = new Map(sides.map(s => [s.id, s]));

      const status = STATUS[r.status] ? r.status : "unknown", scale = r.scale === "minor" ? "minor" : "major";
      // Outcomes always speak from a side; an ongoing battle has none yet.
      const outcomes = status === "ongoing" ? [] : arr(r.outcomes).map((o, i) => (isObj(o) && sideById.has(o.side) && RESULTS[o.result] ? {
        side: o.side, result: o.result, tone: RESULTS[o.result], note: text("outcomes", i, "note"), evidence: ev(o.evidence) ? o.evidence : null,
      } : null)).filter(Boolean).filter((o, i, all) => all.findIndex(x => x.side === o.side) === i);
      const notes = (key, extra) => arr(r[key]).map((x, i) => (isObj(x) && ctx.nonEmpty(x.text) ? {
        text: text(key, i, "text"), eventId: ev(x.eventId) ? x.eventId : null, ...(extra ? extra(x) : {}),
      } : null)).filter(Boolean);
      const consequences = notes("consequences");
      const rewards = notes("rewards", x => ({ personIds: arr(x.personIds).filter(person) }));

      const personIds = uniq(sides.flatMap(s => s.personIds));
      const placeIds = uniq([...core.map(e => e.locationId), ...arr(r.locationIds)].filter(pid => pid && model.placeById.has(pid)));
      const days = uniq(core.map(e => e.campaignDay).filter(d => typeof d === "number")).sort((a, b) => a - b);
      const cal = calendar();
      let when = null;
      if (cal && coreEventIds.length) { try { when = cal.spanOf(model, coreEventIds) || null; } catch (e) { when = null; } }

      const b = {
        id, title: at("title", null, ["title"]).text, titleEn: r.title, status, statusTone: STATUS[status], scale,
        summary: text("summary"), context: text("context"),
        sides, outcomes, moments, consequences, rewards,
        eventIds, coreEventIds,
        sessionNos: uniq(core.map(e => e.session)).sort((a, b) => a - b),
        bound, knownFrom: uniq(around.map(m => ev(m.eventId).session)).sort((a, b) => a - b),
        placeIds, allPlaceIds: ctx.within(placeIds), days, when,
        questIds: uniq(linked.flatMap(e => e.questIds).filter(q => model.questById.has(q))),
        arcIds: uniq(linked.flatMap(e => arr(e.arcIds)).filter(a => !model.arcById || model.arcById.has(a))),
        personIds, pcIds: personIds.filter(pid => person(pid).kind === "pc"),
        first: core.length ? core[0].chronoIndex : null, last: core.length ? core[core.length - 1].chronoIndex : null,
        // Its position among the others: its first event, else just before its aftermath or just after its prelude.
        order: core.length ? core[0].chronoIndex : !bound ? null : bound.before ? chrono(bound.before) - 0.5 : chrono(bound.after) + 0.5,
        // What the battle's own events record as having changed (events' consequences[]), each with its source.
        eventConsequences: eventIds.flatMap(eid => arr(ev(eid).consequences).map(text => ({ eventId: eid, text }))),
      };

      // Universal search: the title is the name; the battle's own text, who fought and where is its text; the
      // events, quests and notes around it are its context. Both languages, folded.
      const labels = (prefix, keys) => keys.flatMap(k => ctx.vocab(`battles.${prefix}.${k}`, k));
      const marks = scale === "minor" ? ["minor"] : [];   // the page only says it of a skirmish: only then is it a word to find
      const peopleNames = personIds.map(pid => person(pid).searchText);
      const placeNames = b.allPlaceIds.map(pid => model.placeById.get(pid).searchText);
      b.name = b.title; b.nameEn = r.title;
      b.nameKeys = ctx.foldAll(ctx.variants("battles", id, "title", r.title));
      b.searchText = ctx.fold([...ctx.variants("battles", id, "title", r.title), ...ctx.variants("battles", id, "summary", str(r.summary)),
        ...ctx.variants("battles", id, "context", str(r.context)), ...peopleNames, ...placeNames,
        ...labels("status", [status]), ...labels("scale", marks), ...labels("result", b.outcomes.map(o => o.result))].join(" • "));

      // The section's search (findIn): one part per text, so a card can say where the words were found.
      const named = (field, x) => ctx.named(field, x);
      b.find = [ctx.part("title", null, b.title, ctx.variants("battles", id, "title", r.title)),
        at("summary", null, ["summary"]), at("context", null, ["context"]),
        ...arr(r.sides).flatMap((s, si) => [at("side", null, ["sides", si, "label"]), at("side", null, ["sides", si, "note"]),
          ...arr(s && s.participants).flatMap((p, pi) => [at("participant", null, ["sides", si, "participants", pi, "note"]),
            at("later", null, ["sides", si, "participants", pi, "later", "text"])])]),
        ...personIds.map(pid => named("person", person(pid))),
        ...b.allPlaceIds.map(pid => named("place", model.placeById.get(pid))),
        ...moments.map(m => named("event", ev(m.eventId))),
        ...arr(r.moments).map((m, i) => at("moment", null, ["moments", i, "note"])),
        ...arr(r.outcomes).map((o, i) => at("outcome", null, ["outcomes", i, "note"])),
        ...b.outcomes.map(o => ctx.part("outcome", null, ctx.L(`battles.result.${o.result}`, o.result), labels("result", [o.result]))),
        ...arr(r.consequences).map((x, i) => at("consequence", null, ["consequences", i, "text"])),
        ...arr(r.rewards).map((x, i) => at("reward", null, ["rewards", i, "text"])),
        ...marks.map(k => ctx.part("scale", null, ctx.L(`battles.scale.${k}`, k), labels("scale", [k]))),
        ...b.questIds.map(q => named("quest", model.questById.get(q)))].filter(p => p.keys);
      b.findText = b.find.map(p => p.keys).join("\n");
      b.contextText = ctx.fold([...b.eventIds.map(eid => ev(eid).searchText), ...b.questIds.map(q => model.questById.get(q).searchText),
        ...b.find.filter(p => ["side", "participant", "later", "moment", "outcome", "consequence", "reward"].includes(p.field)).map(p => p.keys)].join(" • "));

      battles.push(b); battleById.set(id, b);
    });

    // Latest-recorded order is the reading pane's business; the model keeps the story's order (battles without events last).
    battles.sort(byFirst("asc"));
    model.battles = battles;
    model.battleById = battleById;

    // Reverse indexes — only on entities that have battles (absent = none), so the base model stays the same.
    const add = (ent, bid) => { if (!ent) return; if (!ent.battleIds) ent.battleIds = []; if (!ent.battleIds.includes(bid)) ent.battleIds.push(bid); };
    battles.forEach(b => {
      b.eventIds.forEach(eid => add(model.eventById.get(eid), b.id));
      b.personIds.forEach(pid => add(model.personById.get(pid), b.id));
      sessionsOf(b).forEach(no => add(model.sessionByNo.get(no), b.id));
      b.allPlaceIds.forEach(pid => add(model.placeById.get(pid), b.id));   // at the place or anywhere inside it
    });
  }

  // ── Queries (the section, the blocks and the dashboard) ────────────────────
  // The sessions a battle was fought in; for one known only from its surroundings, those that tell of it.
  const sessionsOf = b => (b.sessionNos.length ? b.sessionNos : b.knownFrom);
  // The story's order both ways: a battle without a date goes where its bounds put it; one without any event always
  // last; ties by English title.
  function byFirst(order) {
    const dir = order === "desc" ? -1 : 1;
    return (a, b) => {
      const fa = a.order, fb = b.order;
      if (fa == null || fb == null) return (fa == null) - (fb == null) || a.titleEn.localeCompare(b.titleEn);
      return dir * (fa - fb) || (dir * ((a.last || 0) - (b.last || 0))) || a.titleEn.localeCompare(b.titleEn);
    };
  }
  const all = model => (model && Array.isArray(model.battles) ? model.battles : []);
  const has = model => all(model).length > 0;
  const mainOutcome = b => (b && b.outcomes && b.outcomes.length ? b.outcomes[0] : null);
  // The emblem a battle is known by: its main result's own (the names are the tones'), crossed swords while it goes on, else the unknown's.
  const emblemOf = b => { const o = mainOutcome(b); return b.status === "ongoing" ? "combat" : o ? o.tone : "unknown"; };
  const momentEmblem = (b, role) => (role === "outcome" ? (mainOutcome(b) ? emblemOf(b) : "combat") : ROLE_EMBLEM[role] || null);
  const roleIn = (b, eventId) => { const m = b && b.moments.find(x => x.eventId === eventId); return m ? m.role : null; };
  // Where a person stood: every side they are on (a side change = two entries, in the story's order).
  const sidesOf = (b, personId) => b.sides.flatMap(s => s.participants.filter(p => p.personId === personId).map(p => ({ side: s, participant: p })))
    .sort((x, y) => b.eventIds.indexOf(x.participant.joinedAt) - b.eventIds.indexOf(y.participant.joinedAt));
  const sideOf = (b, sideId) => b.sides.find(s => s.id === sideId) || null;
  // How a person ended the battle: the last outcome recorded for them, else "left", else "unknown" — never inferred —,
  // with the side they ended on and the entry that says so.
  function fateOf(b, personId) {
    const at = sidesOf(b, personId), last = at[at.length - 1], told = at.filter(x => x.participant.outcome !== "unknown").pop();
    if (!last) return null;
    return { fate: told ? told.participant.outcome : last.participant.leftAt ? "left" : "unknown", side: last.side, participant: (told || last).participant };
  }
  // The known participants counted by how they ended, side by side: each person once, on the side they ended on
  // (`moved` = those who left it for another).
  function tally(b) {
    const fates = new Map(b.personIds.map(pid => [pid, fateOf(b, pid)]));
    return { count: b.personIds.length, sides: b.sides.map(s => {
      const here = s.personIds.filter(pid => fates.get(pid).side === s);
      return { side: s, count: here.length, moved: s.personIds.filter(pid => !here.includes(pid)),
        fates: FATE_ORDER.map(fate => ({ fate, personIds: here.filter(pid => fates.get(pid).fate === fate) })).filter(f => f.personIds.length) };
    }) };
  }
  const ofIds = (model, ids) => arr(ids).map(id => model.battleById.get(id)).filter(Boolean).sort(byFirst("asc"));
  const forEvent = (model, ev) => (ev ? ofIds(model, ev.battleIds) : []);
  const forPerson = (model, p) => (p ? ofIds(model, p.battleIds) : []);
  const forSession = (model, s) => (s ? ofIds(model, s.battleIds) : []);
  const forPlace = (model, pl) => (pl ? ofIds(model, pl.battleIds) : []);
  const forQuest = (model, q) => (q ? all(model).filter(b => b.questIds.includes(q.id)) : []);
  const forArc = (model, a) => (a ? all(model).filter(b => b.arcIds.includes(a.id)) : []);

  // The section's search: every word in a battle's parts, in either language; a number = that session's battles.
  function find(model, text) {
    const F = Model && Model.findIn;
    if (typeof F !== "function") return { query: "", searching: false, number: null, hits: new Map() };
    return F(all(model), b => b.id, text, (b, no) => (sessionsOf(b).includes(no) ? { field: "number", ref: no, text: "" } : null));
  }

  // The list as the section shows it: the search AND every filter, in the chosen order.
  //   result: a RESULTS key (the main outcome's), "ongoing" (by status) or "none" (no recorded outcome, not ongoing).
  //   place: the battle happened there or anywhere inside it. scale: a SCALES key.
  function list(model, o) {
    const q = o || {}, found = q.query ? find(model, q.query) : null;
    const session = q.session != null && q.session !== "" ? Number(q.session) : null;
    return all(model).filter(b => (!found || !found.searching || found.hits.has(b.id))
      && (session == null || sessionsOf(b).includes(session))
      && (!q.person || b.personIds.includes(q.person))
      && (!q.place || b.allPlaceIds.includes(q.place))
      && (!q.scale || b.scale === q.scale)
      && (!q.result || (q.result === "ongoing" ? b.status === "ongoing"
        : q.result === "none" ? b.status !== "ongoing" && !b.outcomes.length
          : (mainOutcome(b) || {}).result === q.result)))
      .sort(byFirst(q.order));
  }

  // What the filters can offer: only values some battle has.
  function filterOptions(model) {
    const bs = all(model);
    const results = uniq(bs.map(b => (b.status === "ongoing" ? "ongoing" : mainOutcome(b) ? mainOutcome(b).result : "none")));
    return {
      sessions: uniq(bs.flatMap(sessionsOf)).sort((a, b) => a - b),
      personIds: uniq(bs.flatMap(b => b.personIds)),
      placeIds: uniq(bs.flatMap(b => b.allPlaceIds)),
      results: [...Object.keys(RESULTS), "ongoing", "none"].filter(r => results.includes(r)),
      scales: SCALES.filter(s => bs.some(b => b.scale === s)),
    };
  }

  // For the dashboard «Ahora».
  const ongoing = model => all(model).filter(b => b.status === "ongoing");
  const recent = (model, n) => all(model).filter(b => b.last != null).slice().sort((a, b) => b.last - a.last).slice(0, n == null ? 3 : n);
  // The event a participant's outcome is documented by: the recorded evidence, else where they left, else the battle's last.
  const documentedBy = (model, b, p) => model.eventById.get(p.evidence || p.leftAt || storyOf(b).slice(-1)[0]) || null;
  // How everyone came out of it, by outcome and not by side: [{fate, count, lines: [{side, eventId, personIds}]}], each line
  // the people of one side whom the same event tells of (the one recorded as its evidence, or that they withdrew in; null
  // when none is). "moved" = the sides somebody left for another, besides how it ended for them on the last one.
  const ENDINGS = Object.freeze(["dead", "captured", "defeated", "escaped", "left", "moved", "survived", "unknown"]);
  function endings(b) {
    const groups = new Map(ENDINGS.map(fate => [fate, []]));
    const add = (fate, side, eventId, pid) => { const lines = groups.get(fate), l = lines.find(x => x.side === side && x.eventId === eventId);
      if (l) l.personIds.push(pid); else lines.push({ side, eventId, personIds: [pid] }); };
    b.personIds.forEach(pid => {
      const f = fateOf(b, pid), p = f.participant;
      sidesOf(b, pid).slice(0, -1).forEach(x => add("moved", x.side, x.participant.leftAt || null, pid));
      add(f.fate, f.side, f.fate === "unknown" ? null : f.fate === "left" ? p.leftAt : p.evidence || null, pid);
    });
    return ENDINGS.map(fate => ({ fate, count: groups.get(fate).reduce((n, l) => n + l.personIds.length, 0), lines: groups.get(fate) })).filter(g => g.count);
  }
  // The latest event after the battle that names the person: only that they appear there, never what became of them.
  // Null when `later` already tells as much, so an outdated `later` shows by itself.
  function mentionOf(model, b, p) {
    const at = id => model.eventById.get(id).chronoIndex, from = documentedBy(model, b, p);
    const id = model.personById.get(p.personId).eventIds.slice(-1)[0];
    if (!id || !from || b.eventIds.includes(id) || at(id) <= Math.max(from.chronoIndex, p.later ? at(p.later.eventId) : -1)) return null;
    return { eventId: id, session: model.eventById.get(id).session };
  }
  // Captured or escaped people, each with the battle, where it is documented and what the records say later (contract v1.5)
  // — whether the thread is still open is recorded only as `later.closed` (those are left out), so a consumer words it as
  // "documented in session N", never as a current state.
  function pendingFates(model) {
    return all(model).flatMap(b => b.sides.flatMap(s => s.participants
      .filter(p => FATES.includes(p.outcome) && fateOf(b, p.personId).participant === p && !(p.later && p.later.closed))
      .map(p => {
      const e = documentedBy(model, b, p), l = p.later;
      return { battleId: b.id, personId: p.personId, sideId: s.id, outcome: p.outcome, evidence: e ? e.id : null, session: e ? e.session : null,
        later: l ? { eventId: l.eventId, session: l.session, text: l.text } : null, mention: mentionOf(model, b, p) };
    })));
  }

  // ── Validation (tools/validate-data.js, the Taller) — battles.<code> ───────
  function validate(raw, model, report) {
    if (raw.battles == null) return;
    if (!Array.isArray(raw.battles)) { report("error", "battles.file-shape", "battles.json: expected an array of battles"); return; }
    const err = (code, msg) => report("error", `battles.${code}`, `battles.json: ${msg}`);
    const warn = (code, msg) => report("warning", `battles.${code}`, `battles.json: ${msg}`);
    const ev = id => model.eventById.get(str(id)) || null;
    const extra = (what, o, where) => Object.keys(o).filter(k => !FIELDS[what].includes(k))
      .forEach(k => warn("unknown-field", `${where}: unknown field "${k}" (the battle log records no ${k})`));
    const seen = new Set();
    raw.battles.forEach((b, bi) => {
      if (!isObj(b)) { err("file-shape", `entry ${bi} is not an object`); return; }
      if (!str(b.id).trim()) { err("no-id", `entry ${bi} has no id`); return; }
      const B = `battle "${b.id}"`;
      if (seen.has(b.id)) err("duplicate-id", `duplicate id "${b.id}"`);
      seen.add(b.id);
      extra("battle", b, B);
      if (!str(b.title).trim()) err("no-title", `${B} has no title`);
      arr(b.locationIds).forEach(pid => { if (!model.placeById.has(str(pid))) err("unknown-place", `${B}: unknown place "${str(pid)}"`); });
      if (b.status == null || b.status === "") err("no-status", `${B} has no status (ongoing, finished or unknown)`);
      else if (!STATUS[b.status]) err("unknown-status", `${B}: unknown status "${b.status}"`);
      if (b.scale != null && !SCALES.includes(b.scale)) err("unknown-scale", `${B}: unknown scale "${str(b.scale)}" (${SCALES.join(", ")})`);

      const moments = arr(b.moments);
      if (!moments.length) warn("no-moments", `${B} has no moments yet — an incomplete battle`);
      const momentIds = new Set();
      moments.forEach((m, i) => {
        const at = `${B} moment ${i}`;
        if (!isObj(m)) { err("unknown-event", `${at} is not an event reference`); return; }
        extra("moment", m, at);
        if (!ev(m.eventId)) err("unknown-event", `${at}: unknown event "${str(m.eventId)}"`);
        else if (momentIds.has(m.eventId)) err("duplicate-moment", `${at}: event "${m.eventId}" is already a moment of this battle`);
        momentIds.add(m.eventId);
        if (!MOMENT_ROLES.includes(m.role)) err("unknown-role", `${at}: unknown role "${str(m.role)}" (${MOMENT_ROLES.join(", ")})`);
        if (m.certainty != null && !CERTAINTY.includes(m.certainty)) err("unknown-certainty", `${at}: unknown certainty "${m.certainty}"`);
      });
      const coreIds = moments.filter(m => isObj(m) && ev(m.eventId) && CORE_ROLES.includes(m.role)).map(m => m.eventId);
      const firstCore = coreIds.length ? Math.min(...coreIds.map(id => ev(id).chronoIndex)) : null;
      const linksIn = id => (ev(id) ? [...ev(id).characterIds, ...ev(id).npcIds] : []);
      const inEvents = new Set([...momentIds].flatMap(linksIn));
      const lastTold = [...(coreIds.length ? coreIds : [...momentIds])].filter(ev).sort((x, y) => ev(x).chronoIndex - ev(y).chronoIndex).pop();
      const evidence = (id, at) => {
        if (id == null) return;
        if (!ev(id)) err("unknown-event", `${at}: unknown evidence event "${id}"`);
        else if (firstCore != null && ev(id).chronoIndex < firstCore) warn("evidence-before-battle", `${at}: evidence "${id}" happened before the battle began`);
      };

      const sides = arr(b.sides), sideIds = new Set(), placed = new Map();   // personId → [{side, p}]
      sides.forEach((s, si) => {
        const at = `${B} side ${si}`;
        if (!isObj(s)) { err("no-side-id", `${at} is not a side`); return; }
        extra("side", s, at);
        if (!str(s.id).trim()) err("no-side-id", `${at} has no id`);
        else if (sideIds.has(s.id)) err("duplicate-side-id", `${B}: duplicate side id "${s.id}"`);
        sideIds.add(s.id);
        const ps = arr(s.participants);
        // Whoever has no page of their own (an unnamed imp, a pack of wolves) is told by the side's label.
        if (!ps.length && !str(s.label).trim()) warn("side-empty", `${B} side "${str(s.id)}" has neither participants nor a label that says who they were`);
        const here = new Set();
        ps.forEach((p, pi) => {
          const pat = `${B} side "${str(s.id)}" participant ${pi}`;
          if (!isObj(p)) { err("unknown-person", `${pat} is not a participant`); return; }
          extra("participant", p, pat);
          if (!model.personById.has(str(p.id))) { err("unknown-person", `${pat}: unknown person "${str(p.id)}"`); return; }
          if (here.has(p.id)) err("duplicate-participant", `${pat}: "${p.id}" is already on this side`);
          here.add(p.id);
          if (p.involvement != null && !INVOLVEMENT.includes(p.involvement)) err("unknown-involvement", `${pat}: unknown involvement "${p.involvement}"`);
          if (p.outcome != null && !PERSONAL_OUTCOMES.includes(p.outcome)) err("unknown-personal-outcome", `${pat}: unknown outcome "${p.outcome}"`);
          ["joinedAt", "leftAt"].forEach(k => { if (p[k] != null && !momentIds.has(p[k])) err("change-not-moment", `${pat}: ${k} "${p[k]}" is not one of this battle's moments`); });
          if (momentIds.has(p.joinedAt) && momentIds.has(p.leftAt) && ev(p.leftAt).chronoIndex < ev(p.joinedAt).chronoIndex)
            err("change-order", `${pat}: leaves ("${p.leftAt}") before joining ("${p.joinedAt}")`);
          evidence(p.evidence, pat);
          if (PROVEN.includes(p.outcome) && p.evidence == null) warn("fate-no-evidence", `${pat}: "${p.id}" is recorded as ${p.outcome}, but no event is given as evidence`);
          if (p.later != null) {
            const lat = `${pat} later`, l = isObj(p.later) ? p.later : {}, told = ev(p.evidence) || ev(p.leftAt) || ev(lastTold);
            extra("later", l, lat);
            if (!ev(l.eventId)) err("unknown-event", `${lat}: unknown event "${str(l.eventId)}"`);
            else if (told && ev(l.eventId).chronoIndex <= told.chronoIndex) warn("later-before-outcome", `${lat}: "${l.eventId}" is not after "${told.id}", where this battle leaves them`);
            if (!str(l.text).trim()) err("later-no-text", `${lat} does not say what is documented`);
          }
          if ((p.involvement || "confirmed") === "confirmed" && moments.length && !inEvents.has(p.id) && !linksIn(p.evidence).includes(p.id))
            warn("participant-not-in-events", `${pat}: "${p.id}" is a confirmed participant but appears in none of the battle's events, nor in their evidence`);
          placed.set(p.id, [...(placed.get(p.id) || []), { side: str(s.id), p }]);
        });
      });
      // A side change: the same person on two sides, leaving the first before joining the next.
      placed.forEach((list, pid) => {
        const sidesHeld = uniq(list.map(x => x.side));
        if (sidesHeld.length < 2) return;
        const since = x => (ev(x.p.joinedAt) ? ev(x.p.joinedAt).chronoIndex : -1);
        list.sort((x, y) => since(x) - since(y));   // whichever side the file lists first
        for (let i = 1; i < list.length; i++) {
          const prev = list[i - 1].p, next = list[i].p;
          if (!prev.leftAt || !next.joinedAt) { err("participant-two-sides", `${B}: "${pid}" is on sides ${sidesHeld.map(x => `"${x}"`).join(" and ")} without a recorded change (leftAt on the first, joinedAt on the next)`); return; }
          if (momentIds.has(prev.leftAt) && momentIds.has(next.joinedAt) && ev(next.joinedAt).chronoIndex < ev(prev.leftAt).chronoIndex)
            err("change-order", `${B}: "${pid}" joins side "${list[i].side}" before leaving side "${list[i - 1].side}"`);
        }
      });

      const outcomes = arr(b.outcomes), perspectives = new Set();
      if (b.status === "ongoing" && outcomes.length) err("ongoing-with-outcome", `${B} is ongoing but records an outcome`);
      outcomes.forEach((o, i) => {
        const at = `${B} outcome ${i}`;
        if (!isObj(o)) { err("unknown-result", `${at} is not an outcome`); return; }
        extra("outcome", o, at);
        if (!RESULTS[o.result]) err("unknown-result", `${at}: unknown result "${str(o.result)}" (${Object.keys(RESULTS).join(", ")})`);
        if (o.side == null || o.side === "") err("outcome-no-perspective", `${at}: every result names the side it is seen from`);
        else if (!sideIds.has(o.side)) err("unknown-side", `${at}: unknown side "${o.side}"`);
        else if (perspectives.has(o.side)) err("duplicate-perspective", `${at}: side "${o.side}" already has an outcome`);
        perspectives.add(o.side);
        if (o.evidence == null) warn("outcome-no-evidence", `${at}: no evidence event for this result`);
        else evidence(o.evidence, at);
      });
      [["consequences", "consequence"], ["rewards", "reward"]].forEach(([key, what]) => arr(b[key]).forEach((x, i) => {
        const at = `${B} ${what} ${i}`;
        if (!isObj(x)) return;
        extra(what, x, at);
        if (x.eventId != null && !ev(x.eventId)) err("unknown-event", `${at}: unknown event "${x.eventId}"`);
        arr(x.personIds).forEach(pid => { if (!model.personById.has(str(pid))) err("unknown-person", `${at}: unknown person "${pid}"`); });
      }));
    });
  }

  // data/i18n/<code>.json "battles": unknown ids, and positional arrays that do not line up (those fall back to English).
  function checkTranslations(raw, content, report) {
    const tr = content && content.battles;
    if (!isObj(tr)) return;
    const byId = new Map(arr(raw.battles).filter(isObj).map(b => [b.id, b]));
    const len = (id, path, t, s) => { if (Array.isArray(t) && t.length !== arr(s).length)
      report("warning", "battles.i18n-length", `battles "${id}" ${path}: ${t.length} entries for ${arr(s).length} — shown in English`); };
    Object.entries(tr).forEach(([id, t]) => {
      const src = byId.get(id);
      if (!src) { report("warning", "battles.i18n-unknown", `unknown battle "${id}"`); return; }
      if (!isObj(t)) return;
      ["moments", "outcomes", "consequences", "rewards", "sides"].forEach(k => len(id, k, t[k], src[k]));
      if (Array.isArray(t.sides) && t.sides.length === arr(src.sides).length)
        t.sides.forEach((s, i) => { if (isObj(s)) len(id, `sides[${i}].participants`, s.participants, (arr(src.sides)[i] || {}).participants); });
    });
  }

  const extension = {
    id: "battles", order: 30, files: ["battles"], kinds: { battle: m => m.battleById },
    // What other features read (ChronicleModel.peer("battles")): the dashboard, and the cast it gathers (fateOf, and
    // the icon and the emblem of each way of ending, one for every page).
    api: { ongoing, pendingFates, recent, mainOutcome, fateOf, emblemOf, FATE_ICON, FATE_EMBLEM },
    build, validate, checkTranslations,
    search: { kind: "battle", entries: all, tie: b => b.titleEn,
      // "15" / "s15": the battles of session 15; a bare number with no such session = a campaign day.
      byNumber: (b, no, num) => (num && num.day ? b.days.includes(no) : sessionsOf(b).includes(no)) },
  };
  if (Model && typeof Model.use === "function") Model.use(extension);

  return { extension, calendar, STATUS, SCALES, RESULTS, INVOLVEMENT, PERSONAL_OUTCOMES, MOMENT_ROLES, CORE_ROLES, FATE_TONES, FATE_ICON, FATE_EMBLEM, FATE_ORDER, ROLE_EMBLEM, FIELDS,
    has, all, find, list, filterOptions, mainOutcome, emblemOf, momentEmblem, roleIn, sidesOf, sideOf, sessionsOf, fateOf, tally, endings, byFirst,
    forEvent, forPerson, forSession, forPlace, forQuest, forArc, ongoing, pendingFates, mentionOf, recent };
});
