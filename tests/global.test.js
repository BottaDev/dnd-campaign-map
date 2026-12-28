// A session's Global Notes (the DM's session log template, docs/session-log-template.md): the optional
// `global` block of sessions.json — achievements, allies and enemies — in the model (normalised, translated,
// checked, searchable), in the Taller's data core (bilingual finishing, field order, validation) and on the page.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, PCS, readText } = require("./helpers");
const E = require("../js/chronicle-editor.js");

const GLOBAL = {
  achievements: [{ title: "Records", text: "Heaviest lift: 85.4 lbs" }],
  allies: [
    { name: "Gilmore", location: "The City", affiliations: "The Guild", notes: "Sells them potions at cost." },
    { name: "Hlin Trollbane" },
  ],
  enemies: [{ name: "Torga Icevein", location: "Unknown", notes: "Swore revenge after the caravan." }],
};
const ES = {
  achievements: [{ title: "Récords", text: "Mayor carga: 85,4 lb" }],
  allies: [{ notes: "Les vende pociones al costo." }, {}],
  enemies: [{ location: "Desconocido", notes: "Juró venganza después de la caravana." }],
};
const raw = global => ({
  characters: PCS.map(p => ({ ...p })), routes: {}, events: [], quests: [],
  npcs: [{ id: "gilmore", name: "Gilmore", category: "person" }, { id: "guild", name: "The Guild", category: "faction" }],
  locations: [{ id: "city", name: "The City", kind: "city" }],
  sessions: { 1: { title: "One", playedOn: "2026-01-01", ...(global === undefined ? {} : { global }) }, 3: { title: "Three", playedOn: "2026-01-15" } },
});
const build = (r, locale, es) => Model.build(r, { locale: locale || "en", t: I18N.createTranslator(locale || "en"),
  translations: es ? { "es-AR": { sessions: { 1: { global: es } } } } : {} });
const errors = m => m.issues.filter(i => i.level === "error").map(i => i.msg);

test("model · global notes normalised, in recorded order, with their English source kept", () => {
  const m = build(raw(GLOBAL)), g = m.sessionByNo.get(1).global;
  assert.equal(g.has, true);
  assert.deepEqual(g.achievements.map(a => [a.title, a.text]), [["Records", "Heaviest lift: 85.4 lbs"]]);
  assert.deepEqual(g.allies.map(r => r.name), ["Gilmore", "Hlin Trollbane"]);
  assert.equal(g.allies[0].location, "The City"); assert.equal(g.allies[0].affiliationsEn, "The Guild");
  assert.equal(g.allies[1].notes, "", "a missing field is an empty text");
  assert.deepEqual(errors(m), []);
  const none = m.sessionByNo.get(3).global;
  assert.equal(none.has, false); assert.deepEqual([none.achievements, none.allies, none.enemies], [[], [], []]);
  const stub = build({ ...raw(GLOBAL), events: [{ id: "e2", session: 2, title: "T", summary: "S" }] }).sessionByNo.get(2);
  assert.equal(stub.isStub, true); assert.equal(stub.global.has, false, "a session with events but no log has none either");
});

test("model · the Spanish overlay is positional, field by field, with English where it says nothing", () => {
  const g = build(raw(GLOBAL), "es-AR", ES).sessionByNo.get(1).global;
  assert.equal(g.achievements[0].title, "Récords");
  assert.equal(g.allies[0].name, "Gilmore", "an untranslated name stays English");
  assert.equal(g.allies[0].nameEn, "Gilmore");
  assert.equal(g.allies[0].notes, "Les vende pociones al costo.");
  assert.equal(g.allies[0].location, "The City");
  assert.equal(g.enemies[0].location, "Desconocido");
  const off = build(raw(GLOBAL), "es-AR", { ...ES, allies: [{ notes: "solo uno" }] }).sessionByNo.get(1).global;
  assert.equal(off.allies[0].notes, "Sells them potions at cost.", "a list of another length is ignored");
  const warns = Model.checkTranslations(raw(GLOBAL), { sessions: { 1: { global: { allies: [{}] } } } }, "es-AR").map(i => i.msg).join("\n");
  assert.match(warns, /session 1 global\.allies: has 1 entries, the English source has 2/);
});

test("model · malformed global notes are errors", () => {
  assert.match(errors(build(raw(["x"]))).join("\n"), /Session 1: "global" must be an object/);
  assert.match(errors(build(raw({ allies: "Gilmore" }))).join("\n"), /global\.allies must be a list/);
  const e = errors(build(raw({ allies: [{ location: "The City" }], achievements: [{}] }))).join("\n");
  assert.match(e, /global\.allies\[0\] has no name/);
  assert.match(e, /global\.achievements\[0\] is empty/);
  assert.deepEqual(errors(build(raw({ achievements: [{ text: "Only a text" }] }))), [], "an achievement may be just its text");
  assert.equal(Model.validateData(raw({ enemies: [{ notes: "nameless" }] })).issues.some(i => i.level === "error" && /enemies\[0\] has no name/.test(i.msg)), true);
});

test("model · the Sessions search finds the global notes in both languages and says why", () => {
  const ten = build(raw(GLOBAL), "en", ES), tes = build(raw(GLOBAL), "es-AR", ES);
  for (const [m, q] of [[ten, "potions"], [ten, "venganza"], [tes, "pociones"], [tes, "Icevein"], [ten, "heaviest"]]) {
    const hit = Model.findSessions(m, q).hits.get(1);
    assert.ok(hit, q);
    assert.equal(hit.field, "global", q);
  }
  assert.equal(Model.findSessions(tes, "pociones").hits.get(1).text, "Gilmore — The City — The Guild — Les vende pociones al costo.");
  assert.equal(Model.findSessions(ten, "venganza").hits.get(1).text, "Torga Icevein — Unknown — Swore revenge after the caravan.", "the line in the language on screen");
});

// ── The Taller's data core ──────────────────────────────────────────────────
const base = () => ({ raw: raw(undefined), content: { locale: "es-AR", sessions: {} } });

test("taller · global notes finished in both languages: blank rows dropped, Spanish-only texts also English, field order kept", () => {
  const b = base();
  let p = E.publishedPair(b, "session", "1");
  p = E.withField(p, ["recap"], { summary: "Before." });
  p = E.withList(p, ["global", "allies"], "add", null, {});
  p = E.withText(p, ["global", "allies", 0, "name"], "en", "Gilmore");
  p = E.withText(p, ["global", "allies", 0, "notes"], "es", "Amigo del grupo");
  p = E.withList(p, ["global", "allies"], "add", null, {});            // an unused row
  p = E.withList(p, ["global", "enemies"], "add", null, {});           // an unused list
  p = E.withList(p, ["global", "achievements"], "add", null, {});
  p = E.withText(p, ["global", "achievements", 0, "title"], "es", "Récords");
  const a = E.applyDraft(b, E.putRecord(E.emptyDraft(b), b, "session", "1", p));
  const s = a.raw.sessions["1"], t = a.content.sessions["1"];
  assert.deepEqual(s.global, { achievements: [{ title: "Récords" }], allies: [{ name: "Gilmore", notes: "Amigo del grupo" }] });
  assert.deepEqual(t.global.allies, [{ notes: "Amigo del grupo" }]);
  assert.deepEqual(Object.keys(s), ["title", "playedOn", "global", "recap"], "global goes before the recap, as in the log");
  // Emptied again: the block leaves the record.
  let q = E.publishedPair(b, "session", "1");
  q = E.withList(q, ["global", "allies"], "add", null, {});
  const a2 = E.applyDraft(b, E.putRecord(E.emptyDraft(b), b, "session", "1", q));
  assert.equal("global" in a2.raw.sessions["1"], false);
});

test("taller · an ally or enemy with something written needs a name; the model's own message is not repeated", () => {
  const b = base();
  let p = E.publishedPair(b, "session", "1");
  p = E.withList(p, ["global", "enemies"], "add", null, {});
  p = E.withText(p, ["global", "enemies", 0, "location"], "en", "The City");
  const v = E.validate(b, E.putRecord(E.emptyDraft(b), b, "session", "1", p));
  assert.deepEqual(v.errors.map(i => [i.field, i.code]), [["global.enemies.0.name", "required"]]);
  p = E.withText(p, ["global", "enemies", 0, "name"], "es", "Torga");
  assert.equal(E.validate(b, E.putRecord(E.emptyDraft(b), b, "session", "1", p)).ok, true, "a Spanish name also counts");
});

// ── The page ────────────────────────────────────────────────────────────────
test("page · the session log ends with its global notes, names linked only on an exact match", () => {
  const html = readText("index.html"), js = readText("js/chronicle-taller.js");
  assert.match(html, /<sc-if value="\{\{ s\.hasGlobal \}\}">\s*<h2 class="cc-h2" data-blk="global" tabIndex="-1">\{\{ t\.session\.global \}\}<\/h2>/);
  for (const k of ["achievements", "allies", "enemies"]) assert.match(html, new RegExp(`\\{\\{ t\\.session\\.${k} \\}\\}`), k);
  assert.ok(html.indexOf("s.hasGlobal") > html.indexOf("s.hasCompleted") && html.indexOf("s.hasGlobal") < html.indexOf("{{ s.effects }}"), "after the closed threads");
  assert.match(html, /const glob=this\.globalVm\(s\.global\)[\s\S]*?\.\.\.glob,\n    \};/);
  assert.match(html, /globalVm\(g\)\{[\s\S]*?m\.resolveName\(en\|\|text\)/, "linked through the exact-name index");
  for (const k of ["achievements", "allies", "enemies"]) assert.match(js, new RegExp(`globalList\\(ctx, "${k}"\\)`), `the Taller edits ${k}`);
});
