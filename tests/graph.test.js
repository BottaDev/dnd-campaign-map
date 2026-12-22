// The relationship graph (js/chronicle-graph.js, docs/plans/RELATIONSHIP_GRAPH_PLAN.md): edges read from relations[]
// and factionIds only (never inferred), direction from the target's role, certainty, events; every validation code both
// ways; the ego network (expand / collapse), filters that never touch the data, a deterministic radial layout, arrow-key
// navigation, the read helpers for other features, both languages, the Taller keeping the new fields, performance.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, PCS, readText, loadRealData, loadContent } = require("./helpers");
const { baseView } = require("../tools/feature-modules.js");

// The base model before this module is loaded, to compare with the one built with it.
const realBuild = locale => Model.build(loadRealData(), { locale, t: I18N.createTranslator(locale),
  translations: { "es-AR": loadContent("es-AR") }, searchTs: I18N.LOCALES.map(l => I18N.createTranslator(l.code)) });
const baseline = realBuild("es-AR");
const baselineIssues = Model.validateData(loadRealData(), { translations: { "es-AR": loadContent("es-AR") } }).issues;
const G = require("../js/chronicle-graph.js");
I18N.extend("en", require("../locales/graph.en.js"));
I18N.extend("es-AR", require("../locales/graph.es-AR.js"));

// ── A small campaign with every kind of relation ────────────────────────────
const rel = (id, label, reverseLabel, more) => ({ id, label, reverseLabel, ...(more || {}) });
const fixture = () => ({
  characters: PCS.map(p => ({ ...p })), routes: {}, locations: [], quests: [],
  sessions: { 1: { title: "One", playedOn: "2026-01-01" }, 2: { title: "Two", playedOn: "2026-01-08" } },
  events: [
    { id: "e1", session: 1, campaignDay: 1, title: "First", summary: "s", characterIds: ["ereldra"] },
    { id: "e2", session: 2, campaignDay: 2, title: "Second", summary: "s", characterIds: ["ereldra"] },
  ],
  npcs: [
    { id: "diomedes", name: "Diomedes", category: "person", relations: [rel("ayante", "His student", "His master", { type: "mentorship", role: "student" })] },
    { id: "fungrim", name: "Fungrim", category: "person", relations: [
      rel("ereldra", "His friend", "Her friend", { type: "friend" }),
      rel("ashardalon", "Likely his patron", "Likely one of his warlocks", { type: "patronage", role: "patron", certainty: "suspected", eventIds: ["e2", "e1"] }),
    ] },
    { id: "ashardalon", name: "Ashardalon", category: "creature", relations: [rel("ereldra", "His warlock", "Her patron", { type: "patronage", role: "warlock" })] },
    { id: "pelor", name: "Pelor", category: "deity", relations: [
      rel("sorfon", "His devotee", "His god", { type: "devotion", role: "devotee" }),
      rel("ayante", "His devotee", "His god", { type: "devotion", role: "devotee" }),
    ] },
    { id: "elias", name: "Elías", category: "person", relations: [
      rel("ereldra", "The warlock he hunted", "Hunted her", { type: "enemy", role: "target" }),
      rel("ayante", "A fighter from a bar", "Remembers him from a bar", { type: "acquaintance" }),
    ] },
    { id: "guild", name: "The Guild", category: "faction" },
    { id: "tessa", name: "Tessa", category: "person", factionIds: ["guild"], relations: [rel("sorfon", "An old friend", "An old friend")] },
    { id: "loner", name: "Loner", category: "person" },
  ],
});
const content = () => ({ people: { fungrim: { relations: [{ label: "Su amigo", reverseLabel: "Su amiga" }, {}] } } });
const build = (raw, locale) => Model.build(raw || fixture(), { locale: locale || "en", translations: { "es-AR": content() } });
const issuesOf = raw => Model.validateData(raw, {}).issues.filter(i => /^graph\./.test(i.code || ""));
const codes = raw => issuesOf(raw).map(i => `${i.level}:${i.code}`);

test("1 · the base model is the same with the graph loaded; the real data gains no issue", () => {
  const withGraph = realBuild("es-AR"), keys = Object.keys(baseline);
  assert.deepStrictEqual(baseView(withGraph, keys), baseView(baseline, keys));
  assert.ok(withGraph.graph && !baseline.graph, "only the graph's namespace is new");
  assert.equal(withGraph.issues.length, baseline.issues.length);
  const now = Model.validateData(loadRealData(), { translations: { "es-AR": loadContent("es-AR") } }).issues;
  assert.deepEqual(now.filter(i => /^graph\./.test(i.code || "")), [], "the real relations pass every graph rule");
  assert.equal(now.length, baselineIssues.length);
});

test("2 · one edge per record, one per faction membership; derived ids; each side's own words", () => {
  const m = build(), E = id => m.graph.edgeById.get(id);
  assert.deepEqual(m.graph.edges.map(e => e.id), ["diomedes:0", "fungrim:0", "fungrim:1", "ashardalon:0", "pelor:0", "pelor:1", "elias:0", "elias:1", "tessa:0", "tessa@guild"]);
  assert.deepEqual(E("diomedes:0").labels, { diomedes: "His student", ayante: "His master" }, "label = the owner's side, reverseLabel = the target's");
  assert.deepEqual(E("tessa@guild"), { id: "tessa@guild", owner: "tessa", target: "guild", from: "guild", to: "tessa", directed: true, type: "membership", role: "member",
    certainty: "confirmed", labels: {}, eventIds: [], firstEventId: null, origin: "faction" });
  assert.equal(E("tessa:0").type, "unknown", "a record without a type is unclassified");
  assert.equal(E("tessa:0").directed, false);
  assert.deepEqual(m.graph.typesPresent, ["friend", "acquaintance", "patronage", "devotion", "mentorship", "enemy", "membership", "unknown"]);
  const sp = build(null, "es-AR");
  assert.deepEqual(sp.graph.edgeById.get("fungrim:0").labels, { fungrim: "Su amigo", ereldra: "Su amiga" }, "the model's language, like the base model's relations");
  assert.equal(sp.graph.edgeById.get("fungrim:1").labels.fungrim, "Likely his patron", "English where the overlay has nothing");
});

test("3 · direction from the target's role, whichever side stores the record", () => {
  const m = build(), E = id => m.graph.edgeById.get(id), dir = e => [e.from, e.to, e.directed];
  assert.deepEqual(dir(E("diomedes:0")), ["diomedes", "ayante", true], "mentor → student (role of the target: student)");
  assert.deepEqual(dir(E("fungrim:1")), ["ashardalon", "fungrim", true], "stored on the warlock, the patron is still the arrow's start");
  assert.deepEqual(dir(E("ashardalon:0")), ["ashardalon", "ereldra", true], "stored on the patron");
  assert.deepEqual(dir(E("elias:0")), ["elias", "ereldra", true], "enemy with a role: aggressor → target");
  assert.equal(E("fungrim:0").directed, false, "friendship is symmetric");
  assert.equal(E("fungrim:1").certainty, "suspected");
  assert.equal(E("pelor:0").certainty, "confirmed", "default certainty");
  // Optional direction without a role, and a required one missing: undirected.
  const raw = fixture();
  raw.npcs[4].relations[0] = rel("ereldra", "x", "y", { type: "enemy" });
  raw.npcs[2].relations[0] = rel("ereldra", "x", "y", { type: "patronage" });
  const m2 = build(raw);
  assert.equal(m2.graph.edgeById.get("elias:0").directed, false);
  assert.equal(m2.graph.edgeById.get("ashardalon:0").directed, false);
});

test("4 · reverse indexes: each person's relations from their side, each event's relations; events earliest first", () => {
  const m = build(), p = id => m.personById.get(id);
  assert.deepEqual(p("ereldra").relationEdges.map(r => [r.otherId, r.type, r.dir, r.label]), [
    ["fungrim", "friend", "none", "Her friend"], ["ashardalon", "patronage", "in", "Her patron"], ["elias", "enemy", "in", "Hunted her"]]);
  assert.deepEqual(p("ashardalon").relationEdges.map(r => [r.otherId, r.dir]), [["ereldra", "out"], ["fungrim", "out"]], "by type, then name");
  assert.deepEqual(p("guild").relationEdges.map(r => [r.otherId, r.type, r.dir]), [["tessa", "membership", "out"]]);
  assert.deepEqual(p("loner").relationEdges, []);
  assert.deepEqual(m.graph.edgeById.get("fungrim:1").eventIds, ["e1", "e2"], "in story order");
  assert.equal(m.graph.edgeById.get("fungrim:1").firstEventId, "e1");
  assert.deepEqual(m.eventById.get("e1").relationEdgeIds, ["fungrim:1"]);
  assert.deepEqual(m.eventById.get("e2").relationEdgeIds, ["fungrim:1"]);
  assert.equal(m.graph.edgesOf.get("loner"), undefined);
  assert.deepEqual(m.graph.stats, { edges: 10, relations: 9, memberships: 1, people: 10, isolated: 2, suspected: 1, directed: 7, untyped: 1, withEvents: 1,
    byType: { mentorship: 1, friend: 1, patronage: 2, devotion: 2, enemy: 1, acquaintance: 1, unknown: 1, membership: 1 } });
});

test("5 · validation: every code reported when it applies, and only then", () => {
  assert.deepEqual(codes(fixture()), [], "the fixture is clean");
  const mutate = fn => { const raw = fixture(); fn(raw); return codes(raw); };
  const npc = (raw, id) => raw.npcs.find(p => p.id === id);
  // Errors
  assert.deepEqual(mutate(r => { npc(r, "loner").relations = [rel("loner", "Myself", "")]; }), ["error:graph.self"]);
  assert.deepEqual(mutate(r => npc(r, "ashardalon").relations.push(rel("ereldra", "Again", "Again", { type: "patronage", role: "warlock" }))), ["error:graph.duplicate"]);
  assert.deepEqual(mutate(r => { r.characters[1].relations = [rel("ashardalon", "My patron", "His warlock", { type: "patronage", role: "patron" })]; }), ["error:graph.duplicate"], "either side");
  assert.deepEqual(mutate(r => { npc(r, "diomedes").relations[0].role = "teacher"; }), ["error:graph.badRole"]);
  assert.deepEqual(mutate(r => npc(r, "tessa").relations.push(rel("guild", "Member", "", { type: "membership", role: "member" }))), ["error:graph.membershipInRelations"]);
  assert.deepEqual(mutate(r => { npc(r, "fungrim").relations[1].eventIds = ["e1", "nope"]; }), ["error:graph.unknownEvent"]);
  // Warnings
  assert.deepEqual(mutate(r => { npc(r, "diomedes").relations[0].type = "rivalry"; }), ["warn:graph.unknownType"]);
  assert.deepEqual(mutate(r => { delete npc(r, "diomedes").relations[0].role; }), ["warn:graph.missingRole"]);
  assert.deepEqual(mutate(r => { npc(r, "fungrim").relations[0].role = "student"; }), ["warn:graph.roleOnSymmetric"]);
  assert.deepEqual(mutate(r => npc(r, "ashardalon").relations.push(rel("ereldra", "x", "y", { type: "patronage", role: "patron" }))), ["warn:graph.contradiction"], "opposite directions");
  assert.deepEqual(mutate(r => npc(r, "ashardalon").relations.push(rel("ereldra", "x", "y", { type: "patronage", role: "warlock", certainty: "suspected" }))), ["warn:graph.contradiction"], "confirmed and suspected");
  assert.deepEqual(mutate(r => { npc(r, "pelor").relations[0].certainty = "maybe"; }), ["warn:graph.badCertainty"]);
  assert.deepEqual(mutate(r => { npc(r, "fungrim").relations[1].eventIds = ["e1", "e1"]; }), ["warn:graph.dupEvent"]);
  // Not duplicates: two different types between one pair, or untyped records (they may say different things).
  assert.deepEqual(mutate(r => npc(r, "fungrim").relations.push(rel("ereldra", "Once loved", "Once loved", { type: "romance" }))), []);
  assert.deepEqual(mutate(r => npc(r, "tessa").relations.push(rel("sorfon", "Another thing", "Another thing"))), []);
  // Messages name the file, the person, the record and the other end.
  const raw = fixture(); npc(raw, "diomedes").relations[0].role = "teacher";
  assert.match(issuesOf(raw)[0].msg, /^npcs\.json: "diomedes" relation #1 \(→ "ayante"\): "teacher" is not a role of "mentorship"/);
  // Translations: only label / reverseLabel are translated.
  const tr = Model.validateData(fixture(), { translations: { "es-AR": { people: { fungrim: { relations: [{ label: "x", type: "amistad" }, {}] } } } } }).issues;
  assert.deepEqual(tr.filter(i => /^graph\./.test(i.code || "")).map(i => i.code), ["graph.translatedField"]);
  assert.match(tr.find(i => i.code === "graph.translatedField").msg, /^i18n\/es-AR: people "fungrim" relation #1: "type" is never translated/);
  assert.deepEqual(Model.validateData(fixture(), { translations: { "es-AR": content() } }).issues.filter(i => /^graph\./.test(i.code || "")), []);
});

test("6 · ego network: the centre's real relations, expanding adds the next ring once, collapsing removes only what hung from it", () => {
  const m = build();
  const v = G.ego(m, "ereldra", []);
  assert.deepEqual(v.nodes.map(n => [n.id, n.ring, n.parentId]), [["ereldra", 0, null], ["fungrim", 1, "ereldra"], ["ashardalon", 1, "ereldra"], ["elias", 1, "ereldra"]],
    "ring 1 by the type of the tie, then name");
  assert.deepEqual(v.edges.map(e => e.id).sort(), ["ashardalon:0", "elias:0", "fungrim:0", "fungrim:1"], "every edge between visible people (a chord too)");
  assert.equal(v.nodes.find(n => n.id === "elias").hiddenCount, 1, "+1: Ayante");
  const v2 = G.ego(m, "ereldra", G.expand([], "elias"));
  assert.deepEqual(v2.nodes.filter(n => n.ring === 2).map(n => [n.id, n.parentId]), [["ayante", "elias"]]);
  const v3 = G.ego(m, "ereldra", ["elias", "ayante"]);
  assert.deepEqual(v3.nodes.filter(n => n.ring === 3).map(n => n.id), ["pelor", "diomedes"], "devotion before mentorship");
  assert.equal(new Set(v3.nodes.map(n => n.id)).size, v3.nodes.length, "no person twice");
  assert.deepEqual(G.collapse(m, "ereldra", ["elias", "ayante", "fungrim"], "elias"), ["fungrim"], "Ayante hung from Elías: forgotten with it");
  assert.deepEqual(G.collapse(m, "ereldra", ["elias", "ayante"], "ayante"), ["elias"]);
  assert.deepEqual(G.expand(["a"], "a"), ["a"]);
  assert.equal(G.ego(m, "nobody", []), null);
  assert.deepEqual(G.ego(m, "loner", []).nodes.map(n => n.id), ["loner"]);
  assert.deepEqual(G.ego(m, "ereldra", ["loner", "ereldra"]).expanded, [], "expansions of people not shown are ignored");
});

test("7 · filters change what is shown, never the data; the centre stays; cut-off people go; clearing returns to the start", () => {
  const m = build(), before = JSON.stringify(m.graph.edges), base = G.ego(m, "ereldra", ["elias", "ayante"]);
  const only = f => G.applyFilters(base, f, m).nodes.map(n => n.id).sort();
  assert.deepEqual(only({ types: ["enemy"] }), ["elias", "ereldra"]);
  assert.deepEqual(only({ certainty: "suspected" }), ["ereldra"], "the centre is always kept");
  assert.deepEqual(only({ categories: ["deity", "party"] }), ["ereldra"], "people only reachable through hidden ones are pruned");
  assert.deepEqual(only({ categories: ["person"] }), ["elias", "ereldra", "fungrim"]);
  const party = G.applyFilters(base, { party: true }, m);
  assert.equal(party.edges.some(e => e.id === "fungrim:1"), false, "Fungrim ↔ Ashardalon touches no party member");
  assert.equal(party.edges.length, base.edges.length - 1);
  const f = G.applyFilters(base, { types: ["enemy"] }, m);
  assert.deepEqual(f.hidden, { nodes: base.nodes.length - 2, edges: base.edges.length - 1 });
  const fac = G.applyFilters(G.ego(m, "sorfon", ["tessa"]), { factions: ["guild"] }, m);
  assert.deepEqual(fac.nodes.map(n => n.id).sort(), ["guild", "sorfon", "tessa"], "a faction and its members");
  assert.equal(JSON.stringify(m.graph.edges), before, "the model is untouched");
  assert.equal(G.isDefault({}), true);
  assert.equal(G.isDefault({ types: ["enemy"] }), false);
  assert.deepEqual(G.normalizeFilters({ certainty: "nope", types: "x", party: 1 }), { ...G.FILTER_DEFAULTS });
  assert.equal(G.activeFilterCount({ types: ["a", "b"], certainty: "suspected", party: true }), 4);
  assert.deepEqual(G.applyFilters(base, { ...G.FILTER_DEFAULTS }, m).nodes, base.nodes, "cleared = the unfiltered view");
});

test("8 · layout: deterministic, inside its square, nodes never overlapping, ring 1 still when a node expands", () => {
  const m = build(), v = G.ego(m, "ereldra", []), a = G.layout(v, m), b = G.layout(G.ego(m, "ereldra", []), m);
  assert.deepEqual([...a.nodes], [...b.nodes]);
  assert.equal(a.nodes.get("ereldra").x, a.size / 2);
  assert.equal(Math.round(a.nodes.get("fungrim").x), a.size / 2, "the first of ring 1 straight above the centre");
  assert.ok(a.nodes.get("fungrim").y < a.size / 2);
  const big = G.ego(m, "ereldra", ["elias", "ayante", "fungrim", "ashardalon"]), lb = G.layout(big, m), pts = [...lb.nodes.values()];
  pts.forEach(p => { assert.ok(p.x - p.r >= 0 && p.x + p.r <= lb.size && p.y - p.r >= 0 && p.y + p.r <= lb.size, "in bounds"); });
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++)
    assert.ok(Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) >= 2 * G.LAYOUT.nodeR, "no two nodes overlap");
  const off = (p, s) => [Math.round(p.x - s / 2), Math.round(p.y - s / 2)];
  ["fungrim", "ashardalon", "elias"].forEach(id => assert.deepEqual(off(lb.nodes.get(id), lb.size), off(a.nodes.get(id), a.size), `${id} did not move`));
  // Edges: chords trimmed at the rims; two edges between one pair drawn apart.
  const geo = G.edgeGeometry(big, lb), byId = new Map(geo.map(x => [x.id, x]));
  assert.equal(geo.length, big.edges.length);
  assert.match(byId.get("elias:0").d, /^M[\d.]+ [\d.]+L/);
  const raw = fixture(); raw.npcs[1].relations.push(rel("ereldra", "Once", "Once", { type: "romance" }));
  const m2 = build(raw), v2 = G.ego(m2, "ereldra", []), g2 = G.edgeGeometry(v2, G.layout(v2, m2));
  const pair = g2.filter(x => /^fungrim:[02]$/.test(x.id));
  assert.equal(pair.length, 2);
  assert.notEqual(pair[0].d, pair[1].d, "parallel edges are curves side by side");
  assert.ok(pair.every(x => /Q/.test(x.d)));
});

test("9 · arrow keys: the nearest person in that direction", () => {
  const pos = new Map([["c", { x: 0, y: 0 }], ["up", { x: 2, y: -10 }], ["far", { x: 0, y: -30 }], ["right", { x: 10, y: 1 }], ["diag", { x: 8, y: -9 }]]);
  assert.equal(G.nearestInDirection(pos, "c", 0, -1), "up");
  assert.equal(G.nearestInDirection(pos, "c", 1, 0), "right");
  assert.equal(G.nearestInDirection(pos, "c", -1, 0), null, "nothing to the left");
  assert.equal(G.nearestInDirection(pos, "up", 0, 1), "c");
  assert.equal(G.nearestInDirection(pos, "nope", 0, 1), null);
});

test("10 · read helpers for other features: relationsOf, edgesAmong, stats, graphHref, default centre", () => {
  const m = build();
  assert.deepEqual(G.relationsOf(m, "ereldra").map(r => [r.other.id, r.edge.type, r.label]), [["fungrim", "friend", "Her friend"], ["ashardalon", "patronage", "Her patron"], ["elias", "enemy", "Hunted her"]]);
  assert.deepEqual(G.relationsOf(m, "ereldra", { types: ["enemy"] }).map(r => r.other.id), ["elias"]);
  assert.deepEqual(G.relationsOf(m, "nobody"), []);
  assert.deepEqual(G.edgesAmong(m, ["ereldra", "fungrim", "ashardalon"]).map(e => e.id), ["fungrim:0", "fungrim:1", "ashardalon:0"]);
  assert.equal(G.stats(m), m.graph.stats);
  assert.equal(G.graphHref("sorfon"), "#/characters/graph/sorfon");
  assert.equal(G.graphHref(), "#/characters/graph");
  assert.equal(G.defaultCenter(m), "ayante", "the most connected (3 relations), party first on a tie");
  assert.equal(G.labelFrom(m.graph.edgeById.get("diomedes:0"), "ayante"), "His master");
});

test("11 · the real campaign: 43 recorded relations, 4 memberships, all unclassified until the DM reviews them (D10)", () => {
  const m = realBuild("en");
  assert.equal(m.graph.stats.relations, 43);
  assert.equal(m.graph.stats.memberships, 4);
  assert.equal(m.graph.stats.untyped, 43);
  assert.equal(G.defaultCenter(m), "sorfon");
  const v = G.ego(m, "sorfon", []);
  assert.equal(v.nodes.filter(n => n.ring === 1).length, 8, "Sorfon's eight direct relations");
  assert.equal(v.nodes.find(n => n.id === "ayante").hiddenCount, 2);
  const v2 = G.ego(m, "sorfon", ["ayante"]);
  assert.deepEqual(v2.nodes.filter(n => n.parentId === "ayante").map(n => n.id).sort(), ["diomedes", "elias"], "no second Pelor or Melissa");
  // Every relation from each side, as the character pages list them.
  m.people.forEach(p => assert.equal(p.relationEdges.filter(r => r.type !== "membership").length, p.relations.length, `${p.id}: the same relations as its page`));
});

test("12 · both languages: identical keys, a label for every type and role, every key the view uses", () => {
  const en = require("../locales/graph.en.js"), es = require("../locales/graph.es-AR.js");
  const keys = (o, p = "") => Object.entries(o).flatMap(([k, v]) => v && typeof v === "object" && !("other" in v) ? keys(v, `${p}${k}.`) : [`${p}${k}`]).sort();
  assert.deepEqual(keys(es), keys(en));
  const roles = [...new Set(G.TYPES.flatMap(t => G.RELATION_TYPES[t].roles))];
  const used = [...readText("js/chronicle-graph-view.js").matchAll(/\bt\("([\w.]+)"/g)].map(x => x[1]);
  assert.ok(used.length > 40, "the view's keys were found");
  for (const code of ["en", "es-AR"]) {
    const t = I18N.createTranslator(code), missing = [];
    const need = k => { if (t(k) === k) missing.push(k); };
    G.TYPES.forEach(k => need(`graph.type.${k}`));
    roles.forEach(k => need(`graph.role.${k}`));
    G.CERTAINTY_FILTERS.forEach(k => need(`graph.certainty.${k}`));
    Object.keys(Model.PERSON_CATEGORIES).forEach(k => { need(`personCategory.${k}`); need(`personCategoryOne.${k}`); });
    used.forEach(need);
    assert.deepEqual(missing, [], code);
  }
  assert.equal(I18N.createTranslator("es-AR")("graph.type.patronage"), "Patronazgo");
  assert.equal(I18N.createTranslator("en")("graph.find.count", { shown: 1, count: 3 }), "1 of 3 matches are in the graph");
});

test("13 · the Taller keeps the new relation fields (edit, translate, reorder, rename, export in the file's own layout)", () => {
  const Ed = require("../js/chronicle-editor.js");
  const raw = fixture(), base = { raw, content: { locale: "es-AR", people: {} } };
  const want = raw.npcs[1].relations.map(r => ({ ...r }));
  let p = Ed.publishedPair(base, "npc", "fungrim");
  p = Ed.withText(p, ["relations", 0, "label"], "es", "Su amigo");
  p = Ed.withText(p, ["relations", 1, "label"], "en", "Likely his patron, the dragon");
  p = Ed.withList(p, ["relations"], "move", 1, -1);
  p = Ed.withList(p, ["relations"], "add", null, { id: "sorfon", label: "New", reverseLabel: "New" });
  const d = Ed.putRecord(Ed.emptyDraft(base), base, "npc", "fungrim", p);
  const applied = Ed.applyDraft(base, d), out = applied.raw.npcs.find(x => x.id === "fungrim").relations;
  assert.deepEqual(out[0], { ...want[1], label: "Likely his patron, the dragon" }, "type, role, certainty, eventIds kept");
  assert.deepEqual(Object.keys(out[0]), Object.keys(want[1]), "in their order");
  assert.deepEqual(out[1], want[0]);
  assert.deepEqual(out[2], { id: "sorfon", label: "New", reverseLabel: "New" }, "added in the Taller: unclassified");
  assert.deepEqual(applied.content.people.fungrim.relations[1], { label: "Su amigo" }, "the translation moved with its record");
  const p2 = Ed.withList(p, ["relations"], "remove", 2);
  assert.deepEqual(Ed.applyDraft(base, Ed.putRecord(Ed.emptyDraft(base), base, "npc", "fungrim", p2)).raw.npcs.find(x => x.id === "fungrim").relations.slice(0, 2), [out[0], out[1]]);
  // A new person renamed: relations pointing at them follow and keep their fields.
  let d2 = Ed.putRecord(Ed.emptyDraft(base), base, "npc", "new-one", { en: { id: "new-one", name: "New one", category: "person" }, es: null });
  d2 = Ed.putRecord(d2, base, "npc", "fungrim", { en: { ...raw.npcs[1], relations: [...raw.npcs[1].relations, { id: "new-one", label: "a", reverseLabel: "b", type: "ally" }] }, es: null });
  d2 = Ed.renameNew(d2, "npc", "new-one", "newer-one");
  assert.deepEqual(d2.changes.npc.fungrim.en.relations[2], { id: "newer-one", label: "a", reverseLabel: "b", type: "ally" });
  // Export: npcs.json's compact layout (a relation with eventIds spread over lines), read back exactly; still valid.
  const npcs = Ed.exportFiles(base, d).find(f => f.file === "npcs");
  assert.ok(npcs, "npcs.json is exported");
  assert.deepEqual(JSON.parse(npcs.text).find(x => x.id === "fungrim").relations[0].eventIds, ["e2", "e1"]);
  assert.equal(Ed.serialize("npcs", JSON.parse(npcs.text)), npcs.text, "the layout round-trips");
  assert.deepEqual(codes(applied.raw), []);
});

test("14 · performance: 300 people and 600 relations build, filter and lay out in well under 10 ms", () => {
  const n = 300, npcs = [];
  let seed = 7; const rnd = k => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % k; };
  const types = ["friend", "enemy", "devotion", "patronage", "family", "acquaintance"];
  for (let i = 0; i < n; i++) npcs.push({ id: `p${i}`, name: `Person ${i}`, category: i % 10 === 0 ? "faction" : "person", relations: [] });
  for (let k = 0; k < 600; k++) {
    const a = rnd(n); let b = rnd(n); if (b === a) b = (a + 1) % n;
    const type = types[k % types.length], spec = G.RELATION_TYPES[type];
    npcs[a].relations.push({ id: `p${b}`, label: "l", reverseLabel: "r", type, ...(spec.direction === "required" ? { role: spec.roles[1] } : {}) });
  }
  const raw = { characters: [], routes: {}, events: [], sessions: {}, quests: [], npcs }, m = Model.build(raw);
  assert.equal(m.graph.edges.length, 600);
  const run = () => {
    G.build(m, raw, null);
    const exp = m.graph.edges.slice(0, 12).map(e => e.to);
    const v = G.applyFilters(G.ego(m, "p1", exp), { types: ["friend", "enemy", "devotion", "patronage"] }, m);
    G.edgeGeometry(v, G.layout(v, m));
    return v;
  };
  run();
  const times = [];
  for (let i = 0; i < 15; i++) { const t0 = process.hrtime.bigint(); run(); times.push(Number(process.hrtime.bigint() - t0) / 1e6); }
  times.sort((a, b) => a - b);
  assert.ok(times[7] < 10, `median ${times[7].toFixed(2)} ms`);
});
