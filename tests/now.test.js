// The dashboard «Now» (js/chronicle-now.js): derived at read time from the model and the features present — the latest
// known state, nothing copied, a new session moving it, unknowns said as such, missing features leaving no error.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, loadRealData, loadContent, readText } = require("./helpers");
const { loadFeatures } = require("../tools/feature-modules.js");

I18N.extend("en", require("../locales/now.en.js"));
I18N.extend("es-AR", require("../locales/now.es-AR.js"));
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
