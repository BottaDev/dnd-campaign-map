// ── Chronicle graph — the relationship graph between people, creatures, deities and factions
// Pure data module (no DOM; window.ChronicleGraph in the page, module.exports in Node). docs/plans/RELATIONSHIP_GRAPH_PLAN.md,
// contracts in docs/plans/SHARED_ARCHITECTURE.md (§3: ChronicleModel.use — build() writes only this feature's namespace).
//
// The graph is read from what the campaign already records, never inferred:
//   • relations[] on characters.json / npcs.json — stored once, on one of the two people. The optional fields
//     type (RELATION_TYPES), role (the target's role in that type), certainty (ChronicleModel.CERTAINTY) and
//     eventIds (events the DM names) classify it; a record without them is an undirected, confirmed `unknown` edge.
//   • factionIds — a membership edge (faction → member), derived, never written into relations[].
// Edge ids are derived (`<owner>:<index in its relations[]>`, `<member>@<faction>`), never stored.
//
// build() adds model.graph = { edges, edgeById, edgesOf, typesPresent, stats } and two reverse indexes,
// person.relationEdges and event.relationEdgeIds (ordinary properties, listed in tools/feature-modules.js EXTENSION_PROPS:
// the base model is otherwise deep-equal with and without this module).
// Everything else here is pure helpers for the view: the ego network around a centre (expand / collapse, filters),
// a deterministic radial layout, edge geometry and arrow-key navigation.
(function (root, factory) {
  const Model = root.ChronicleModel || (typeof require === "function" ? require("./chronicle-model.js") : null);
  const api = factory(Model);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ChronicleGraph = api;
})(typeof self !== "undefined" ? self : this, function (Model) {
  "use strict";

  // ── Vocabulary ────────────────────────────────────────────────────────────
  // Arrows point from the acting or senior party to the other. `roles` = [from side, to side]: a record's `role` names
  // the role of its target (`id`), so the target is the `from` end when its role is the first one. `direction`:
  // "none" (symmetric: a role is not allowed), "optional" (directed only when a role is given), "required" (a role is
  // expected; without one the edge is drawn undirected). `family` = the --ev-<family> colour the view uses; `order` =
  // how lists and rings are sorted. Extending the vocabulary = one entry here, its labels in locales/graph.*.js.
  const RELATION_TYPES = {
    family:       { direction: "optional", roles: ["parent", "child"],     family: "turning",   order: 1 },
    romance:      { direction: "none",     roles: [],                      family: "social",    order: 2 },
    friend:       { direction: "none",     roles: [],                      family: "social",    order: 3 },
    ally:         { direction: "none",     roles: [],                      family: "social",    order: 4 },
    acquaintance: { direction: "none",     roles: [],                      family: "neutral",   order: 5 },
    pact:         { direction: "none",     roles: [],                      family: "arcane",    order: 6 },
    patronage:    { direction: "required", roles: ["patron", "warlock"],   family: "arcane",    order: 7 },
    devotion:     { direction: "required", roles: ["deity", "devotee"],    family: "vision",    order: 8 },
    service:      { direction: "required", roles: ["master", "servant"],   family: "vision",    order: 9 },
    mentorship:   { direction: "required", roles: ["mentor", "student"],   family: "discovery", order: 10 },
    protection:   { direction: "required", roles: ["protector", "protected"], family: "journey", order: 11 },
    binding:      { direction: "required", roles: ["binder", "bound"],     family: "arcane",    order: 12 },
    enemy:        { direction: "optional", roles: ["aggressor", "target"], family: "conflict",  order: 13 },
    membership:   { direction: "required", roles: ["faction", "member"],   family: "member",    order: 14, derived: true },
    unknown:      { direction: "none",     roles: [],                      family: "neutral",   order: 15 },
  };
  const TYPES = Object.keys(RELATION_TYPES);
  const CERTAINTY = (Model && Model.CERTAINTY) || ["confirmed", "suspected"];
  // Fields of a relation record that are never translated (the overlay holds only label / reverseLabel).
  const UNTRANSLATED = ["id", "type", "role", "certainty", "eventIds"];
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

  // ── build: edges from relations[] and factionIds ──────────────────────────
  function build(model, raw, ctx) {
    const pickStr = (ctx && ctx.pickStr) || pickStrDefault;
    const edges = [], edgeById = new Map(), edgesOf = new Map();
    const chrono = id => model.eventById.get(id).chronoIndex;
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
        const eventIds = uniq(arr(r.eventIds).map(String).filter(id => model.eventById.has(id))).sort((a, b) => chrono(a) - chrono(b));
        add({ id: `${p.id}:${i}`, owner: p.id, target: o.id, ...dir, type, role: dir.directed ? r.role : null,
          certainty: r.certainty === "suspected" ? "suspected" : "confirmed", labels: { [p.id]: label, [o.id]: reverse },
          eventIds, firstEventId: eventIds[0] || null, origin: "relation" });
      });
    });
    model.people.forEach(p => arr(p.factionIds).forEach(fid => {
      if (fid === p.id || !model.personById.has(fid)) return;
      add({ id: `${p.id}@${fid}`, owner: p.id, target: fid, from: fid, to: p.id, directed: true, type: "membership", role: "member",
        certainty: "confirmed", labels: {}, eventIds: [], firstEventId: null, origin: "faction" });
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
  // The overlay translates label / reverseLabel only: ids, types, roles, certainty and events never are.
  function checkTranslations(raw, content, report) {
    const people = isObj(content && content.people) ? content.people : {};
    Object.entries(people).forEach(([id, tr]) => arr(tr && tr.relations).forEach((r, i) => {
      if (!isObj(r)) return;
      UNTRANSLATED.filter(k => k in r).forEach(k => report("warning", "graph.translatedField", `people "${id}" relation #${i + 1}: "${k}" is never translated (only label / reverseLabel)`));
    }));
  }

  const extension = { id: "graph", order: 40, build, validate, checkTranslations };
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
  // one ring further out, never twice); every edge between two visible people is shown. The centre is always kept;
  // under filters, people no longer connected to the centre through visible edges are left out.
  function ego(model, centerId, expanded, filters) {
    const G = model && model.graph, id0 = str(centerId);
    if (!G || !model.personById.has(id0)) return null;
    const f = normalizeFilters(filters), cmpName = (a, b) => model.personById.get(a).name.localeCompare(model.personById.get(b).name, model.locale);
    const edgeOk = e => edgePasses(model, f, e), nodeOk = id => id === id0 || personPasses(model, f, id);
    // Neighbours of a person through visible edges: by the type of their closest tie, then by name.
    const neighbours = id => {
      const best = new Map();
      (G.edgesOf.get(id) || []).forEach(eid => {
        const e = G.edgeById.get(eid), o = otherEnd(e, id);
        if (!edgeOk(e) || !nodeOk(o)) return;
        const k = typeOrder(e.type);
        if (!best.has(o) || k < best.get(o)) best.set(o, k);
      });
      return [...best.keys()].sort((a, b) => best.get(a) - best.get(b) || cmpName(a, b) || (a < b ? -1 : a > b ? 1 : 0));
    };
    const nodes = new Map([[id0, { id: id0, ring: 0, parentId: null }]]), open = [id0];
    const visit = pid => { const p = nodes.get(pid); neighbours(pid).forEach(o => { if (!nodes.has(o)) nodes.set(o, { id: o, ring: p.ring + 1, parentId: pid }); }); };
    visit(id0);
    const wanted = uniq(arr(expanded).map(String)).filter(x => x !== id0);
    for (let changed = true; changed;) {
      changed = false;
      wanted.forEach(x => { if (!open.includes(x) && nodes.has(x)) { open.push(x); visit(x); changed = true; } });
    }
    const list = [...nodes.values()];
    list.forEach(n => { n.expanded = open.includes(n.id); n.hiddenCount = n.expanded ? 0 : neighbours(n.id).filter(o => !nodes.has(o)).length; });
    const edges = G.edges.filter(e => nodes.has(e.from) && nodes.has(e.to) && edgeOk(e));
    return { center: id0, expanded: open.slice(1), nodes: list, edges, filters: f };
  }
  // The same ego network under filters (the view is never changed): what stays, and how much the filters hide.
  function applyFilters(view, filters, model) {
    if (!view) return null;
    const out = ego(model, view.center, view.expanded, filters);
    out.hidden = { nodes: view.nodes.length - out.nodes.length, edges: view.edges.length - out.edges.length };
    return out;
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
  // Ring 1 evenly around the centre (in the ego's order, the first straight up); a node's children inside its own
  // angular sector, one ring further out. A ring's radius grows with what it must hold (a minimum arc per node from its
  // label's width), never with outer rings, so expanding a node never moves ring 1. → { size, nodes: Map(id → {x, y,
  // r, ring, angle}) } in world units (a square of `size`, the centre in the middle).
  const L = { nodeR: 22, centreR: 30, gap: 18, ringGap: 118, r1: 150, labelH: 34, charW: 7.2, labelChars: 18, maxSpread: Math.PI * 0.8 };
  const labelWidth = name => Math.min(L.labelChars, str(name).length) * L.charW + 10;
  function layout(view, model) {
    const out = new Map();
    if (!view) return { size: 0, nodes: out };
    const nameOf = id => (model.personById.get(id) || {}).name || id;
    const width = id => Math.max(labelWidth(nameOf(id)), 2 * L.nodeR) + L.gap;
    const kids = new Map();
    view.nodes.forEach(n => { if (n.parentId != null) { if (!kids.has(n.parentId)) kids.set(n.parentId, []); kids.get(n.parentId).push(n.id); } });
    const sector = new Map([[view.center, { a: -Math.PI / 2, span: 2 * Math.PI }]]);
    out.set(view.center, { x: 0, y: 0, r: L.centreR, ring: 0, angle: 0 });
    let radius = 0, ring = [view.center], depth = 0;
    while (ring.length) {
      const groups = ring.map(pid => ({ pid, ids: kids.get(pid) || [] })).filter(g => g.ids.length);
      if (!groups.length) break;
      depth++;
      // Each group spreads over its parent's sector (ring 1: the whole circle; further out: at most maxSpread).
      groups.forEach(g => { const s = sector.get(g.pid); g.span = depth === 1 ? 2 * Math.PI : Math.min(s.span, L.maxSpread); g.a = s.a; });
      const need = Math.max(...groups.map(g => g.ids.reduce((n, id) => n + width(id), 0) / g.span));
      radius = depth === 1 ? Math.max(L.r1, need) : Math.max(radius + L.ringGap, need);
      const next = [];
      groups.forEach(g => {
        const step = g.span / g.ids.length;
        g.ids.forEach((id, j) => {
          const angle = depth === 1 ? g.a + j * step : g.a + (j + 0.5 - g.ids.length / 2) * step;
          out.set(id, { x: radius * Math.cos(angle), y: radius * Math.sin(angle), r: L.nodeR, ring: depth, angle });
          sector.set(id, { a: angle, span: step });
          next.push(id);
        });
      });
      ring = next;
    }
    const margin = Math.max(L.nodeR + L.labelH, labelWidth("x".repeat(L.labelChars)) / 2) + 16;
    const size = Math.round(2 * (radius + margin));
    out.forEach(p => { p.x = Math.round((p.x + size / 2) * 10) / 10; p.y = Math.round((p.y + size / 2) * 10) / 10; });
    return { size, nodes: out };
  }
  // Edge geometry in the layout: a chord between two people, several edges between one pair as curves side by side,
  // the ends stopping at the nodes' rims (room for the arrowhead) → [{ id, d, mx, my }] (mx/my: the label's point).
  function edgeGeometry(view, lay) {
    const pairs = new Map();
    view.edges.forEach(e => { const k = [e.from, e.to].sort().join("|"); if (!pairs.has(k)) pairs.set(k, []); pairs.get(k).push(e); });
    const out = [];
    pairs.forEach(list => list.forEach((e, i) => {
      const a = lay.nodes.get(e.from), b = lay.nodes.get(e.to);
      if (!a || !b) return;
      const [p, q] = e.from < e.to ? [a, b] : [b, a];        // the bend is measured on the pair's own order, so it never flips
      const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
      const bend = (i - (list.length - 1) / 2) * 34;
      const cx = (a.x + b.x) / 2 + (-dy / len) * bend, cy = (a.y + b.y) / 2 + (dx / len) * bend;
      const trim = (from, to, r) => { const ux = to.x - from.x, uy = to.y - from.y, l = Math.hypot(ux, uy) || 1; return { x: from.x + ux / l * r, y: from.y + uy / l * r }; };
      const c = { x: cx, y: cy }, s = trim(a, c, a.r + 3), t = trim(b, c, b.r + (e.directed ? 7 : 3));
      const f = n => Math.round(n * 10) / 10;
      out.push({ id: e.id, d: bend ? `M${f(s.x)} ${f(s.y)}Q${f(cx)} ${f(cy)} ${f(t.x)} ${f(t.y)}` : `M${f(s.x)} ${f(s.y)}L${f(t.x)} ${f(t.y)}`,
        mx: f(0.25 * a.x + 0.5 * cx + 0.25 * b.x), my: f(0.25 * a.y + 0.5 * cy + 0.25 * b.y) });
    }));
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
  // The centre when none was chosen this visit (decision D10 pending): the person with the most relations, party
  // members first on a tie, then by name — on the current campaign, the most connected party member.
  function defaultCenter(model) {
    if (!model || !model.graph) return null;
    const n = id => (model.graph.edgesOf.get(id) || []).length;
    const list = model.people.filter(p => n(p.id) > 0)
      .sort((a, b) => n(b.id) - n(a.id) || (a.kind === "pc" ? 0 : 1) - (b.kind === "pc" ? 0 : 1) || a.name.localeCompare(b.name, model.locale));
    return list.length ? list[0].id : null;
  }
  // The other person's side, a person's own words about the other, the direction as seen from `id`.
  const labelFrom = (edge, id) => (edge && edge.labels[id]) || "";

  return { extension, RELATION_TYPES, TYPES, FILTER_DEFAULTS, CERTAINTY_FILTERS, LAYOUT: L,
    build, validate, checkTranslations, normalizeFilters, isDefault, activeFilterCount, ego, applyFilters, expand, collapse,
    layout, edgeGeometry, nearestInDirection, relationsOf, edgesAmong, stats, graphHref, defaultCenter, labelFrom, otherEnd };
});
