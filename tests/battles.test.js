// The battle log (js/chronicle-battles.js): normalisation, derived fields, reverse indexes, every validation code (both ways),
// the translation overlay, the universal and section searches, filters and order, the dashboard helpers, the soft
// dependencies on the calendar and the arcs (present and absent), a missing file, and the base model left unchanged.
// Fixtures only — the real battles wait for the DM's approval (D8/D9); their shape mirrors the reference case
// (sessions 14–15, a fight that starts at one session's end and finishes in the next).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, PCS, loadRealData, loadContent, readText, readJson } = require("./helpers");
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
  assert.deepEqual(b.outcomes, [{ side: "party", result: "victory", tone: "done", note: "Two of three bound.", evidence: "o15" }]);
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
  assert.equal(B.roleIn(m.battleById.get("fight-in-the-glade"), "j15b"), "join");
  assert.ok(Object.keys(m.eventById.get("p14")).includes("battleIds"), "an ordinary, enumerable property (contract v1.2)");
});

test("4 · the base model is the same with or without the module — real data and a fixture with battles", () => {
  const real = () => Model.build(loadRealData(), { locale: "es-AR", t: I18N.createTranslator("es-AR"), translations: { "es-AR": loadContent("es-AR") }, searchTs: ts() });
  const realWithout = without(real), realWith = real(), keys = Object.keys(realWithout);
  assert.deepStrictEqual(baseView(realWith, keys), baseView(realWithout, keys));
  assert.deepEqual(realWith.battles.map(b => b.id), ["hunt-for-elias", "kraghammer-dragon"], "the shipped battles (D8/D9)");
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
  const m = build(change), b = m.battleById.get("fight-in-the-glade");
  assert.deepEqual(B.sidesOf(b, "dwarf").map(x => x.side.id), ["party", "foes"]);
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
});

test("13 · helpers for the dashboard: mainOutcome, ongoing, pendingFates (documented, never 'still'), recent", () => {
  const m = build(BATTLES), b = m.battleById.get("fight-in-the-glade");
  assert.equal(B.mainOutcome(b).result, "victory");
  assert.equal(B.mainOutcome(m.battleById.get("a-skirmish")), null);
  assert.deepEqual(B.ongoing(m).map(x => x.id), ["siege-below"]);
  assert.deepEqual(B.pendingFates(m).map(f => [f.personId, f.outcome, f.evidence, f.session]),
    [["gunslinger", "captured", "a15", 15], ["witch", "captured", "o15", 15]]);
  assert.deepEqual(B.recent(m, 1).map(x => x.id), ["fight-in-the-glade"]);
  assert.deepEqual(B.recent(m).map(x => x.id), ["fight-in-the-glade", "siege-below"], "event-less battles are never recent");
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
    assert.deepEqual(build(BATTLES).battleById.get("fight-in-the-glade").arcIds, ["the-hunt"]);
  } finally { Model.use({ id: "zz-arcs", order: 20 }); }
  assert.deepEqual(build(BATTLES).battleById.get("fight-in-the-glade").arcIds, []);
});

// ── Wiring and the shipped files ────────────────────────────────────────────
test("16 · every label the vocabularies need exists in both languages; the view uses only keys that exist", () => {
  const keys = (o, p = "") => Object.entries(o).flatMap(([k, v]) => v && typeof v === "object" && !("other" in v) ? keys(v, `${p}${k}.`) : [`${p}${k}`]);
  for (const dict of [EN, ES]) {
    const all = new Set(keys(dict));
    [...Object.keys(B.STATUS).map(k => `status.${k}`), ...Object.keys(B.RESULTS).map(k => `result.${k}`), ...B.INVOLVEMENT.map(k => `involvement.${k}`),
      ...B.PERSONAL_OUTCOMES.map(k => `personal.${k}`), ...B.MOMENT_ROLES.map(k => `role.${k}`),
      ...["context", "side", "participant", "moment", "outcome", "consequence", "reward"].map(k => `field.${k}`),
      ...["character", "event", "session", "place"].map(k => `block.${k}`)].forEach(k => assert.ok(all.has(`battles.${k}`), `battles.${k}`));
    const view = readText("js/chronicle-battles-view.js");
    // Every key the view reads is a label (a string or a plural) — never a whole vocabulary.
    const tr = I18N.createTranslator(dict === EN ? "en" : "es-AR");
    [...[...view.matchAll(/tb\(ui, "([\w.]+)"/g)].map(x => x[1]), ...["session", "person", "place", "result"].map(k => `filter.${k}`)].forEach(k => {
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
});

test("17 · the shipped data (D8/D9): one hunt for Elías, the dragon at Kraghammer; both languages; no battles.* issue", () => {
  const raw = loadRealData(), content = loadContent("es-AR");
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
  // Kraghammer: only the aftermath was played on record — no date, no place, the dragon linked through s8_01.
  const drake = m.battleById.get("kraghammer-dragon");
  assert.deepEqual(drake.coreEventIds, []);
  assert.ok(m.eventById.get("s8_01").npcIds.includes("haftifaflmorhen"));
});
