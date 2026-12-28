// The battle log (js/chronicle-battles.js): normalisation, derived fields, reverse indexes, every validation code (both ways),
// the translation overlay, the universal and section searches, filters and order, the dashboard helpers, the soft
// dependencies on the calendar and the arcs (present and absent), a missing file, and the base model left unchanged.
// Fixtures, except for the shipped data's own checks; their shape mirrors the reference case (sessions 14–15, a fight that
// starts at one session's end and finishes in the next).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, PCS, loadFrozenData, loadFrozenContent, readText } = require("./helpers");
const { baseView } = require("../tools/feature-modules.js");

const EN = require("../locales/battles.en.js"), ES = require("../locales/battles.es-AR.js");
I18N.extend("en", EN); I18N.extend("es-AR", ES);
const B = require("../js/chronicle-battles.js");

const clone = x => JSON.parse(JSON.stringify(x));
const ts = () => I18N.LOCALES.map(l => I18N.createTranslator(l.code));

// ── A small campaign shaped like the reference case ─────────────────────────
const NPCS = [
  { id: "gunslinger", name: "Gunslinger", category: "person" }, { id: "witch", name: "Witch", category: "person", aliases: ["The black lady"] },
  { id: "brute", name: "Brute", category: "person", factionIds: ["gang"] }, { id: "gang", name: "The Gang", category: "faction" },
  { id: "dwarf", name: "Dwarf", category: "person" }, { id: "sprite", name: "Sprite", category: "creature" },
  { id: "spirit", name: "Spirit", category: "creature" }, { id: "dragon", name: "Dragon", category: "creature" },
  { id: "bystander", name: "Bystander", category: "person" },
];
const PLACES = [
  { id: "city", name: "City", kind: "city" }, { id: "mountain", name: "Mountain", kind: "region", parentId: "city" },
  { id: "glade", name: "Glade", kind: "site", parentId: "mountain" }, { id: "temple", name: "Temple", kind: "building", parentId: "city" },
  { id: "hell", name: "Hell", kind: "plane" },
];
const PARTY = ["ayante", "ereldra", "mortis", "sorfon"];
const E = (id, session, extra) => ({ id, session, campaignDay: 40, title: `Event ${id}`, summary: `Summary of ${id}`, type: "combat", characterIds: PARTY, ...extra });
const EVENTS = [
  E("e13", 13, { locationId: "hell", npcIds: ["dragon"], type: "planar" }),
  E("p14", 14, { locationId: "temple", npcIds: ["gunslinger"], type: "encounter" }),
  E("s14", 14, { locationId: "glade", npcIds: ["gunslinger", "spirit"], questIds: ["q1"] }),
  E("j15a", 15, { locationId: "glade", npcIds: ["gunslinger", "sprite", "dwarf"] }),
  E("j15b", 15, { locationId: "glade", npcIds: ["brute", "gang"] }),
  E("j15c", 15, { locationId: "glade", npcIds: ["witch"], characterIds: ["ereldra"] }),
  E("o15", 15, { locationId: "glade", npcIds: ["brute", "witch"], title: "Ash and a Bell" }),
  E("a15", 15, { locationId: "glade", npcIds: ["gunslinger", "dragon"], type: "discovery", consequences: ["The gunslinger is tied up"] }),
  E("x16", 16, { locationId: "mountain", campaignDay: 41, npcIds: [] }),
];
const GLADE = {
  id: "fight-in-the-glade", title: "The Fight in the Glade", status: "finished",
  summary: "The party against a gunslinger and the two who came to help him.", context: "The hunt ended where the trail did.",
  sides: [
    { id: "party", label: "The party", participants: [
      { id: "ayante", outcome: "survived" }, { id: "ereldra", outcome: "survived" }, { id: "mortis" }, { id: "sorfon" },
      { id: "sprite", joinedAt: "j15a" }, { id: "dwarf", involvement: "unknown", joinedAt: "j15a", note: "His shove is ambiguous." },
      { id: "spirit", leftAt: "s14", outcome: "unknown" }] },
    { id: "foes", participants: [
      { id: "gunslinger", outcome: "captured", evidence: "a15" }, { id: "brute", joinedAt: "j15b", outcome: "dead", evidence: "o15" },
      { id: "witch", joinedAt: "j15c", outcome: "captured", evidence: "o15" }] },
    { id: "watcher", neutral: true, participants: [{ id: "dragon", involvement: "indirect" }] },
  ],
  // Deliberately out of the story's order: the model sorts moments by their events.
  moments: [
    { eventId: "o15", role: "outcome", note: "The brute turns to ash." }, { eventId: "p14", role: "prelude" }, { eventId: "s14", role: "start" },
    { eventId: "j15a", role: "join" }, { eventId: "j15b", role: "join" }, { eventId: "j15c", role: "join", certainty: "suspected" },
    { eventId: "a15", role: "aftermath" },
  ],
  outcomes: [{ side: "party", result: "victory", evidence: "o15", note: "Two of three bound." }],
  consequences: [{ text: "The gunslinger is held for questioning", eventId: "a15" }],
  rewards: [{ text: "A golden revolver", eventId: "a15", personIds: ["ereldra"] }],
};
const SIEGE = { id: "siege-below", title: "The Siege Below", status: "ongoing", sides: [{ id: "dragon", participants: [{ id: "dragon" }] }],
  moments: [{ eventId: "e13", role: "start" }] };
const SKIRMISH = { id: "a-skirmish", title: "A Skirmish", status: "unknown" };
const BATTLES = [GLADE, SIEGE, SKIRMISH];
// Known only from what came around it: nobody recorded the fight itself (kraghammer-dragon's shape).
const UNDATED = { id: "fight-at-the-temple", title: "The Fight at the Temple", status: "finished", locationIds: ["temple"],
  sides: [{ id: "spirit", participants: [{ id: "spirit", outcome: "escaped", evidence: "s14" }] }, { id: "temple", participants: [{ id: "gunslinger" }] }],
  moments: [{ eventId: "s14", role: "aftermath" }] };

// A lesser fight: told by one event, against somebody the chronicle has no page for.
const SCUFFLE = { id: "scuffle", title: "Trouble at the Temple", status: "finished", scale: "minor",
  sides: [{ id: "party", label: "The party", participants: [{ id: "ayante", outcome: "survived" }] }, { id: "rats", label: "The rats", participants: [] }],
  moments: [{ eventId: "p14", role: "outcome" }], outcomes: [{ side: "party", result: "victory", evidence: "p14" }] };

const ES_CONTENT = { battles: { "fight-in-the-glade": {
  title: "La pelea del claro", summary: "El grupo contra un pistolero y los dos que vinieron a ayudarlo.",
  sides: [{ label: "El grupo", participants: [{}, {}, {}, {}, {}, { note: "Su empujón es ambiguo." }, {}] }, {}, {}],
  moments: [{ note: "El bruto queda hecho ceniza." }, {}, {}, {}, {}, {}, {}],
  outcomes: [{ note: "Dos de tres atados." }],
  rewards: [{ text: "Un revólver dorado" }],
} } };

function rawWith(battles, more) {
  return { characters: PCS, npcs: NPCS, locations: PLACES, routes: {}, events: clone(EVENTS), quests: [{ id: "q1", title: "The Hunt", status: "active", sessions: [14, 15] }],
    sessions: { 13: { title: "Thirteen" }, 14: { title: "Fourteen" }, 15: { title: "Fifteen" }, 16: { title: "Sixteen" } },
    ...(battles === undefined ? {} : { battles: clone(battles) }), ...(more || {}) };
}
const build = (battles, o) => { const opt = o || {}, locale = opt.locale || "en";
  return Model.build(rawWith(battles, opt.more), { locale, t: I18N.createTranslator(locale), translations: { "es-AR": opt.es || ES_CONTENT }, searchTs: ts() }); };
const issuesOf = (battles, translations) => Model.validateData(rawWith(battles), { translations: translations || {} }).issues.filter(i => /^battles\./.test(i.code || ""));
const codesOf = (battles, translations) => issuesOf(battles, translations).map(i => i.code);
// The record without the module: replaced by a no-op, then restored.
function without(fn) { Model.use({ id: "battles", order: 30 }); try { return fn(); } finally { Model.use(B.extension); } }

// ── Normalisation and derived fields ────────────────────────────────────────
test("1 · a battle spans events and sessions: moments in story order, sides with defaults, dates/places/sessions from its core events", () => {
  const m = build(BATTLES), b = m.battleById.get("fight-in-the-glade");
  assert.deepEqual(b.moments.map(x => x.eventId), ["p14", "s14", "j15a", "j15b", "j15c", "o15", "a15"], "sorted by the events' order");
  assert.deepEqual(b.coreEventIds, ["s14", "j15a", "j15b", "j15c", "o15"], "prelude and aftermath are context only");
  assert.deepEqual(b.sessionNos, [14, 15]);
  assert.deepEqual(b.placeIds, ["glade"], "the prelude's temple does not place the battle");
  assert.deepEqual(b.allPlaceIds.sort(), ["city", "glade", "mountain"]);
  assert.deepEqual(b.days, [40]);
  assert.equal(b.when, null, "no calendar loaded: no computed span");
  assert.deepEqual(b.questIds, ["q1"]);
  assert.deepEqual(b.arcIds, [], "no arcs loaded");
  assert.equal(b.first, m.eventById.get("s14").chronoIndex);
  assert.equal(b.last, m.eventById.get("o15").chronoIndex);
  assert.deepEqual(b.pcIds.sort(), PARTY);
  assert.ok(b.personIds.includes("dragon") && b.personIds.includes("witch"));
  const dwarf = b.sides[0].participants.find(p => p.personId === "dwarf");
  assert.deepEqual([dwarf.involvement, dwarf.outcome, dwarf.joinedAt, dwarf.note], ["unknown", "unknown", "j15a", "His shove is ambiguous."]);
  assert.equal(b.sides[0].participants.find(p => p.personId === "mortis").involvement, "confirmed", "involvement defaults to confirmed");
  assert.equal(b.sides[1].label, "Gunslinger, Brute, Witch", "a side without a label is named by its people");
  assert.equal(b.sides[1].ownLabel, false);
  assert.equal(b.sides[2].neutral, true);
  assert.equal(b.moments.find(x => x.eventId === "j15c").certainty, "suspected");
  assert.deepEqual(b.outcomes, [{ side: "party", result: "victory", tone: "victory", note: "Two of three bound.", evidence: "o15" }]);
  assert.deepEqual(b.eventConsequences, [{ eventId: "a15", text: "The gunslinger is tied up" }], "the events' own consequences, with their source");
  assert.deepEqual(b.rewards[0].personIds, ["ereldra"]);
  assert.deepEqual(m.battles.map(x => x.id), ["siege-below", "fight-in-the-glade", "a-skirmish"], "story order, event-less last");
});

test("2 · incomplete and ongoing battles stay consistent; bad references are skipped by build (the validator reports them)", () => {
  const m = build(BATTLES);
  const sk = m.battleById.get("a-skirmish");
  assert.deepEqual([sk.eventIds, sk.sessionNos, sk.placeIds, sk.first, sk.outcomes, sk.statusTone], [[], [], [], null, [], "other"]);
  const siege = m.battleById.get("siege-below");
  assert.deepEqual([siege.status, siege.statusTone, siege.outcomes], ["ongoing", "active", []]);
  const bad = build([{ ...GLADE, status: "nope", outcomes: [{ side: "ghosts", result: "victory" }, { side: "party", result: "nope" }],
    moments: [...GLADE.moments, { eventId: "nope", role: "start" }, { eventId: "s14", role: "action" }],
    sides: [...GLADE.sides, { id: "party", participants: [] }, { participants: [{ id: "nobody" }] }] }]).battles[0];
  assert.equal(bad.status, "unknown");
  assert.equal(bad.outcomes.length, 0, "unknown side / result dropped");
  assert.equal(bad.moments.length, 7, "unknown and duplicate events dropped");
  assert.equal(bad.sides.length, 3, "duplicate and id-less sides dropped");
  const twice = build([{ ...GLADE, sides: [{ id: "foes", participants: [{ id: "witch" }, { id: "witch", outcome: "dead" }, { id: "nobody" }] }] }]).battles[0];
  assert.deepEqual(twice.sides[0].participants.map(p => [p.personId, p.outcome]), [["witch", "unknown"]], "a person once per side; unknown people dropped");
  const ongoingWithOutcome = build([{ ...SIEGE, outcomes: [{ side: "dragon", result: "victory" }] }]).battles[0];
  assert.deepEqual(ongoingWithOutcome.outcomes, [], "an ongoing battle shows no outcome");
  assert.equal(build([{ id: "x" }, { title: "no id" }, GLADE, { ...GLADE, title: "Again" }]).battles.length, 1, "no title / no id / duplicate id skipped");
});

test("2b · a battle known only from its surroundings: bounded and told by their sessions, never dated; its place as recorded", () => {
  const m = build([...BATTLES, UNDATED]), b = m.battleById.get("fight-at-the-temple"), s14 = m.eventById.get("s14").chronoIndex;
  assert.deepEqual([b.coreEventIds, b.days, b.when, b.first, b.last, b.sessionNos], [[], [], null, null, null, []], "no date and no session of its own");
  assert.deepEqual(b.bound, { before: "s14", after: null }, "it ended before its aftermath");
  assert.deepEqual([b.knownFrom, b.order], [[14], s14 - 0.5]);
  assert.deepEqual([b.placeIds, b.allPlaceIds], [["temple"], ["temple", "city"]], "locationIds, and never the aftermath's own place");
  assert.deepEqual(b.questIds, ["q1"], "without moments of its own, the quests of what surrounds it");
  assert.deepEqual(m.placeById.get("temple").battleIds, ["fight-at-the-temple"]);
  assert.deepEqual(B.forSession(m, m.sessionByNo.get(14)).map(x => x.id), ["fight-at-the-temple", "fight-in-the-glade"]);
  const after = build([{ ...UNDATED, moments: [{ eventId: "p14", role: "prelude" }, { eventId: "s14", role: "prelude" }] }]).battles[0];
  assert.deepEqual([after.bound, after.order], [{ before: null, after: "s14" }, s14 + 0.5], "only a prelude: some time after its last event");
  // A battle with moments of its own is dated by them; a recorded place adds to its events' and an unknown one is skipped.
  const glade = build([{ ...GLADE, locationIds: ["temple", "nowhere", "glade"] }]).battles[0];
  assert.deepEqual([glade.bound, glade.knownFrom, glade.placeIds], [null, [], ["glade", "temple"]]);
  assert.deepEqual([m.battleById.get("a-skirmish").bound, m.battleById.get("a-skirmish").order], [null, null], "nothing recorded: no bound");
});

test("2c · tally: each known person once, by how they ended; a withdrawal and a change of side are not unknown fates", () => {
  const read = b => { const t = B.tally(b); return [t.count, t.sides.map(s => [s.side.id, s.count, s.moved, Object.fromEntries(s.fates.map(f => [f.fate, f.personIds]))])]; };
  assert.deepEqual(read(build(BATTLES).battleById.get("fight-in-the-glade")), [11, [
    ["party", 7, [], { survived: ["ayante", "ereldra"], left: ["spirit"], unknown: ["mortis", "sorfon", "sprite", "dwarf"] }],
    ["foes", 3, [], { dead: ["brute"], captured: ["gunslinger", "witch"] }],
    ["watcher", 1, [], { unknown: ["dragon"] }]]], "survivors are never inferred");
  const g = clone(GLADE);
  g.sides[0].participants[5].leftAt = "j15b"; g.sides[1].participants.push({ id: "dwarf", joinedAt: "o15", outcome: "defeated" });
  const b = build([g]).battles[0], [count, sides] = read(b);
  assert.equal(count, 11, "a change of side adds nobody");
  assert.deepEqual([sides[0][1], sides[0][2], sides[1][1], sides[1][3].defeated], [6, ["dwarf"], 4, ["dwarf"]], "counted on the side they ended on");
  assert.deepEqual([B.fateOf(b, "dwarf").fate, B.fateOf(b, "dwarf").side.id, B.fateOf(b, "nobody")], ["defeated", "foes", null]);
  assert.deepEqual(read(build([SKIRMISH]).battles[0]), [0, []]);
});

test("2d · endings: everyone by how they came out of it, each line with the event that tells it; nobody lost, nothing inferred", () => {
  const read = b => B.endings(b).map(g => [g.fate, g.count, g.lines.map(l => [l.side.id, l.eventId, l.personIds])]);
  assert.deepEqual(read(build(BATTLES).battleById.get("fight-in-the-glade")), [
    ["dead", 1, [["foes", "o15", ["brute"]]]],
    ["captured", 2, [["foes", "a15", ["gunslinger"]], ["foes", "o15", ["witch"]]]],
    ["left", 1, [["party", "s14", ["spirit"]]]],
    ["survived", 2, [["party", null, ["ayante", "ereldra"]]]],
    ["unknown", 5, [["party", null, ["mortis", "sorfon", "sprite", "dwarf"]], ["watcher", null, ["dragon"]]]]], "the gravest first; two told by different events stand apart; no evidence recorded: none said");
  // A change of side: said as such, with the event it happened in, besides how it ended on the last side.
  const g = clone(GLADE);
  g.sides[0].participants[5].leftAt = "j15b"; g.sides[1].participants.push({ id: "dwarf", joinedAt: "o15", outcome: "defeated" });
  const b = build([g]).battles[0], of = fate => read(b).find(x => x[0] === fate);
  assert.deepEqual([of("moved"), of("defeated")], [["moved", 1, [["party", "j15b", ["dwarf"]]]], ["defeated", 1, [["foes", null, ["dwarf"]]]]]);
  // The same people the tally counts: everyone once, whoever changed sides once more.
  [b, ...build(BATTLES).battles].forEach(x => assert.equal(B.endings(x).filter(e => e.fate !== "moved").reduce((n, e) => n + e.count, 0), B.tally(x).count));
  assert.deepEqual(read(build([SKIRMISH]).battles[0]), []);
});

test("3 · reverse indexes: events (context too), people, the core sessions, places and every place they lie in", () => {
  const m = build(BATTLES);
  assert.deepEqual(m.eventById.get("p14").battleIds, ["fight-in-the-glade"], "a prelude event knows its battle");
  assert.deepEqual(m.eventById.get("a15").battleIds, ["fight-in-the-glade"]);
  assert.equal(m.eventById.get("x16").battleIds, undefined, "no battle, no property");
  assert.deepEqual(m.personById.get("dragon").battleIds.sort(), ["fight-in-the-glade", "siege-below"]);
  assert.deepEqual(m.personById.get("ayante").battleIds, ["fight-in-the-glade"]);
  assert.deepEqual(m.sessionByNo.get(14).battleIds, ["fight-in-the-glade"]);
  assert.equal(m.sessionByNo.get(16).battleIds, undefined);
  assert.deepEqual(m.placeById.get("city").battleIds, ["fight-in-the-glade"], "a parent place includes what happened inside it");
  assert.equal(m.placeById.get("temple").battleIds, undefined, "a prelude's place is not where the battle was fought");
  assert.deepEqual(B.forPerson(m, m.personById.get("dragon")).map(b => b.id), ["siege-below", "fight-in-the-glade"]);
  assert.deepEqual(B.forPlace(m, m.placeById.get("mountain")).map(b => b.id), ["fight-in-the-glade"]);
  assert.deepEqual(B.forEvent(m, m.eventById.get("x16")), []);
  assert.deepEqual(B.forQuest(m, m.questById.get("q1")).map(b => b.id), ["fight-in-the-glade"], "a quest finds its battles");
  assert.deepEqual([B.forQuest(m, null), B.forQuest(m, { id: "nope" })], [[], []]);
  assert.equal(B.roleIn(m.battleById.get("fight-in-the-glade"), "j15b"), "join");
  assert.ok(Object.keys(m.eventById.get("p14")).includes("battleIds"), "an ordinary, enumerable property (contract v1.2)");
});

test("4 · the base model is the same with or without the module — real data and a fixture with battles", () => {
  const real = () => Model.build(loadFrozenData(), { locale: "es-AR", t: I18N.createTranslator("es-AR"), translations: { "es-AR": loadFrozenContent("es-AR") }, searchTs: ts() });
  const realWithout = without(real), realWith = real(), keys = Object.keys(realWithout);
  assert.deepStrictEqual(baseView(realWith, keys), baseView(realWithout, keys));
  assert.deepEqual(realWith.battles.map(b => b.id), ["kraghammer-dragon", "hunt-for-elias"], "the shipped battles (D8/D9), in the story's order");
  assert.equal(realWith.issues.length, realWithout.issues.length);
  const fx = () => build(BATTLES), fxWithout = without(fx), fxWith = fx(), k2 = Object.keys(fxWithout);
  assert.deepStrictEqual(baseView(fxWith, k2), baseView(fxWithout, k2), "only battleIds (EXTENSION_PROPS) added to entities");
  assert.ok(!("battles" in fxWithout) && Array.isArray(fxWith.battles));
});

test("5 · a missing or broken file: no battles, no tab, the chronicle still builds", () => {
  const none = build(undefined);
  assert.deepEqual(none.battles, []);
  assert.equal(B.has(none), false);
  assert.deepEqual(codesOf(undefined), []);
  const broken = build({ not: "an array" });
  assert.deepEqual(broken.battles, []);
  assert.ok(broken.events.length > 0);
  assert.deepEqual(codesOf({ not: "an array" }), ["battles.file-shape"]);
  assert.equal(B.has(build(BATTLES)), true);
  assert.equal(B.has(null), false);
});

// ── Validation: every code, both ways ───────────────────────────────────────
const VALID = [GLADE, SIEGE];
test("6 · the valid fixture raises no battles.* issue at all; an incomplete battle only a warning", () => {
  assert.deepEqual(issuesOf(VALID), []);
  assert.deepEqual(issuesOf([...VALID, SKIRMISH]).map(i => [i.level, i.code]), [["warn", "battles.no-moments"]]);
});

const edit = fn => { const g = clone(GLADE); fn(g); return [g, SIEGE]; };
const CASES = {
  "file-shape": [[["not an object"]], "error"],
  "no-id": [edit(g => { delete g.id; }), "error"],
  "duplicate-id": [[GLADE, clone(GLADE)], "error"],
  "no-title": [edit(g => { g.title = " "; }), "error"],
  "no-status": [edit(g => { delete g.status; }), "error"],
  "unknown-status": [edit(g => { g.status = "won"; }), "error"],
  "unknown-scale": [edit(g => { g.scale = "epic"; }), "error"],
  "unknown-result": [edit(g => { g.outcomes[0].result = "triumph"; }), "error"],
  "unknown-involvement": [edit(g => { g.sides[0].participants[0].involvement = "maybe"; }), "error"],
  "unknown-personal-outcome": [edit(g => { g.sides[0].participants[0].outcome = "fine"; }), "error"],
  "unknown-role": [edit(g => { g.moments[0].role = "climax"; }), "error"],
  "unknown-certainty": [edit(g => { g.moments[0].certainty = "likely"; }), "error"],
  "unknown-event": [edit(g => { g.moments.push({ eventId: "nope", role: "action" }); }), "error"],
  "duplicate-moment": [edit(g => { g.moments.push({ eventId: "s14", role: "action" }); }), "error"],
  "unknown-person": [edit(g => { g.sides[1].participants.push({ id: "nobody" }); }), "error"],
  "duplicate-participant": [edit(g => { g.sides[1].participants.push({ id: "witch" }); }), "error"],
  "no-side-id": [edit(g => { delete g.sides[2].id; }), "error"],
  "duplicate-side-id": [edit(g => { g.sides[2].id = "foes"; }), "error"],
  "outcome-no-perspective": [edit(g => { delete g.outcomes[0].side; }), "error"],
  "unknown-place": [edit(g => { g.locationIds = ["glade", "nowhere"]; }), "error"],
  "unknown-side": [edit(g => { g.outcomes[0].side = "ghosts"; }), "error"],
  "duplicate-perspective": [edit(g => { g.outcomes.push({ side: "party", result: "defeat", evidence: "o15" }); }), "error"],
  "participant-two-sides": [edit(g => { g.sides[1].participants.push({ id: "dwarf" }); }), "error"],
  "change-not-moment": [edit(g => { g.sides[0].participants[4].joinedAt = "x16"; }), "error"],
  "change-order": [edit(g => { g.sides[0].participants[4].leftAt = "s14"; }), "error"],
  "ongoing-with-outcome": [edit(g => { g.status = "ongoing"; }), "error"],
  "no-moments": [edit(g => { g.moments = []; g.sides.forEach(s => s.participants.forEach(p => { delete p.joinedAt; delete p.leftAt; })); }), "warn"],
  "side-empty": [edit(g => { g.sides[2].participants = []; }), "warn"],
  "outcome-no-evidence": [edit(g => { delete g.outcomes[0].evidence; }), "warn"],
  "evidence-before-battle": [edit(g => { g.outcomes[0].evidence = "e13"; }), "warn"],
  "participant-not-in-events": [edit(g => { g.sides[1].participants.push({ id: "bystander" }); }), "warn"],
  "fate-no-evidence": [edit(g => { delete g.sides[1].participants[1].evidence; }), "warn"],
  "later-no-text": [edit(g => { g.sides[1].participants[2].later = { eventId: "x16", text: " " }; }), "error"],
  "later-before-outcome": [edit(g => { g.sides[1].participants[2].later = { eventId: "o15", text: "Bound." }; }), "warn"],
  "unknown-field": [edit(g => { g.sides[0].participants[0].hp = 12; g.initiative = [1, 2]; }), "warn"],
};

test("7 · every validation code fires on its own case, at its level, and never on the valid fixture", () => {
  const valid = new Set(codesOf(VALID));
  for (const [code, [battles, level]] of Object.entries(CASES)) {
    const found = issuesOf(battles).filter(i => i.code === `battles.${code}`);
    assert.ok(found.length > 0, `battles.${code} reported`);
    assert.ok(found.every(i => i.level === level), `battles.${code} is a${level === "warn" ? " warning" : "n error"}`);
    assert.ok(found.every(i => /^battles\.json: /.test(i.msg)), "messages name the file");
    assert.ok(!valid.has(`battles.${code}`), `battles.${code} absent from the valid data`);
  }
  // A recorded side change is valid: the dwarf leaves the party and then joins the foes.
  const change = edit(g => { g.sides[0].participants[5].leftAt = "j15b"; g.sides[1].participants.push({ id: "dwarf", joinedAt: "o15", involvement: "unknown" }); });
  assert.deepEqual(codesOf(change), [], "a side change with leftAt then joinedAt");
  const wrongOrder = edit(g => { g.sides[0].participants[5].leftAt = "o15"; g.sides[1].participants.push({ id: "dwarf", joinedAt: "j15b", involvement: "unknown" }); });
  assert.ok(codesOf(wrongOrder).includes("battles.change-order"), "joining the next side before leaving the first");
  const back = edit(g => { g.sides[1].participants[2].leftAt = "o15"; g.sides[0].participants.push({ id: "witch", joinedAt: "a15" }); });
  assert.deepEqual(codesOf(back), [], "whichever side the file lists first");
  assert.deepEqual(B.sidesOf(build(back).battleById.get("fight-in-the-glade"), "witch").map(x => x.side.id), ["foes", "party"]);
  const m = build(change), b = m.battleById.get("fight-in-the-glade");
  assert.deepEqual(B.sidesOf(b, "dwarf").map(x => x.side.id), ["party", "foes"]);
  // Every outcome but surviving asks for its event; an unknown one has nothing to prove.
  const only = outcome => codesOf(edit(g => { g.sides[0].participants[2].outcome = outcome; }));
  assert.deepEqual(["survived", "unknown", "defeated", "dead", "captured", "escaped"].map(o => only(o).join()), ["", "", ...Array(4).fill("battles.fate-no-evidence")]);
  // A last documented situation: any later event, linked to the person or not; without evidence it follows the battle's end.
  const later = l => edit(g => { g.sides[1].participants[2].later = l; });
  assert.deepEqual(codesOf(later({ eventId: "x16", text: "Laid among the prisoners.", closed: true })), []);
  assert.deepEqual(codesOf(later({ eventId: "nope", text: "?" })), ["battles.unknown-event"]);
  assert.deepEqual(codesOf(later("free")), ["battles.unknown-event", "battles.later-no-text"]);
  assert.deepEqual(codesOf(later({ eventId: "x16", text: "Free.", mood: "sad" })), ["battles.unknown-field"]);
  const survivor = id => edit(g => { g.sides[0].participants[0].later = { eventId: id, text: "Rests." }; });
  assert.deepEqual([codesOf(survivor("a15")), codesOf(survivor("j15a"))], [[], ["battles.later-before-outcome"]]);
  // Someone none of the moments names may be placed by their own evidence (who was there is told elsewhere).
  const placed = evidence => edit(g => { g.sides[2].participants.push({ id: "gang", evidence }); g.moments = g.moments.filter(x => x.eventId !== "j15b"); delete g.sides[1].participants[1].joinedAt; });
  assert.deepEqual([codesOf(placed("j15b")), codesOf(placed("a15"))], [[], ["battles.participant-not-in-events"]]);
  assert.deepEqual(codesOf([UNDATED]), [], "a battle known from its aftermath alone is complete enough");
  // Moments in any file order validate the same; an extension error never stops the validator.
  assert.deepEqual(codesOf([{ ...GLADE, moments: clone(GLADE.moments).reverse() }, SIEGE]), []);
});

// ── Translation ─────────────────────────────────────────────────────────────
test("8 · Spanish overlay: per-field fallback, positional notes only when the arrays line up, sorting keeps the right note", () => {
  const es = build(BATTLES, { locale: "es-AR" }).battleById.get("fight-in-the-glade");
  assert.equal(es.title, "La pelea del claro");
  assert.equal(es.context, "The hunt ended where the trail did.", "no translation for that field: English");
  assert.equal(es.sides[0].label, "El grupo");
  assert.equal(es.sides[0].participants.find(p => p.personId === "dwarf").note, "Su empujón es ambiguo.");
  assert.equal(es.moments.find(x => x.eventId === "o15").note, "El bruto queda hecho ceniza.", "the note follows its moment after sorting");
  assert.equal(es.outcomes[0].note, "Dos de tres atados.");
  assert.equal(es.rewards[0].text, "Un revólver dorado");
  assert.equal(es.titleEn, "The Fight in the Glade");
  const short = clone(ES_CONTENT); short.battles["fight-in-the-glade"].moments = [{ note: "Solo una" }];
  const fb = build(BATTLES, { locale: "es-AR", es: short }).battleById.get("fight-in-the-glade");
  assert.equal(fb.moments.find(x => x.eventId === "o15").note, "The brute turns to ash.", "misaligned array: English");
  const en = build(BATTLES, { locale: "en" }).battleById.get("fight-in-the-glade");
  assert.equal(en.title, "The Fight in the Glade");
});

test("9 · checkTranslations: unknown ids and misaligned arrays are warnings; the aligned file is clean", () => {
  assert.deepEqual(codesOf(VALID, { "es-AR": ES_CONTENT }), []);
  const bad = clone(ES_CONTENT);
  bad.battles["no-such-battle"] = { title: "?" };
  bad.battles["fight-in-the-glade"].moments = [{}];
  bad.battles["fight-in-the-glade"].sides[0].participants = [{}];
  const found = issuesOf(VALID, { "es-AR": bad });
  assert.deepEqual(found.map(i => i.code).sort(), ["battles.i18n-length", "battles.i18n-length", "battles.i18n-unknown"]);
  assert.ok(found.every(i => i.level === "warn" && /^i18n\/es-AR: /.test(i.msg)));
});

// ── Search ──────────────────────────────────────────────────────────────────
test("10 · universal search: the title (score 0), a fighter (4), a session or day number (byNumber), either language", () => {
  const m = build(BATTLES), group = (q, mm) => (Model.searchAll(mm || m, q).groups.find(g => g.kind === "battle") || { items: [] }).items;
  assert.deepEqual(group("the fight in the glade").map(i => [i.id, i.score]), [["fight-in-the-glade", 0]]);
  assert.deepEqual(group("brute").map(i => [i.id, i.score]), [["fight-in-the-glade", 4]], "a participant's name");
  assert.deepEqual(group("black lady").map(i => i.id), ["fight-in-the-glade"], "a participant's alias");
  assert.deepEqual(group("city").map(i => i.id), ["fight-in-the-glade"], "a place it lies in");
  assert.deepEqual(group("pelea del claro").map(i => i.id), ["fight-in-the-glade"], "the Spanish title while reading in English");
  assert.deepEqual(group("victoria").map(i => i.id), ["fight-in-the-glade"], "a result in either language");
  assert.deepEqual(group("15").map(i => [i.id, i.score]), [["fight-in-the-glade", 4]], "session 15");
  assert.deepEqual(group("s13").map(i => i.id), ["siege-below"]);
  assert.deepEqual(group("40").map(i => i.id).sort(), ["fight-in-the-glade", "siege-below"], "no session 40: campaign day 40");
  assert.deepEqual(group("16"), [], "never stray digits");
  assert.deepEqual(group("Event j15b").map(i => [i.id, i.score]), [["fight-in-the-glade", 5]], "its events are context");
  assert.equal(Model.resolveRef(m, "battle", "siege-below").title, "The Siege Below");
  assert.equal(Model.resolveRef(m, "battle", "nope"), null);
});

test("11 · section search: a filter with the reason, numbers mean sessions, every language's words", () => {
  const m = build(BATTLES);
  const hit = (q, id) => B.find(m, q).hits.get(id || "fight-in-the-glade");
  assert.equal(hit("revolver").field, "reward");
  assert.equal(hit("revólver dorado").field, "reward", "the Spanish text, accents folded");
  assert.equal(hit("trail").field, "context");
  assert.equal(hit("shove").field, "participant");
  assert.equal(hit("turns to ash").field, "moment");
  assert.equal(hit("ash bell").field, "event", "an event of the battle by its title");
  assert.equal(hit("witch").field, "person");
  assert.equal(hit("mountain").field, "place");
  assert.equal(hit("hunt").field, "context", "the context before the quest's name");
  assert.deepEqual([...B.find(m, "15").hits.keys()], ["fight-in-the-glade"]);
  assert.equal(B.find(m, "15").number, 15);
  assert.deepEqual([...B.find(m, "nothing like this").hits.keys()], []);
  assert.equal(B.find(m, "").searching, false);
});

test("12 · list: search AND filters, both orders, event-less battles last; filter options from the data only", () => {
  const m = build(BATTLES), ids = o => B.list(m, o).map(b => b.id);
  assert.deepEqual(ids({}), ["siege-below", "fight-in-the-glade", "a-skirmish"]);
  assert.deepEqual(ids({ order: "desc" }), ["fight-in-the-glade", "siege-below", "a-skirmish"], "latest first, still event-less last");
  assert.deepEqual(ids({ session: "14" }), ["fight-in-the-glade"]);
  assert.deepEqual(ids({ person: "dragon" }), ["siege-below", "fight-in-the-glade"]);
  assert.deepEqual(ids({ person: "dragon", session: 13 }), ["siege-below"], "filters AND");
  assert.deepEqual(ids({ place: "city" }), ["fight-in-the-glade"], "a place includes the places inside it");
  assert.deepEqual(ids({ place: "temple" }), []);
  assert.deepEqual(ids({ result: "victory" }), ["fight-in-the-glade"]);
  assert.deepEqual(ids({ result: "ongoing" }), ["siege-below"]);
  assert.deepEqual(ids({ result: "none" }), ["a-skirmish"]);
  assert.deepEqual(ids({ query: "dragon", result: "ongoing" }), ["siege-below"], "words AND filters");
  const opts = B.filterOptions(m);
  assert.deepEqual(opts.sessions, [13, 14, 15]);
  assert.deepEqual(opts.results, ["victory", "ongoing", "none"]);
  assert.ok(opts.placeIds.includes("city") && opts.placeIds.includes("hell") && !opts.placeIds.includes("temple"));
  assert.ok(opts.personIds.includes("brute") && !opts.personIds.includes("bystander"));
  // A battle without a date goes where what bounds it puts it, both ways, and is found by its place and by the session that tells of it.
  const mu = build([...BATTLES, UNDATED]), idsU = o => B.list(mu, o).map(b => b.id);
  assert.deepEqual(idsU({}), ["siege-below", "fight-at-the-temple", "fight-in-the-glade", "a-skirmish"]);
  assert.deepEqual(idsU({ order: "desc" }), ["fight-in-the-glade", "fight-at-the-temple", "siege-below", "a-skirmish"]);
  assert.deepEqual(idsU({ place: "temple" }), ["fight-at-the-temple"]);
  assert.deepEqual(idsU({ session: "14" }), ["fight-at-the-temple", "fight-in-the-glade"]);
  assert.deepEqual([...B.find(mu, "14").hits.keys()].sort(), ["fight-at-the-temple", "fight-in-the-glade"]);
  assert.ok(B.filterOptions(build([UNDATED])).sessions.join() === "14" && B.filterOptions(mu).placeIds.includes("temple"));
  const byNo = q => (Model.searchAll(mu, q).groups.find(g => g.kind === "battle") || { items: [] }).items.map(i => i.id);
  assert.ok(byNo("s14").includes("fight-at-the-temple"));
  assert.ok(!byNo("40").includes("fight-at-the-temple"), "its aftermath's day is not its own");
});

test("13 · helpers for the dashboard: mainOutcome, ongoing, pendingFates (documented, never 'still'), recent", () => {
  const m = build(BATTLES), b = m.battleById.get("fight-in-the-glade");
  assert.equal(B.mainOutcome(b).result, "victory");
  assert.equal(B.mainOutcome(m.battleById.get("a-skirmish")), null);
  assert.deepEqual(B.ongoing(m).map(x => x.id), ["siege-below"]);
  assert.deepEqual(B.pendingFates(m), [
    { battleId: "fight-in-the-glade", personId: "gunslinger", sideId: "foes", outcome: "captured", evidence: "a15", session: 15, later: null, mention: null },
    { battleId: "fight-in-the-glade", personId: "witch", sideId: "foes", outcome: "captured", evidence: "o15", session: 15, later: null, mention: null }], "contract v1.5");
  assert.deepEqual(B.pendingFates(build([UNDATED])).map(f => [f.personId, f.evidence, f.session]), [["spirit", "s14", 14]]);
  const bare = clone(UNDATED); delete bare.sides[0].participants[0].evidence;
  assert.deepEqual(B.pendingFates(build([bare])).map(f => [f.evidence, f.session]), [["s14", 14]], "without evidence: the battle's last moment, even an aftermath");
  assert.deepEqual(B.pendingFates(build([{ ...bare, moments: [] }])).map(f => [f.evidence, f.session, f.mention]), [[null, null, null]], "nothing recorded: no session claimed");
  assert.deepEqual(B.recent(m, 1).map(x => x.id), ["fight-in-the-glade"]);
  assert.deepEqual(B.recent(m).map(x => x.id), ["fight-in-the-glade", "siege-below"], "event-less battles are never recent");
});

test("13b · the last documented situation: recorded (later), only named (mention), closed, or neither", () => {
  const more = { events: [...clone(EVENTS), E("x17", 17, { npcIds: ["gunslinger", "witch"], campaignDay: 42 }), E("x18", 18, { npcIds: ["witch"], campaignDay: 43 })],
    sessions: { 14: { title: "Fourteen" }, 15: { title: "Fifteen" }, 17: { title: "Seventeen" }, 18: { title: "Eighteen" } } };
  const told = later => { const g = clone(GLADE); if (later) g.sides[1].participants[2].later = later; return g; };
  const fateOf = (later, o) => B.pendingFates(build([told(later)], { more, ...(o || {}) })).find(f => f.personId === "witch");
  assert.deepEqual([fateOf().later, fateOf().mention], [null, { eventId: "x18", session: 18 }], "nothing recorded: only where the records last name them");
  const at17 = fateOf({ eventId: "x17", text: "Laid among the prisoners." });
  assert.deepEqual(at17.later, { eventId: "x17", session: 17, text: "Laid among the prisoners." });
  assert.deepEqual(at17.mention, { eventId: "x18", session: 18 }, "a newer event shows that the recorded situation is not the last word");
  assert.equal(fateOf({ eventId: "x18", text: "Walks free." }).mention, null, "nothing newer than it");
  assert.equal(fateOf({ eventId: "x18", text: "Walks free.", closed: true }), undefined, "closed by the DM: no longer an open thread");
  assert.equal(fateOf({ eventId: "nope", text: "?" }).later, null, "an unknown event is skipped");
  assert.equal(fateOf({ eventId: "x18", text: " " }).later, null, "so is one without words");
  // Its text is translated by position, and the section's search finds it.
  const es = clone(ES_CONTENT); es.battles["fight-in-the-glade"].sides[1] = { participants: [{}, {}, { later: { text: "Sale en libertad." } }] };
  const later = { eventId: "x18", text: "Walks free." };
  assert.equal(fateOf(later, { locale: "es-AR", es }).later.text, "Sale en libertad.");
  assert.equal(fateOf(later, { locale: "es-AR" }).later.text, "Walks free.", "no translation: English");
  assert.equal(B.find(build([told(later)], { more, es }), "libertad").hits.get("fight-in-the-glade").field, "later");
  // The battle's own moments are not "later", and a fate left behind on another side is not pending.
  const own = clone(GLADE); own.moments.push({ eventId: "x18", role: "aftermath" });
  assert.equal(B.pendingFates(build([own], { more })).find(f => f.personId === "witch").mention, null);
  const freed = clone(GLADE); freed.sides[1].participants[2].leftAt = "o15"; freed.sides[0].participants.push({ id: "witch", joinedAt: "a15", outcome: "survived" });
  assert.deepEqual(B.pendingFates(build([freed], { more })).map(f => f.personId), ["gunslinger"]);
});

test("13c · scale: a battle unless recorded as a skirmish; filtered and found by it, never derived, never reordering the list", () => {
  const m = build([...BATTLES, SCUFFLE]), ids = o => B.list(m, o).map(b => b.id);
  assert.deepEqual(m.battles.map(b => [b.id, b.scale]), [["siege-below", "major"], ["scuffle", "minor"], ["fight-in-the-glade", "major"], ["a-skirmish", "major"]], "story order, whatever the scale");
  assert.deepEqual([build([{ ...GLADE, scale: "epic" }]).battles[0].scale, codesOf([{ ...GLADE, scale: "major" }, { ...SIEGE, scale: "minor" }])], ["major", []]);
  assert.deepEqual(ids({ scale: "minor" }), ["scuffle"]);
  assert.deepEqual(ids({ scale: "major", result: "victory" }), ["fight-in-the-glade"], "AND with the others");
  assert.deepEqual([B.filterOptions(m).scales, B.filterOptions(build(BATTLES)).scales], [["major", "minor"], ["major"]], "only what the data holds");
  // A skirmish is found by that word in either language, with the reason; a battle is not, for the page never says it.
  assert.deepEqual(["escaramuza", "skirmish"].map(q => [B.find(m, q).hits.get("scuffle").field, B.find(m, q).hits.has("fight-in-the-glade")]), [["scale", false], ["scale", false]]);
  assert.deepEqual([...B.find(m, "major battle").hits.keys()], []);
  assert.ok(Model.searchAll(m, "escaramuza").groups.find(g => g.kind === "battle").items.some(i => i.id === "scuffle"));
  // Whoever has no page is told by the side's label; a side with neither people nor a label says nothing (side-empty).
  assert.deepEqual(codesOf([SCUFFLE]), []);
  assert.equal(m.battleById.get("scuffle").sides[1].label, "The rats");
});

// ── Soft dependencies ───────────────────────────────────────────────────────
test("14 · with the calendar loaded the battle's date is the calendar's span; without it, none is computed", () => {
  const calls = [];
  const cal = api => Model.use({ id: "calendar", order: 10, api });
  cal({ spanOf: (model, ids) => { calls.push(ids); return { from: 40, to: 41, precision: "approximate" }; }, dateKey: d => `d${String(d).padStart(4, "0")}` });
  try {
    const m = build(BATTLES), b = m.battleById.get("fight-in-the-glade");
    assert.deepEqual(b.when, { from: 40, to: 41, precision: "approximate" });
    assert.ok(calls.some(ids => ids.join() === b.coreEventIds.join()), "spanOf gets the core events");
    assert.equal(m.battleById.get("a-skirmish").when, null, "no events: no span asked for");
    cal({ spanOf: () => { throw new Error("calendar broke"); } });
    assert.equal(build(BATTLES).battleById.get("fight-in-the-glade").when, null, "a failing calendar leaves the date unknown, never the battle log broken");
    cal({});
    assert.equal(build(BATTLES).battleById.get("fight-in-the-glade").when, null, "the calendar stub has no spanOf");
  } finally { cal(undefined); }
  assert.equal(build(BATTLES).battleById.get("fight-in-the-glade").when, null);
});

test("15 · with the arcs loaded a battle's arcs come from its core events (event.arcIds); without them, none", () => {
  Model.use({ id: "zz-arcs", order: 20, build(model) {
    model.arcById = new Map([["the-hunt", { id: "the-hunt" }], ["elsewhere", { id: "elsewhere" }]]);
    model.eventById.get("j15a").arcIds = ["the-hunt"];
    model.eventById.get("p14").arcIds = ["elsewhere"];          // a prelude's arc is not the battle's
    model.eventById.get("o15").arcIds = ["the-hunt", "ghost"];  // an arc that does not exist is ignored
  } });
  try {
    const m = build(BATTLES);
    assert.deepEqual(m.battleById.get("fight-in-the-glade").arcIds, ["the-hunt"]);
    assert.deepEqual(B.forArc(m, m.arcById.get("the-hunt")).map(b => b.id), ["fight-in-the-glade"], "an arc finds its battles");
    assert.deepEqual([B.forArc(m, m.arcById.get("elsewhere")), B.forArc(m, null)], [[], []]);
  } finally { Model.use({ id: "zz-arcs", order: 20 }); }
  assert.deepEqual(build(BATTLES).battleById.get("fight-in-the-glade").arcIds, []);
});

// ── Wiring and the shipped files ────────────────────────────────────────────
test("16 · every label the vocabularies need exists in both languages; the view uses only keys that exist", () => {
  const keys = (o, p = "") => Object.entries(o).flatMap(([k, v]) => v && typeof v === "object" && !("other" in v) ? keys(v, `${p}${k}.`) : [`${p}${k}`]);
  for (const dict of [EN, ES]) {
    const all = new Set(keys(dict));
    [...Object.keys(B.STATUS).map(k => `status.${k}`), ...Object.keys(B.RESULTS).map(k => `result.${k}`), ...B.INVOLVEMENT.map(k => `involvement.${k}`),
      ...B.PERSONAL_OUTCOMES.map(k => `personal.${k}`), ...B.MOMENT_ROLES.map(k => `role.${k}`), ...B.SCALES.map(k => `scale.${k}`),
      ...["context", "side", "participant", "later", "moment", "outcome", "consequence", "reward", "scale"].map(k => `field.${k}`),
      // How each person ended it, one by one and counted; the labels the view builds or picks by name.
      ...Object.keys(B.FATE_TONES).flatMap(k => [`personal.${k}`, `fate.${k}`]), "fate.moved",
      ...["joined", "left", "inAndOut", "evidence", "tookPart", "before", "after", "atEnd", "soFar", "onlyAround", "noMoments"],
      ...["character", "event", "session", "place", "quest", "arc"].map(k => `block.${k}`)].forEach(k => assert.ok(all.has(`battles.${k}`), `battles.${k}`));
    const view = readText("js/chronicle-battles-view.js");
    // Every key the view reads is a label (a string or a plural) — never a whole vocabulary.
    const tr = I18N.createTranslator(dict === EN ? "en" : "es-AR");
    [...[...view.matchAll(/tb\(ui, "([\w.]+)"/g)].map(x => x[1]), ...["session", "person", "place", "result", "scale"].map(k => `filter.${k}`)].forEach(k => {
      assert.ok(all.has(`battles.${k}`), `view key battles.${k}`);
      assert.equal(typeof tr(`battles.${k}`, { count: 1 }), "string", `battles.${k} is a label`);
    });
    [...view.matchAll(/ui\.t\("([\w.]+)"/g), ...view.matchAll(/\bt\("([\w.]+)"/g)].forEach(([, k]) => {
      const t = I18N.createTranslator(dict === EN ? "en" : "es-AR");
      assert.ok(t(k) && t(k) !== k, `main key ${k}`);
    });
  }
  assert.equal(EN.battles.status.ongoing, "Ongoing");
  assert.equal(ES.battles.block.character, "Combates");
  // One wording for whoever it is — verbs, no gendered state —, singular and plural; other features reuse it (contract v1.5).
  const es = I18N.createTranslator("es-AR"), en = I18N.createTranslator("en");
  Object.entries(ES.battles.personal).filter(([k]) => k !== "unknown").forEach(([k, label]) => assert.doesNotMatch(label, /\b(\w+[ai]d[oa]|muert[oa])$/i, k));
  assert.deepEqual([1, 2].map(count => es("battles.fate.captured", { count })), ["1 cayó en cautiverio", "2 cayeron en cautiverio"]);
  // An undated battle, in the words the DM approved.
  assert.equal(es("battles.undated", { bound: es("battles.atLatest", { day: es("days.one", { n: 32 }) }) }), "Fecha desconocida · a más tardar el Día 32");
  assert.equal(en("battles.undated", { bound: en("battles.atLatest", { day: en("days.one", { n: 32 }) }) }), "Date unknown · Day 32 at the latest");
});

test("16b · every result has an icon of its own: «Inconcluso» and «Ambiguo» differ in more than the word", () => {
  const shapes = require("../js/chronicle-icons.js").STATUS_ICON_SHAPES;
  const drawn = Object.keys(B.RESULTS).map(r => { assert.ok(shapes[B.RESULTS[r]], r); return JSON.stringify(shapes[B.RESULTS[r]]); });
  assert.equal(drawn.length, 6);
  assert.equal(new Set(drawn).size, drawn.length);
  // How somebody ended has one icon too, whichever page tells it: the page and the cards take this table, none keeps its own.
  assert.deepEqual(Object.keys(B.FATE_TONES).filter(f => !B.FATE_ICON[f]), []); assert.equal(Model.peer("battles").FATE_ICON, B.FATE_ICON);
  for (const f of ["index.html", "js/chronicle-battles-view.js"]) assert.ok(!/\{\s*(?:survived:"survived",\s*)?dead:\s*"died"/.test(readText(f)), f);
});

test("16c · emblems: each way of ending and each kind of moment has one; the battle wears its result's, never one worked out from anybody's fate", () => {
  const { EMBLEM_SHAPES } = require("../js/chronicle-icons.js"), known = names => names.filter(n => !EMBLEM_SHAPES[n]);
  assert.deepEqual(Object.keys(B.FATE_ICON), Object.keys(B.FATE_EMBLEM), "one table beside the other");
  assert.deepEqual(known([...Object.values(B.FATE_EMBLEM), ...Object.values(B.ROLE_EMBLEM), ...Object.values(B.RESULTS)]), [], "all of them drawn");
  assert.equal(new Set(Object.values(B.FATE_EMBLEM)).size, Object.keys(B.FATE_EMBLEM).length, "no two ways of ending look the same");
  assert.equal(Model.peer("battles").FATE_EMBLEM, B.FATE_EMBLEM, "the one the other pages take");
  const of = (status, ...outcomes) => ({ status, outcomes });
  Object.keys(B.RESULTS).forEach(r => assert.equal(B.emblemOf(of("finished", { side: "a", result: r, tone: B.RESULTS[r] })), B.RESULTS[r], r));
  assert.equal(B.emblemOf(of("ongoing")), "combat"); assert.equal(B.emblemOf(of("finished")), "unknown", "no result recorded: that is what it says");
  const won = of("finished", { side: "a", result: "victory", tone: "victory" });
  assert.deepEqual(["prelude", "start", "outcome", "aftermath"].map(r => B.momentEmblem(won, r)), [null, "combat", "victory", null], "what surrounds the fight has none; its end wears the result's");
  assert.equal(B.momentEmblem(of("finished"), "outcome"), "combat", "an end without a recorded result claims none");
});

test("17 · the shipped data (D8/D9): one hunt for Elías, the dragon at Kraghammer; both languages; no battles.* issue", () => {
  const raw = loadFrozenData(), content = loadFrozenContent("es-AR");
  assert.deepEqual(raw.battles.map(b => b.id), ["hunt-for-elias", "kraghammer-dragon"]);
  assert.deepEqual(Object.keys(content.battles).sort(), ["hunt-for-elias", "kraghammer-dragon"]);
  const { issues } = Model.validateData(raw, { translations: { "es-AR": content } });
  assert.deepEqual(issues.filter(i => /^battles\./.test(i.code || "")), []);
  const m = Model.build(raw, { locale: "es-AR", t: I18N.createTranslator("es-AR"), translations: { "es-AR": content }, searchTs: ts() });
  const hunt = m.battleById.get("hunt-for-elias");
  assert.equal(hunt.title, "La persecución de Elías");
  // One pursuit (D8): the sniper at the temple, the duel by the stream and the clearing; the clearing begins at s14_08.
  assert.equal(hunt.coreEventIds[0], "s13_11");
  assert.equal(B.roleIn(hunt, "s14_08"), "turn");
  assert.equal(B.roleIn(hunt, "s15_07"), "outcome");
  // Elías and Eskeliga one side, Hungar another.
  assert.deepEqual(hunt.sides.map(sd => sd.participants.map(p => p.personId)), [["sorfon", "ayante", "mortis", "ereldra", "fungrim", "locus", "aldis"], ["elias", "eskliga"], ["hungar"]]);
  assert.deepEqual(hunt.sessionNos, [13, 14, 15]);
  // Kraghammer: only the aftermath was played on record — no date, but before s8_01, so before the hunt; the dragon linked through it.
  const drake = m.battleById.get("kraghammer-dragon");
  assert.deepEqual([drake.coreEventIds, drake.when, drake.days], [[], null, []]);
  assert.deepEqual([drake.bound, drake.knownFrom], [{ before: "s8_01", after: null }, [8]]);
  assert.deepEqual(B.list(m, {}).map(b => b.id), ["kraghammer-dragon", "hunt-for-elias"]);
  assert.ok(m.eventById.get("s8_01").npcIds.includes("haftifaflmorhen"));
});
