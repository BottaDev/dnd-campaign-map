// The relationship graph (js/chronicle-graph.js, docs/graph.md): edges read from relations[] and factionIds only (never
// inferred), direction from the target's role, certainty, events, what happened to a tie (changes → its state); every
// validation code both ways; the ego network (expand / collapse), filters that never touch the data and only offer what
// leaves something, the same people and ties in words as drawn, a deterministic radial layout nobody overlaps in, lines
// and their words clear of other people, arrow-key navigation, the read helpers for other features, both languages, the
// Taller keeping the new fields, performance; the small map on a person's page: who is on it and in what order, a doubt
// never lost by a shorter label, nobody on anybody at any width.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, PCS, readText, loadFrozenData, loadFrozenContent, buildFrozen, buildReal } = require("./helpers");
const { baseView } = require("../tools/feature-modules.js");

// The base model before this module is loaded, to compare with the one built with it.
const realBuild = locale => Model.build(loadFrozenData(), { locale, t: I18N.createTranslator(locale),
  translations: { "es-AR": loadFrozenContent("es-AR") }, searchTs: I18N.LOCALES.map(l => I18N.createTranslator(l.code)) });
const baseline = realBuild("es-AR");
const baselineIssues = Model.validateData(loadFrozenData(), { translations: { "es-AR": loadFrozenContent("es-AR") } }).issues;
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
    { id: "ashardalon", name: "Ashardalon", category: "creature", relations: [rel("ereldra", "His warlock", "Her patron", { type: "patronage", role: "client" })] },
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
// Every person with relations has their pairs (an empty one = English): graph.untranslated is tested on its own.
const content = () => ({ people: { ...Object.fromEntries(fixture().npcs.filter(p => p.relations).map(p => [p.id, { relations: p.relations.map(() => ({})) }])),
  fungrim: { relations: [{ label: "Su amigo", reverseLabel: "Su amiga" }, {}] } } });
const build = (raw, locale) => Model.build(raw || fixture(), { locale: locale || "en", translations: { "es-AR": content() } });
const issuesOf = raw => Model.validateData(raw, {}).issues.filter(i => /^graph\./.test(i.code || ""));
const codes = raw => issuesOf(raw).map(i => `${i.level}:${i.code}`);
// The real campaign with every relation given a type in turn (not a reading of it: only to fill lines, words and filters).
const typedReal = () => {
  const raw = loadFrozenData(), types = G.TYPES.filter(t => !G.RELATION_TYPES[t].derived && t !== "unknown"); let k = 0;
  [...raw.characters, ...raw.npcs].forEach(p => (p.relations || []).forEach(r => {
    const type = types[k++ % types.length], spec = G.RELATION_TYPES[type];
    Object.assign(r, { type, ...(spec.roles.length ? { role: spec.roles[1] } : {}), ...(k % 5 ? {} : { certainty: "suspected" }) });
  }));
  return Model.build(raw, { locale: "en" });
};
const listed = view => {                                       // the list of a view → its people and its ties
  const people = [view.center], ties = [], walk = xs => xs.forEach(x => { people.push(x.id); ties.push(...x.ties.map(e => e.id)); walk(x.kids); }), l = G.listOf(view);
  walk(l.tree); ties.push(...l.between.map(e => e.id));
  return { people: people.sort(), ties: ties.sort() };
};
const centres = m => m.people.filter(p => p.relationEdges.length).map(p => p.id);

test("1 · the base model is the same with the graph loaded; the real data gains no issue", () => {
  const withGraph = realBuild("es-AR"), keys = Object.keys(baseline);
  assert.deepStrictEqual(baseView(withGraph, keys), baseView(baseline, keys));
  assert.ok(withGraph.graph && !baseline.graph, "only the graph's namespace is new");
  assert.equal(withGraph.issues.length, baseline.issues.length);
  const now = Model.validateData(loadFrozenData(), { translations: { "es-AR": loadFrozenContent("es-AR") } }).issues;
  assert.deepEqual(now.filter(i => /^graph\./.test(i.code || "")), [], "the real relations pass every graph rule");
  assert.equal(now.length, baselineIssues.length);
});

test("2 · one edge per record, one per faction membership; derived ids; each side's own words", () => {
  const m = build(), E = id => m.graph.edgeById.get(id);
  assert.deepEqual(m.graph.edges.map(e => e.id), ["diomedes:0", "fungrim:0", "fungrim:1", "ashardalon:0", "pelor:0", "pelor:1", "elias:0", "elias:1", "tessa:0", "tessa@guild"]);
  assert.deepEqual(E("diomedes:0").labels, { diomedes: "His student", ayante: "His master" }, "label = the owner's side, reverseLabel = the target's");
  assert.deepEqual(E("tessa@guild"), { id: "tessa@guild", owner: "tessa", target: "guild", from: "tessa", to: "guild", directed: true, type: "membership", role: "faction",
    certainty: "confirmed", labels: {}, eventIds: [], firstEventId: null, sessions: [], changes: [], state: null, origin: "faction" });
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
  assert.deepEqual(dir(E("pelor:0")), ["sorfon", "pelor", true], "devotion starts at the one devoted, though the god stores it");
  assert.deepEqual(dir(E("tessa@guild")), ["tessa", "guild", true], "membership at the member");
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

test("3b · one convention: the arrow starts at whoever does what the word says, for every kind of tie, and the sentence reads the same way", () => {
  const starts = { family: "parent", patronage: "patron", devotion: "devotee", service: "servant", mentorship: "mentor", protection: "protector", binding: "binder", enemy: "aggressor", membership: "member" };
  const directed = G.TYPES.filter(k => G.RELATION_TYPES[k].direction !== "none");
  assert.deepEqual(directed.map(k => [k, G.RELATION_TYPES[k].roles[0]]), directed.map(k => [k, starts[k]]));
  for (const code of ["en", "es-AR"]) directed.forEach(k => {
    const s = I18N.createTranslator(code)(`graph.sentence.${k}`, { from: "AAA", to: "BBB" });
    assert.match(s, /AAA.*BBB/, `${code} ${k}: from the arrow's start to its end`);
  });
  // The campaign's own ties of the kinds that could be read either way.
  const m = realBuild("es-AR"), goes = (id, from, to) => { const e = m.graph.edgeById.get(id); assert.deepEqual([e.from, e.to], [from, to], id); };
  const between = (a, b, type) => m.graph.edges.find(e => e.type === type && [e.from, e.to].sort().join() === [a, b].sort().join()).id;
  goes(between("pelor", "sorfon", "devotion"), "sorfon", "pelor");
  goes(between("raven-queen", "vaxildan", "service"), "vaxildan", "raven-queen");
  goes(between("raven-queen", "mortis", "patronage"), "raven-queen", "mortis");
  goes(between("dargan", "sorfon", "family"), "dargan", "sorfon");
  m.graph.edges.filter(e => e.type === "membership").forEach(e => assert.equal(m.personById.get(e.to).category, "faction", `${e.id} ends at the faction`));
});

test("4 · reverse indexes: each person's relations from their side, each event's relations; events earliest first", () => {
  const m = build(), p = id => m.personById.get(id);
  assert.deepEqual(p("ereldra").relationEdges.map(r => [r.otherId, r.type, r.dir, r.label]), [
    ["fungrim", "friend", "none", "Her friend"], ["ashardalon", "patronage", "in", "Her patron"], ["elias", "enemy", "in", "Hunted her"]]);
  assert.deepEqual(p("ashardalon").relationEdges.map(r => [r.otherId, r.dir]), [["ereldra", "out"], ["fungrim", "out"]], "by type, then name");
  assert.deepEqual(p("guild").relationEdges.map(r => [r.otherId, r.type, r.dir]), [["tessa", "membership", "in"]]);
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
  assert.deepEqual(mutate(r => npc(r, "ashardalon").relations.push(rel("ereldra", "Again", "Again", { type: "patronage", role: "client" }))), ["error:graph.duplicate"]);
  assert.deepEqual(mutate(r => { r.characters[1].relations = [rel("ashardalon", "My patron", "His warlock", { type: "patronage", role: "patron" })]; }), ["error:graph.duplicate"], "either side");
  assert.deepEqual(mutate(r => { npc(r, "diomedes").relations[0].role = "teacher"; }), ["error:graph.badRole"]);
  assert.deepEqual(mutate(r => npc(r, "tessa").relations.push(rel("guild", "Member", "", { type: "membership", role: "member" }))), ["error:graph.membershipInRelations"]);
  assert.deepEqual(mutate(r => { npc(r, "fungrim").relations[1].eventIds = ["e1", "nope"]; }), ["error:graph.unknownEvent"]);
  const changed = changes => mutate(r => { npc(r, "fungrim").relations[0].changes = changes; });
  assert.deepEqual(changed([{ eventId: "e1", kind: "start" }, { eventId: "e2", kind: "end" }]), []);
  assert.deepEqual(changed([]), []);
  assert.deepEqual(changed([{ eventId: "nope", kind: "start" }]), ["error:graph.unknownEvent"]);
  assert.deepEqual(changed([{ kind: "start" }]), ["error:graph.badChange"], "every change is in an event");
  assert.deepEqual(changed([{ eventId: "e1", kind: "divorce" }]), ["error:graph.badChange"]);
  assert.deepEqual(changed([{ eventId: "e1" }]), ["error:graph.badChange"]);
  assert.deepEqual(changed({ eventId: "e1", kind: "start" }), ["error:graph.badChange"], "not a list");
  assert.deepEqual(changed([{ eventId: "e1", kind: "strengthen" }, { eventId: "e2", kind: "nature" }]), []);
  assert.deepEqual(mutate(r => { npc(r, "fungrim").relations[0].sessions = [1, 2]; }), []);
  assert.deepEqual(mutate(r => { npc(r, "fungrim").relations[0].sessions = [1, 9]; }), ["error:graph.unknownSession"]);
  // Only a suspected tie can be confirmed or ruled out (fungrim's second relation is; the first is not).
  ["confirm", "refute"].forEach(kind => {
    assert.deepEqual(changed([{ eventId: "e2", kind }]), ["warn:graph.notSuspected"], kind);
    assert.deepEqual(mutate(r => { npc(r, "fungrim").relations[1].changes = [{ eventId: "e2", kind }]; }), [], kind);
  });
  // Warnings
  assert.deepEqual(mutate(r => { npc(r, "diomedes").relations[0].type = "rivalry"; }), ["warn:graph.unknownType"]);
  assert.deepEqual(mutate(r => { delete npc(r, "diomedes").relations[0].role; }), ["warn:graph.missingRole"]);
  assert.deepEqual(mutate(r => { npc(r, "fungrim").relations[0].role = "student"; }), ["warn:graph.roleOnSymmetric"]);
  assert.deepEqual(mutate(r => npc(r, "ashardalon").relations.push(rel("ereldra", "x", "y", { type: "patronage", role: "patron" }))), ["warn:graph.contradiction"], "opposite directions");
  assert.deepEqual(mutate(r => npc(r, "ashardalon").relations.push(rel("ereldra", "x", "y", { type: "patronage", role: "client", certainty: "suspected" }))), ["warn:graph.contradiction"], "confirmed and suspected");
  assert.deepEqual(mutate(r => { npc(r, "pelor").relations[0].certainty = "maybe"; }), ["warn:graph.badCertainty"]);
  assert.deepEqual(mutate(r => { npc(r, "fungrim").relations[1].eventIds = ["e1", "e1"]; }), ["warn:graph.dupEvent"]);
  // Not duplicates: two different types between one pair, or untyped records (they may say different things).
  assert.deepEqual(mutate(r => npc(r, "fungrim").relations.push(rel("ereldra", "Once loved", "Once loved", { type: "romance" }))), []);
  assert.deepEqual(mutate(r => npc(r, "tessa").relations.push(rel("sorfon", "Another thing", "Another thing"))), []);
  // The approved vocabulary: a rivalry has no direction; a magical bond may go without one.
  assert.deepEqual(mutate(r => { r.npcs.push({ id: "x", name: "X", category: "person", relations: [rel("sorfon", "a", "b", { type: "rival" }), rel("ayante", "a", "b", { type: "binding" }), rel("ereldra", "a", "b", { type: "binding", role: "bound" })] }); }), []);
  assert.deepEqual(mutate(r => { npc(r, "ashardalon").relations[0].role = "warlock"; }), ["error:graph.badRole"], "the role's name is client");
  // Messages name the file, the person, the record and the other end.
  const raw = fixture(); npc(raw, "diomedes").relations[0].role = "teacher";
  assert.match(issuesOf(raw)[0].msg, /^npcs\.json: "diomedes" relation #1 \(→ "ayante"\): "teacher" is not a role of "mentorship"/);
  // Translations: only label / reverseLabel are translated.
  const translated = fn => { const c = content(); fn(c.people); return Model.validateData(fixture(), { translations: { "es-AR": c } }).issues; };
  const graphOnly = issues => issues.filter(i => /^graph\./.test(i.code || "")), tr = graphOnly(translated(c => Object.assign(c.fungrim.relations[0], { type: "amistad", changes: [] })));
  assert.deepEqual(tr.map(i => i.code), ["graph.translatedField", "graph.translatedField"]);
  assert.match(tr[0].msg, /^i18n\/es-AR: people "fungrim" relation #1: "type" is never translated/);
  assert.deepEqual(graphOnly(translated(() => {})), []);
  // A list of another length: the base model already says so; no list at all where others have theirs: graph.untranslated.
  const short = translated(c => c.fungrim.relations.pop());
  assert.ok(short.some(i => /fungrim.*relations.*has 1 entries.*has 2/.test(i.msg)), "a different length is reported");
  assert.deepEqual(graphOnly(short), []);
  const none = graphOnly(translated(c => { delete c.fungrim; delete c.tessa; }));
  assert.deepEqual(none.map(i => [i.level, i.code]), [["warn", "graph.untranslated"]], "once, naming them");
  assert.match(none[0].msg, /"fungrim", "tessa": relations without their pairs/);
  assert.deepEqual(graphOnly(Model.validateData(fixture(), { translations: { "es-AR": { people: {} } } }).issues), [], "relations not translated at all: nothing to compare");
});

test("5b · changes: in story order, each event evidence of the tie; the last one says what became of it", () => {
  const state = changes => { const raw = fixture(); raw.npcs[1].relations[0].changes = changes; return build(raw).graph.edgeById.get("fungrim:0"); };
  const e = state([{ eventId: "e2", kind: "betrayal" }, { eventId: "e1", kind: "start" }]);
  assert.deepEqual(e.changes, [{ eventId: "e1", kind: "start" }, { eventId: "e2", kind: "betrayal" }]);
  assert.equal(e.state, "past");
  assert.deepEqual(e.eventIds, ["e1", "e2"], "an event named only in a change is evidence too");
  assert.equal(e.firstEventId, "e1");
  const last = { start: "current", strengthen: "current", strain: "strained", break: "past", betrayal: "past", reconciliation: "current", end: "past", nature: "current", confirm: null, refute: "refuted" };
  assert.deepEqual(G.CHANGE_KINDS, Object.keys(last));
  Object.entries(last).forEach(([kind, want]) => assert.equal(state([{ eventId: "e2", kind }]).state, want, kind));
  assert.equal(state([{ eventId: "e1", kind: "break" }, { eventId: "e2", kind: "reconciliation" }]).state, "current", "mended");
  assert.equal(state(undefined).state, null, "nothing recorded, nothing said");
  assert.deepEqual(state([{ eventId: "nope", kind: "end" }, { eventId: "e1", kind: "?" }, null]).changes, [], "invalid ones are left out");
  const m = build((() => { const raw = fixture(); raw.npcs[1].relations[0].changes = [{ eventId: "e1", kind: "start" }]; return raw; })());
  assert.ok(m.eventById.get("e1").relationEdgeIds.includes("fungrim:0"), "and the event knows the relation");
});

test("5c · a hypothesis settled: confirmed keeps what is known of the tie; ruled out is never shown as confirmed; the logs that say a tie", () => {
  const edge = (changes, more) => { const raw = fixture(); Object.assign(raw.npcs[1].relations[1], { changes }, more); return build(raw).graph.edgeById.get("fungrim:1"); };
  const said = (...kinds) => { const e = edge(kinds.map((kind, i) => ({ eventId: i ? "e2" : "e1", kind }))); return [e.certainty, e.state]; };
  assert.deepEqual(said(), ["suspected", null]);
  assert.deepEqual(said("start"), ["suspected", "current"], "a change does not confirm it by itself");
  assert.deepEqual(said("confirm"), ["confirmed", null]);
  assert.deepEqual(said("strain", "confirm"), ["confirmed", "strained"]);
  assert.deepEqual(said("confirm", "end"), ["confirmed", "past"]);
  assert.deepEqual(said("refute"), ["suspected", "refuted"], "not confirmed, and settled");
  assert.deepEqual(said("confirm", "refute"), ["suspected", "refuted"], "the last word counts");
  assert.deepEqual(said("refute", "confirm"), ["confirmed", null]);
  assert.deepEqual(edge([], { sessions: [2, 1, 2, 9] }).sessions, [1, 2], "once each, in order; unknown ones left out");
  assert.deepEqual(edge([], {}).sessions, []);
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

test("7 · filters change what is shown, never the data: the ties that pass, the people they join, the centre; clearing returns to the start", () => {
  const m = build(), before = JSON.stringify(m.graph.edges), base = G.ego(m, "ereldra", ["elias", "ayante"]);
  const only = f => G.applyFilters(base, f, m).nodes.map(n => n.id).sort();
  assert.deepEqual(only({ types: ["enemy"] }), ["elias", "ereldra"]);
  assert.deepEqual(only({ types: ["romance"] }), ["ereldra"], "the centre is always kept");
  assert.deepEqual(only({ certainty: "suspected" }), ["ashardalon", "ereldra", "fungrim"], "a tie between two others on the view is still a tie on it");
  assert.deepEqual(only({ categories: ["deity", "party"] }), ["ayante", "ereldra", "pelor"], "people whose way to the centre is hidden stay, with the tie that passes");
  // Everyone still hangs from someone, ring by ring; a cut-off group from the centre, without a tie.
  const cut = G.applyFilters(base, { types: ["devotion", "mentorship"] }, m);
  assert.deepEqual(cut.nodes.map(n => [n.id, n.ring, n.parentId]), [["ereldra", 0, null], ["ayante", 1, "ereldra"], ["pelor", 2, "ayante"], ["diomedes", 2, "ayante"]]);
  assert.deepEqual(cut.edges.map(e => e.id), ["diomedes:0", "pelor:1"]);
  assert.equal(cut.nodes.find(n => n.id === "pelor").hiddenCount, 1, "+1 = what expanding adds under these filters (Sorfon)");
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

test("7b · what is offered as a filter always leaves something, exactly as many ties as it says", () => {
  const m = build(), v = G.ego(m, "ereldra", []), o = G.filterOptions(v, m);
  assert.deepEqual(o, { categories: ["person", "creature"], types: { friend: 1, patronage: 2, enemy: 1 }, certainty: true, party: true, factions: [] }, "no other party member there: that chip would leave nothing");
  assert.equal(G.filterOptions(G.ego(m, "diomedes", []), m).certainty, false, "all confirmed: nothing to choose");
  assert.equal(G.filterOptions(G.ego(m, "diomedes", []), m).party, false);
  assert.deepEqual(G.filterOptions(G.ego(m, "tessa", []), m).factions, ["guild"]);
  [typedReal(), realBuild("en")].forEach(real => centres(real).forEach(c => {
    const view = G.ego(real, c, []), offered = G.filterOptions(view, real), left = f => G.applyFilters(view, f, real).edges.length;
    Object.entries(offered.types).forEach(([type, n]) => assert.equal(left({ types: [type] }), n, `${c}: ${type}`));
    offered.categories.forEach(k => assert.ok(left({ categories: [k] }), `${c}: ${k}`));
    offered.factions.forEach(k => assert.ok(left({ factions: [k] }), `${c}: ${k}`));
    if (offered.certainty) ["confirmed", "suspected"].forEach(k => assert.ok(left({ certainty: k }), `${c}: ${k}`));
    if (offered.party) assert.ok(left({ party: true }), `${c}: party`);
  }));
});

test("7c · the list and the drawing: the same people and the same ties, once each, at every centre, with and without filters", () => {
  const same = (m, view, what) => {
    const l = listed(view), lay = G.layout(view, m);
    assert.deepEqual(l.people, view.nodes.map(n => n.id).sort(), `${what}: people`);
    assert.deepEqual(l.people, [...lay.nodes.keys()].sort(), `${what}: drawn people`);
    assert.deepEqual(l.ties, G.edgeGeometry(view, lay).map(e => e.id).sort(), `${what}: ties`);
  };
  const m = build();
  const l = G.listOf(G.ego(m, "ereldra", []));
  assert.deepEqual(l.tree.map(x => [x.id, x.ties.map(e => e.id)]), [["fungrim", ["fungrim:0"]], ["ashardalon", ["ashardalon:0"]], ["elias", ["elias:0"]]]);
  assert.deepEqual(l.between.map(e => e.id), ["fungrim:1"], "a tie between two others is said apart");
  [typedReal(), realBuild("en")].forEach(real => centres(real).forEach(c => {
    const near = G.ego(real, c, []).nodes.slice(1).map(n => n.id), view = G.ego(real, c, near), o = G.filterOptions(view, real);
    same(real, G.ego(real, c, []), c); same(real, view, `${c}, expanded`);
    [...Object.keys(o.types).map(k => ({ types: [k] })), ...o.categories.map(k => ({ categories: [k] })), { certainty: "suspected" }, { party: true }, ...o.factions.map(k => ({ factions: [k] }))]
      .forEach(f => same(real, G.applyFilters(view, f, real), `${c} ${JSON.stringify(f)}`));
  }));
});

test("7d · the history of what is on the plate: every change of its ties, in story order, and only theirs", () => {
  const raw = fixture();
  raw.npcs[1].relations[0].changes = [{ eventId: "e2", kind: "strain" }, { eventId: "e1", kind: "start" }];
  raw.npcs[4].relations[0].changes = [{ eventId: "e1", kind: "start" }];
  raw.npcs[4].relations[1].changes = [{ eventId: "e1", kind: "start" }];
  const m = build(raw), told = v => G.historyOf(v, m).map(x => [x.edge.id, x.eventId, x.kind]);
  assert.deepEqual(told(G.ego(m, "ereldra", [])), [["fungrim:0", "e1", "start"], ["elias:0", "e1", "start"], ["fungrim:0", "e2", "strain"]]);
  assert.deepEqual(told(G.applyFilters(G.ego(m, "ereldra", []), { types: ["enemy"] }, m)), [["elias:0", "e1", "start"]]);
  assert.deepEqual(told(G.ego(m, "tessa", [])), []);
});

test("7e · a tie that turned into another kind: what happened before is never read as what it is now", () => {
  const raw = fixture();
  const of = changes => { raw.npcs[1].relations[0].changes = changes; return G.changesOf(build(raw).graph.edgeById.get("fungrim:0")).map(x => [x.eventId, x.kind, x.before]); };
  assert.deepEqual(of([{ eventId: "e2", kind: "nature" }, { eventId: "e1", kind: "start" }]), [["e1", "start", true], ["e2", "nature", false]]);
  assert.deepEqual(of([{ eventId: "e1", kind: "nature" }, { eventId: "e2", kind: "strain" }]), [["e1", "nature", false], ["e2", "strain", false]], "from the change on, it is what it is now");
  assert.deepEqual(of([{ eventId: "e1", kind: "nature" }, { eventId: "e2", kind: "nature" }]), [["e1", "nature", true], ["e2", "nature", false]], "only the last one says into what");
  assert.deepEqual(of([{ eventId: "e1", kind: "start" }, { eventId: "e2", kind: "strain" }]), [["e1", "start", false], ["e2", "strain", false]], "without one, always the same kind");
  assert.deepEqual(of([]), []);
});

test("7f · Spanish: a name's article follows the sentence, an article that is part of the name stays", () => {
  const t = I18N.createTranslator("es-AR"), say = (key, from, to) => G.inSpanish((a, b) => t(`graph.sentence.${key}`, { from: a, to: b }), from, to);
  const p = (name, nameEn) => ({ name, nameEn: nameEn || name });
  const dog = p("El perro intermitente de Melissa", "Melissa's blink dog"), raven = p("La Reina Cuervo", "The Raven Queen"), toma = p("La Toma (the Slayer's Take)"), faithful = p("Los fieles de Sarenrae", "Sarenrae's faithful");
  assert.equal(say("service", dog, p("Melissa")), "Servicio del perro intermitente de Melissa a Melissa");
  assert.equal(say("service", p("Melissa"), dog), "Servicio de Melissa al perro intermitente de Melissa");
  assert.equal(say("patronage", raven, p("Mortis")), "Patronazgo de la Reina Cuervo sobre Mortis");
  assert.equal(say("devotion", p("Los shadar-kai de la Reina Cuervo", "The shadar-kai of the Raven Queen"), raven), "Devoción de los shadar-kai de la Reina Cuervo por la Reina Cuervo");
  assert.equal(say("membership", p("Tessa (?)"), faithful), "Pertenencia de Tessa (?) a los fieles de Sarenrae");
  assert.equal(say("membership", p("Hungar (?)"), toma), "Pertenencia de Hungar (?) a La Toma (the Slayer's Take)", "La Toma is its name, in English too");
  assert.equal(say("family", raven, dog), "La Reina Cuervo, madre o padre del perro intermitente de Melissa", "a sentence still starts with a capital");
  // Every name of both campaigns: none keeps a loose article, and those without one are left as they are.
  let seen = 0;
  [buildReal("es-AR"), buildFrozen("es-AR")].forEach(m => m.people.forEach(x => {
    const article = (x.name.match(/^(El|La|Los|Las) /) || [""])[0], own = article && x.nameEn.startsWith(article), rest = x.name.slice(article.length);
    const want = !article || own ? [`Con ${x.name}`, `Ficha de ${x.name}`, `Seleccionar a ${x.name}`]
      : article === "El " ? [`Con el ${rest}`, `Ficha del ${rest}`, `Seleccionar al ${rest}`] : ["Con", "Ficha de", "Seleccionar a"].map(s => `${s} ${article.toLowerCase()}${rest}`);
    assert.deepEqual(["Con", "Ficha de", "Seleccionar a"].map(s => G.inSpanish(n => `${s} ${n}`, x)), want);
    if (article) seen++;
  }));
  assert.ok(seen >= 8, `${seen} names with an article`);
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

// Nobody's shape or name on anybody else's.
const nameBox = p => ({ x0: p.x - p.w / 2, y0: p.y + p.r + 5, x1: p.x + p.w / 2, y1: p.y + p.r + 3 + p.h });
const apart = (lay, what) => {
  const box = p => ({ x0: p.x - p.r, y0: p.y - p.r, x1: p.x + p.r, y1: p.y + p.r }), l = [...lay.nodes];
  const hit = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5;
  l.forEach(([a, p], i) => l.slice(i + 1).forEach(([b, q]) => assert.ok(![box(p), nameBox(p)].some(x => [box(q), nameBox(q)].some(y => hit(x, y))), `${what}: ${a} and ${b}`)));
};

test("8a · names: whole, in at most three even lines; the campaign's all fit in both languages", () => {
  assert.deepEqual(G.nameLines("Sorfon"), ["Sorfon"]);
  assert.deepEqual(G.nameLines("Gerard Cousland (?)"), ["Gerard", "Cousland (?)"]);
  assert.deepEqual(G.nameLines("Miembro desconocido de Vox Machina"), ["Miembro", "desconocido de", "Vox Machina"]);
  assert.deepEqual(G.nameLines("One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve").length, 3);
  assert.match(G.nameLines("One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve")[2], /…$/, "only past the third line is it cut, and says so");
  assert.deepEqual(G.nameLines("Haftifaflmorhenandthensome"), ["Haftifaflmorhenandthensome"], "a word is never broken");
  ["en", "es-AR"].forEach(code => realBuild(code).people.filter(p => p.relationEdges.length).forEach(p => assert.equal(G.nameLines(p.name).join(" "), p.name, `${code}: ${p.name}`)));
});

for (const shape of ["round", "tall", "slim"]) test(`8b · the real campaign laid out (${shape}): nobody on anybody, no line behind a third person at rest, a bounded size`, () => {
  const m = typedReal();
  const at = ([a, c, b], t) => ({ x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * c.y + t * t * b.y });
  centres(m).forEach(c => {
    const rest = G.ego(m, c, []), lay = G.layout(rest, m, shape);
    apart(lay, c);
    G.edgeGeometry(rest, lay).forEach(g => { const e = m.graph.edgeById.get(g.id); lay.nodes.forEach((p, id) => { if (id !== e.from && id !== e.to) for (let t = 0.05; t < 1; t += 0.05) { const s = at(g.curve, t); assert.ok(Math.hypot(s.x - p.x, s.y - p.y) > p.r, `${c}: ${g.id} passes behind ${id}`); } }); });
    const near = rest.nodes.slice(1).map(n => n.id);
    near.forEach((a, i) => near.slice(i).forEach(b => apart(G.layout(G.ego(m, c, [a, b]), m, shape), `${c}, ${a} and ${b} expanded`)));
  });
  // Everybody expanded, ring by ring (the campaign as recorded: the kinds of tie order the rings, and so their size).
  const real = realBuild("en");
  centres(real).forEach(c => {
    let v = G.ego(real, c, []);
    for (;;) { const next = G.ego(real, c, v.nodes.map(n => n.id)); if (next.nodes.length === v.nodes.length) break; v = next; }
    const lay = G.layout(v, real, shape);
    assert.ok(lay.size <= 2000, `${c}: a side of ${lay.size}`);
    apart(lay, `${c}, all expanded`);
  });
});

test("8e · a phone's plate is taller than wide: so is the drawing, and at the busiest centres it fits readable", () => {
  const m = realBuild("es-AR");
  ["sorfon", "ereldra", "mortis"].forEach(c => {
    const v = G.ego(m, c, []), box = shape => { const l = G.layout(v, m, shape), b = G.extent(l, G.edgeGeometry(v, l)); return [b.x1 - b.x0, b.y1 - b.y0]; };
    const [w, h] = box("tall"), [rw] = box("round");
    assert.ok(w < rw && h > w, `${c}: ${w}×${h}, round ${rw} wide`);
    assert.ok(w * 0.8 <= 341 - 20, `${c}: ${Math.round(w)} units across fit a 375 px screen at 80 %`);
    assert.ok(box("slim")[0] * 0.8 <= 286 - 20, `${c}: ${Math.round(box("slim")[0])} units across fit a 320 px screen at 80 %`);
  });
});

test("8f · a crowd of 25 or 40 ties around one centre: in shells, nobody on anybody, no line behind anybody, no larger than it needs", () => {
  const types = ["family", "friend", "ally", "enemy", "devotion", "service", "patronage", "protection"], named = realBuild("es-AR").people.map(p => p.name);
  const crowd = n => Model.build({ characters: [], routes: {}, events: [], sessions: {}, quests: [], npcs: [
    { id: "hub", name: "Hub", category: "person", relations: Array.from({ length: n }, (_, i) => { const type = types[i % types.length], s = G.RELATION_TYPES[type]; return { id: `p${i}`, label: "l", reverseLabel: "r", type, ...(s.direction === "required" ? { role: s.roles[1] } : {}) }; }) },
    ...Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: named[i % named.length], category: "person" }))] });
  for (const [n, side] of [[12, 760], [25, 900], [40, 1200]]) for (const shape of ["round", "tall"]) {
    const m = crowd(n), v = G.ego(m, "hub", []), lay = G.layout(v, m, shape), c = lay.nodes.get("hub"), all = [...lay.nodes].filter(([id]) => id !== "hub");
    assert.equal(lay.nodes.size, n + 1);
    apart(lay, `${n} ties, ${shape}`);
    assert.ok(lay.size <= side, `${n} ties, ${shape}: a side of ${lay.size}`);
    // The way from the centre to each of them, clear of everyone else's shape.
    all.forEach(([a, p]) => all.forEach(([b, q]) => { if (a !== b) { const dx = p.x - c.x, dy = p.y - c.y, len = Math.hypot(dx, dy), along = ((q.x - c.x) * dx + (q.y - c.y) * dy) / len; if (along > 0 && along < len) assert.ok(Math.abs((q.x - c.x) * dy - (q.y - c.y) * dx) / len >= q.r, `${n}, ${shape}: the way to ${a} passes ${b}`); } }));
  }
});

test("8c · the words on the lines: on their line, clear of people, names and each other", () => {
  const m = typedReal();
  centres(m).forEach(c => {
    const v = G.ego(m, c, []), lay = G.layout(v, m), texts = v.edges.filter(e => e.from === c || e.to === c).map(e => [e.id, ["Magical bond", "ended"]]);
    const places = G.labelPlaces(lay, G.edgeGeometry(v, lay), texts), boxes = [...places].map(([id, p]) => [id, { x0: p.x - 36, y0: p.y - 14, x1: p.x + 36, y1: p.y + 14 }]);
    assert.equal(places.size, texts.length);
    const hit = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 1;
    boxes.forEach(([id, b], i) => {
      lay.nodes.forEach((p, who) => assert.ok(!hit(b, { x0: p.x - p.r, y0: p.y - p.r, x1: p.x + p.r, y1: p.y + p.r }), `${c}: the words of ${id} on ${who}`));
      boxes.slice(i + 1).forEach(([id2, b2]) => assert.ok(!hit(b, b2), `${c}: ${id} on ${id2}`));
    });
  });
  const v = G.ego(m, "sorfon", []), lay = G.layout(v, m);
  assert.deepEqual([...G.labelPlaces(lay, G.edgeGeometry(v, lay), [["nope", ["x"]]])], []);
});

test("8d · an arrow is never under its person's name while the line has room; the extent holds people, names and lines", () => {
  const m = typedReal(), numbers = d => d.match(/[\d.]+/g).map(Number);
  let checked = 0;
  centres(m).forEach(c => {
    const v = G.ego(m, c, []), lay = G.layout(v, m), geo = G.edgeGeometry(v, lay), box = G.extent(lay, geo);
    geo.forEach(g => {
      const e = m.graph.edgeById.get(g.id), p = lay.nodes.get(e.to), n = numbers(g.d), [x, y] = n.slice(-2), a = lay.nodes.get(e.from);
      if (e.directed && Math.hypot(p.x - a.x, p.y - a.y) > 150) { checked++; assert.ok(!(Math.abs(x - p.x) < p.w / 2 && y > p.y + p.r + 5 && y < p.y + p.r + 3 + p.h), `${c}: ${g.id} ends under a name`); }
      assert.ok(g.mx >= box.x0 && g.mx <= box.x1 && g.my >= box.y0 && g.my <= box.y1, `${c}: ${g.id} inside the extent`);
    });
    lay.nodes.forEach((p, id) => { const b = G.bounds(p); assert.ok(b.x0 >= box.x0 && b.x1 <= box.x1 && b.y0 >= box.y0 && b.y1 <= box.y1, `${c}: ${id}`); });
  });
  assert.ok(checked > 30, `arrows checked (${checked})`);
});

test("8g · the words on the lines leave every arrowhead in sight: it says who does what to whom", () => {
  // The campaign's own words, as the view writes them, on a computer's drawing and on a phone's.
  ["es-AR", "en"].forEach(code => {
    const m = realBuild(code), t = I18N.createTranslator(code), hit = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 1;
    const wordsOf = e => [t(`graph.type.${e.type}`) + (e.certainty === "suspected" ? " ?" : ""), ...(e.state && e.state !== "current" ? [t(`graph.state.${e.state}`)] : [])];
    ["round", "tall"].forEach(shape => {
      let heads = 0;
      centres(m).forEach(c => {
        const v = G.ego(m, c, []), lay = G.layout(v, m, shape), geo = G.edgeGeometry(v, lay), mine = v.edges.filter(e => e.from === c || e.to === c);
        const texts = mine.map(e => [e.id, wordsOf(e)]).concat(v.edges.filter(e => !mine.includes(e) && e.certainty === "suspected").map(e => [e.id, ["?"]])), lines = new Map(texts);
        const boxes = [...G.labelPlaces(lay, geo, texts)].map(([id, p]) => { const w = Math.max(...lines.get(id).map(s => s.length)) * G.LAYOUT.tieCharW / 2, h = lines.get(id).length * G.LAYOUT.tieLineH / 2; return [id, { x0: p.x - w, y0: p.y - h, x1: p.x + w, y1: p.y + h }]; });
        const more = v.nodes.filter(n => n.hiddenCount).map(n => { const p = lay.nodes.get(n.id), b = G.badgeOf(p); return [n.id, { x0: p.x + b.x - b.r, y0: p.y + b.y - b.r, x1: p.x + b.x + b.r, y1: p.y + b.y + b.r }]; });
        geo.forEach(g => {
          if (g.head) { const tip = { x0: (g.head.x0 + g.head.x1) / 2 - 1, y0: (g.head.y0 + g.head.y1) / 2 - 1, x1: (g.head.x0 + g.head.x1) / 2 + 1, y1: (g.head.y0 + g.head.y1) / 2 + 1 }; more.forEach(([id, b]) => assert.ok(!hit(b, tip), `${shape}, ${c}: the head of ${g.id} under the «+N» of ${id}`)); }
          assert.equal(!!g.head, m.graph.edgeById.get(g.id).directed, `${g.id}: a head only where there is an arrow`);
          if (g.head) { heads++; boxes.forEach(([id, b]) => assert.ok(!hit(b, g.head), `${code}, ${shape}, ${c}: the head of ${g.id} under the words of ${id}`)); }
        });
        boxes.forEach(([id, b], i) => {
          lay.nodes.forEach((p, who) => assert.ok(!hit(b, { x0: p.x - p.r, y0: p.y - p.r, x1: p.x + p.r, y1: p.y + p.r }) && !hit(b, { x0: p.x - p.w / 2, y0: p.y + p.r + 4, x1: p.x + p.w / 2, y1: p.y + p.r + 4 + p.h }), `${code}, ${shape}, ${c}: the words of ${id} on ${who}`));
          boxes.slice(i + 1).forEach(([id2, b2]) => assert.ok(!hit(b, b2), `${code}, ${shape}, ${c}: ${id} on ${id2}`));
        });
      });
      assert.ok(heads > 50, `${heads} arrowheads`);
    });
  });
  // On a short line the word moves towards where the arrow starts.
  const nodes = new Map([["b", { x: 100, y: 40, r: 22, w: 40, h: 19 }], ["a", { x: 100, y: 170, r: 22, w: 40, h: 19 }]]);
  const geo = G.edgeGeometry({ center: "b", nodes: [], edges: [{ id: "x", from: "a", to: "b", directed: true }] }, { nodes }), at = G.labelPlaces({ nodes }, geo, [["x", ["Enmity"]]]).get("x");
  assert.ok(at.y > 105 && at.y - 7 >= geo[0].head.y1 && at.x === 100, `on the line, before its head (${at.y})`);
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

test("11 · the real campaign: 53 recorded relations, 4 memberships, every one classified as the DM approved (D10)", () => {
  const m = realBuild("en");
  assert.equal(m.graph.stats.relations, 53);
  assert.equal(m.graph.stats.memberships, 4);
  assert.equal(m.graph.stats.untyped, 0);
  m.graph.edges.filter(e => G.RELATION_TYPES[e.type].direction === "required").forEach(e => assert.ok(e.directed, `${e.id}: a directed kind says who is what`));
  // What the chronicle only makes likely stays marked, and two ties between the same two people stay two.
  assert.deepEqual(m.graph.edges.filter(e => e.certainty === "suspected").map(e => e.id).sort(), ["elias:1", "eskliga:0", "fungrim:1", "gerard-cousland:0", "la-toma:1"]);
  assert.deepEqual(m.graph.edges.filter(e => [e.from, e.to].sort().join() === "mortis,raven-queen").map(e => e.type).sort(), ["patronage", "romance"]);
  assert.equal(G.defaultCenter(m), "sorfon");
  const v = G.ego(m, "sorfon", []);
  assert.equal(v.nodes.filter(n => n.ring === 1).length, 9, "Sorfon's nine direct relations");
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
  const directed = G.TYPES.filter(k => G.RELATION_TYPES[k].direction !== "none");
  const used = [...readText("js/chronicle-graph-view.js").matchAll(/\bt\("([\w.]+)"/g)].map(x => x[1]);
  assert.ok(used.length > 40, "the view's keys were found");
  for (const code of ["en", "es-AR"]) {
    const t = I18N.createTranslator(code), missing = [];
    const need = k => { if (t(k) === k) missing.push(k); };
    G.TYPES.forEach(k => need(`graph.type.${k}`));
    directed.forEach(k => need(`graph.sentence.${k}`));
    G.CHANGE_KINDS.forEach(k => need(`graph.change.${k}`));
    ["past", "strained", "refuted", "suspected"].forEach(k => need(`graph.state.${k}`));
    G.CERTAINTY_FILTERS.forEach(k => need(`graph.certainty.${k}`));
    Object.keys(Model.PERSON_CATEGORIES).forEach(k => { need(`personCategory.${k}`); need(`personCategoryOne.${k}`); });
    used.forEach(need);
    assert.deepEqual(missing, [], code);
  }
  assert.equal(I18N.createTranslator("es-AR")("graph.edges", { count: 1 }), "1 relación");
  assert.equal(I18N.createTranslator("en")("graph.edges", { count: 1 }), "1 relation");
  assert.equal(I18N.createTranslator("es-AR")("graph.type.patronage"), "Patronazgo");
  assert.equal(I18N.createTranslator("es-AR")("graph.state.strained"), "se resintió");
  assert.equal(I18N.createTranslator("es-AR")("graph.sentence.devotion", { from: "Sorfon", to: "Pelor" }), "Devoción de Sorfon por Pelor");
  assert.equal(I18N.createTranslator("en")("graph.find.count", { shown: 1, count: 3 }), "1 of 3 matches are in the graph");
});

test("12b · the legend names each line by what it looks like: dashes, dots and thin are three different things", () => {
  const says = code => ["suspected", "refuted", "past"].map(k => I18N.createTranslator(code)(`graph.legend.${k}`));
  assert.deepEqual(says("es-AR"), ["Sospechada (línea de rayas, «?»)", "Se descartó (línea de puntos)", "Terminó (línea fina)"]);
  assert.deepEqual(says("en"), ["Suspected (dashed line, “?”)", "Ruled out (dotted line)", "Ended (thin line)"]);
});

test("13 · the Taller keeps the new relation fields (edit, translate, reorder, rename, export in the file's own layout)", () => {
  const Ed = require("../js/chronicle-editor.js");
  const raw = fixture(), base = { raw, content: { locale: "es-AR", people: {} } };
  Object.assign(raw.npcs[1].relations[1], { sessions: [1, 2], changes: [{ eventId: "e1", kind: "start" }, { eventId: "e2", kind: "end" }] });
  const want = raw.npcs[1].relations.map(r => ({ ...r }));
  let p = Ed.publishedPair(base, "npc", "fungrim");
  p = Ed.withText(p, ["relations", 0, "label"], "es", "Su amigo");
  p = Ed.withText(p, ["relations", 1, "label"], "en", "Likely his patron, the dragon");
  p = Ed.withList(p, ["relations"], "move", 1, -1);
  p = Ed.withList(p, ["relations"], "add", null, { id: "sorfon", label: "New", reverseLabel: "New" });
  const d = Ed.putRecord(Ed.emptyDraft(base), base, "npc", "fungrim", p);
  const applied = Ed.applyDraft(base, d), out = applied.raw.npcs.find(x => x.id === "fungrim").relations;
  assert.deepEqual(out[0], { ...want[1], label: "Likely his patron, the dragon" }, "type, role, certainty, eventIds, sessions, changes kept");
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

test("15 · the small map: everyone once, the ties that stand first, a doubt or an end last, one ruled out never", () => {
  const m = buildFrozen("es-AR"), ids = id => G.tiedTo(m, id).map(x => x.id);
  assert.deepEqual(ids("sorfon"), ["sorfons-mother", "dargan", "ayante", "pelor", "sarenrae", "aldis", "locus", "melissa", "gerard-cousland"], "by what the tie means; the suspected one last");
  assert.deepEqual(G.tiedTo(m, "sorfon")[2].ties.map(k => k.edge.type), ["friend", "pact"], "two ties of one person: one figure");
  assert.deepEqual(G.tiedTo(m, "ereldra").find(x => x.id === "eskliga").ties.map(k => [k.edge.type, k.edge.state === "past"]), [["enemy", false], ["binding", true]], "placed by the one that stands, not by the one that ended");
  assert.deepEqual(G.tiedTo(m, "gilmore"), []);
  assert.deepEqual(G.tiedTo(m, "nobody"), []);
  // Only what is recorded: every tie is an edge of theirs, and each of theirs is there but those ruled out.
  m.people.forEach(p => assert.deepEqual(G.tiedTo(m, p.id).flatMap(x => x.ties.map(k => k.edge.id)).sort(), [...(m.graph.edgesOf.get(p.id) || [])].filter(k => m.graph.edgeById.get(k).state !== "refuted").sort(), p.id));
  const raw = fixture(); raw.npcs[1].relations[1].changes = [{ eventId: "e2", kind: "refute" }];
  assert.deepEqual(G.tiedTo(build(raw), "fungrim").map(x => x.id), ["ereldra"], "ruled out: not drawn");
});

test("15b · a tie in a word or two: the log's first clause, else the kind's name; no doubt is ever lost", () => {
  const T = (label, suspected) => { const x = G.shortTie(label, suspected); return x.words + (x.doubt ? "?" : ""); };
  assert.equal(T("Su padre adoptivo, el minero que lo crió"), "Su padre adoptivo");
  assert.equal(T("Le dio su yelmo a cambio de un mechón de pelo; la besó bajo las estrellas"), "", "too long: the kind");
  assert.equal(T("", false), "");
  // Nor kept when the log goes on to take it back, or says it in quotes: an old "associate" was never one by choice.
  ["Su vieja 'socia', nunca por voluntad de él; lo torturó", "His old 'associate', never by choice; tortured him", "Su aliado, pero ya no", "Her friend, though no longer"].forEach(label => assert.equal(T(label), "", label));
  assert.equal(T("Elías's horse; remembers her from an old camp"), "Elías's horse", "an apostrophe is no quote");
  // What is left out doubts what is kept: the kind's name with its «?», in both languages, however it is recorded.
  ["Su asesino, según dicen", "Su hermano, quizás", "Su patrón: eso parece", "His killer, or so they said", "Her brother, perhaps", "Su dios, probablemente"].forEach(label => [true, false].forEach(sure => assert.equal(T(label, sure), "?", label)));
  assert.equal(T("Dicen que es su presa entre las nieves"), "?", "too long and in doubt: the kind, in doubt");
  assert.equal(T("Probable pariente", true), "Probable pariente?", "the words keep it, and the record says it too");
  assert.equal(T("Probable pariente"), "Probable pariente", "said by the words themselves");
  assert.equal(T("Su asesino", true), "Su asesino?");
  // Every suspected tie of both campaigns is marked, and no other.
  ["es-AR", "en"].forEach(code => [buildReal(code), buildFrozen(code)].forEach(m => m.people.forEach(p => G.tiedTo(m, p.id).forEach(x => x.ties.forEach(k =>
    assert.equal(k.doubt, k.edge.certainty === "suspected", `${code}: ${p.id} – ${x.id}: ${k.label}`))))));
});

test("15c · where they stand: nobody on anybody nor on the middle, the button's corner free, the same every time", () => {
  const crowd = fixture(); crowd.npcs.push(...Array.from({ length: 40 }, (_, i) => ({ id: `x${i}`, name: i % 3 ? `Person number ${i}` : `A person of a long name ${i}`, category: "person",
    relations: [rel("loner", "A tie with some words", "A tie with some words", { type: G.TYPES[i % 5] === "patronage" ? "ally" : ["family", "romance", "friend", "ally", "rival"][i % 5] })] })));
  const models = ["es-AR", "en"].flatMap(code => [buildReal(code), buildFrozen(code)]).concat(build(crowd));
  let maps = 0;
  models.forEach(m => m.people.forEach(p => [false, true].forEach(all => {
    const t = I18N.createTranslator(m.locale || "en"), say = k => k.words || t(`graph.type.${k.edge.type}`), map = G.miniMap(m, p.id, { all, say }), n = G.tiedTo(m, p.id).length;
    if (n < 3) return assert.equal(map, null, `${p.id}: too few to draw`);
    maps++;
    assert.equal(map.nodes.length, Math.min(n, all ? 12 : 6)); assert.equal(map.rest, n - map.nodes.length);
    assert.deepEqual(G.miniMap(m, p.id, { all, say }), map);
    const box = (q, half) => ({ x0: q.x * half - 54, x1: q.x * half + 54, y0: q.y - 24 - (q.up ? q.tall : 0), y1: q.y + 24 + (q.up ? 0 : q.tall) });
    map.nodes.forEach(q => { const b = box(q, 124); assert.ok(b.y0 >= 0 && b.y1 <= map.height && Math.abs(q.x) <= 1, `${p.id}: ${q.id} inside`);
      assert.ok(Math.hypot(q.x * 124, q.y - map.cy) >= 36 + 24 + 20, `${p.id}: ${q.id} clear of the middle`);
      if (q.x > 0.3) assert.ok(b.y0 + 12 >= 44, `${p.id}: the corner of the button is free`); });
    // 124: half the drawing on a phone of 390 px, where no name reaches another's (among eight to twelve with names of two full lines, their edges may); 89: of 320, where at least no name lies on a figure.
    const over = (u, v) => Math.min(Math.min(u.x1, v.x1) - Math.max(u.x0, v.x0), Math.min(u.y1, v.y1) - Math.max(u.y0, v.y0)), fig = (q, half) => ({ x0: q.x * half - 24, x1: q.x * half + 24, y0: q.y - 24, y1: q.y + 24 });
    map.nodes.forEach(a => map.nodes.filter(c => c !== a).forEach(c => {
      assert.ok(over(box(a, 124), box(c, 124)) <= (all ? 20 : 0), `${p.id}${all ? " (all)" : ""}: ${a.id} on ${c.id}`);
      if (!all) assert.ok(over(fig(a, 89), box(c, 89)) <= 0, `${p.id} on the narrowest phone: ${c.id}'s name on ${a.id}`);
    }));
  })));
  assert.ok(maps > 60, `${maps} maps`);
});
