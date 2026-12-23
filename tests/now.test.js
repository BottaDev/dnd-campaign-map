// The dashboard «Now» (js/chronicle-now.js): derived at read time from the model and the features present — the latest
// known state, nothing copied, a new session moving it, unknowns said as such, missing features leaving no error.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, campaign, ev, loadRealData, loadContent, readText } = require("./helpers");
const { loadFeatures } = require("../tools/feature-modules.js");

// The features' strings, as the page has them (their modules are loaded later, by the tests that need them).
["now", "calendar", "arcs", "battles", "graph"].forEach(f => ["en", "es-AR"].forEach(code => I18N.extend(code, require(`../locales/${f}.${code}.js`))));
const N = require("../js/chronicle-now.js");
const clone = x => JSON.parse(JSON.stringify(x));
const build = (raw, locale = "en") => Model.build(raw, { locale, t: I18N.createTranslator(locale), translations: { "es-AR": loadContent("es-AR") } });
const latestOf = raw => Math.max(...Object.keys(raw.sessions).map(Number));

test("1 · with no other feature loaded: the base model alone, every feature block empty, no error", () => {
  assert.equal(Model.peer("calendar"), null, "nothing else loaded yet");
  const raw = loadRealData(), m = build(raw), n = N.nowOf(m), last = latestOf(raw);
  assert.equal(n.through, last);
  assert.deepEqual([n.commitments, n.arcs, n.ongoing, n.fates], [[], [], [], []]);
  assert.deepEqual(n.links.map(l => l.key), ["recap", "session", "quests", "party"], "only links to what exists");
  const dated = m.events.filter(e => typeof e.campaignDay === "number").pop();
  assert.equal(n.date.day, dated.campaignDay, "the latest dated event's day without the calendar");
  assert.equal(m.issues.length, build(raw).issues.length);
});

test("2 · other features are read only through ChronicleModel.peer: their blocks follow their api", () => {
  const raw = loadRealData(), base = build(raw);
  const q = base.quests.find(x => x.status === "active"), pc = "sorfon";
  const arc = { id: "a1", lastUpdate: { session: 16, eventId: base.events[0].id }, open: [{}], eventOpen: [],
    beats: [{ eventId: base.events[0].id, role: "revelation" }, { eventId: base.events[1].id, role: "step" }] };
  Model.use({ id: "calendar", order: 10, api: {
    currentDate: () => ({ day: 41, precision: "approximate", source: { session: 99 } }), labelFor: (m, d, f) => (f === "date" ? `D${d}` : ""),
    openCommitments: () => [{ id: "c-late" }, { id: "c-soon" }],
    commitmentState: (m, c) => (c.id === "c-late" ? { display: "overdue", remaining: null } : { display: "pending", remaining: { days: 2, precision: "exact" } }) } });
  Model.use({ id: "arcs", order: 20, api: { activeArcs: () => [arc], roleOf: (a, id) => (id === pc ? "protagonist" : null) } });
  Model.use({ id: "battles", order: 30, api: { ongoing: () => [{ id: "b1" }], pendingFates: () => [{ battleId: "b1", personId: pc, outcome: "captured", session: 15 }] } });
  try {
    const m = build(raw), n = N.nowOf(m);
    assert.deepEqual(n.date, { day: 41, label: "D41", precision: "approximate", session: 99 }, "the calendar's current date");
    assert.deepEqual(n.commitments.map(c => c.id), ["c-late", "c-soon"], "overdue first");
    assert.deepEqual(n.arcs, [{ id: "a1", lastUpdate: arc.lastUpdate, highlight: arc.beats[0], open: 1 }], "the latest revelation or turning point");
    assert.deepEqual(n.party.find(p => p.id === pc).arcIds, ["a1"]);
    assert.deepEqual(n.ongoing, ["b1"]);
    assert.equal(n.fates[0].outcome, "captured");
    assert.ok(n.quests.some(x => x.id === q.id));
    assert.deepEqual(n.links.map(l => l.key), ["recap", "session", "quests", "party", "calendar"], "arcs/battles links only when they have records");
  } finally { ["calendar", "arcs", "battles"].forEach((id, i) => Model.use({ id, order: 10 * (i + 1) })); }
});

test("3 · the real campaign: the latest session's own words, the party as last seen, active quests by latest update", () => {
  loadFeatures();
  const raw = loadRealData(), m = build(raw), n = N.nowOf(m), s = m.sessionByNo.get(latestOf(raw));
  assert.equal(n.through, s.no);
  assert.equal(n.sessionTitle, s.title);
  assert.equal(n.situation.text, s.endedHere, "the log's closing line, as written");
  assert.deepEqual(n.effects, s.effects.filter(Boolean), "the log's active effects, as written");
  assert.equal(n.date.day, m.calendar.current.day, "the calendar's current date");
  assert.deepEqual(n.party.map(p => p.id), m.people.filter(p => p.kind === "pc").map(p => p.id));
  n.party.forEach(p => {
    const pc = m.personById.get(p.id), located = pc.eventIds.map(id => m.eventById.get(id)).filter(e => e.locationId);
    assert.equal(p.lastSeen.eventId, located[located.length - 1].id, `${p.id}: the latest event with a place`);
    assert.ok(p.recentEventIds.length >= 1 && p.recentEventIds.length <= N.RECENT);
    p.recentEventIds.forEach(id => assert.equal(m.eventById.get(id).session, p.lastSession, `${p.id}: from their latest session`));
    p.questIds.forEach(id => assert.equal(m.questById.get(id).status, "active"));
  });
  const places = new Set(n.party.filter(p => p.current).map(p => p.lastSeen.placeId));
  assert.equal(n.split, places.size > 1);
  assert.equal(n.together, places.size === 1 ? [...places][0] : null);
  const active = m.quests.filter(q => q.status === "active");
  assert.equal(n.quests.length, active.length);
  n.quests.reduce((prev, q) => { assert.ok(prev >= q.lastSession, "latest update first"); return q.lastSession; }, Infinity);
  // Every id shown resolves to an entry the other sections show.
  n.party.forEach(p => { assert.ok(m.placeById.has(p.lastSeen.placeId)); p.recentEventIds.forEach(id => assert.ok(m.eventById.has(id))); });
});

test("4 · a new session moves everything by itself: nothing copied, nothing stale", () => {
  const raw = clone(loadRealData()), no = latestOf(raw) + 1;
  const place = raw.locations.find(l => l.kind !== "plane").id;
  raw.sessions[String(no)] = { title: "A new session", playedOn: "2027-01-02", endedHere: "They part ways at dawn.", effects: ["A fresh curse"] };
  const day = Math.max(...raw.events.map(e => e.campaignDay || 0)) + 1;
  raw.events.push({ id: `s${no}_01`, session: no, campaignDay: day, title: "Dawn", summary: "Ayante leaves.", type: "decision", locationId: place, characterIds: ["ayante"] });
  const q = raw.quests.find(x => x.status === "active"); q.sessions = [...(q.sessions || []), no];
  const n = N.nowOf(build(raw));
  assert.equal(n.through, no);
  assert.equal(n.situation.text, "They part ways at dawn.");
  assert.deepEqual(n.effects, ["A fresh curse"], "only the latest session's effects, never merged with older ones");
  const ay = n.party.find(p => p.id === "ayante");
  assert.deepEqual([ay.lastSeen.placeId, ay.current, ay.recentEventIds], [place, true, [`s${no}_01`]]);
  n.party.filter(p => p.id !== "ayante").forEach(p => assert.equal(p.current, false, `${p.id} was not in session ${no}: shown as of their own latest session`));
  assert.equal(n.quests[0].id, q.id, "the quest updated in the new session comes first");
  assert.equal(n.date.day, day);
});

test("5 · no session recorded: nothing to show, and no error", () => {
  const raw = clone(loadRealData()); raw.sessions = {}; raw.events = []; raw.quests = [];
  assert.equal(N.has(build(raw)), false);
  assert.equal(N.has(build(loadRealData())), true);
});

test("6 · unknown is never fact: 'last seen', no priority, and every string in both languages", () => {
  const en = require("../locales/now.en.js").now, es = require("../locales/now.es-AR.js").now;
  assert.match(en.lastSeen, /Last seen/); assert.match(es.lastSeen, /Visto por última vez/);
  assert.match(en.noPriority, /not recorded/); assert.match(es.noPriority, /no están registrados/);
  const view = readText("js/chronicle-now-view.js");
  // Every "now.*" key the view names, in both languages.
  const used = [...new Set([...view.matchAll(/"now\.([a-zA-Z.]+)"/g)].map(x => x[1]))];
  assert.ok(used.length > 30, "the view's keys were found");
  const get = (o, path) => path.split(".").reduce((x, k) => (x == null ? x : x[k]), o);
  used.forEach(k => { assert.ok(get(en, k) != null, `en now.${k}`); assert.ok(get(es, k) != null, `es now.${k}`); });
  ["captured", "escaped"].forEach(k => assert.ok(en.fate[k] && es.fate[k]));
  Object.keys(en.link).forEach(k => assert.ok(es.link[k], `es now.link.${k}`));
  assert.doesNotMatch(readText("js/chronicle-now.js"), /\b(priority|nextStep)\s*:/, "no priority or next step is ever computed");
});

test("7 · fast enough to derive on every render (and cached per model)", () => {
  const m = build(loadRealData());
  const t0 = process.hrtime.bigint(); const a = N.nowOf(m); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms < 20, `nowOf took ${ms.toFixed(2)} ms`);
  assert.equal(N.nowOf(m), a, "one derivation per model");
});

// ── Where the party is ──────────────────────────────────────────────────────
const LOCATIONS = [{ id: "city", name: "City", kind: "city" }, { id: "temple", name: "Temple", kind: "site", parentId: "city" },
  { id: "tavern", name: "Tavern", kind: "site", parentId: "city" }, { id: "forest", name: "Forest", kind: "region" }];
const stateOf = (m, through = Model.latestSession(m).no) => N.groupState(m, N.membersOf(m, through));
const shape = g => g.places.map(p => `${p.placeId}: ${p.groups.map(x => x.characterIds.join("+")).join(" | ")}`);
// Events of session 2 after one of session 1 with everyone in the forest; `log` = session 2's partyAt.
const after = (events, log) => campaign([ev("s1", ["ayante", "ereldra", "mortis", "sorfon"], { locationId: "forest" }),
  ...events.map(([id, who, locationId], i) => ev(id, who, { session: 2, campaignDay: 2, order: i, ...(locationId ? { locationId } : {}) }))],
{ locations: LOCATIONS, sessions: { 1: { title: "One" }, 2: { title: "Two", ...(log ? { partyAt: log } : {}) } } });

test("8 · the group after every recorded session: from shared scenes, never from equal places alone", () => {
  const raw = loadRealData(), got = {};
  Object.keys(raw.sessions).map(Number).forEach(no => {
    const cut = { ...raw, sessions: Object.fromEntries(Object.entries(raw.sessions).filter(([n]) => +n <= no)), events: raw.events.filter(e => e.session <= no) };
    const g = stateOf(build(cut), no);
    got[no] = g.state === "together" ? "together" : [g.state, ...shape(g)].join(" · ");
    assert.equal(g.confirmed, false, `session ${no}: no partyAt recorded, so nothing is confirmed`);
  });
  const together = Object.keys(got).filter(n => got[n] === "together").map(Number);
  assert.deepEqual(together, [2, 8, 10, 12, 13, 14, 15]);
  assert.match(got[1], /^unknown/, "not everyone had appeared yet");
  assert.match(got[11], /^several/); assert.match(got[16], /^several/); assert.match(got[17], /^several/);
  assert.deepEqual(got[17].split(" · ").slice(1), ["temple-of-sarenrae: ereldra+mortis", "vasselheim-mountain: ayante", "tyrs-forge: sorfon"], "Ereldra and Mortis share their latest scene: not 'each in a different place'");
});

test("9 · together, one place, partly apart, several places, unknown", () => {
  const all = ["ayante", "ereldra", "mortis", "sorfon"];
  let g = stateOf(after([["a", all, "temple"]]));
  assert.deepEqual([g.state, shape(g), g.unknown], ["together", ["temple: ayante+ereldra+mortis+sorfon"], []]);
  g = stateOf(after([["a", ["ayante", "ereldra"], "temple"], ["b", ["mortis", "sorfon"], "temple"]]));
  assert.deepEqual([g.state, shape(g)], ["samePlace", ["temple: ayante+ereldra | mortis+sorfon"]], "same place in different scenes is not together");
  g = stateOf(after([["a", ["ayante", "ereldra", "mortis"], "temple"], ["b", ["sorfon"], "forest"]]));
  assert.deepEqual([g.state, shape(g)], ["partial", ["temple: ayante+ereldra+mortis", "forest: sorfon"]]);
  g = stateOf(after([["a", ["sorfon"], "forest"], ["b", ["ayante", "ereldra"], "temple"], ["c", ["mortis"], "tavern"]]));
  assert.deepEqual([g.state, shape(g)], ["several", ["temple: ayante+ereldra", "tavern: mortis", "forest: sorfon"]], "the largest group first, then the party's order; two sites of one city are two places");
  // Nested places are one place, whatever order they come in, and it goes by the widest.
  for (const order of [["city", "temple", "tavern"], ["temple", "tavern", "city"]]) {
    g = stateOf(after([["a", ["ayante"], order[0]], ["b", ["ereldra"], order[1]], ["c", ["mortis", "sorfon"], order[2]]]));
    assert.deepEqual([g.state, g.places.length, g.places[0].placeId], ["samePlace", 1, "city"], order.join());
  }
});

test("10 · absent, unplaced and nobody placed: said to be unknown, never guessed", () => {
  let g = stateOf(after([["a", ["ayante"], "city"]]));
  assert.deepEqual([g.state, shape(g), g.unknown], ["unknown", ["city: ayante"], ["ereldra", "mortis", "sorfon"]], "a member alone in the latest session is not the group together");
  g = stateOf(after([["a", ["ayante", "ereldra", "mortis"], "city"], ["b", ["sorfon"], null]]));
  assert.deepEqual([g.state, g.unknown], ["unknown", ["sorfon"]], "a scene without a place");
  g = stateOf(after([]));
  assert.deepEqual([g.state, g.places, g.unknown.length, g.confirmed], ["unknown", [], 4, false], "a session logged before its events");
  const m = after([["a", ["ayante"], "city"], ["b", ["ayante"], null]]), by = new Map(N.membersOf(m, 2).map(x => [x.id, x]));
  assert.deepEqual([by.get("ayante").eventId, by.get("ayante").place.placeId, by.get("ayante").place.eventId], ["b", "city", "a"], "the latest scene and the latest place are told apart");
  assert.deepEqual([by.get("sorfon").current, by.get("sorfon").session, by.get("sorfon").place.placeId], [false, 1, "forest"], "absent: as of their own latest session");
});

test("11 · partyAt: the log's own word wins over the scenes and confirms the place", () => {
  const events = [["a", ["ayante", "ereldra", "mortis", "sorfon"], "temple"]], all = ["ayante", "ereldra", "mortis", "sorfon"];
  let g = stateOf(after(events, [{ characterIds: all, locationId: "forest" }]));
  assert.deepEqual([g.state, g.confirmed, shape(g)], ["together", true, ["forest: ayante+ereldra+mortis+sorfon"]]);
  g = stateOf(after(events, [{ characterIds: ["ereldra"], locationId: "temple" }, { characterIds: ["mortis"], locationId: "temple" }, { characterIds: ["ayante", "sorfon"], locationId: "forest" }]));
  assert.deepEqual([g.state, g.confirmed, shape(g).sort()], ["several", true, ["forest: ayante+sorfon", "temple: ereldra | mortis"]], "two entries in one place = there, but not together");
  g = stateOf(after(events, [{ characterIds: ["ayante"], locationId: "forest" }]));
  assert.deepEqual([g.state, g.confirmed], ["partial", false], "the others only as last seen");
  // Only the latest session's: an older partyAt never speaks for today.
  const m = campaign([ev("a", all, { locationId: "city" }), ev("b", all, { session: 2, campaignDay: 2, locationId: "temple" })],
    { locations: LOCATIONS, sessions: { 1: { title: "One", partyAt: [{ characterIds: all, locationId: "forest" }] }, 2: { title: "Two" } } });
  assert.deepEqual([stateOf(m).confirmed, shape(stateOf(m))], [false, ["temple: ayante+ereldra+mortis+sorfon"]]);
});

// ── Whose quest ─────────────────────────────────────────────────────────────
test("12 · the real quests: personal, shared and party goals; taking part is not having the quest", () => {
  const m = build(loadRealData()), pcs = ["ayante", "ereldra", "mortis", "sorfon"];
  const roles = Object.fromEntries(m.quests.filter(q => q.status === "active").map(q => [q.id, pcs.map(id => N.questRole(m, q, id) || "-").join(" ")]));
  const group = "group group group group";
  assert.deepEqual(roles, {
    ashardalon: "secondary personal secondary incidental", "raven-queen": "incidental secondary personal incidental",
    "temple-sarenrae": "secondary secondary incidental personal", aristeia: "personal - - secondary",
    "pelor-charge": "direct incidental incidental direct", "soul-forge": "- direct direct -", "voice-beneath-temple": "- direct direct -",
    cassandra: group, "the-fourteen": group, strahd: group, "corrupted-dragon": group, locus: group, hunted: group, "greyskull-debt": group,
  });
});

test("13 · protagonistIds says whose goal it is where the names cannot; nobody else changes", () => {
  const raw = clone(loadRealData()); raw.quests.find(q => q.id === "soul-forge").protagonistIds = ["ereldra"];
  const m = build(raw), q = m.questById.get("soul-forge");
  assert.deepEqual([N.questRole(m, q, "ereldra"), N.questRole(m, q, "mortis")], ["personal", "direct"]);
  assert.equal(m.issues.length, build(loadRealData()).issues.length);
  // One name, but another protagonist recorded: the record wins.
  const c = campaign([ev("e1", ["ayante"], { questIds: ["q"] })], { quests: [{ id: "q", title: "Q", status: "active", characterIds: ["ayante", "sorfon"], protagonistIds: ["sorfon"] }] });
  assert.deepEqual(["ayante", "sorfon", "mortis"].map(id => N.questRole(c, c.questById.get("q"), id)), ["direct", "personal", null]);
});

test("14 · a line of the log belongs to the one member it names, the same in both languages", () => {
  const raw = loadRealData(), en = build(raw, "en"), es = build(raw, "es-AR");
  let alone = 0, total = 0;
  en.sessions.filter(s => !s.isStub).forEach(s => s.effects.forEach((text, i) => {
    const a = N.namedAlone(en, text), b = N.namedAlone(es, es.sessionByNo.get(s.no).effects[i]);
    assert.equal(a, b, `session ${s.no}, effect ${i}: the same member in both languages`);
    total++; if (a) alone++;
  }));
  assert.ok(alone > 0 && alone < total, "some name one member, some nobody or several");
  assert.equal(N.namedAlone(en, "Ereldra told Mortis she needs to be alone."), null, "two members");
  assert.equal(N.namedAlone(en, "No long rest since last night."), null, "nobody");
  assert.equal(N.namedAlone(en, "Morgas remembers."), "mortis", "by alias");
  assert.equal(N.namedAlone(en, "The Mortisian guard waits."), null, "whole words only");
});

// ── The two optional fields ─────────────────────────────────────────────────
const issuesOf = change => { const raw = clone(loadRealData()); change(raw); return Model.validateData(raw, { translations: { "es-AR": loadContent("es-AR") } }).issues.filter(i => /^now\./.test(i.code || "")); };
const codes = change => issuesOf(change).map(i => i.code);

test("15 · validation: every now.* code, and silence when the fields are right or absent", () => {
  const no = latestOf(loadRealData()), at = v => raw => { raw.sessions[no].partyAt = v; }, own = v => raw => { raw.quests.find(q => q.id === "soul-forge").protagonistIds = v; };
  assert.deepEqual(codes(() => {}), []);
  assert.deepEqual(codes(at([{ characterIds: ["ereldra", "mortis"], locationId: "temple-of-sarenrae" }, { characterIds: ["ayante"], locationId: "vasselheim-mountain" }])), []);
  assert.deepEqual(codes(own(["ereldra"])), []);
  assert.deepEqual(codes(at({ characterIds: ["ereldra"] })), ["now.party-at-shape"], "not an array");
  assert.deepEqual(codes(at([{ locationId: "emon" }, "x", { characterIds: [], locationId: "emon" }])), ["now.party-at-shape", "now.party-at-shape", "now.party-at-shape"]);
  assert.deepEqual(codes(at([{ characterIds: ["ereldra"] }])), ["now.party-at-place"], "no place");
  assert.deepEqual(codes(at([{ characterIds: ["ereldra"], locationId: "nowhere" }])), ["now.party-at-place"]);
  assert.deepEqual(codes(at([{ characterIds: ["pike"], locationId: "emon" }])), ["now.party-at-person"], "not a party member");
  assert.deepEqual(codes(at([{ characterIds: ["ereldra"], locationId: "emon" }, { characterIds: ["ereldra"], locationId: "tyrs-forge" }])), ["now.party-at-person"], "in two places");
  assert.deepEqual(codes(own("ereldra")), ["now.protagonist-unknown"], "not an array");
  assert.deepEqual(codes(own(["pike"])), ["now.protagonist-unknown"]);
  assert.deepEqual(codes(own(["sorfon"])), ["now.protagonist-not-named"]);
  assert.ok(issuesOf(own(["sorfon"])).every(i => i.level === "error"));
  // What validation reports is skipped by the page, never shown.
  const raw = clone(loadRealData()); at([{ characterIds: ["pike", "ereldra"], locationId: "emon" }, { characterIds: ["mortis"], locationId: "nowhere" }])(raw); own(["sorfon"])(raw);
  const m = build(raw);
  assert.deepEqual(m.now.partyAt.get(no), [{ placeId: "emon", characterIds: ["ereldra"] }]);
  assert.equal(m.now.protagonists.size, 0);
});

test("16 · the Taller keeps both fields through an edit, and catches the edit that breaks one", () => {
  const E = require("../js/chronicle-editor.js"), raw = clone(loadRealData()), content = loadContent("es-AR"), no = String(latestOf(raw));
  const partyAt = [{ characterIds: ["ereldra"], locationId: "temple-of-sarenrae" }];
  raw.sessions[no].partyAt = partyAt; raw.quests.find(q => q.id === "soul-forge").protagonistIds = ["ereldra"];
  const base = { raw, content };
  let draft = E.emptyDraft(base);
  const edit = (kind, id, path, value) => { const p = E.currentPair(draft, base, kind, id); draft = E.putRecord(draft, base, kind, id, E.withField(p, path, value)); };
  edit("quest", "soul-forge", ["status"], "completed"); edit("session", no, ["playedOn"], "2026-12-01");
  const out = E.applyDraft(base, draft).raw, quest = out.quests.find(q => q.id === "soul-forge");
  assert.deepEqual([quest.status, quest.protagonistIds, out.sessions[no].partyAt], ["completed", ["ereldra"], partyAt]);
  edit("quest", "soul-forge", ["characterIds"], ["mortis"]);
  assert.ok(E.validate(base, draft).errors.some(e => /protagonistIds/.test(JSON.stringify(e))), "taking the protagonist out of the quest is reported");
});
