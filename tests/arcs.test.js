// Narrative arcs (js/chronicle-arcs.js + js/chronicle-arcs-view.js): normalization and its derived fields, the reverse
// indexes, every validation code (both ways), the hierarchy without loops, translations, the universal and the section
// searches, the helpers other features read, the calendar used only when it is there, the view's renderers (on a
// stand-in ui) and the base model left exactly as it was. On fixtures, but for the last test: the real arcs.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, PCS, readText, loadFrozenData, loadFrozenContent } = require("./helpers");
const { baseView } = require("../tools/feature-modules.js");
const Views = require("../js/chronicle-views.js");

// The base model before the arcs module registers itself — to compare with the one built with it.
const RAW_PEOPLE = {
  characters: PCS,
  npcs: [{ id: "dargan", name: "Dargan" }, { id: "sarenrae", name: "Sarenrae", category: "deity" }, { id: "caval", name: "Caval", aliases: ["The Betrayer"] }],
};
function fixture(arcs, more) {
  return {
    ...RAW_PEOPLE, routes: {},
    locations: [{ id: "vasselheim", name: "Vasselheim", kind: "city" }, { id: "chapel", name: "Chapel of Pelor", kind: "site", parentId: "vasselheim" }],
    sessions: { 1: { title: "One", playedOn: "2026-01-01" }, 2: { title: "Two", playedOn: "2026-01-08" }, 3: { title: "Three", playedOn: "2026-01-15" } },
    quests: [{ id: "temple", title: "The Temple", status: "active", sessions: [1, 2, 3] }, { id: "fourteen", title: "The Fourteen", status: "active", sessions: [3] },
      { id: "done", title: "A Closed Matter", status: "completed", sessions: [3] }],
    events: [
      { id: "e1", session: 1, campaignDay: 1, type: "revelation", title: "Sarenrae speaks", summary: "The goddess answers.", characterIds: ["sorfon"], npcIds: ["sarenrae"], questIds: ["temple"], locationId: "chapel" },
      { id: "e2", session: 1, campaignDay: 2, type: "combat", title: "Ambush", summary: "Steel in the dark.", characterIds: ["sorfon", "mortis"], npcIds: ["caval"], locationId: "vasselheim" },
      { id: "e3", session: 2, campaignDay: 5, type: "decision", title: "The road home", summary: "He decides.", characterIds: ["sorfon", "ayante"], npcIds: ["dargan"], questIds: ["temple"] },
      { id: "e4", session: 2, campaignDay: 4, type: "conversation", title: "An old name", summary: "Caval is named.", characterIds: ["mortis"], npcIds: ["caval"], unresolved: ["Who was Caval to him?"] },
      { id: "e5", session: 3, campaignDay: 6, type: "travel", title: "Back to the chapel", summary: "They return.", characterIds: ["sorfon"], questIds: ["fourteen"], locationId: "chapel" },
      { id: "e6", session: 3, campaignDay: 3, type: "revelation", title: "Morgas", summary: "A voice calls him Morgas.", characterIds: ["mortis"], questIds: ["done"] },
    ],
    ...(arcs === undefined ? {} : { arcs }), ...(more || {}),
  };
}
const ARCS = () => [
  { id: "sorfon-origin", title: "The Origin of Sorfon", summary: "Who Sorfon is, and whose.", status: "active", scope: "individual",
    protagonistIds: ["sorfon"], questIds: ["temple"],
    beats: [{ eventId: "e3", role: "turning", note: "He chooses to go back." }, { eventId: "e1" }, { eventId: "e5", certainty: "suspected" }],
    open: [{ text: "He means to go back to his mother.", eventIds: ["e3"] }, { text: "Gerard may be his kin.", certainty: "suspected" }],
    relatedArcIds: ["mortis-past"] },
  { id: "mortis-past", title: "The Past of Mortis", summary: "Morgas, eight hundred years ago.", status: "suspended", scope: "individual",
    protagonistIds: ["mortis"], beats: [{ eventId: "e4" }, { eventId: "e6" }, { eventId: "e2" }] },
  { id: "world-thread", title: "A World Thread", summary: "Something wider.", status: "resolved", scope: "world",
    beats: [{ eventId: "e2" }, { eventId: "e5" }], resolution: "It was settled.", parentId: "sorfon-origin" },
];
const ES = {
  arcs: { "sorfon-origin": { title: "El origen de Sorfon", summary: "Quién es Sorfon: una revelación sobre su familia.",
    beats: [{ note: "Elige volver." }, {}, {}], open: [{ text: "Quiere volver con su madre." }, {}] } },
};
const translator = code => I18N.createTranslator(code);
const searchTs = () => I18N.LOCALES.map(l => translator(l.code));
const build = (raw, locale = "en", translations = {}) => Model.build(raw, { locale, t: translator(locale), translations, searchTs: searchTs() });

const before = { none: build(fixture()), empty: build(fixture([])), arcs: build(fixture(ARCS())) };

I18N.extend("en", require("../locales/arcs.en.js"));
I18N.extend("es-AR", require("../locales/arcs.es-AR.js"));
const A = require("../js/chronicle-arcs.js");

const codesOf = raw => Model.validateData(raw).issues.filter(i => /^arcs\./.test(i.code || "")).map(i => i.code);
const withArc = (patch, extra) => fixture([{ ...ARCS()[0], ...patch }, ...(extra || [])]);
const ids = list => list.map(x => x.id);

// ── The base model ───────────────────────────────────────────────────────────
test("1 · the base model is unchanged: no file, an empty file, and arcs (apart from their declared arcIds)", () => {
  const keys = Object.keys(before.none);
  assert.deepStrictEqual(baseView(build(fixture()), keys), baseView(before.none, keys), "no arcs.json");
  assert.deepStrictEqual(baseView(build(fixture([])), keys), baseView(before.empty, keys), "an empty arcs.json");
  const m = build(fixture(ARCS()));
  assert.deepStrictEqual(baseView(m, keys), baseView(before.arcs, keys), "with arcs, only arcIds were added");
  assert.ok(Array.isArray(m.arcs) && m.arcById instanceof Map, "the arcs' own namespace");
  assert.deepEqual(build(fixture()).arcs, [], "a missing file is no arcs");
  assert.ok(Object.keys(m.eventById.get("e1")).includes("arcIds"), "arcIds is an ordinary enumerable property");
  assert.equal(m.eventById.get("e1").hasOwnProperty("arcIds") && m.questById.get("done").arcIds, undefined, "entries no arc touches stay as they were");
  assert.equal(m.issues.filter(i => /^arcs\./.test(i.code || "")).length, 0, "the fixture is clean");
});

// ── Normalization and derived fields ─────────────────────────────────────────
test("2 · an arc: beats in story order, defaults, sessions, days, places, first/latest, the latest update", () => {
  const m = build(fixture(ARCS())), a = m.arcById.get("sorfon-origin"), b = m.arcById.get("mortis-past");
  assert.deepEqual(a.eventIds, ["e1", "e3", "e5"], "chronological whatever the stored order");
  assert.deepEqual(a.beats.map(x => [x.eventId, x.role, x.roleDerived, x.certainty]),
    [["e1", "revelation", true, "confirmed"], ["e3", "turning", false, "confirmed"], ["e5", "step", true, "suspected"]], "role from the event type, else a step");
  assert.equal(b.beats.find(x => x.eventId === "e2").role, "conflict", "combat → conflict");
  assert.deepEqual(a.sessionNos, [1, 2, 3], "events from different sessions");
  assert.deepEqual(a.days, [1, 5, 6]);
  assert.deepEqual(a.placeIds, ["chapel"]);
  assert.deepEqual(a.allPlaceIds, ["chapel", "vasselheim"], "with the places they lie in");
  assert.equal(a.firstEventId, "e1"); assert.equal(a.lastEventId, "e5");
  assert.deepEqual(b.eventIds, ["e2", "e6", "e4"]);
  assert.deepEqual(b.lastUpdate, { session: 3, eventId: "e6" }, "the highest session, not the latest day");
  assert.equal(b.lastEventId, "e4", "the latest in the story is another thing");
  assert.deepEqual([a.status, a.statusLabel, a.statusTone, a.scope, a.scopeLabel], ["active", "Active", "active", "individual", "Individual"]);
  assert.deepEqual([b.statusTone, m.arcById.get("world-thread").statusTone], ["pending", "done"]);
  assert.deepEqual(a.open.map(o => [o.text, o.eventIds, o.certainty]), [["He means to go back to his mother.", ["e3"], "confirmed"], ["Gerard may be his kin.", [], "suspected"]]);
  assert.deepEqual(b.eventOpen, [{ eventId: "e4", text: "Who was Caval to him?" }], "the events' own unresolved lines");
  assert.equal(a.situation, "", "never invented");
});

test("3 · protagonists vs. participants, and the reverse indexes both ways", () => {
  const m = build(fixture(ARCS())), a = m.arcById.get("sorfon-origin"), b = m.arcById.get("mortis-past");
  assert.deepEqual(a.protagonistIds, ["sorfon"]);
  assert.deepEqual(a.participantIds, ["sarenrae", "ayante", "dargan"], "everyone in its events but the protagonists");
  assert.deepEqual(b.participantIds, ["caval", "sorfon"], "most beats first");
  assert.equal(b.beatCounts.caval, 2);
  assert.deepEqual(m.eventById.get("e2").arcIds, ["mortis-past", "world-thread"], "an event in more than one arc");
  assert.deepEqual(m.eventById.get("e5").arcIds, ["sorfon-origin", "world-thread"]);
  assert.deepEqual(m.personById.get("sorfon").arcIds, ["sorfon-origin", "mortis-past", "world-thread"]);
  assert.equal(A.roleOf(a, "sorfon"), "protagonist"); assert.equal(A.roleOf(b, "sorfon"), "participant"); assert.equal(A.roleOf(a, "caval"), null);
  assert.deepEqual(m.questById.get("temple").arcIds, ["sorfon-origin"]);
  assert.equal(m.questById.get("fourteen").arcIds, undefined, "a quest only through the arc's own questIds, never through its events");
  assert.deepEqual(m.placeById.get("vasselheim").arcIds, ["sorfon-origin", "mortis-past", "world-thread"], "places include what lies inside them");
  assert.deepEqual(m.placeById.get("chapel").arcIds, ["sorfon-origin", "world-thread"]);
  assert.equal(Model.resolveRef(m, "arc", "mortis-past"), b);
  assert.equal(Model.resolveRef(m, "arc", "nope"), null);
});

test("4 · an arc's status is its own: changing its quest's status leaves it as it was", () => {
  const raw = fixture(ARCS());
  const done = { ...raw, quests: raw.quests.map(q => (q.id === "temple" ? { ...q, status: "completed" } : q)) };
  const x = build(raw).arcById.get("sorfon-origin"), y = build(done).arcById.get("sorfon-origin");
  assert.deepEqual([y.status, y.statusLabel, y.statusTone], [x.status, x.statusLabel, x.statusTone]);
  const keys = Object.keys(x).filter(k => !/^(find|findText|searchText|contextText|nameKeys)$/.test(k));
  keys.forEach(k => assert.deepStrictEqual(y[k], x[k], `arc.${k}`));
  assert.ok(!keys.some(k => /progress|percent/i.test(k)), "no progress figure");
});

// ── Validation: every code, positive and negative ───────────────────────────
test("5 · validation codes — errors", () => {
  const clean = codesOf(fixture(ARCS()));
  assert.deepEqual(clean, [], "the clean fixture has none");
  const cases = {
    notArray: fixture({ "sorfon-origin": {} }),
    noId: fixture([{ title: "x" }, ...ARCS()]),
    dupId: fixture([...ARCS(), ARCS()[1]]),
    badId: withArc({ id: "Sorfon_Origin" }),
    noTitle: withArc({ title: "" }),
    noSummary: withArc({ summary: " " }),
    badStatus: withArc({ status: "done" }),
    badScope: withArc({ scope: "personal" }),
    noBeats: withArc({ beats: [] }),
    unknownEvent: withArc({ beats: [...ARCS()[0].beats, { eventId: "zz" }] }),
    dupEvent: withArc({ beats: [...ARCS()[0].beats, { eventId: "e1" }] }),
    badRole: withArc({ beats: [{ eventId: "e1", role: "climax" }, { eventId: "e3" }] }),
    badCertainty: withArc({ beats: [{ eventId: "e1", certainty: "likely" }, { eventId: "e3" }] }),
    unknownPerson: withArc({ protagonistIds: ["sorfon", "nobody"] }),
    unknownQuest: withArc({ questIds: ["temple", "nope"] }),
    unknownParent: withArc({ parentId: "nope" }),
    parentSelf: withArc({ parentId: "sorfon-origin" }),
    unknownRelated: withArc({ relatedArcIds: ["nope"] }),
    unknownOpenEvent: withArc({ open: [{ text: "x", eventIds: ["zz"] }] }),
  };
  Object.entries(cases).forEach(([code, raw]) => {
    const got = codesOf(raw), level = Model.validateData(raw).issues.find(i => i.code === `arcs.${code}`);
    assert.ok(got.includes(`arcs.${code}`), `${code}: reported (got ${got.join(", ")})`);
    assert.equal(level.level, "error", `${code} is an error`);
  });
  // Open-item certainty too, and the model keeps loading.
  assert.ok(codesOf(withArc({ open: [{ text: "x", certainty: "maybe" }] })).includes("arcs.badCertainty"));
  assert.equal(build(cases.unknownEvent).arcById.get("sorfon-origin").eventIds.length, 3, "an unknown event is dropped, the arc kept");
  assert.equal(build(cases.dupId).arcs.length, 3, "the duplicate is ignored");
  assert.equal(build(cases.badRole).arcById.get("sorfon-origin").beats[0].role, "revelation", "a bad role falls back to the derived one");
});

test("6 · validation codes — warnings", () => {
  const second = { id: "mortis-past", title: "M", summary: "S", status: "active", scope: "individual", protagonistIds: ["mortis"], beats: [{ eventId: "e2" }, { eventId: "e6" }] };
  const cases = {
    protagonistAbsent: withArc({ protagonistIds: ["sorfon", "ereldra"], scope: "group" }),
    sameAsQuest: withArc({ beats: [{ eventId: "e1" }, { eventId: "e3" }] }),
    questDisjoint: withArc({ questIds: ["temple", "done"] }),
    scopeMismatch: withArc({ protagonistIds: [] }),
    oneSession: withArc({ beats: [{ eventId: "e1" }, { eventId: "e2" }] }),
    resolvedNoResolution: withArc({ status: "resolved" }),
    resolutionNotResolved: withArc({ resolution: "It ended." }),
    relatedIsParent: withArc({ relatedArcIds: ["mortis-past"] }, [{ ...second, parentId: "sorfon-origin" }]),
    emptyOpen: withArc({ open: [{ text: "" }] }),
  };
  Object.entries(cases).forEach(([code, raw]) => {
    const issue = Model.validateData(raw).issues.find(i => i.code === `arcs.${code}`);
    assert.ok(issue, `${code}: reported (got ${codesOf(raw).join(", ")})`);
    assert.equal(issue.level, "warn", `${code} is a warning`);
  });
  assert.ok(codesOf(withArc({ scope: "group" })).includes("arcs.scopeMismatch"), "a group arc needs two protagonists");
  assert.ok(!codesOf(withArc({ scope: "group", protagonistIds: ["sorfon", "ayante"] })).includes("arcs.scopeMismatch"));
  assert.ok(!codesOf(withArc({ questIds: [] })).includes("arcs.sameAsQuest"), "no quest, no sameAsQuest");
  assert.deepEqual(build(cases.emptyOpen).arcById.get("sorfon-origin").open, [], "an empty open item is dropped");
});

test("7 · hierarchy: loops reported and cut at their first arc; related arcs symmetric, no self-links, no duplicates", () => {
  const base = { title: "T", summary: "S", status: "active", scope: "world", beats: [{ eventId: "e1" }, { eventId: "e3" }] };
  const two = build(fixture([{ ...base, id: "a", parentId: "b" }, { ...base, id: "b", parentId: "a" }]));
  assert.deepEqual([two.arcById.get("a").parentId, two.arcById.get("b").parentId], [null, "a"], "A→B→A: cut at A");
  assert.deepEqual(two.arcById.get("a").childIds, ["b"]);
  assert.equal(two.issues.filter(i => i.code === "arcs.parentLoop").length, 1, "reported once");
  const three = build(fixture([{ ...base, id: "a", parentId: "b" }, { ...base, id: "b", parentId: "c" }, { ...base, id: "c", parentId: "a" }]));
  assert.deepEqual(["a", "b", "c"].map(x => three.arcById.get(x).parentId), [null, "c", "a"], "A→B→C→A: cut at A");
  assert.equal(three.issues.filter(i => i.code === "arcs.parentLoop").length, 1);
  assert.ok(!codesOf(fixture(ARCS())).includes("arcs.parentLoop"), "a plain parent is no loop");
  const rel = build(fixture([{ ...base, id: "a", relatedArcIds: ["a", "b", "b"] }, { ...base, id: "b", relatedArcIds: ["a"] }, { ...base, id: "c" }]));
  assert.deepEqual(rel.arcById.get("a").relatedIds, ["b"]);
  assert.deepEqual(rel.arcById.get("b").relatedIds, ["a"]);
  const m = build(fixture(ARCS()));
  assert.deepEqual(m.arcById.get("mortis-past").relatedIds, ["sorfon-origin"], "stored once, shown from both sides");
  assert.deepEqual(m.arcById.get("sorfon-origin").childIds, ["world-thread"]);
});

// ── Translations ─────────────────────────────────────────────────────────────
test("8 · Spanish overlay: per-field fallback, positional beats/open only when as long as the English", () => {
  const es = build(fixture(ARCS()), "es-AR", { "es-AR": ES }), a = es.arcById.get("sorfon-origin");
  assert.equal(a.title, "El origen de Sorfon"); assert.equal(a.titleEn, "The Origin of Sorfon");
  assert.equal(a.statusLabel, "Activo"); assert.equal(a.scopeLabel, "Individual");
  assert.equal(a.beats.find(b => b.eventId === "e3").note, "Elige volver.", "matched by stored position");
  assert.equal(a.open[0].text, "Quiere volver con su madre."); assert.equal(a.open[1].text, "Gerard may be his kin.", "an empty translation falls back");
  assert.deepEqual(a.enOnly, [], "everything shown has its Spanish");
  const b = es.arcById.get("mortis-past");
  assert.deepEqual(b.enOnly, ["title", "summary"], "untranslated texts are marked as English");
  const short = build(fixture(ARCS()), "es-AR", { "es-AR": { arcs: { "sorfon-origin": { beats: [{ note: "x" }] } } } });
  assert.equal(short.arcById.get("sorfon-origin").beats.find(x => x.eventId === "e3").note, "He chooses to go back.", "mismatched length → English");
  assert.equal(build(fixture(ARCS())).arcById.get("sorfon-origin").enOnly.length, 0, "English needs no mark");
});

test("9 · translation checks: unknown arc, lengths, texts without an English source", () => {
  const check = content => Model.validateData(fixture(ARCS()), { translations: { "es-AR": content } }).issues.filter(i => /^arcs\.i18n/.test(i.code || ""));
  assert.deepEqual(check(ES), [], "a good translation");
  const codes = list => list.map(i => i.code);
  assert.deepEqual(codes(check({ arcs: { ghost: { title: "x" } } })), ["arcs.i18n.unknownArc"]);
  assert.match(check({ arcs: { ghost: {} } })[0].msg, /^i18n\/es-AR: /, "the shared prefix");
  assert.deepEqual(codes(check({ arcs: { "sorfon-origin": { beats: [{}] } } })), ["arcs.i18n.beatsLength"]);
  assert.deepEqual(codes(check({ arcs: { "sorfon-origin": { open: [] } } })), ["arcs.i18n.openLength"]);
  assert.deepEqual(codes(check({ arcs: { "sorfon-origin": { situation: "Aún no." } } })), ["arcs.i18n.noSource"]);
  assert.deepEqual(codes(check({ arcs: { "mortis-past": { beats: [{ note: "x" }, {}, {}] } } })), ["arcs.i18n.noSource"], "a note the English beat lacks");
  assert.ok(build(fixture(ARCS()), "es-AR", { "es-AR": { arcs: { ghost: {} } } }).issues.some(i => i.code === "arcs.i18n.unknownArc"), "also when the page builds");
});

// ── Search ───────────────────────────────────────────────────────────────────
test("10 · the universal search: arcs in either language, accents ignored, numbers as sessions or days", () => {
  const tr = { "es-AR": ES };
  for (const locale of ["en", "es-AR"]) {
    const m = build(fixture(ARCS()), locale, tr);
    const arcIds = q => { const g = Model.searchAll(m, q).groups.find(x => x.kind === "arc"); return g ? g.items.map(i => i.id) : []; };
    assert.deepEqual(arcIds("origen"), ["sorfon-origin"], `${locale}: the Spanish title`);
    assert.deepEqual(arcIds("origin of sorfon"), ["sorfon-origin"], `${locale}: the English title`);
    assert.deepEqual(arcIds("revelacion familia"), ["sorfon-origin"], `${locale}: accents ignored, the summary`);
    assert.deepEqual(arcIds("suspended"), ["mortis-past"], `${locale}: the status, in English`);
    assert.deepEqual(arcIds("suspendido"), ["mortis-past"], `${locale}: and in Spanish`);
    assert.deepEqual(arcIds("caval"), ["world-thread", "mortis-past"], `${locale}: its wider context (equal scores: by English title)`);
    assert.deepEqual(arcIds("2"), ["sorfon-origin", "mortis-past"], `${locale}: session 2, ties by English title`);
    assert.deepEqual(arcIds("5"), ["sorfon-origin"], `${locale}: no session 5 → campaign day 5`);
    assert.deepEqual(arcIds("s5"), [], `${locale}: an explicit session that does not exist`);
  }
});

test("11 · the section's search: the reason, the session number, both languages", () => {
  const m = build(fixture(ARCS()), "es-AR", { "es-AR": ES });
  const r = A.findArcs(m, "Caval");
  assert.deepEqual([...r.hits.keys()], ["mortis-past", "world-thread"]);
  assert.equal(r.hits.get("world-thread").field, "person");
  const note = A.findArcs(m, "elige").hits.get("sorfon-origin");
  assert.deepEqual([note.field, note.ref, note.text], ["note", "e3", "Elige volver."], "a beat's note, in the language on screen");
  assert.ok(A.findArcs(m, "chooses").hits.has("sorfon-origin"), "the English note finds it too");
  assert.equal(A.findArcs(m, "madre").hits.get("sorfon-origin").field, "open");
  assert.equal(A.findArcs(m, "chapel pelor").hits.get("sorfon-origin").field, "place");
  assert.equal(A.findArcs(m, "vasselheim").hits.get("sorfon-origin").field, "place", "places count with what holds them");
  const n = A.findArcs(m, "Sesión 3");
  assert.equal(n.number, 3);
  assert.deepEqual([...n.hits.keys()].sort(), ["mortis-past", "sorfon-origin", "world-thread"]);
  assert.deepEqual(n.hits.get("mortis-past"), { field: "session", ref: 3, text: "Morgas" });
  assert.equal(A.findArcs(m, "").searching, false);
  assert.equal(A.findArcs(m, "zzz").hits.size, 0);
});

test("12 · listing: status, kind and character filters, two orders", () => {
  const m = build(fixture(ARCS()));
  assert.deepEqual(ids(A.listArcs(m, {})), ["world-thread", "sorfon-origin", "mortis-past"], "latest update, then the story, then the title");
  assert.deepEqual(ids(A.listArcs(m, { sort: "start" })), ["sorfon-origin", "world-thread", "mortis-past"], "chronological start");
  assert.deepEqual(ids(A.listArcs(m, { status: "suspended" })), ["mortis-past"]);
  assert.deepEqual(ids(A.listArcs(m, { scope: "world" })), ["world-thread"]);
  assert.deepEqual(ids(A.listArcs(m, { personId: "caval" })), ["world-thread", "mortis-past"]);
  assert.deepEqual(ids(A.listArcs(m, { personId: "caval", status: "resolved", scope: "world" })), ["world-thread"], "filters combine");
  assert.deepEqual(ids(A.listArcs(m, { status: "all", scope: "all" })).length, 3);
  assert.deepEqual(A.listArcs(build(fixture()), {}), []);
});

// ── What other features read ────────────────────────────────────────────────
test("13 · helpers for the dashboard and the battles: active arcs, recent beats, open items, arcs of events", () => {
  const m = build(fixture(ARCS()));
  assert.deepEqual(ids(A.activeArcs(m)), ["sorfon-origin"]);
  assert.deepEqual(A.recentBeats(m, { roles: ["revelation", "turning"] }).map(b => [b.arcId, b.eventId, b.role]),
    [["mortis-past", "e6", "revelation"], ["sorfon-origin", "e3", "turning"], ["sorfon-origin", "e1", "revelation"]]);
  assert.deepEqual(A.recentBeats(m, { sinceSession: 3, limit: 2 }).map(b => b.eventId), ["e5", "e5"]);
  assert.deepEqual(A.openItems(m).map(o => [o.arcId, o.source, o.certainty]),
    [["sorfon-origin", "arc", "confirmed"], ["sorfon-origin", "arc", "suspected"], ["mortis-past", "event", "confirmed"]], "only arcs still under way");
  assert.deepEqual(ids(A.arcsOfEvents(m, ["e2"])), ["mortis-past", "world-thread"]);
  assert.deepEqual(A.arcsOfEvents(m, ["zz"]), []);
  assert.deepEqual(A.arcsOfEvents(build(fixture()), ["e2"]), [], "no arcs file");
});

test("14 · dates come only from the calendar: used when present, null without it", () => {
  const m = build(fixture(ARCS())), a = m.arcById.get("sorfon-origin");
  const none = A.dates(m, a, null);
  assert.deepEqual([none.first.id, none.last.id, none.span], ["e1", "e5", null]);
  assert.equal(A.dates(m, a).span, null, "no calendar registered here (ChronicleModel.peer)");
  let asked = null;
  const cal = { spanOf: (model, evIds) => { asked = evIds; return { from: 1, to: 6, precision: "exact" }; } };
  assert.deepEqual(A.dates(m, a, cal).span, { from: 1, to: 6, precision: "exact" });
  assert.deepEqual(asked, ["e1", "e3", "e5"], "the calendar gets the arc's events");
  assert.equal(A.dates(m, a, { spanOf: "nope" }).span, null, "an incomplete calendar is ignored");
  const src = readText("js/chronicle-arcs.js") + readText("js/chronicle-arcs-view.js");
  assert.doesNotMatch(src.replace(/^\s*\/\/.*$/gm, ""), /\bDate\b/, "no device clock, no date arithmetic");
});

// ── Strings ─────────────────────────────────────────────────────────────────
test("15 · strings: every vocabulary has its label in both languages; no percentages anywhere", () => {
  for (const l of I18N.LOCALES) {
    const t = translator(l.code), missing = [];
    [...Object.keys(A.ARC_STATUS).map(k => `arcs.status.${k}`), ...Object.keys(A.ARC_SCOPES).map(k => `arcs.scope.${k}`),
      ...Object.keys(A.BEAT_ROLES).map(k => `arcs.role.${k}`), ...["summary", "situation", "resolution", "open", "note", "event", "person", "place", "quest"].map(k => `arcs.field.${k}`),
      ...["character", "event", "quest", "place", "session"].map(k => `arcs.block.${k}`), ...["status", "scope", "person"].map(k => `arcs.filter.${k}`)].forEach(k => { if (!t(k)) missing.push(k); });
    assert.deepEqual(missing, [], l.code);
  }
  const used = [...readText("js/chronicle-arcs-view.js").matchAll(/t\(\s*"((?:arcs|chronicle|common|find|kinds)\.[a-zA-Z.]+)"/g)].map(x => x[1]);
  const en = translator("en"), es = translator("es-AR");
  used.forEach(k => { assert.ok(en(k, { count: 1 }), `en ${k}`); assert.ok(es(k, { count: 1 }), `es ${k}`); });
  const all = JSON.stringify([require("../locales/arcs.en.js"), require("../locales/arcs.es-AR.js")]);
  assert.doesNotMatch(all, /%/, "no progress percentages");
});

// ── The view, on a stand-in ui ──────────────────────────────────────────────
const el = (type, props, ...kids) => ({ type, props: props || {}, kids: kids.flat(Infinity).filter(k => k != null && k !== false) });
const text = n => (n == null ? "" : typeof n !== "object" ? String(n) : Array.isArray(n) ? n.map(text).join("") : (n.kids || []).map(text).join(""));
const all = (n, pred, out = []) => { if (n && typeof n === "object") { if (pred(n)) out.push(n); (n.kids || []).forEach(k => all(k, pred, out)); } return out; };
function stubUi(model, locale, extra) {
  const t = translator(locale), href = (k, id) => `#/arcs/${k}/${id}`;
  return {
    h: el, t, model, isMobile: false, route: { section: "arcs", kind: null, id: null }, local: {}, href, viewHref: (s, mo, a) => `#/${s}/${mo}/${a}`,
    sessLabel: n => t("common.session", { n }), dayText: ev => t("common.day", { n: ev.campaignDay }), title: ev => ev.title,
    metaLine: p => p.filter(Boolean).join(" · "), cmp: (a, b) => String(a).localeCompare(String(b)), isOpen: () => false, curOf: () => undefined,
    badge: (tone, label, id) => el("span", { className: `cc-badge tone-${tone}`, id }, label), statusIcon: () => null, icon: name => el("svg", { "data-ico": name }),
    relRow: vm => el("a", { href: vm.href, className: "cc-relrow" }, vm.title, vm.sub ? el("span", null, " ", vm.sub) : null, vm.badge ? el("span", null, " ", vm.badge) : null),
    tile: (o, ...kids) => el("a", { href: o.href, className: "cc-tile" }, o.title, el("span", null, " ", kids)), panelHead: (emblem, title, o) => el("div", { className: "cc-ph" }, title, o && o.n != null ? ` ${o.n}` : ""),
    // Figures and emblems are drawings (nothing to read); a long text, whole; the head of a page, and somebody as a figure with their name.
    M: Model, emblem: name => el("svg", { "data-em": name }), figure: p => el("span", { className: "cc-fig", "data-p": p.id }), placeEmblem: () => "place",
    more: (s, o = {}) => el("p", { className: o.cls, lang: o.lang }, s), token: (p, o = {}) => el("a", { href: href("character", p.id), className: "cc-tok" }, p.name, o.sub),
    entryHead: (o, ...kids) => el("header", { className: `cc-ehead ${o.cls || ""}` }, o.figure || el("svg", { "data-em": o.emblem }), el("div", { className: "cc-kick" }, o.kick), el("h1", null, o.title), ...kids),
    // Its parts: a strip of links, and all of them on the page.
    openTab: () => {}, tabHref: id => `#/arcs/tab/${id || ""}`, tabs: o => el("div", { role: "tablist" }, o.tabs.map(x => el("a", { role: "tab", href: x.href, "aria-selected": x.id === o.on }, x.label))), tabPanel: (o, ...kids) => el("div", { className: `cc-leafp ${o.cls || ""}`, hidden: !o.on }, ...kids),
    chip: vm => el("a", { href: vm.href, className: "cc-chip" }, vm.label, vm.sub ? ` (${vm.sub})` : ""),
    personChip: (p, sub) => ({ href: href("character", p.id), label: p.name, sub }), placeChip: pl => ({ href: href("place", pl.id), label: pl.name }),
    questRow: q => ({ href: href("quest", q.id), title: q.title, badge: q.statusLabel }),
    // The facts (one icon, a few words, the whole phrase as its name) and the compact line, as the facade draws them.
    view: "detailed", density: () => el("div", { className: "cc-seg cc-density" }), evFamily: () => "ev-other",
    fact: (icon, value, o = {}) => el(o.href ? "a" : "span", { className: "cc-fact " + (o.cls || ""), href: o.href, title: o.label && o.label !== value ? o.label : undefined, "data-tone": o.tone }, el("svg", { "data-ico": icon }), value),
    facts: (list, id) => el("span", { className: "cc-facts", id }, list.filter(Boolean).flatMap((x, i) => (i ? [" · ", x] : [x]))),
    factOf(name, params, o) { return this.fact(name, t(`fact.${name}`, params), { label: t(`fact.${name}Full`, params), ...o }); },
    seals: ids => (ids && ids.length ? el("span", { className: "cc-seals" }, ids.map(id => model.personById.get(id).name).join(", ")) : null),
    line: o => el("a", { className: `cc-line ${o.cls || ""}`, href: o.href, "aria-labelledby": o.ids.lid, "aria-describedby": [o.end ? `${o.ids.did}-e` : "", o.why ? o.ids.did : ""].filter(Boolean).join(" ") || undefined },
      el("span", { className: "cc-evico" }, o.icon), el("span", { className: "cc-line-t" }, el("span", { id: o.ids.tid }, o.title), el("span", { className: "cc-sr", id: o.ids.kid }, o.kind)),
      o.end ? el("span", { className: "cc-line-e", id: `${o.ids.did}-e` }, o.end) : null, o.why ? el("span", { className: "cc-line-w", id: o.ids.did }, o.why) : null),
    cardIds: (kind, id) => ({ tid: `cc-${kind}-${id}-t`, kid: `cc-${kind}-${id}-k`, did: `cc-${kind}-${id}-d`, lid: `cc-${kind}-${id}-t cc-${kind}-${id}-k` }),
    headRef: () => {}, sealCls: () => "cc-seal", seal: () => ({}), mono: () => "", hl: s => s, marked: s => s, excerpt: s => ({ text: s, ranges: [] }),
    findVm: () => ({ query: "", inputRef() {}, onQuery() {}, onClear() {}, onKey() {} }), findMsg() {}, setLocal() {}, say() {}, openSearch() {}, sheets: false, layer() {}, sheet() { return null; },
    options: (list, any) => [el("option", { value: "" }, any), ...list.map(o => el("option", { value: o.value }, o.label))],
    // The page's facade (index.html _makeUi): the section heading and the search's reason line.
    sectionHead: (title, sub, end) => el("div", { className: "cc-sechead" }, el("h1", { className: "cc-sec-h" }, title), sub ? el("p", { className: "cc-sec-sub" }, sub) : null, end),
    why: (hit, words, own, labelOf) => { if (!hit || hit.field === "title" || hit.field === own) return null;
      const label = hit.field === "session" ? t("common.session", { n: hit.ref }) : (labelOf && labelOf(hit.field)) || hit.field;
      return el("span", null, el("span", { className: "cc-why-k" }, label, ": "), hit.text); },
    ...(extra || {}),
  };
}
global.self = { ChronicleViews: Views, ChronicleArcs: A };
require("../js/chronicle-arcs-view.js");
const V = Views.list().find(v => v.id === "arcs");

test("16 · view: the section — a tab only with arcs, filters from the visit, cards, the empty state", () => {
  assert.equal(V.section.has(build(fixture())), false);
  assert.equal(V.section.has(build(fixture(ARCS()))), true);
  const m = build(fixture(ARCS()), "es-AR", { "es-AR": ES });
  const cards = node => all(node, n => /cc-arccard( |$)/.test(n.props.className || "")).map(n => n.props.href);
  assert.deepEqual(cards(V.section.render(stubUi(m, "es-AR"))), ["#/arcs/arc/sorfon-origin", "#/arcs/arc/mortis-past", "#/arcs/arc/world-thread"], "what is open first, then what is over");
  assert.deepEqual(cards(V.section.render(stubUi(m, "es-AR", { local: { status: "suspended" } }))), ["#/arcs/arc/mortis-past"]);
  assert.deepEqual(cards(V.section.render(stubUi(m, "es-AR", { local: { person: "caval", sort: "start" } }))), ["#/arcs/arc/mortis-past", "#/arcs/arc/world-thread"]);
  const page = V.section.render(stubUi(m, "es-AR"));
  assert.match(text(page), /Activos: 1 de 3/, "the statuses' own word");
  assert.match(text(page), /Sesiones 1–3 · 3 momentos · 2 sin resolver/);
  const groups = n => all(n, x => x.props.className === "cc-arc-group").map(g => [text(all(g, x => x.type === "h2")[0]), all(g, x => x.props.role === "group")[0].props["aria-labelledby"] === all(g, x => x.type === "h2")[0].props.id]);
  assert.deepEqual(groups(page), [["Abiertos 2", true], ["Cerrados 1", true]], "each under its heading, which names it");
  assert.deepEqual(groups(V.section.render(stubUi(m, "es-AR", { local: { status: "suspended" } }))), [], "one kind only: no headings");
  assert.equal(all(page, n => /cc-density/.test(n.props.className || "")).length, 1, "how much the list says, in its heading");
  const none = V.section.render(stubUi(m, "es-AR", { local: { status: "abandoned" } }));
  assert.match(text(none), /Ningún arco coincide con los filtros elegidos\. ?Borrar filtros/);
  const empty = V.section.render(stubUi(build(fixture()), "es-AR"));
  assert.match(text(empty), /Aún no hay arcos narrativos registrados\./);
  assert.equal(all(empty, n => /cc-density/.test(n.props.className || "")).length, 0, "nothing to show, nothing to choose");
});

test("16a · view: a card is named by its title and its state; everything else it shows is its description", () => {
  const m = build(fixture(ARCS()), "es-AR", { "es-AR": ES });
  const cards = all(V.section.render(stubUi(m, "es-AR")), n => /cc-arccard( |$)/.test(n.props.className || ""));
  assert.equal(cards.length, 3);
  cards.forEach(card => {
    const arc = m.arcById.get(card.props.href.split("/").pop()), byId = id => all(card, n => n.props.id === id)[0];
    assert.equal(card.props["aria-labelledby"].split(" ").map(id => text(byId(id))).join(" "), `${arc.title} ${arc.statusLabel}`);
    const said = card.props["aria-describedby"].split(" ").map(byId).filter(Boolean);
    ["cc-arc-who", "cc-ctext", "cc-cmeta"].forEach(c => { const part = all(card, n => n.props.className === c)[0]; assert.ok(!part || said.includes(part), `${arc.id}: ${c} is read too`); });
    assert.ok(said.length >= 2);
  });
});

test("16a′ · view: the compact list — one line per arc: its state (an icon and its word), moments, open questions, latest session, and whose it is", () => {
  for (const [lang, state, facts, updated, whose] of [["es-AR", "Activo", "Activo · 3 momentos · 2 sin resolver · S3", "Última novedad: sesión 3", "Sorfon"], ["en", "Active", "Active · 3 moments · 2 unresolved · S3", "Latest news: session 3", "Sorfon"]]) {
    const m = build(fixture(ARCS()), lang, { "es-AR": ES }), ui = stubUi(m, lang, { view: "compact" }), page = V.section.render(ui);
    const lines = all(page, n => /cc-arccard( |$)/.test(n.props.className || "")), of = id => lines.find(n => n.props.href.endsWith(`/${id}`)), sel = (n, c) => all(n, x => (x.props.className || "").split(" ").includes(c));
    assert.deepEqual(lines.map(n => n.props.href), ["#/arcs/arc/sorfon-origin", "#/arcs/arc/mortis-past", "#/arcs/arc/world-thread"], "the order of the cards");
    assert.deepEqual([all(of("sorfon-origin"), n => n.props["data-p"]).map(n => n.props["data-p"]), all(of("world-thread"), n => n.props["data-em"]).map(n => n.props["data-em"])], [["sorfon"], ["arc"]], "whoever leads it, as a figure; nobody: the emblem of an arc");
    const line = of("sorfon-origin"), arc = m.arcById.get("sorfon-origin");
    assert.equal(line.props["aria-labelledby"].split(" ").map(id => text(all(line, n => n.props.id === id)[0])).join(" "), `${arc.title} ${state}`);
    assert.equal(text(sel(line, "cc-arc-line")[0]), facts);
    assert.deepEqual(all(sel(line, "cc-arc-line")[0], n => n.type === "svg").map(n => n.props["data-ico"]), ["active", "event", "open", "updated"], "each with its own icon");
    assert.ok(all(line, n => n.props.title === updated).length, "the short session, in full for whoever asks");
    assert.equal(text(sel(line, "cc-arc-whose")[0]), whose);
    assert.equal(text(sel(of("world-thread"), "cc-arc-whose")[0]), lang === "en" ? "World" : "Mundo", "nobody's: what kind of arc it is");
    assert.doesNotMatch(text(page), new RegExp(arc.summary.slice(0, 20)), "no summary: that is the detailed view's and the page's");
    // With a character chosen, their part in each; a search says why, and never twice what the line shows.
    const parts = sel(V.section.render(stubUi(m, lang, { view: "compact", local: { person: "sorfon" } })), "cc-arc-line").map(text);
    assert.match(parts[0], lang === "en" ? /Protagonist$/ : /Protagonista$/); assert.match(parts[parts.length - 1], lang === "en" ? /Appears$/ : /Aparece$/);
    const found = V.section.render(stubUi(m, lang, { view: "compact", findVm: () => ({ query: "Gerard", inputRef() {}, onQuery() {}, onClear() {}, onKey() {} }) }));
    assert.equal(sel(found, "cc-line-w").length, 1); assert.match(text(sel(found, "cc-line-w")[0]), /Gerard/);
  }
});

test("16b · view: the filters — folded until asked for; every status and kind with its count, those no arc has disabled; the active ones counted", () => {
  const m = build(fixture(ARCS()), "es-AR", { "es-AR": ES });
  const draw = local => V.section.render(stubUi(m, "es-AR", { local })), panel = n => all(n, x => x.props.id === "cc-arcs-filters")[0];
  const button = n => all(n, x => x.props["aria-controls"] === "cc-arcs-filters")[0];
  assert.equal(panel(draw({})), undefined);
  assert.deepEqual([button(draw({})).props["aria-expanded"], button(draw({})).props["aria-label"]], ["false", "Filtros"]);
  const open = draw({ filtersOpen: true, status: "suspended", scope: "individual" }), selects = all(panel(open), x => x.type === "select");
  assert.deepEqual([button(open).props["aria-expanded"], button(open).props["aria-label"]], ["true", "Filtros (2 activos)"]);
  assert.deepEqual(selects.map(s => [s.props.name, s.props.value]), [["arcs-status", "suspended"], ["arcs-scope", "individual"], ["arcs-person", ""]]);
  const options = s => all(s, x => x.type === "option").map(o => text(o) + (o.props.disabled ? " –" : ""));
  assert.deepEqual(options(selects[0]), ["Todos", "Activo (1)", "Suspendido (1)", "Resuelto (1)", "Abandonado (0) –"]);
  assert.deepEqual(options(selects[1]), ["Todos", "Individual (2)", "Grupal (0) –", "Mundo (1)"]);
  assert.equal(options(selects[2])[0], "Cualquiera");
  assert.match(text(open), /1 de 3 arcos/, "how many are left, beside the order");
  let patch = null, asked = null, focused = 0;
  const event = { currentTarget: { closest: () => ({ querySelector: s => { asked = s; return { focus() { focused++; } }; } }) } };
  const clearing = V.section.render(stubUi(m, "es-AR", { local: { filtersOpen: true, person: "caval" }, setLocal: p => { patch = p; } }));
  all(panel(clearing), x => x.type === "button")[0].props.onClick(event);
  assert.deepEqual(patch, { status: "", scope: "", person: "" }, "the panel stays open, the order is kept");
  assert.deepEqual([asked, focused], ["[aria-controls=cc-arcs-filters]", 1], "the focus goes to the button that opens them");
  // On phones and in low windows the same fields go in a sheet, with their two buttons; Back closes either (ui.layer / ui.sheet).
  let sheet = null, layer = null;
  const local = { filtersOpen: true, person: "caval" }, more = { local, setLocal: p => { patch = p; } };
  const phone = V.section.render(stubUi(m, "es-AR", { ...more, sheets: true, sheet: (o, ...kids) => { sheet = { o, kids }; return null; } }));
  assert.equal(panel(phone), undefined, "nothing under the bar");
  assert.deepEqual([sheet.o.id, sheet.o.title, sheet.o.foot.map(text)], ["cc-arcs-filters", "Filtros", ["Borrar filtros", "Ver 2 arcos"]]);
  assert.deepEqual(sheet.kids.flatMap(k => all(k, x => x.type === "select")).map(s => s.props.name), ["arcs-status", "arcs-scope", "arcs-person"]);
  sheet.o.close(); assert.deepEqual(patch, { filtersOpen: false });
  sheet.o.foot[0].props.onClick(); assert.deepEqual(patch, { status: "", scope: "", person: "" });
  V.section.render(stubUi(m, "es-AR", { ...more, layer: o => { layer = o; } })); layer.close(); assert.deepEqual(patch, { filtersOpen: false }, "on a tablet, its place in the page and Back");
});

test("16c · view: the sessions an arc really passes through; a session found by its number asks for no missing string", () => {
  const events = [1, 2, 12, 13, 14, 16].map(n => ({ id: `x${n}`, session: n, campaignDay: n, type: "travel", title: `E${n}`, summary: "…", characterIds: ["sorfon"] }));
  const raw = { ...fixture([{ id: "long", title: "Long", summary: "Long.", status: "active", scope: "individual", protagonistIds: ["sorfon"], beats: events.map(e => ({ eventId: e.id })) }]),
    events, sessions: Object.fromEntries(events.map(e => [e.session, { title: "S", playedOn: "2026-01-01" }])) };
  const m = build(raw, "es-AR"), asked = [];
  assert.match(text(V.section.render(stubUi(m, "es-AR"))), /Sesiones 1, 2, 12–14, 16 · 6 momentos/, "never «1–16»");
  const ui = stubUi(m, "es-AR", { findVm: () => ({ query: "12", inputRef() {}, onQuery() {}, onClear() {}, onKey() {} }) }), t = ui.t;
  ui.t = Object.assign((k, p) => { asked.push(k); return t(k, p); }, { dict: t.dict });
  assert.match(text(V.section.render(ui)), /Sesión 12: E12/);
  assert.deepEqual(asked.filter(k => t(k, { count: 1 }) === k || !t(k, { count: 1 })), []);
  assert.ok(!asked.includes("arcs.field.session"));
});

test("17 · view: an arc's page — pure of the visit state; timeline, open items, hypothesis, fallback situation, not found", () => {
  const m = build(fixture(ARCS()), "es-AR", { "es-AR": ES });
  const ui = stubUi(m, "es-AR");
  Object.defineProperty(ui, "local", { get() { throw new Error("the entry read ui.local"); } });
  assert.equal(V.details.arc.render(ui, "nope"), null, "not found");
  const [meta, page] = V.details.arc.render(ui, "sorfon-origin"), s = text(page);
  assert.equal(meta.kindLabel, "Arco narrativo");
  assert.equal(all(page, n => n.type === "h1")[0].kids[0], "El origen de Sorfon");
  const beats = all(page, n => /(^| )cc-beat( |$)/.test(n.props.className || ""));
  assert.deepEqual(beats.map(n => all(n, x => x.type === "a")[0].props.href), ["e1", "e3", "e5"].map(x => `#/arcs/event/${x}`), "the story's order");
  assert.match(text(beats[1]), /^Punto de inflexión · Día \d+.*Elige volver\.$/);
  assert.deepEqual(beats.map(n => all(n, x => /(^| )cc-arc-mark( |$)/.test(x.props.className || "")).flatMap(x => x.kids.map(k => k.props["data-em"]))), [["revelation"], ["turning"], []], "what a moment did to the arc has its mark; a plain step, none");
  // Where it stands, before anything else: its state, its first and last sessions, how much happened, what is open, when.
  const strip = all(page, n => n.props.className === "cc-arc-strip")[0];
  assert.equal(text(strip), "Activo · Sesiones 1–3 · 3 momentos · 2 sin resolver · Días 1–6");
  assert.ok(all(strip, n => n.props.title === "En el mundo: Días 1–6").length, "the events' days without the calendar");
  assert.match(s, /Sin resolver 2/); assert.match(s, /Quiere volver con su madre\./); assert.match(s, /Gerard may be his kin\.Hipótesis/);
  assert.match(s, /Último momento registrado/, "no situation recorded: the latest moment, said as such");
  assert.match(s, /Back to the chapel · Sesión 3/);
  assert.match(s, /También nombra a 3.*Sarenrae×1\(en 1 momento\)/, "whoever its moments name — not said to have taken part");
  const last = all(page, n => /cc-arc-last/.test(n.props.className || ""))[0];
  assert.deepEqual([last.props.href, text(last)], ["#/arcs/event/e5", "Último momento (sesión 3): Back to the chapel"], "what happened last: its event, not the whole session");
  assert.match(s, /Misiones relacionadasThe Temple/);
  assert.match(s, /Primera aparición.*Sarenrae speaks.*Día 1 · Sesión 1/);
  assert.match(s, /Arcos secundariosA World Thread/); assert.match(s, /Arcos relacionadosThe Past of Mortis Suspendido · Sesiones 1–3/, "no moment in common: its state and sessions");
  assert.doesNotMatch(s, /Resolución/, "an active arc shows no resolution");
  assert.match(s, /A World Thread Comparten: Back to the chapel/, "what ties two arcs: the moments both hold");
  assert.match(text(V.details.arc.render(ui, "world-thread")[1]), /ResoluciónIt was settled\.[\s\S]*Evolución/);
  assert.match(text(V.details.arc.render(ui, "mortis-past")[1]), /Abierto en sus acontecimientos.*Who was Caval to him\?/);
});

test("17b · view: a marked moment doubts its link with the arc, never the event — on the arc's page and on the event's; a hypothesis keeps its own word", () => {
  for (const [lang, mark, plain] of [["es-AR", "vínculo con el arco sin confirmar", "sin confirmar"], ["en", "link with this arc unconfirmed", "unconfirmed"]]) {
    const m = build(fixture(ARCS()), lang, { "es-AR": ES }), ui = stubUi(m, lang), page = V.details.arc.render(ui, "sorfon-origin")[1];
    const beat = id => text(all(page, n => /(^| )cc-beat( |$)/.test(n.props.className || "") && all(n, x => x.props.href === `#/arcs/event/${id}`).length)[0]), block = text(V.blocks.event(ui, m.eventById.get("e5")));
    assert.ok(beat("e5").includes(` · ${mark}`), `${lang}: ${beat("e5")}`);
    assert.ok(!beat("e1").includes(plain) && !beat("e3").includes(plain), `${lang}: only the marked one`);
    assert.ok(block.includes(` · ${mark}`), `${lang}: ${block}`);
    assert.ok(!text(all(page, n => /cc-arc-open/.test(n.props.className || ""))[0]).includes(mark), `${lang}: an open item's doubt is about the item itself`);
  }
});

test("18 · view: the calendar's span and day labels when it is loaded", () => {
  const m = build(fixture(ARCS()), "es-AR", { "es-AR": ES });
  m.eventById.get("e1").when = { from: 1, to: 1, precision: "exact", label: "1 de Horisal", key: "d0001" };
  Model.use({ id: "calendar", order: 10, api: { spanOf: () => ({ from: 1, to: 6, precision: "approximate" }), labelFor: (model, d) => `D${d}`, dateKey: d => `d${String(d).padStart(4, "0")}` } });
  try {
    const page = V.details.arc.render(stubUi(m, "es-AR"), "sorfon-origin")[1], s = text(page);
    const span = all(page, n => /cc-arc-span/.test(n.props.className || ""))[0];
    assert.deepEqual([text(span), span.props.title, span.props.href], ["≈ D1 – D6", "En el mundo: ≈ D1 – D6", "#/chronicle/calendar/d0001"], "linked to the calendar's day");
    assert.match(s, /Sarenrae speaksD1 · Sesión 1/, "an event's date as the calendar writes it, never its own label");
  } finally { Model.use({ id: "calendar", order: 10 }); delete m.eventById.get("e1").when; }
});

test("19 · view: blocks on other pages (null when nothing to show) and the search row", () => {
  const m = build(fixture(ARCS()), "es-AR", { "es-AR": ES }), ui = stubUi(m, "es-AR");
  const rows = n => (n ? all(n, x => ["cc-relrow", "cc-tile"].includes(x.props.className)).map(x => text(x)) : null);
  assert.deepEqual(rows(V.blocks.character(ui, m.personById.get("sorfon"))),
    ["El origen de Sorfon Protagonista · Activo · 2 sin resolver", "A World Thread Aparece · Resuelto · Mundo", "The Past of Mortis Aparece · Suspendido · 1 sin resolver"], "the arc he leads first");
  // Their page counts both: what is their own (the active arcs they lead) and the rest, each under its heading.
  const own = V.blocks.character(ui, m.personById.get("sorfon"));
  assert.deepEqual(all(own, x => x.props.className === "cc-ph").map(text), ["Arcos narrativos 1 propio · 2 más con su nombre"]);
  assert.deepEqual(all(own, x => x.props.className === "cc-prof-h").map(text), ["Como protagonista 1", "También aparece en 2"]);
  assert.deepEqual(rows(V.blocks.event(ui, m.eventById.get("e5"))), ["A World Thread Paso · Resuelto · Mundo", "El origen de Sorfon Paso · vínculo con el arco sin confirmar · Activo"]);
  assert.deepEqual(rows(V.blocks.event(ui, m.eventById.get("e3"))), ["El origen de Sorfon Punto de inflexión · ActivoElige volver."]);
  assert.deepEqual(rows(V.blocks.quest(ui, m.questById.get("temple"))), ["El origen de Sorfon Activo · Sesiones 1–3 · 2 sin resolver"]);
  assert.equal(V.blocks.quest(ui, m.questById.get("fourteen")), null);
  assert.equal(V.blocks.character(ui, m.personById.get("ereldra")), null);
  assert.equal(rows(V.blocks.place(ui, m.placeById.get("vasselheim"))).length, 3);
  assert.deepEqual(rows(V.blocks.session(ui, m.sessionByNo.get(2))), ["El origen de Sorfon 1 momento · Activo", "The Past of Mortis 1 momento · Suspendido"]);
  // What kind of arc it is: written when nobody leads it; otherwise in the state's whole wording, for whoever hears or points at it.
  const states = n => all(n, x => /cc-arc-state/.test(x.props.className || "")).map(x => x.props.title);
  assert.deepEqual(states(V.blocks.character(ui, m.personById.get("sorfon"))), ["Activo · Individual", undefined, "Suspendido · Individual"]);
  [V.blocks.event(ui, m.eventById.get("e3")), V.blocks.quest(ui, m.questById.get("temple")), V.blocks.session(ui, m.sessionByNo.get(2))]
    .forEach(n => assert.equal(states(n)[0], "Activo · Individual"));
  assert.equal(states(V.blocks.place(ui, m.placeById.get("vasselheim"))).filter(Boolean).length, 2);
  assert.equal(V.searchRow(ui, "battle", {}), null);
  const row = V.searchRow(ui, "arc", m.arcById.get("sorfon-origin"));
  assert.deepEqual([row.title, row.sub, row.icoCls], ["El origen de Sorfon", "Activo · Individual · Sesiones 1–3", "cc-hitico tone-active"]);
});

test("20 · the real arcs: the four the DM approved, led by whom they belong to, told in both languages", () => {
  const raw = loadFrozenData(), content = loadFrozenContent("es-AR"), of = locale => Model.build(raw, { locale, t: I18N.createTranslator(locale), translations: { "es-AR": content } }), m = of("en"), es = of("es-AR");
  assert.deepEqual(m.arcs.map(a => [a.id, a.status, a.protagonistIds]), [["sorfon-origin", "active", ["sorfon"]], ["mortis-past", "active", ["mortis"]], ["ereldra-ashardalon", "active", ["ereldra"]], ["torog", "active", []]]);
  m.arcs.forEach(a => {
    const x = es.arcById.get(a.id);
    assert.ok(a.beats.length >= 3 && a.summary, `${a.id}: told through its events`);
    assert.ok(x.title !== a.title && x.summary !== a.summary, `${a.id}: in Spanish`);
    assert.deepEqual([x.beats.length, x.open.length], [a.beats.length, a.open.length], `${a.id}: the same moments and questions`);
    x.beats.forEach((b, i) => assert.equal(!!b.note, !!a.beats[i].note, `${a.id}: moment ${i + 1}`));
  });
});
