// ── Chronicle arcs — narrative arcs across sessions, people, quests and places
// Pure data module (no DOM; window.ChronicleArcs in the page, module.exports in Node). Plan: docs/plans/NARRATIVE_ARCS_PLAN.md;
// contracts: docs/plans/SHARED_ARCHITECTURE.md §3 / §12. Technical notes: docs/arcs.md.
//
// data/arcs.json (optional; 404 = no arcs) — an arc is a curated reading of events, never a copy of them:
//   { id, title, summary, status, scope, protagonistIds?, questIds?,
//     beats: [{ eventId, role?, note?, certainty? }],            // event references (the shared shape)
//     situation?, open?: [{ text, eventIds?, certainty? }], resolution?, parentId?, relatedArcIds? }
// Everything else is derived from the beats' events: participants, places, sessions, days, first/last appearance,
// the latest update. Status is the arc's own (never a quest's); no progress figure exists. Spanish: data/i18n/es-AR.json
// "arcs": { <id>: { title, summary, situation, resolution, beats: [{ note }], open: [{ text }] } } (positional arrays only
// when as long as the English ones; English fallback per field).
(function (root, factory) {
  const Model = root.ChronicleModel || (typeof require === "function" ? require("./chronicle-model.js") : null);
  const api = factory(Model, root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleArcs = api;
})(typeof self !== "undefined" ? self : this, function (Model, root) {
  "use strict";

  // ── Vocabularies (labels are English fallbacks; the page reads arcs.status.* / arcs.scope.* / arcs.role.*) ──
  // Statuses map onto the existing tones (--st-*): no new colours.
  const ARC_STATUS = Object.freeze({
    active:    { label: "Active",    tone: "active",  order: 0 },
    suspended: { label: "Suspended", tone: "pending", order: 1 },
    resolved:  { label: "Resolved",  tone: "done",    order: 2 },
    abandoned: { label: "Abandoned", tone: "other",   order: 3 },
  });
  const ARC_SCOPES = Object.freeze({ individual: "Individual", group: "Group", world: "World" });
  const BEAT_ROLES = Object.freeze({ revelation: "Revelation", conflict: "Conflict", decision: "Decision", turning: "Turning point", step: "Step" });
  // A beat without a role reads it from its event's type (marked as derived); anything else is a plain step.
  const ROLE_OF_TYPE = Object.freeze({ revelation: "revelation", decision: "decision", combat: "conflict" });
  const CERTAINTY = (Model && Model.CERTAINTY) || ["confirmed", "suspected"];
  const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const str = v => (v == null ? "" : String(v));
  const nonEmpty = v => typeof v === "string" && v.trim() !== "";
  const list = v => (Array.isArray(v) ? v : []);
  const chrono = (model, id) => { const e = model.eventById.get(id); return e ? e.chronoIndex : Infinity; };

  // ── build(): data/arcs.json → model.arcs / model.arcById + the reverse indexes ──
  // Issues carry their code (arcs.<code>) and go to model.issues, so the page logs them and the validator
  // (validateData copies model.issues) reports them — one place for every rule, nothing reported twice.
  function normalize(rawArcs, model, ctx) {
    const arcs = [], arcById = new Map(), issues = [];
    const report = (level, code, msg) => issues.push({ level, code: `arcs.${code}`, msg: `arcs.json: ${msg}` });
    const error = (code, msg) => report("error", code, msg), warn = (code, msg) => report("warn", code, msg);
    if (rawArcs == null) return { arcs, arcById, issues };
    if (!Array.isArray(rawArcs)) { error("notArray", "must be a list of arcs"); return { arcs, arcById, issues }; }
    const { L, uniq, pickStr, sameLen, fold, foldAll, variants, vocab, part, named, within, textsOf } = ctx;
    const { eventById, personById, questById, placeById } = model;
    const raws = new Map();

    rawArcs.forEach((a, i) => {
      if (!isObj(a) || !nonEmpty(a.id)) { error("noId", `entry ${i} has no id (ignored)`); return; }
      const id = a.id, at = `arc "${id}"`;
      if (arcById.has(id)) { error("dupId", `duplicate id "${id}" (the second is ignored)`); return; }
      if (!ID_RE.test(id)) error("badId", `${at}: ids are lowercase kebab-case (a-z, 0-9, "-")`);
      const tr = ctx.overlay("arcs", id) || {};
      const en = k => str(a[k]).trim();
      const titleEn = en("title"), summaryEn = en("summary"), situationEn = en("situation"), resolutionEn = en("resolution");
      if (!titleEn) error("noTitle", `${at} has no title`);
      if (!summaryEn) error("noSummary", `${at} has no summary`);
      // A translated text only where the English one exists (else it is never shown); `enOnly` = shown in English.
      const enOnly = [];
      const text = (k, src) => { if (!src) return ""; if (!nonEmpty(tr[k]) && ctx.locale !== "en") enOnly.push(k); return pickStr(tr, k, src).trim(); };

      const knownStatus = has(ARC_STATUS, a.status);
      if (!knownStatus) error("badStatus", `${at}: unknown status "${str(a.status)}" (known: ${Object.keys(ARC_STATUS).join(", ")})`);
      const st = knownStatus ? ARC_STATUS[a.status] : { label: str(a.status) || "?", tone: "other", order: 9 };
      const scope = has(ARC_SCOPES, a.scope) ? a.scope : null;
      if (!scope) error("badScope", `${at}: unknown scope "${str(a.scope)}" (known: ${Object.keys(ARC_SCOPES).join(", ")})`);

      // Beats: references to recorded events, always read in the story's order whatever the stored order.
      const rawBeats = list(a.beats);
      if (!rawBeats.length) error("noBeats", `${at} has no beats — an arc is read through its events`);
      const trBeats = sameLen(tr.beats, rawBeats) ? tr.beats : [];
      const seen = new Set(), beats = [];
      rawBeats.forEach((b, j) => {
        const eid = isObj(b) ? str(b.eventId) : "", ev = eventById.get(eid);
        if (!ev) { error("unknownEvent", `${at}: beats[${j}] — unknown event "${eid}"`); return; }
        if (seen.has(eid)) { error("dupEvent", `${at}: event "${eid}" is listed twice`); return; }
        seen.add(eid);
        let role = b.role == null ? null : b.role;
        if (role != null && !has(BEAT_ROLES, role)) { error("badRole", `${at}: beats[${j}] — unknown role "${str(role)}" (known: ${Object.keys(BEAT_ROLES).join(", ")})`); role = null; }
        const derived = role == null;
        if (derived) role = ROLE_OF_TYPE[ev.type] || "step";
        let certainty = b.certainty == null ? "confirmed" : b.certainty;
        if (!CERTAINTY.includes(certainty)) { error("badCertainty", `${at}: beats[${j}] — unknown certainty "${str(certainty)}" (known: ${CERTAINTY.join(", ")})`); certainty = "confirmed"; }
        const noteEn = str(b.note).trim();
        beats.push({ eventId: eid, role, roleDerived: derived, certainty, note: noteEn ? pickStr(trBeats[j], "note", noteEn).trim() : "", noteEn, index: j });
      });
      beats.sort((x, y) => chrono(model, x.eventId) - chrono(model, y.eventId));
      const evs = beats.map(b => eventById.get(b.eventId));
      const eventIds = evs.map(e => e.id);

      const refs = (key, byId, code, what) => uniq(list(a[key]).map(str)).filter(x => {
        if (byId.has(x)) return true;
        error(code, `${at}: ${key} — unknown ${what} "${x}"`); return false;
      });
      const protagonistIds = refs("protagonistIds", personById, "unknownPerson", "person");
      const questIds = refs("questIds", questById, "unknownQuest", "quest");

      // Who takes part: the people of its events; protagonists only by the arc's own word, grounded in those events.
      const beatsOf = new Map();
      evs.forEach(e => [...e.characterIds, ...e.npcIds].forEach(pid => beatsOf.set(pid, (beatsOf.get(pid) || 0) + 1)));
      protagonistIds.forEach(pid => { if (!beatsOf.has(pid)) warn("protagonistAbsent", `${at}: protagonist "${pid}" takes part in none of its events — protagonism must be grounded in them`); });
      const participantIds = [...beatsOf.keys()].filter(pid => !protagonistIds.includes(pid)).sort((x, y) => beatsOf.get(y) - beatsOf.get(x));

      const sessionNos = uniq(evs.map(e => e.session).filter(n => n != null)).sort((x, y) => x - y);
      const days = uniq(evs.map(e => e.campaignDay).filter(n => typeof n === "number")).sort((x, y) => x - y);
      const placeIds = uniq(evs.map(e => e.locationId).filter(Boolean));
      // The latest update: its highest session, the story's latest event of that session.
      const latest = evs.reduce((m, e) => (!m || e.session > m.session || (e.session === m.session && e.chronoIndex > m.chronoIndex) ? e : m), null);

      // Open matters: only what the arc records (explicit), and what its events record as unresolved.
      const rawOpen = list(a.open), trOpen = sameLen(tr.open, rawOpen) ? tr.open : [];
      const open = rawOpen.map((o, k) => {
        const textEn = isObj(o) ? str(o.text).trim() : "";
        if (!textEn) { warn("emptyOpen", `${at}: open[${k}] has no text (ignored)`); return null; }
        const ids = uniq(list(o.eventIds).map(str)).filter(eid => {
          if (eventById.has(eid)) return true;
          error("unknownOpenEvent", `${at}: open[${k}] — unknown event "${eid}"`); return false;
        });
        let certainty = o.certainty == null ? "confirmed" : o.certainty;
        if (!CERTAINTY.includes(certainty)) { error("badCertainty", `${at}: open[${k}] — unknown certainty "${str(certainty)}"`); certainty = "confirmed"; }
        return { text: pickStr(trOpen[k], "text", textEn).trim(), textEn, eventIds: ids, certainty, index: k };
      }).filter(Boolean);
      const eventOpen = evs.flatMap(e => e.unresolved.map(t => ({ eventId: e.id, text: t })));

      // Rules that keep an arc an arc: not a quest under another name, its status its own, its scope true to its cast.
      if (a.status === "resolved" && !resolutionEn) warn("resolvedNoResolution", `${at} is resolved but records no resolution`);
      if (resolutionEn && a.status !== "resolved") warn("resolutionNotResolved", `${at} records a resolution but its status is "${str(a.status)}"`);
      if (scope === "individual" && protagonistIds.length !== 1) warn("scopeMismatch", `${at}: an individual arc has exactly one protagonist (it has ${protagonistIds.length})`);
      if (scope === "group" && protagonistIds.length < 2) warn("scopeMismatch", `${at}: a group arc has two or more protagonists (it has ${protagonistIds.length})`);
      if (sessionNos.length === 1) warn("oneSession", `${at}: all its events are from session ${sessionNos[0]} — an arc follows a story across sessions`);
      questIds.forEach(qid => { if (!questById.get(qid).eventIds.some(eid => seen.has(eid))) warn("questDisjoint", `${at}: quest "${qid}" shares no event with the arc`); });
      if (questIds.length === 1 && evs.length && evs.every(e => e.questIds.includes(questIds[0])))
        warn("sameAsQuest", `${at}: every event belongs to quest "${questIds[0]}" — this is the quest; an arc is wider than one quest`);

      const arc = {
        id, title: titleEn ? text("title", titleEn) : id, titleEn: titleEn || id,
        summary: text("summary", summaryEn), summaryEn,
        status: knownStatus ? a.status : str(a.status), statusLabel: knownStatus ? L(`arcs.status.${a.status}`, st.label) : st.label,
        statusTone: st.tone, statusOrder: st.order,
        scope, scopeLabel: scope ? L(`arcs.scope.${scope}`, ARC_SCOPES[scope]) : "",
        protagonistIds, participantIds, beatCounts: Object.fromEntries(beatsOf), questIds,
        beats, eventIds, sessionNos, days, placeIds, allPlaceIds: within(placeIds),
        firstEventId: eventIds[0] || null, lastEventId: eventIds[eventIds.length - 1] || null,
        lastUpdate: latest ? { session: latest.session, eventId: latest.id } : null,
        situation: text("situation", situationEn), situationEn,
        resolution: text("resolution", resolutionEn), resolutionEn,
        open, eventOpen, enOnly,
        parentId: null, childIds: [], relatedIds: [],
      };
      arcs.push(arc); arcById.set(id, arc); raws.set(id, a);

      // Search: names (the title in every language); own text (summary, status, scope, protagonists); and the
      // section search's parts — what it records and what it links to, one part per text, so a hit says where.
      const at2 = textsOf("arcs", id, a);
      arc.nameKeys = foldAll(variants("arcs", id, "title", arc.titleEn));
      arc.searchText = fold([...variants("arcs", id, "title", arc.titleEn), ...variants("arcs", id, "summary", summaryEn),
        ...(knownStatus ? vocab(`arcs.status.${a.status}`, st.label) : []), ...(scope ? vocab(`arcs.scope.${scope}`, ARC_SCOPES[scope]) : []),
        ...protagonistIds.flatMap(pid => personById.get(pid).nameKeys)].join(" • "));
      arc.find = [part("title", null, arc.title, variants("arcs", id, "title", arc.titleEn)),
        at2("summary", null, ["summary"]), at2("situation", null, ["situation"]), at2("resolution", null, ["resolution"]),
        ...rawOpen.map((o, k) => at2("open", null, ["open", k, "text"])),
        ...rawBeats.map((b, j) => at2("note", isObj(b) ? str(b.eventId) : null, ["beats", j, "note"])),
        ...evs.flatMap(e => [named("event", e), part("event", e.id, e.summary, variants("events", e.id, "summary", str(e.raw && e.raw.summary)))]),
        ...[...protagonistIds, ...participantIds].map(pid => named("person", personById.get(pid))),
        ...arc.allPlaceIds.map(pid => named("place", placeById.get(pid))),
        ...questIds.map(qid => named("quest", questById.get(qid)))].filter(p => p && p.keys);
      arc.findText = arc.find.map(p => p.keys).join("\n");
      // The universal search's third tier (after names and own text): everything else the arc holds or links to.
      arc.contextText = fold(arc.find.filter(p => p.field !== "title" && p.field !== "summary").map(p => p.keys).join(" • "));
    });

    // Hierarchy: a parent arc (recorded links only); a loop is reported and cut at its first arc, shown at the top.
    arcs.forEach(arc => {
      const p = raws.get(arc.id).parentId;
      if (p == null || p === "") return;
      if (p === arc.id) error("parentSelf", `arc "${arc.id}" is its own parent`);
      else if (!arcById.has(p)) error("unknownParent", `arc "${arc.id}": unknown parentId "${str(p)}"`);
      else arc.parentId = p;
    });
    arcs.forEach(arc => {
      const chain = [arc.id]; let q = arc;
      while (q.parentId) {
        if (q.parentId === arc.id) { error("parentLoop", `arc "${arc.id}": parentId loop (${[...chain, arc.id].join(" → ")}) — shown at the top level`); arc.parentId = null; break; }
        if (chain.includes(q.parentId)) break;                     // a loop further up: reported from one of its own arcs
        chain.push(q.parentId); q = arcById.get(q.parentId);
      }
    });
    arcs.forEach(arc => { if (arc.parentId) arcById.get(arc.parentId).childIds.push(arc.id); });
    // Related arcs: stored once, shown from both sides; never a hierarchy, so they cannot make one loop.
    arcs.forEach(arc => list(raws.get(arc.id).relatedArcIds).map(str).forEach(rid => {
      if (rid === arc.id) return;
      const other = arcById.get(rid);
      if (!other) { error("unknownRelated", `arc "${arc.id}": unknown related arc "${rid}"`); return; }
      if (arc.parentId === rid || other.parentId === arc.id) warn("relatedIsParent", `arc "${arc.id}": "${rid}" is already its parent or child — no need to relate them`);
      if (!arc.relatedIds.includes(rid)) arc.relatedIds.push(rid);
      if (!other.relatedIds.includes(arc.id)) other.relatedIds.push(arc.id);
    }));

    // Reverse indexes, only on the entries an arc touches (the base model is otherwise unchanged): events (beats),
    // people (protagonists and participants), quests (the arc's own questIds), places (where its events happened,
    // and every place those lie in).
    const add = (ent, id) => { if (!ent) return; if (!ent.arcIds) ent.arcIds = []; if (!ent.arcIds.includes(id)) ent.arcIds.push(id); };
    arcs.forEach(arc => {
      arc.eventIds.forEach(x => add(eventById.get(x), arc.id));
      [...arc.protagonistIds, ...arc.participantIds].forEach(x => add(personById.get(x), arc.id));
      arc.questIds.forEach(x => add(questById.get(x), arc.id));
      arc.allPlaceIds.forEach(x => add(placeById.get(x), arc.id));
    });
    return { arcs, arcById, issues };
  }

  // ── Reading the arcs (the section, the dashboard, the battles) ──────────────
  const arcsOf = model => (model && Array.isArray(model.arcs) ? model.arcs : []);
  // "protagonist" | "participant" | null — protagonism only ever comes from the arc's own protagonistIds.
  const roleOf = (arc, personId) => (arc.protagonistIds.includes(personId) ? "protagonist" : arc.participantIds.includes(personId) ? "participant" : null);
  const byTitle = (a, b) => a.titleEn.localeCompare(b.titleEn);
  const SORTS = {
    // Latest update first: its highest session, then that session's latest event in the story.
    updated: model => (a, b) => (b.lastUpdate ? b.lastUpdate.session : -1) - (a.lastUpdate ? a.lastUpdate.session : -1)
      || chrono(model, b.lastUpdate && b.lastUpdate.eventId) - chrono(model, a.lastUpdate && a.lastUpdate.eventId) || byTitle(a, b),
    // Chronological start: where its first event sits in the story.
    start: model => (a, b) => chrono(model, a.firstEventId) - chrono(model, b.firstEventId) || byTitle(a, b),
  };
  function listArcs(model, opts) {
    const o = opts || {}, all = v => !v || v === "all";
    return arcsOf(model).filter(a => (all(o.status) || a.status === o.status) && (all(o.scope) || a.scope === o.scope) && (!o.personId || roleOf(a, o.personId)))
      .sort((SORTS[o.sort] || SORTS.updated)(model));
  }
  // The arcs holding any of these events, in the arcs' own order (a battle's arcs, a commitment's).
  function arcsOfEvents(model, eventIds) {
    const ids = new Set(list(eventIds));
    return arcsOf(model).filter(a => a.eventIds.some(id => ids.has(id)));
  }
  const activeArcs = model => listArcs(model, { status: "active", sort: "updated" });
  // Beats across arcs, latest first (session, then story order): [{ arcId, eventId, role, note, certainty, session }].
  function recentBeats(model, opts) {
    const o = opts || {}, roles = o.roles ? new Set(o.roles) : null;
    const out = arcsOf(model).flatMap(a => a.beats.map(b => ({ arcId: a.id, ...b, session: model.eventById.get(b.eventId).session })))
      .filter(b => (!roles || roles.has(b.role)) && (o.sinceSession == null || b.session >= o.sinceSession))
      .sort((x, y) => y.session - x.session || chrono(model, y.eventId) - chrono(model, x.eventId));
    return o.limit ? out.slice(0, o.limit) : out;
  }
  // What stays open in the arcs still under way (active or suspended): the arc's own items, then its events' unresolved lines.
  function openItems(model) {
    return arcsOf(model).filter(a => a.status === "active" || a.status === "suspended").flatMap(a => [
      ...a.open.map(o => ({ arcId: a.id, source: "arc", text: o.text, eventIds: o.eventIds, certainty: o.certainty })),
      ...a.eventOpen.map(u => ({ arcId: a.id, source: "event", text: u.text, eventIds: [u.eventId], certainty: "confirmed" })),
    ]);
  }
  // First and last appearance, and the in-world span when the campaign calendar is there (it alone computes dates:
  // the calendar's spanOf, reached through ChronicleModel.peer). Without it, span is null and the page shows the events' own days.
  const calendar = () => (Model && typeof Model.peer === "function" ? Model.peer("calendar") : null);
  function dates(model, arc, cal0) {
    const cal = cal0 !== undefined ? cal0 : calendar();
    const ev = id => (id ? model.eventById.get(id) || null : null);
    const span = cal && typeof cal.spanOf === "function" && arc.eventIds.length ? cal.spanOf(model, arc.eventIds) || null : null;
    return { first: ev(arc.firstEventId), last: ev(arc.lastEventId), span };
  }

  // The Arcs section's own search: the shared contextual search (findIn) over each arc's parts; a session number
  // means the arcs with a beat in that session, and says which.
  function findArcs(model, text) {
    return Model.findIn(arcsOf(model), a => a.id, text, (a, no) => {
      const b = a.beats.find(x => model.eventById.get(x.eventId).session === no);
      return b ? { field: "session", ref: no, text: b.note || model.eventById.get(b.eventId).title } : null;
    });
  }

  // ── Translations: data/i18n/<code>.json "arcs" ────────────────────────────
  function checkTranslations(raw, content, report) {
    const tr = content && content.arcs;
    if (!isObj(tr)) return;
    const src = new Map(list(raw && raw.arcs).filter(a => isObj(a) && nonEmpty(a.id)).map(a => [a.id, a]));
    Object.keys(tr).forEach(id => {
      const a = src.get(id), x = isObj(tr[id]) ? tr[id] : {};
      if (!a) return report("warning", "arcs.i18n.unknownArc", `unknown arc "${id}"`);
      [["beats", "beatsLength"], ["open", "openLength"]].forEach(([k, code]) => {
        if (x[k] != null && !(Array.isArray(x[k]) && x[k].length === list(a[k]).length))
          report("warning", `arcs.i18n.${code}`, `arc "${id}" ${k}: has ${list(x[k]).length} entries, the English source has ${list(a[k]).length} — English is shown`);
      });
      const noSource = (what, t, s) => { if (nonEmpty(t) && !nonEmpty(s)) report("warning", "arcs.i18n.noSource", `arc "${id}": ${what} has no English source — it is never shown`); };
      ["title", "summary", "situation", "resolution"].forEach(k => noSource(k, x[k], a[k]));
      if (Array.isArray(x.beats) && x.beats.length === list(a.beats).length) x.beats.forEach((b, j) => noSource(`beats[${j}].note`, b && b.note, a.beats[j] && a.beats[j].note));
    });
  }

  const extension = {
    id: "arcs", order: 20, files: ["arcs"], kinds: { arc: m => m.arcById },
    // What other features read (ChronicleModel.peer("arcs")): the dashboard, the battles.
    api: { listArcs, activeArcs, recentBeats, openItems, arcsOfEvents, roleOf },
    build(model, raw, ctx) {
      const out = normalize(raw.arcs, model, ctx);
      model.arcs = out.arcs; model.arcById = out.arcById;
      out.issues.forEach(i => model.issues.push(i));
    },
    checkTranslations,
    // The universal search: a number is a session (the arcs with a beat there) or, with no such session, a campaign day.
    search: { kind: "arc", entries: arcsOf, tie: a => a.titleEn, byNumber: (a, no, num) => (num && num.day ? a.days : a.sessionNos).includes(no) },
  };
  if (Model && typeof Model.use === "function") Model.use(extension);

  return { extension, calendar, ARC_STATUS, ARC_SCOPES, BEAT_ROLES, ROLE_OF_TYPE, normalize, listArcs, roleOf, arcsOfEvents, activeArcs,
    recentBeats, openItems, dates, findArcs, checkTranslations };
});
