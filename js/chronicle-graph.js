// ── Chronicle graph — the relationship graph between people, creatures, deities and factions
// Pure data module (no DOM; window.ChronicleGraph in the page, module.exports in Node). docs/plans/RELATIONSHIP_GRAPH_PLAN.md,
// contracts in docs/plans/SHARED_ARCHITECTURE.md (§3: ChronicleModel.use — build() writes only this feature's namespace).
//
// The graph is read from what the campaign already records, never inferred:
//   • relations[] on characters.json / npcs.json — stored once, on one of the two people. The optional fields
//     type (RELATION_TYPES), role (the target's role in that type), certainty (ChronicleModel.CERTAINTY),
//     eventIds (events that show it), sessions (the logs that say it, where no event does) and changes (what happened to
//     the tie, each in an event) classify it; a record without them is an undirected, confirmed `unknown` edge.
//   • factionIds — a membership edge (member → faction), derived, never written into relations[].
// Edge ids are derived (`<owner>:<index in its relations[]>`, `<member>@<faction>`), never stored.
//
// build() adds model.graph = { edges, edgeById, edgesOf, typesPresent, stats } and two reverse indexes,
// person.relationEdges and event.relationEdgeIds (ordinary properties, listed in tools/feature-modules.js EXTENSION_PROPS:
// the base model is otherwise deep-equal with and without this module).
// Everything else here is pure helpers for the view: the ego network around a centre (expand / collapse, filters) and
// the same network in words, a deterministic radial layout, edge geometry, label places and arrow-key navigation.
(function (root, factory) {
  const Model = root.ChronicleModel || (typeof require === "function" ? require("./chronicle-model.js") : null);
  const api = factory(Model);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleGraph = api;
})(typeof self !== "undefined" ? self : this, function (Model) {
  "use strict";

  // ── Vocabulary ────────────────────────────────────────────────────────────
  // One convention for every arrow: it starts at the one who does what the word says and ends at the one it is done to —
  // "from —word→ to": the devotee's devotion → the god, the servant's service → the master, the member → the faction,
  // the patron's patronage → the client, the parent → the child. `roles` = [from side, to side]: a record's `role` names
  // the role of its target (`id`), so the target is the `from` end when its role is the first one. `direction`:
  // "none" (symmetric: a role is not allowed), "optional" (directed only when a role is given), "required" (a role is
  // expected; without one the edge is drawn undirected). `family` = the --ev-<family> colour the view uses; `order` =
  // how lists and rings are sorted; `group` = what it means, for a page that tells somebody's ties by meaning (GROUPS).
  // Extending the vocabulary = one entry here, its name (graph.type) and, when it can be directed, its sentence
  // (graph.sentence) in locales/graph.*.js.
  const RELATION_TYPES = {
    family:       { direction: "optional", roles: ["parent", "child"],     family: "turning",   order: 1, group: "family" },
    romance:      { direction: "none",     roles: [],                      family: "social",    order: 2, group: "bond" },
    friend:       { direction: "none",     roles: [],                      family: "social",    order: 3, group: "bond" },
    ally:         { direction: "none",     roles: [],                      family: "social",    order: 4, group: "bond" },
    acquaintance: { direction: "none",     roles: [],                      family: "neutral",   order: 5, group: "known" },
    pact:         { direction: "none",     roles: [],                      family: "arcane",    order: 6, group: "pact" },
    patronage:    { direction: "required", roles: ["patron", "client"],    family: "arcane",    order: 7, group: "faith" },
    devotion:     { direction: "required", roles: ["devotee", "deity"],    family: "vision",    order: 8, group: "faith" },
    service:      { direction: "required", roles: ["servant", "master"],   family: "vision",    order: 9, group: "care" },
    mentorship:   { direction: "required", roles: ["mentor", "student"],   family: "discovery", order: 10, group: "care" },
    protection:   { direction: "required", roles: ["protector", "protected"], family: "journey", order: 11, group: "care" },
    binding:      { direction: "optional", roles: ["binder", "bound"],     family: "arcane",    order: 12, group: "pact" },
    rival:        { direction: "none",     roles: [],                      family: "conflict",  order: 13, group: "enmity" },
    enemy:        { direction: "optional", roles: ["aggressor", "target"], family: "conflict",  order: 14, group: "enmity" },
    membership:   { direction: "required", roles: ["member", "faction"],   family: "member",    order: 15, group: "group", derived: true },
    unknown:      { direction: "none",     roles: [],                      family: "neutral",   order: 16, group: "other" },
  };
  const TYPES = Object.keys(RELATION_TYPES);
  // The meanings ties are told by on a person's page, in that order (names: graph.group). Only the recorded type decides: a tie
  // without one is among the others.
  const GROUPS = ["family", "bond", "faith", "pact", "care", "enmity", "group", "known", "other"];
  const CERTAINTY = (Model && Model.CERTAINTY) || ["confirmed", "suspected"];
  // changes[{eventId, kind}]: what happened to a tie, each in one event (what is only learned there goes in eventIds).
  // The state of the tie follows from the last one and is never stored; without changes nothing is said about it.
  // `nature` = it turned into what its type says today. `confirm` and `refute` settle a tie recorded as suspected: from
  // then on it is confirmed (its state stays as it was), or ruled out — never confirmed, and never "?" again.
  const CHANGE_STATES = { start: "current", strengthen: "current", strain: "strained", break: "past", betrayal: "past", reconciliation: "current", end: "past", nature: "current", confirm: null, refute: "refuted" };
  const CHANGE_KINDS = Object.keys(CHANGE_STATES), SETTLES = ["confirm", "refute"];
  // Fields of a relation record that are never translated (the overlay holds only label / reverseLabel).
  const UNTRANSLATED = ["id", "type", "role", "certainty", "eventIds", "sessions", "changes"];
  // Visit filters: empty lists = everything. Categories are ChronicleModel.PERSON_CATEGORIES keys (party, person, …).
  const FILTER_DEFAULTS = Object.freeze({ categories: [], types: [], certainty: "all", party: false, factions: [] });
  const CERTAINTY_FILTERS = ["all", "confirmed", "suspected"];

  // ── Small helpers ─────────────────────────────────────────────────────────
  const arr = v => (Array.isArray(v) ? v : []);
  const str = v => (v == null ? "" : String(v));
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const uniq = a => [...new Set(a)];
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const pickStrDefault = (o, k, fb) => (o && typeof o[k] === "string" && o[k].trim() ? o[k] : fb);
  // A stored type as the graph reads it: a known, storable type, else "unknown" (the validator says why).
  const typeKey = t => (typeof t === "string" && has(RELATION_TYPES, t) && !RELATION_TYPES[t].derived ? t : "unknown");
  const typeOrder = t => (RELATION_TYPES[t] || RELATION_TYPES.unknown).order;
  // from / to of a record stored on `owner` pointing at `target`, from its type and the target's role.
  function orient(type, role, owner, target) {
    const s = RELATION_TYPES[type];
    if (!s || s.direction === "none" || !role || !s.roles.includes(role)) return { from: owner, to: target, directed: false };
    return role === s.roles[0] ? { from: target, to: owner, directed: true } : { from: owner, to: target, directed: true };
  }
  const otherEnd = (e, id) => (e.from === id ? e.to : e.from);
  const isChange = x => isObj(x) && !!x.eventId && has(CHANGE_STATES, x.kind);
  // What a tie's changes, in story order, leave of it: its state and how certain it is.
  function outcomeOf(changes, certainty) {
    let state = null;
    changes.forEach(({ kind }) => {
      if (kind === "confirm") { certainty = "confirmed"; if (state === "refuted") state = null; }
      else { state = CHANGE_STATES[kind]; if (kind === "refute") certainty = "suspected"; }
    });
    return { certainty, state };
  }

  // ── build: edges from relations[] and factionIds ──────────────────────────
  function build(model, raw, ctx) {
    const pickStr = (ctx && ctx.pickStr) || pickStrDefault;
    const edges = [], edgeById = new Map(), edgesOf = new Map();
    const known = id => model.eventById.has(id), byStory = (a, b) => model.eventById.get(a).chronoIndex - model.eventById.get(b).chronoIndex;
    const add = e => {
      edges.push(e); edgeById.set(e.id, e);
      [e.from, e.to].forEach(id => { if (!edgesOf.has(id)) edgesOf.set(id, []); edgesOf.get(id).push(e.id); });
    };
    model.people.forEach(p => {
      arr(p.ownRelations).forEach((r, i) => {
        const o = isObj(r) ? model.personById.get(r.id) : null;
        if (!o || o.id === p.id) return;                         // unknown people: the base model's error; self: graph.self
        const type = typeKey(r.type), dir = orient(type, r.role, p.id, o.id);
        // The two sides' wording in the model's language, exactly as the base model reads it.
        const tr = p.ownRelationsTr && p.ownRelationsTr[i];
        const label = pickStr(tr, "label", str(r.label));
        const reverse = pickStr(tr, "reverseLabel", r.reverseLabel ? str(r.reverseLabel) : label);
        // Both in story order; the event of a change is evidence of the tie too.
        const changes = arr(r.changes).filter(isChange).map(x => ({ eventId: String(x.eventId), kind: x.kind })).filter(x => known(x.eventId))
          .sort((a, b) => byStory(a.eventId, b.eventId));
        const eventIds = uniq([...arr(r.eventIds).map(String), ...changes.map(x => x.eventId)].filter(known)).sort(byStory);
        const sessions = uniq(arr(r.sessions).map(Number)).filter(n => model.sessionByNo.has(n)).sort((a, b) => a - b);
        add({ id: `${p.id}:${i}`, owner: p.id, target: o.id, ...dir, type, role: dir.directed ? r.role : null,
          ...outcomeOf(changes, r.certainty === "suspected" ? "suspected" : "confirmed"), labels: { [p.id]: label, [o.id]: reverse },
          eventIds, firstEventId: eventIds[0] || null, sessions, changes, origin: "relation" });
      });
    });
    model.people.forEach(p => arr(p.factionIds).forEach(fid => {
      if (fid === p.id || !model.personById.has(fid)) return;
      add({ id: `${p.id}@${fid}`, owner: p.id, target: fid, ...orient("membership", "faction", p.id, fid), type: "membership", role: "faction",
        ...outcomeOf([], "confirmed"), labels: {}, eventIds: [], firstEventId: null, sessions: [], changes: [], origin: "faction" });
    }));
    // Reverse indexes: each person's edges from their side, sorted by type then the other's name; each event's edges.
    const nameOf = id => model.personById.get(id).name;
    model.people.forEach(p => {
      const list = (edgesOf.get(p.id) || []).map(id => {
        const e = edgeById.get(id);
        return { edgeId: id, otherId: otherEnd(e, p.id), type: e.type, label: e.labels[p.id] || "", dir: !e.directed ? "none" : e.from === p.id ? "out" : "in" };
      }).sort((a, b) => typeOrder(a.type) - typeOrder(b.type) || nameOf(a.otherId).localeCompare(nameOf(b.otherId), model.locale) || a.edgeId.localeCompare(b.edgeId));
      p.relationEdges = list;
    });
    model.events.forEach(ev => { ev.relationEdgeIds = []; });
    edges.forEach(e => e.eventIds.forEach(id => model.eventById.get(id).relationEdgeIds.push(e.id)));
    const typesPresent = TYPES.filter(t => edges.some(e => e.type === t));
    model.graph = { edges, edgeById, edgesOf, typesPresent, stats: null };
    model.graph.stats = computeStats(model);
    return model.graph;
  }
  function computeStats(model) {
    const G = model.graph, byType = {};
    G.edges.forEach(e => { byType[e.type] = (byType[e.type] || 0) + 1; });
    return {
      edges: G.edges.length,
      relations: G.edges.filter(e => e.origin === "relation").length,
      memberships: G.edges.filter(e => e.origin === "faction").length,
      people: G.edgesOf.size, isolated: model.people.length - G.edgesOf.size,
      suspected: G.edges.filter(e => e.certainty === "suspected").length,
      directed: G.edges.filter(e => e.directed).length,
      untyped: G.edges.filter(e => e.type === "unknown").length,
      withEvents: G.edges.filter(e => e.eventIds.length).length,
      byType,
    };
  }

  // ── validate: the rules on the stored relations (raw files, so drafts are checked too) ──
  function validate(raw, model, report) {
    const records = [...arr(raw && raw.characters).map(p => ["characters", p]), ...arr(raw && raw.npcs).map(p => ["npcs", p])];
    const typed = new Map();                                 // "a|b|type" → [{ where, dir, certainty }]
    records.forEach(([file, p]) => {
      if (!isObj(p) || !p.id) return;
      arr(p.relations).forEach((r, i) => {
        if (!isObj(r)) return;
        const where = `${file}.json: "${p.id}" relation #${i + 1}${r.id ? ` (→ "${r.id}")` : ""}`;
        if (r.id === p.id) report("error", "graph.self", `${where} points at the same person`);
        const given = r.type != null && r.type !== "";
        if (r.type === "membership") report("error", "graph.membershipInRelations", `${where}: membership comes from factionIds only, never relations[]`);
        else if (given && !has(RELATION_TYPES, r.type)) report("warning", "graph.unknownType", `${where}: unknown type "${r.type}" (drawn as unclassified)`);
        const type = typeKey(r.type), spec = RELATION_TYPES[type];
        const role = r.role != null && r.role !== "" ? r.role : null;
        if (role && spec.direction === "none" && (!given || type === r.type)) report("warning", "graph.roleOnSymmetric", `${where}: "${type}" is symmetric — role "${role}" is ignored`);
        else if (role && spec.direction !== "none" && !spec.roles.includes(role)) report("error", "graph.badRole", `${where}: "${role}" is not a role of "${type}" (${spec.roles.join(", ")})`);
        else if (!role && spec.direction === "required") report("warning", "graph.missingRole", `${where}: "${type}" needs the target's role (${spec.roles.join(", ")}) — drawn undirected`);
        if (r.certainty != null && !CERTAINTY.includes(r.certainty)) report("warning", "graph.badCertainty", `${where}: unknown certainty "${r.certainty}" (read as confirmed)`);
        const evs = arr(r.eventIds).map(String);
        evs.forEach(id => { if (!model || !model.eventById || !model.eventById.has(id)) report("error", "graph.unknownEvent", `${where}: unknown event "${id}"`); });
        uniq(evs.filter((id, k) => evs.indexOf(id) !== k)).forEach(id => report("warning", "graph.dupEvent", `${where}: event "${id}" listed twice`));
        arr(r.sessions).forEach(n => { if (!model || !model.sessionByNo || !model.sessionByNo.has(Number(n))) report("error", "graph.unknownSession", `${where}: unknown session "${n}"`); });
        if (r.changes != null && !Array.isArray(r.changes)) report("error", "graph.badChange", `${where}: "changes" is not a list`);
        arr(r.changes).forEach((x, k) => {
          if (!isChange(x)) report("error", "graph.badChange", `${where}: change #${k + 1} needs an eventId and a kind (${CHANGE_KINDS.join(", ")})`);
          else if (!model || !model.eventById || !model.eventById.has(String(x.eventId))) report("error", "graph.unknownEvent", `${where}: change #${k + 1}: unknown event "${x.eventId}"`);
        });
        const settled = arr(r.changes).find(x => isObj(x) && SETTLES.includes(x.kind));
        if (settled && r.certainty !== "suspected") report("warning", "graph.notSuspected", `${where}: "${settled.kind}" settles a suspected tie — keep "certainty": "suspected", as it was first recorded`);
        // Pairs of classified records, for duplicates and contradictions (untyped records may describe different things).
        if (!given || type === "unknown" || r.id === p.id || !r.id) return;
        const key = [p.id, String(r.id)].sort().join("|") + "|" + type, d = orient(type, role, p.id, String(r.id));
        if (!typed.has(key)) typed.set(key, []);
        typed.get(key).push({ where, dir: d.directed ? `${d.from}>${d.to}` : "", certainty: r.certainty === "suspected" ? "suspected" : "confirmed" });
      });
    });
    typed.forEach((list, key) => {
      if (list.length < 2) return;
      const [a, b, type] = key.split("|");
      const dirs = uniq(list.map(x => x.dir).filter(Boolean)), certs = uniq(list.map(x => x.certainty));
      if (dirs.length > 1 || certs.length > 1)
        report("warning", "graph.contradiction", `"${a}" ↔ "${b}": ${list.length} "${type}" relations disagree (${dirs.length > 1 ? "opposite directions" : "confirmed and suspected"}) — ${list.map(x => x.where).join("; ")}`);
      else report("error", "graph.duplicate", `"${a}" ↔ "${b}": the "${type}" relation is recorded ${list.length} times — ${list.map(x => x.where).join("; ")}`);
    });
  }
  // The overlay translates label / reverseLabel only: ids, types, roles, certainty, events and changes never are. It pairs
  // relations by position: for a list of another length the base model warns and shows English; where relations are
  // translated, people without any list would fall back to English without a word, so that is said here.
  function checkTranslations(raw, content, report) {
    const people = isObj(content && content.people) ? content.people : {}, pairsOf = id => people[id] && people[id].relations;
    Object.keys(people).forEach(id => arr(pairsOf(id)).forEach((r, i) => {
      if (!isObj(r)) return;
      UNTRANSLATED.filter(k => k in r).forEach(k => report("warning", "graph.translatedField", `people "${id}" relation #${i + 1}: "${k}" is never translated (only label / reverseLabel)`));
    }));
    const recorded = [...arr(raw && raw.characters), ...arr(raw && raw.npcs)].filter(p => isObj(p) && arr(p.relations).length);
    const missing = recorded.filter(p => pairsOf(p.id) == null);
    if (missing.length && missing.length < recorded.length)
      report("warning", "graph.untranslated", `people ${missing.map(p => `"${p.id}"`).join(", ")}: relations without their pairs here (one entry each, in the same order) — English is shown`);
  }

  const extension = { id: "graph", order: 40, build, validate, checkTranslations, api: { relationGroups, tiedTo, miniMap } };
  if (Model && typeof Model.use === "function") Model.use(extension);

  // ── Filters ───────────────────────────────────────────────────────────────
  function normalizeFilters(f) {
    const o = isObj(f) ? f : {}, list = v => uniq(arr(v).map(String));
    return { categories: list(o.categories), types: list(o.types), certainty: CERTAINTY_FILTERS.includes(o.certainty) ? o.certainty : "all",
      party: o.party === true, factions: list(o.factions) };
  }
  const isDefault = f => { const n = normalizeFilters(f); return !n.categories.length && !n.types.length && n.certainty === "all" && !n.party && !n.factions.length; };
  const activeFilterCount = f => { const n = normalizeFilters(f); return n.categories.length + n.types.length + (n.certainty !== "all") + n.party + n.factions.length; };
  // A person shown under the filters: of a chosen category, and one of the chosen factions or one of their members.
  function personPasses(model, f, id) {
    const p = model.personById.get(id);
    if (!p) return false;
    if (f.categories.length && !f.categories.includes(p.category)) return false;
    if (f.factions.length && !f.factions.includes(p.id) && !arr(p.factionIds).some(x => f.factions.includes(x))) return false;
    return true;
  }
  function edgePasses(model, f, e) {
    if (f.types.length && !f.types.includes(e.type)) return false;
    if (f.certainty !== "all" && e.certainty !== f.certainty) return false;
    if (f.party && ![e.from, e.to].some(id => { const p = model.personById.get(id); return p && p.kind === "pc"; })) return false;
    return true;
  }

  // ── The ego network: a centre, its direct relations, and the relations of the people expanded ─────
  // → { center, expanded, nodes: [{ id, ring, parentId, hiddenCount, expanded }], edges: [edge] } or null (unknown
  // centre). Rings come from the order of discovery (centre 0, its neighbours 1, the neighbours of an expanded node
  // one ring further out, never twice); every edge between two visible people is shown.
  function ego(model, centerId, expanded, filters) {
    const G = model && model.graph, id0 = str(centerId);
    if (!G || !model.personById.has(id0)) return null;
    const cmpName = (a, b) => model.personById.get(a).name.localeCompare(model.personById.get(b).name, model.locale);
    // Neighbours of a person: by the type of their closest tie, then by name.
    const neighbours = id => {
      const best = new Map();
      (G.edgesOf.get(id) || []).forEach(eid => {
        const e = G.edgeById.get(eid), o = otherEnd(e, id), k = typeOrder(e.type);
        if (!best.has(o) || k < best.get(o)) best.set(o, k);
      });
      return [...best.keys()].sort((a, b) => best.get(a) - best.get(b) || cmpName(a, b) || (a < b ? -1 : a > b ? 1 : 0));
    };
    const nodes = new Map([[id0, { id: id0, ring: 0, parentId: null }]]), open = [id0];
    const visit = (pid, ids) => { const p = nodes.get(pid); ids.forEach(o => { if (!nodes.has(o)) nodes.set(o, { id: o, ring: p.ring + 1, parentId: pid }); }); };
    visit(id0, sideBySide(neighbours(id0), G.edges));
    const wanted = uniq(arr(expanded).map(String)).filter(x => x !== id0);
    for (let changed = true; changed;) {
      changed = false;
      wanted.forEach(x => { if (!open.includes(x) && nodes.has(x)) { open.push(x); visit(x, neighbours(x)); changed = true; } });
    }
    const list = [...nodes.values()];
    list.forEach(n => { n.expanded = open.includes(n.id); n.hiddenCount = n.expanded ? 0 : neighbours(n.id).filter(o => !nodes.has(o)).length; });
    const view = { center: id0, expanded: open.slice(1), nodes: list, edges: G.edges.filter(e => nodes.has(e.from) && nodes.has(e.to)), filters: normalizeFilters() };
    return isDefault(filters) ? view : applyFilters(view, filters, model);
  }
  // Who is tied to whom through some edges: id → Set of ids.
  function tiesOf(edges) {
    const out = new Map(), add = (a, b) => { if (!out.has(a)) out.set(a, new Set()); out.get(a).add(b); };
    edges.forEach(e => { add(e.from, e.to); add(e.to, e.from); });
    return out;
  }
  // The same people in the same order, except that whoever is tied to the last one comes next: around the centre, ties
  // between neighbours are short and stay off it.
  function sideBySide(ids, edges) {
    const of = new Set(ids), ties = tiesOf(edges.filter(e => of.has(e.from) && of.has(e.to))), left = [...ids], out = [];
    while (left.length) {
      const near = out.length && ties.get(out[out.length - 1]);
      out.push(left.splice(near ? Math.max(0, left.findIndex(id => near.has(id))) : 0, 1)[0]);
    }
    return out;
  }
  // The edges of a view that pass the filters (the centre always counts as shown).
  function passing(view, f, model) {
    const ok = id => id === view.center || personPasses(model, f, id);
    return view.edges.filter(e => edgePasses(model, f, e) && ok(e.from) && ok(e.to));
  }
  // A view under filters (it is never changed): the ties on it that pass, the people they join, and the centre — nothing
  // that was not already shown, and every tie that was. People keep the one they hung from while the tie to them is
  // left; else they hang from someone they are still tied to; a group no tie joins to the centre hangs from it without
  // one, by whoever holds it together. + `hidden`: how much the filters leave out.
  function applyFilters(view, filters, model) {
    if (!view) return null;
    const f = normalizeFilters(filters);
    if (isDefault(f)) return { ...view, filters: f, hidden: { nodes: 0, edges: 0 } };
    const c = view.center, edges = passing(view, f, model), ties = tiesOf(edges), nodes = new Map();
    const put = (n, parentId) => nodes.set(n.id, { ...n, parentId, ring: parentId == null ? 0 : nodes.get(parentId).ring + 1 });
    put(view.nodes.find(n => n.id === c), null);
    let left = view.nodes.filter(n => n.id !== c && ties.has(n.id));
    while (left.length) {
      const shown = [...nodes.keys()], rest = left.filter(n => {
        const tied = ties.get(n.id), at = nodes.has(n.parentId) && tied.has(n.parentId) ? n.parentId : shown.find(id => tied.has(id));
        if (at != null) put(n, at);
        return at == null;
      });
      const hub = rest.length === left.length ? rest.reduce((a, b) => (ties.get(b.id).size > ties.get(a.id).size ? b : a)) : null;
      if (hub) put(hub, c);
      left = rest.filter(n => n !== hub);
    }
    // What expanding a person would add under the same filters.
    const more = id => uniq((model.graph.edgesOf.get(id) || []).map(eid => model.graph.edgeById.get(eid)).filter(e => edgePasses(model, f, e)).map(e => otherEnd(e, id)))
      .filter(o => !nodes.has(o) && personPasses(model, f, o)).length;
    nodes.forEach(n => { n.hiddenCount = n.expanded ? 0 : more(n.id); });
    return { center: c, expanded: view.expanded, nodes: [...nodes.values()], edges, filters: f, hidden: { nodes: view.nodes.length - nodes.size, edges: view.edges.length - edges.length } };
  }
  // The filter values worth offering on an unfiltered view: each leaves some tie of it, so none empties the graph on its
  // own; certainty and "only the party's" only when they would tell its ties apart.
  function filterOptions(view, model) {
    const left = p => passing(view, normalizeFilters(p), model).length, splits = n => n > 0 && n < view.edges.length;
    const kinds = uniq(view.nodes.map(n => model.personById.get(n.id).category)), types = {};
    view.edges.forEach(e => { types[e.type] = (types[e.type] || 0) + 1; });
    return { categories: kinds.filter(k => left({ categories: [k] })), types, certainty: splits(left({ certainty: "suspected" })), party: splits(left({ party: true })),
      factions: model.people.filter(p => p.category === "faction" && left({ factions: [p.id] })).map(p => p.id) };
  }
  // A view in words, with exactly its people and its ties: `tree` = everyone under the one they hang from, with the ties
  // between the two ([{ id, ties, kids }]); `between` = the ties left, between people already named.
  function listOf(view) {
    const kids = childrenOf(view), used = new Set();
    const branch = pid => (kids.get(pid) || []).map(id => {
      const ties = view.edges.filter(e => (e.from === id && e.to === pid) || (e.to === id && e.from === pid));
      ties.forEach(e => used.add(e.id));
      return { id, ties, kids: branch(id) };
    });
    const tree = branch(view.center);
    return { tree, between: view.edges.filter(e => !used.has(e.id)) };
  }
  // What happened to one tie, in story order: [{ edge, eventId, kind, before }]. `before` = it still was another kind of
  // tie: a later change turned it into what its `type` says now, so that type must not be read into this one.
  function changesOf(edge) {
    const turned = edge.changes.map(x => x.kind).lastIndexOf("nature");
    return edge.changes.map((x, i) => ({ edge, ...x, before: i < turned }));
  }
  // The same for all the ties of a view.
  function historyOf(view, model) {
    const at = x => model.eventById.get(x.eventId).chronoIndex;
    return view.edges.flatMap(changesOf).sort((a, b) => at(a) - at(b));
  }
  function childrenOf(view) {
    const kids = new Map();
    view.nodes.forEach(n => { if (n.parentId != null) { if (!kids.has(n.parentId)) kids.set(n.parentId, []); kids.get(n.parentId).push(n.id); } });
    return kids;
  }
  const expand = (expanded, id) => (arr(expanded).includes(id) ? arr(expanded) : [...arr(expanded), id]);
  // Collapsing a node also forgets the expansions that hung from it (nodes reachable only through it).
  function collapse(model, centerId, expanded, id) {
    let exp = arr(expanded).filter(x => x !== id);
    for (;;) {
      const v = ego(model, centerId, exp);
      if (!v) return [];
      const seen = new Set(v.nodes.map(n => n.id)), next = exp.filter(x => seen.has(x));
      if (next.length === exp.length) return next;
      exp = next;
    }
  }

  // ── Layout: deterministic, radial, never moving what is already on screen when a node expands ───────
  // Ring 1 evenly around the centre (in the ego's order, the first straight up), a crowd in up to three shells, one person
  // in, the next one out; every ring further out packed on the whole circle, each person as close as their neighbours allow
  // to the one they hang from. A ring is as small as what it holds and the rings inside it leave it, never sized by outer
  // ones, so expanding a node never moves ring 1. Rings are worked out as circles and drawn in the plate's proportions
  // (`shape`): on a phone taller than wide, more so on a very narrow one, so that people stand under each other instead of
  // past the edges.
  // → { size, nodes: Map(id → {x, y, r, ring, angle, name, w, h}) } in world units (a square of `size`, the centre in the
  // middle; `name` = its lines, `w` and `h` = what they take).
  const L = { nodeR: 22, centreR: 30, gap: 18, r1: 172, shell: 112, shells: 3, tallMax: 14, ringMin: 74, ringMax: 164, charW: 7.2, nameChars: 16, nameLines: 3, nameLineH: 15, tieCharW: 6.6, tieLineH: 14, lineMin: 34 };
  const SHAPES = { round: [1, 1], tall: [0.8, 1.06], slim: [0.66, 1.16] };
  const round1 = n => Math.round(n * 10) / 10, longest = lines => Math.max(...lines.map(x => str(x).length));
  // A name in as few lines as it needs, as even as they can be; only past the last one is it cut.
  function nameLines(name) {
    const words = str(name).trim().split(/\s+/);
    const wrap = max => words.reduce((out, w) => { const last = out[out.length - 1]; if (last != null && (last + " " + w).length <= max) out[out.length - 1] += " " + w; else out.push(w); return out; }, []);
    let lines = wrap(L.nameChars);
    for (let max = L.nameChars - 1; max > 5; max--) { const next = wrap(max); if (next.length > lines.length) break; lines = next; }
    return lines.length > L.nameLines ? [...lines.slice(0, L.nameLines - 1), lines[L.nameLines - 1] + "…"] : lines;
  }
  function layout(view, model, shape) {
    const out = new Map();
    if (!view) return { size: 0, nodes: out };
    // A crowd is wider than a phone however it is drawn, and smaller round.
    const kids = childrenOf(view), [sx, sy] = (kids.get(view.center) || []).length <= L.tallMax && SHAPES[shape] || SHAPES.round, turn = 2 * Math.PI;
    const names = new Map(view.nodes.map(n => { const name = nameLines((model.personById.get(n.id) || {}).name || n.id); return [n.id, { name, w: longest(name) * L.charW + 10, h: name.length * L.nameLineH + 4 }]; }));
    const body = (id, R, a, ring) => ({ x: R * Math.cos(a) * sx, y: R * Math.sin(a) * sy, r: L.nodeR, ring, angle: a, ...names.get(id) });
    const middle = body(view.center, 0, 0, 0);
    out.set(view.center, { ...middle, r: L.centreR, w: middle.w * 1.12, h: middle.name.length * (L.nameLineH + 1) + 4 });   // its name is written larger
    let radius = 0, ring = [view.center];
    for (let depth = 1; ; depth++) {
      const groups = ring.map(pid => ({ pid, ids: kids.get(pid) || [] })).filter(g => g.ids.length);
      if (!groups.length) break;
      let put;
      if (depth === 1) ({ put, radius } = firstRing(groups[0].ids, (id, R, a) => body(id, R, a, 1), turn));
      else {
        // The room each needs, measured on the circle the ring is worked out as.
        const items = () => groups.flatMap(g => g.ids.map(id => { const n = names.get(id); return { id, w: (Math.max(n.w, 2 * L.nodeR) + L.gap) / sx, h: (2 * L.nodeR + 8 + n.h) / sy, a: (out.get(g.pid).angle + 2 * turn) % turn }; }));
        const inner = [...out.values()].flatMap(bodyOf), clear = () => put.every(([, p]) => bodyOf(p).every(a => !inner.some(b => overlap(a, b, 1)))), from = radius;
        const place = R => { const row = items(), fits = spread(row, R, turn); put = row.map(p => [p.id, body(p.id, R, p.a, depth)]); return fits; };
        for (radius = Math.max(from + L.ringMin, items().reduce((n, p) => n + p.w, 0) / turn * 0.8); !place(radius) || (radius < from + L.ringMax / sx && !clear());) radius += 6;
      }
      put.forEach(([id, p]) => out.set(id, p));
      ring = put.map(([id]) => id);
    }
    const size = Math.round(2 * ([...out.values()].map(bounds).reduce((n, b) => Math.max(n, -b.x0, -b.y0, b.x1, b.y1), 0) + 16));
    out.forEach(p => { p.x = round1(p.x + size / 2); p.y = round1(p.y + size / 2); });
    return { size, nodes: out };
  }
  // Ring 1: evenly spaced, in the number of shells (one unless they are a crowd) that keeps them nearest the centre: each
  // as small as leaves everyone clear of their neighbours, and of the lines that go between them to the shell behind.
  function firstRing(ids, body, turn) {
    const n = ids.length;
    let best = null;
    for (let shells = 1; shells <= Math.min(L.shells, n); shells++) {
      const slots = Math.ceil(n / shells) * shells, out = R => R + (shells - 1) * L.shell;
      const place = R => ids.map((id, j) => [id, body(id, R + (j % shells) * L.shell, j * turn / slots - Math.PI / 2)]);
      const near = put => put.some(([, p], j) => { for (let k = 1; k <= shells + 1 && k < n; k++) { const q = put[(j + k) % n][1]; if (touching(p, q) || (k < shells && underLine(p, q))) return true; } return false; });
      let R = L.r1, put = place(R);
      while ((!best || out(R) < best.radius) && near(put)) put = place(R += 6);
      if (!best || out(R) < best.radius) best = { put, radius: out(R) };
    }
    return best;
  }
  const touching = (p, q) => bodyOf(p).some(a => bodyOf(q).some(b => overlap(a, b, 5)));
  // Whether the line from the centre to the further of two people passes under the nearer one's shape.
  function underLine(p, q) {
    const [a, b] = Math.hypot(p.x, p.y) < Math.hypot(q.x, q.y) ? [p, q] : [q, p];
    return Math.abs(a.x * b.y - a.y * b.x) / Math.hypot(b.x, b.y) < a.r + 6;
  }
  // How far apart two neighbours of a circle must be (an angle), around the angle `a` of a circle of radius R: side by
  // side the width of their names, one above the other the height of a person, in between whichever is enough.
  function arcFor(w, h, a, R) {
    const chord = Math.min(w / Math.abs(Math.sin(a)), h / Math.abs(Math.cos(a)));
    return 2 * Math.asin(Math.min(1, chord / (2 * R)));
  }
  // People on a circle, each as near as possible to the angle they come with, in that order and never closer than
  // arcFor → whether they fit. The circle is opened where there is most room; along it, whoever would collide forms a
  // block that settles around the middle of what its people want (their mean, pooled until no two blocks collide). How
  // much two need depends on where they end up, so it is worked out again a few times.
  function spread(items, R, turn) {
    const n = items.length, apart = (p, q, gap) => arcFor((p.w + q.w) / 2, Math.max(p.h, q.h), p.a + gap / 2, R);
    if (n < 2) return true;
    items.sort((p, q) => p.a - q.a);
    let cut = 0, most = -Infinity;
    items.forEach((p, i) => { const gap = items[(i + 1) % n].a + (i + 1 === n ? turn : 0) - p.a, room = gap - apart(p, items[(i + 1) % n], gap); if (room > most) { most = room; cut = i + 1; } });
    items.push(...items.splice(0, cut).map(p => { p.a += turn; return p; }));
    const want = items.map(p => p.a), need = items.map(() => 0);
    for (let pass = 0; pass < 8; pass++) {
      const at = [0], blocks = [];
      for (let i = 1; i < n; i++) { const x = apart(items[i - 1], items[i], items[i].a - items[i - 1].a); need[i] = pass < 4 ? x : Math.max(need[i], x); at[i] = at[i - 1] + need[i]; }
      items.forEach((p, i) => {
        let b = { sum: want[i] - at[i], n: 1 };
        while (blocks.length && blocks[blocks.length - 1].sum / blocks[blocks.length - 1].n > b.sum / b.n) { const a = blocks.pop(); b = { sum: a.sum + b.sum, n: a.n + b.n }; }
        blocks.push(b);
      });
      let i = 0;
      blocks.forEach(b => { for (let k = 0; k < b.n; k++, i++) items[i].a = b.sum / b.n + at[i]; });
    }
    return items.every((p, i) => { const gap = items[(i + 1) % n].a + (i + 1 === n ? turn : 0) - p.a; return (apart(p, items[(i + 1) % n], gap) - gap) * R < 1; });
  }
  // What a person takes on the plate: the shape, and the name under it; and the box around both.
  const bodyOf = p => [{ x0: p.x - p.r, y0: p.y - p.r, x1: p.x + p.r, y1: p.y + p.r }, { x0: p.x - p.w / 2, y0: p.y + p.r + 4, x1: p.x + p.w / 2, y1: p.y + p.r + 4 + p.h }];
  const bounds = p => ({ x0: p.x - Math.max(p.r, p.w / 2), y0: p.y - p.r, x1: p.x + Math.max(p.r, p.w / 2), y1: p.y + p.r + 4 + p.h });
  // The «+N» of someone with more people than are drawn, on the shape's upper right: its centre (from theirs) and radius.
  const badgeOf = p => ({ x: Math.round(p.r * 0.78), y: -Math.round(p.r * 0.78), r: 11 });
  // The area two boxes share, the first one widened by `m` on every side (0 = apart).
  const overlap = (a, b, m) => Math.max(0, Math.min(a.x1 + m, b.x1) - Math.max(a.x0 - m, b.x0)) * Math.max(0, Math.min(a.y1 + m, b.y1) - Math.max(a.y0 - m, b.y0));

  // Edge geometry in the layout: a chord between two people, several edges between one pair as curves side by side, a tie
  // between two others bent just enough to pass clear of everybody else (through the centre it would read as two of
  // theirs), the ends stopping at the nodes' rims (room for the arrowhead), an arrow also before a «+N», or, from below, under their names while
  // enough of the line is left → [{ id, d, mx, my, curve }] (mx/my: the middle of the line; curve: its two ends and the
  // point it bends towards; head: the box of its arrowhead, null without one).
  const BENDS = [0, 45, -45, 90, -90, 135, -135, 180, -180, 225, -225, 270, -270], CLEAR = 6;
  // Where along a curve, walking from `t` (0 or 1), it is out of a person for good: `rim` past the shape, (`more`) the
  // «+N» and (`named`) the name, which may reach past the middle.
  function leave(curve, t, step, p, rim, named, more) {
    const name = bodyOf(p)[1], b = badgeOf(p);
    const inside = at => Math.hypot(at.x - p.x, at.y - p.y) < p.r + rim || (more && Math.hypot(at.x - p.x - b.x, at.y - p.y - b.y) < b.r + rim) || (named && at.x > name.x0 - 2 && at.x < name.x1 + 2 && at.y > name.y0 - 2 && at.y < name.y1 + rim);
    let out = t;
    for (let u = t; Math.abs(u - t) < 0.8; u += step) if (inside(onCurve(curve, u))) out = u + step;
    return out;
  }
  const onCurve = ([a, c, b], t) => ({ x: (1 - t) * (1 - t) * a.x + 2 * t * (1 - t) * c.x + t * t * b.x, y: (1 - t) * (1 - t) * a.y + 2 * t * (1 - t) * c.y + t * t * b.y });
  function edgeGeometry(view, lay) {
    const badged = new Set(view.nodes.filter(n => n.hiddenCount).map(n => n.id));
    const pairs = new Map(), bodies = [...lay.nodes].map(([id, p]) => ({ id, boxes: bodyOf(p) }));
    view.edges.forEach(e => { const k = [e.from, e.to].sort().join("|"); if (!pairs.has(k)) pairs.set(k, []); pairs.get(k).push(e); });
    const out = [];
    pairs.forEach(list => {
      // The bend is measured on the pair's own order, so it never flips.
      const [ida, idb] = [list[0].from, list[0].to].sort(), p = lay.nodes.get(ida), q = lay.nodes.get(idb);
      if (!p || !q) return;
      const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1, via = bend => ({ x: (p.x + q.x) / 2 - dy / len * bend, y: (p.y + q.y) / 2 + dx / len * bend });
      const others = bodies.filter(b => b.id !== ida && b.id !== idb);
      const crossed = bend => {
        const curve = [p, via(bend), q], steps = Math.ceil(len / 12), at = [];
        for (let i = 1; i < steps; i++) at.push(onCurve(curve, i / steps));
        // Behind a person is worse than across a name.
        return others.reduce((n, o) => n + o.boxes.reduce((k, b, i) => k + (at.some(s => s.x > b.x0 - CLEAR && s.x < b.x1 + CLEAR && s.y > b.y0 - CLEAR && s.y < b.y1 + CLEAR) ? 3 - 2 * i : 0), 0), 0);
      };
      let base = 0;
      if (ida !== view.center && idb !== view.center)
        for (let i = 0, least = Infinity; i < BENDS.length && least; i++) { const n = crossed(BENDS[i]); if (n < least) { least = n; base = BENDS[i]; } }
      list.forEach((e, i) => {
        const a = lay.nodes.get(e.from), b = lay.nodes.get(e.to), bend = base + (i - (list.length - 1) / 2) * 34, c = via(bend), curve = [a, c, b].map(v => ({ x: v.x, y: v.y }));
        // Short of room, the end with the arrowhead is the last to pass under its name.
        const ends = (start, end) => [leave(curve, 0, 1 / len, a, 3, start), leave(curve, 1, -1 / len, b, e.directed ? 7 : 3, end, badged.has(e.to))];
        let t0, t1;
        for (const [start, end] of [[true, true], [false, true], [false, false]]) { [t0, t1] = ends(start, end); if ((t1 - t0) * len >= L.lineMin) break; }
        const s = onCurve(curve, t0), t = onCurve(curve, t1), mid = onCurve(curve, 0.5), f = round1, w = [(1 - t0) * (1 - t1), t0 + t1 - 2 * t0 * t1, t0 * t1];
        const q = { x: w[0] * a.x + w[1] * c.x + w[2] * b.x, y: w[0] * a.y + w[1] * c.y + w[2] * b.y };   // the same curve between t0 and t1
        const back = onCurve(curve, t1 - 9 / len), head = e.directed ? { x0: Math.min(t.x, back.x) - 3, y0: Math.min(t.y, back.y) - 3, x1: Math.max(t.x, back.x) + 3, y1: Math.max(t.y, back.y) + 3 } : null;
        out.push({ id: e.id, d: bend ? `M${f(s.x)} ${f(s.y)}Q${f(q.x)} ${f(q.y)} ${f(t.x)} ${f(t.y)}` : `M${f(s.x)} ${f(s.y)}L${f(t.x)} ${f(t.y)}`, mx: f(mid.x), my: f(mid.y), curve, head });
      });
    });
    return out;
  }
  // What the graph really takes of its square, people, names and lines: { x0, y0, x1, y1 }.
  function extent(lay, geo) {
    const at = [...lay.nodes.values()].map(bounds).concat(geo.flatMap(g => [0.25, 0.5, 0.75].map(t => onCurve(g.curve, t)).map(p => ({ x0: p.x, y0: p.y, x1: p.x, y1: p.y }))));
    return at.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }));
  }
  // Where the words on the lines go: for each edge with some ([[edge id, [line, …]]]), the point of its line nearest the
  // middle — or, failing that, just beside it — that is clear of every person, name, arrowhead (which says who does what
  // to whom) and label already placed, and not nearer another line than its own (else the least covered) → Map(id →
  // {x, y}), the middle of the words.
  const PLACES = [0, 12, -12, 24, -24, 36, -36, 48, -48].flatMap(off => Array.from({ length: 27 }, (_, i) => [0.5 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.025, off]));
  const STRAY = 1;        // the cost of lying nearer another line, as an area: worth less than covering anything
  function labelPlaces(lay, geo, texts) {
    const taken = [...lay.nodes.values()].flatMap(bodyOf).concat(geo.map(g => g.head).filter(Boolean)), byId = new Map(geo.map(g => [g.id, g])), out = new Map();
    const traces = new Map(geo.map(g => [g.id, Array.from({ length: 41 }, (_, i) => onCurve(g.curve, i / 40))]));
    const reach = (box, id) => Math.min(...traces.get(id).map(p => Math.hypot(Math.max(box.x0 - p.x, 0, p.x - box.x1), Math.max(box.y0 - p.y, 0, p.y - box.y1))));
    const strays = (id, box) => { const own = reach(box, id); return own > 1 && geo.some(g => g.id !== id && reach(box, g.id) < own); };
    texts.forEach(([id, lines]) => {
      const g = byId.get(id), w = longest(lines) * L.tieCharW + 6, h = lines.length * L.tieLineH + 4;
      if (!g) return;
      const [a, , b] = g.curve, len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      let best = null;
      for (const [t, off] of PLACES) {
        const p = onCurve(g.curve, t), at = { x: p.x - (b.y - a.y) / len * off, y: p.y + (b.x - a.x) / len * off };
        const box = { x0: at.x - w / 2, y0: at.y - h / 2, x1: at.x + w / 2, y1: at.y + h / 2 };
        let cost = taken.reduce((n, x) => n + overlap(box, x, 0), 0);
        if (best && cost >= best.cost) continue;
        if (off && strays(id, box)) cost += STRAY;
        if (!best || cost < best.cost) best = { at, box, cost };
        if (!best.cost) break;
      }
      taken.push(best.box);
      out.set(id, { x: round1(best.at.x), y: round1(best.at.y) });
    });
    return out;
  }
  // Arrow keys: the nearest node in that direction (distance along it, plus twice the sideways distance; only nodes
  // within about 63° of it), or null.
  function nearestInDirection(positions, id, dx, dy) {
    const from = positions.get(id);
    if (!from) return null;
    let best = null, score = Infinity;
    positions.forEach((p, k) => {
      if (k === id) return;
      const vx = p.x - from.x, vy = p.y - from.y, along = vx * dx + vy * dy;
      const side = Math.abs(vx * dy - vy * dx);
      if (along <= 0.5 || side > 2 * along) return;            // within about 63° of the direction
      const s = along + 2 * side;
      if (s < score - 1e-9 || (Math.abs(s - score) < 1e-9 && k < best)) { score = s; best = k; }
    });
    return best;
  }

  // ── Read helpers for other features and pages ──────────────────────────────
  // A person's relations: [{ edge, other, label (their side), dir }] — optionally only some types.
  function relationsOf(model, id, opts) {
    const p = model && model.personById.get(String(id)), types = opts && arr(opts.types).length ? opts.types : null;
    if (!p || !model.graph) return [];
    return arr(p.relationEdges).filter(r => !types || types.includes(r.type))
      .map(r => ({ edge: model.graph.edgeById.get(r.edgeId), other: model.personById.get(r.otherId), label: r.label, dir: r.dir }));
  }
  // The edges between people of a set (an arc's cast, a battle's side).
  function edgesAmong(model, ids) {
    const set = new Set(arr(ids).map(String));
    return model && model.graph ? model.graph.edges.filter(e => set.has(e.from) && set.has(e.to)) : [];
  }
  const stats = model => (model && model.graph ? model.graph.stats : null);
  const graphHref = id => "#/characters/graph" + (id != null && id !== "" ? "/" + encodeURIComponent(id) : "");
  // The centre when none was chosen this visit: the person with the most relations, party
  // members first on a tie, then by name — on the current campaign, the most connected party member.
  function defaultCenter(model) {
    if (!model || !model.graph) return null;
    const n = id => (model.graph.edgesOf.get(id) || []).length;
    const list = model.people.filter(p => n(p.id) > 0)
      .sort((a, b) => n(b.id) - n(a.id) || (a.kind === "pc" ? 0 : 1) - (b.kind === "pc" ? 0 : 1) || a.name.localeCompare(b.name, model.locale));
    return list.length ? list[0].id : null;
  }
  // A person's ties by what they mean: [{ id (GROUPS), ties: [{ edge, personId, label, family }] }], only the groups that hold one. In
  // each, the party's members first and then the order they are recorded in; `label` = this person's words for the other ("" for
  // a membership, whose words are the page's).
  function relationGroups(model, id) {
    const p = model && model.graph && model.personById.get(id);
    if (!p) return [];
    const party = x => (model.personById.get(x.personId).kind === "pc" ? 0 : 1);
    const ties = arr(model.graph.edgesOf.get(id)).map(k => model.graph.edgeById.get(k)).map(edge => ({ edge, personId: otherEnd(edge, id), label: labelFrom(edge, id), family: RELATION_TYPES[edge.type].family }));
    return GROUPS.map(g => ({ id: g, ties: ties.filter(x => RELATION_TYPES[x.edge.type].group === g).sort((a, b) => party(a) - party(b)) })).filter(g => g.ties.length);
  }

  // ── The small map on a person's page ──────────────────────────────────────
  const MINI = { few: 6, from: 3, most: 12, fig: 24, row: 102, line: 17, chars: 17, words: 20 };
  // A label in a word or two, { words, doubt }: its first clause; "" (the page names the kind) when that is long, or when what
  // is left out doubts it («Su asesino, según dicen»): the doubt is then marked.
  const HEDGE = /seg[uú]n|dice|quiz|tal vez|proba|posib|possib|parece|supuest|presunt|perhaps|maybe|likely|said|suppos|alleg|apparent|seem|\?/i;
  // So is it when the log takes back what the first clause says («Su vieja 'socia', nunca por voluntad de él»), or says it in quotes.
  const TAKEN_BACK = /(^|\s)['"‘“«]|[,;:.]\s*(nunca|jamás|no|pero|aunque|ya no|never|not|but|though|no longer)\s/i;
  function shortTie(label, suspected) {
    const s = str(label).split(/[,;:.]/)[0].trim(), hedged = HEDGE.test(label), words = s.length > MINI.words || TAKEN_BACK.test(label) || (hedged && !HEDGE.test(s)) ? "" : s;
    return { words, doubt: !!suspected || (hedged && !words) };
  }
  // Everyone somebody is tied to, each once with all their ties: by what the first means, the party before the rest; the ties in
  // doubt or over last, those ruled out never. None is recorded as more important than another.
  function tiedTo(model, id) {
    const out = new Map(), late = k => k.edge.state === "past" || k.edge.certainty === "suspected";
    const ties = relationGroups(model, id).flatMap(g => g.ties.map(k => ({ ...k, group: g.id, ...shortTie(k.label, k.edge.certainty === "suspected") }))).filter(k => k.edge.state !== "refuted");
    [...ties.filter(k => !late(k)), ...ties.filter(late)].forEach(k => { const x = out.get(k.personId); if (x) x.ties.push(k); else out.set(k.personId, { id: k.personId, group: k.group, ties: [k] }); });
    return [...out.values()];
  }
  // The first of them (o.all: up to `most`) on an oval, clockwise by meaning: one above, one below when they are even, the rest in
  // rows at both sides, as far apart as their words need (o.say(tie)). Pixels, but x = -1 … 1; cy = the centre. Null for fewer than three.
  function miniMap(model, id, o) {
    const { fig, line, chars } = MINI, everyone = tiedTo(model, id);
    const nodes = everyone.slice(0, o.all ? MINI.most : MINI.few).sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group)), n = nodes.length;
    if (n < MINI.from) return null;
    nodes.forEach(p => { p.tall = 7 + line * p.ties.reduce((a, k) => a + Math.ceil((o.say(k).length + (k.doubt ? 2 : 0)) / chars), nameLines(model.personById.get(p.id).name).length); });
    const side = (n - 1) >> 1, odd = n % 2, ups = side >> 1, low = odd ? 24 : 0, tall = Array.from({ length: side }, (_, r) => Math.max(nodes[r + 1].tall, nodes[n - 1 - r].tall)), ys = [];
    const mid = side > 2 ? 2 * fig + 34 : MINI.row, apart = r => 2 * fig + tall[r] + 8;
    for (let r = ups; r < side; r++) ys[r] = r === ups ? (side % 2 ? 0 : mid / 2) + low : ys[r - 1] + apart(r - 1);
    for (let r = ups - 1; r >= 0; r--) ys[r] = r === ups - 1 ? ys[ups] - mid : ys[r + 1] - apart(r + 1);
    const away = r => Math.max(56, tall[r] - 14), first = Math.min(low / 2 - 108, ys[0] - away(0)), last = Math.max(108, ys[side - 1] + away(side - 1)), ry = Math.max(-first, last);
    nodes.forEach((p, i) => {
      const end = !i ? first : !odd && i === side + 1 ? last : 0, y = end || ys[(i <= side ? i : n - i) - 1];
      Object.assign(p, { x: end ? 0 : Math.round((i <= side ? 100 : -100) * Math.sqrt(1 - (y / ry / 1.15) ** 2)) / 100, y, up: y < 0 });
    });
    const top = Math.max(...nodes.map(p => fig - p.y + (p.up ? p.tall : 0))), end = Math.max(...nodes.map(p => p.y + fig + (p.up ? 0 : p.tall)));
    nodes.forEach(p => { p.y = Math.round(p.y + top); });
    return { nodes, height: Math.round(end + top), cy: Math.round(top), rest: everyone.length - n };
  }
  // The other person's side, a person's own words about the other, the direction as seen from `id`.
  const labelFrom = (edge, id) => (edge && edge.labels[id]) || "";
  // Spanish: write(...names) with the article some names start with as a sentence wants it — "del perro intermitente de
  // Melissa", "a la Reina Cuervo". An article the name also has in English belongs to it and stays: "a La Toma".
  // people = [{ name, nameEn }].
  function inSpanish(write, ...people) {
    const own = p => { const a = /^(El|La|Los|Las) /.exec(p.name); return a && !str(p.nameEn).startsWith(a[0]) ? p.name[0].toLowerCase() + p.name.slice(1) : p.name; };
    const text = write(...people.map(own)).replace(/(^|\s)(de|a) el /gi, "$1$2l ");
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  return { extension, RELATION_TYPES, TYPES, GROUPS, MINI, relationGroups, shortTie, tiedTo, miniMap, CHANGE_KINDS, CHANGE_STATES, FILTER_DEFAULTS, CERTAINTY_FILTERS, LAYOUT: L,
    build, validate, checkTranslations, normalizeFilters, isDefault, activeFilterCount, ego, applyFilters, filterOptions, listOf, changesOf, historyOf, expand, collapse,
    nameLines, layout, bounds, badgeOf, edgeGeometry, extent, labelPlaces, nearestInDirection, relationsOf, edgesAmong, stats, graphHref, defaultCenter, labelFrom, inSpanish, otherEnd };
});
