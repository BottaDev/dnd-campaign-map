// The dashboard «Now» (js/chronicle-now.js): derived at read time from the model and the features present — the latest
// known state, nothing copied, a new session moving it, unknowns said as such, missing features leaving no error.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, campaign, ev, loadFrozenData, loadFrozenContent, readText } = require("./helpers");
const { loadFeatures } = require("../tools/feature-modules.js");

// The features' strings, as the page has them (their modules are loaded later, by the tests that need them).
["now", "calendar", "arcs", "battles", "graph"].forEach(f => ["en", "es-AR"].forEach(code => I18N.extend(code, require(`../locales/${f}.${code}.js`))));
const N = require("../js/chronicle-now.js");
const clone = x => JSON.parse(JSON.stringify(x));
const build = (raw, locale = "en") => Model.build(raw, { locale, t: I18N.createTranslator(locale), translations: { "es-AR": loadFrozenContent("es-AR") } });
const latestOf = raw => Math.max(...Object.keys(raw.sessions).map(Number));

test("1 · with no other feature loaded: the base model alone, every feature block empty, no error", () => {
  assert.equal(Model.peer("calendar"), null, "nothing else loaded yet");
  const raw = loadFrozenData(), m = build(raw), n = N.nowOf(m), last = latestOf(raw);
  assert.equal(n.through, last);
  assert.deepEqual([n.commitments, n.deadlines, n.settled, n.arcs, n.ongoing, n.fates], [[], [], [], [], [], []]);
  assert.deepEqual([n.month, n.rest && n.rest.day], [null, null], "no calendar: no month to draw, and the last long rest only in the log's words");
  const dated = m.events.filter(e => typeof e.campaignDay === "number").pop();
  assert.equal(n.date.day, dated.campaignDay, "the latest dated event's day without the calendar");
  n.party.forEach(p => assert.deepEqual([p.arcIds, p.commitmentIds], [[], []]));
  assert.equal(m.issues.length, build(raw).issues.length);
});

// The other features' api as the contract gives it (v1.3 and v1.5), standing in for them.
const COMMITMENTS = [{ id: "c-soon", characterIds: ["sorfon", "ayante"], responsibleIds: ["ayante"] }, { id: "c-late", characterIds: ["sorfon"] }, { id: "c-npc", characterIds: ["mortis"], responsibleIds: ["pike"] }, { id: "c-none", characterIds: [] }];
const STATES = { "c-soon": { display: "pending", dueText: "due soon", leftText: "2 left" }, "c-late": { display: "overdue" }, "c-npc": { display: "pending" }, "c-none": { display: "pending", dueText: "" }, "c-done": { display: "fulfilled" } };
const FATES = [{ battleId: "b1", personId: "mortis", outcome: "captured", session: 15, later: null, mention: { eventId: "x", session: 16 } }, { battleId: "b1", personId: "sorfon", outcome: "escaped", session: 15, later: { eventId: "y", session: 16, text: "Free." }, mention: null },
  { battleId: "b1", personId: "ayante", outcome: "captured", session: 15 }, { battleId: "b1", personId: "ereldra", outcome: "captured", session: 15, later: { eventId: "y", session: 16, text: " " } }];
function withPeers(apis, fn) {
  const order = { calendar: 10, arcs: 20, battles: 30 };
  Object.entries(apis).forEach(([id, api]) => Model.use({ id, order: order[id], api }));
  try { fn(); } finally { Object.keys(apis).forEach(id => Model.use({ id, order: order[id] })); }
}

test("2 · other features are read only through ChronicleModel.peer: their blocks follow their api, in their words", () => {
  const raw = loadFrozenData(), base = build(raw), at = i => base.events[i].id;
  const beats = [{ eventId: at(0), role: "revelation" }, { eventId: at(1), role: "step" }], arc = { id: "a1", lastUpdate: { session: 16, eventId: at(0) }, open: [{}], eventOpen: [], beats };
  const world = { id: "a2", lastUpdate: null, open: [], eventOpen: [], beats: [] }, roles = { a1: { sorfon: "protagonist", mortis: "participant" }, a2: { mortis: "participant" } };
  withPeers({
    calendar: { currentDate: () => ({ day: 41, precision: "approximate", source: { session: 99 } }), labelFor: () => "never asked", dateInfo: (m, day) => ({ day, date: `date ${day}`, recorded: "as logged", provisional: "" }),
      openCommitments: () => COMMITMENTS, commitmentState: (m, c) => STATES[c.id], settledIn: (m, no) => (no === latestOf(raw) ? [{ id: "c-done" }] : []) },
    arcs: { activeArcs: () => [arc, world], roleOf: (a, id) => roles[a.id][id] || null },
    battles: { ongoing: () => [{ id: "b1" }], pendingFates: () => FATES },
  }, () => {
    const n = N.nowOf(build(raw)), of = id => n.party.find(p => p.id === id);
    assert.deepEqual(n.date, { day: 41, label: "date 41", recorded: "as logged", precision: "approximate", session: 99 }, "the calendar's current date, and what the logs wrote");
    assert.deepEqual(n.commitments.map(c => c.id), ["c-late", "c-soon", "c-npc", "c-none"], "overdue first, then the calendar's own order");
    assert.equal(n.commitments[1].state, STATES["c-soon"], "its state, untouched");
    assert.deepEqual(n.deadlines.map(g => [g.ids, g.by, g.display]), [[["c-late"], null, "overdue"], [["c-soon"], null, "pending"], [["c-npc"], null, "pending"], [["c-none"], null, "pending"]], "a calendar that does not group them: one row each");
    assert.deepEqual(n.settled.map(c => [c.id, c.state.display]), [["c-done", "fulfilled"]]);
    assert.deepEqual(n.party.map(p => [p.id, p.commitmentIds]), [["ayante", ["c-soon"]], ["ereldra", []], ["mortis", []], ["sorfon", []]], "whoever is recorded as responsible; being named in it is not owing it");
    assert.deepEqual(n.arcs, [{ id: "a1", onCard: true, lastUpdate: arc.lastUpdate, highlight: beats[0], open: 1 }, { id: "a2", onCard: false, lastUpdate: null, highlight: null, open: 0 }]);
    assert.deepEqual([of("sorfon").arcIds, of("mortis").arcIds], [["a1"], []], "protagonists only: taking part is not one's own arc");
    assert.deepEqual(n.ongoing, ["b1"]);
    assert.deepEqual(n.fates.map(f => f.personId), ["sorfon"], "only a recorded situation since: a past result or a mere mention is history");
    assert.equal(n.month, null, "a calendar that does not tell its months: no wheel");
  });
  // An older provider, without the v1.5 additions: the block degrades, nothing breaks.
  withPeers({ calendar: { currentDate: () => ({ day: 41 }), labelFor: (m, d, f) => (f === "date" ? `D${d}` : ""), openCommitments: () => COMMITMENTS, commitmentState: (m, c) => STATES[c.id] }, battles: { ongoing: () => [], pendingFates: () => FATES.map(({ later, mention, ...f }) => f) } }, () => {
    const n = N.nowOf(build(raw));
    assert.deepEqual([n.date.label, n.date.recorded, n.settled, n.fates], ["D41", "", [], []]);
  });
});

test("3 · the real campaign: the latest session's own words, each member's own card, the party's quests below", () => {
  loadFeatures();
  const raw = loadFrozenData(), m = build(raw), n = N.nowOf(m), s = m.sessionByNo.get(latestOf(raw));
  assert.equal(n.through, s.no);
  assert.equal(n.sessionTitle, s.title);
  assert.equal(n.situation.text, s.endedHere, "the log's closing line, as written");
  assert.equal(n.date.day, m.calendar.current.day, "the calendar's current date");
  assert.deepEqual(n.party.map(p => p.id), m.people.filter(p => p.kind === "pc").map(p => p.id));
  n.party.forEach(p => {
    const pc = m.personById.get(p.id);
    assert.equal(p.eventId, pc.eventIds[pc.eventIds.length - 1], `${p.id}: their latest scene, whatever its kind`);
    assert.ok(p.goalIds.length >= 1 && p.goalIds.length <= 2, `${p.id}: a goal or two of their own (not the dozen quests they took part in)`);
    assert.ok(p.shared.every(x => x.withIds.length && x.questIds.length));
    [...p.goalIds, ...p.shared.flatMap(x => x.questIds)].forEach(id => assert.equal(m.questById.get(id).status, "active"));
  });
  // Every active effect is shown once: on the card of the one member it names, or for the whole party.
  assert.deepEqual([...n.party.flatMap(p => p.effects), ...n.effects].sort(), s.effects.filter(Boolean).sort(), "as written, none lost, none twice");
  const active = m.quests.filter(q => q.status === "active"), own = new Set(n.party.flatMap(p => [...p.goalIds, ...p.shared.flatMap(x => x.questIds)]));
  assert.equal(n.quests.length, active.length);
  n.quests.forEach(q => assert.equal(q.onCard, own.has(q.id), `${q.id}: on a card or below, never both`));
  n.quests.reduce((prev, q) => { assert.ok(prev >= q.lastSession, "latest update first"); return q.lastSession; }, Infinity);
  assert.ok(n.fates.length && n.fates.every(f => f.later && f.later.text), "a battle's result only with what the log says of them since");
  assert.deepEqual(n.party.map(p => [p.id, p.commitmentIds.length]), [["ayante", 0], ["ereldra", 4], ["mortis", 0], ["sorfon", 0]], "Ashardalon's demands are Ereldra's");
  assert.deepEqual(n.deadlines.map(({ key, title, label, tone, ...g }) => g), [{ by: { kind: "character", id: "ashardalon" }, ids: n.commitments.map(c => c.id), display: "pending", sameDue: true, ownerIds: ["ereldra"], sourceId: "s15_10" }],
    "and one group: the same demander, responsible, deadline and source, said once; each keeps its id");
  const plain = clone(raw); plain.battles.forEach(b => b.sides.forEach(x => x.participants.forEach(p => { delete p.later; })));
  assert.deepEqual(N.nowOf(build(plain)).fates, [], "with no recorded situation since, their results are not the present");
  assert.deepEqual(n.objectives, [], "no quest records objectives: nothing is made up");
});

test("3b · commitments that belong together: the late group first, what they share said once, what differs left to each", () => {
  const raw = clone(loadFrozenData()), day = d => ({ deadline: { day: d, precision: "exact" } }), by = (personId, eventId) => ({ setBy: { personId, eventId } });
  raw.commitments = [{ id: "lone", title: "Lone", status: "pending", responsibleIds: ["ayante"], ...by("percy", "s15_10"), ...day(41) },
    { id: "a", title: "A", status: "pending", responsibleIds: ["ereldra"], ...by("ashardalon", "s15_10"), ...day(45) },
    { id: "b", title: "B", status: "pending", responsibleIds: ["ereldra"], ...by("ashardalon", "s16_02"), ...day(38) },
    { id: "q1", title: "Q1", status: "pending", characterIds: ["sorfon"], questIds: ["greyskull-debt"], ...day(60) }, { id: "q2", title: "Q2", status: "pending", characterIds: ["sorfon", "mortis"], questIds: ["greyskull-debt"], ...day(60) }];
  const m = build(raw), n = N.nowOf(m), [late, lone, quest] = n.deadlines;
  assert.deepEqual(n.deadlines.map(g => g.ids), [["b", "a"], ["lone"], ["q1", "q2"]], "the group with a late one first");
  assert.deepEqual([late.display, late.sameDue, late.sourceId, late.ownerIds], ["overdue", false, null, ["ereldra"]], "other days, set by other events: each says its own");
  assert.deepEqual([lone.by, lone.display, lone.sourceId], [null, "pending", "s15_10"], "one on its own is no group");
  assert.deepEqual([quest.by, quest.sameDue, quest.ownerIds], [{ kind: "quest", id: "greyskull-debt" }, true, []], "one quest's, with nobody recorded as responsible: nobody is said to be");
  assert.deepEqual(n.deadlines.flatMap(g => g.ids).sort(), n.commitments.map(c => c.id).sort(), "every open commitment, once");
  assert.deepEqual(n.party.map(p => p.commitmentIds), [["lone"], ["b", "a"], [], []], "and all of theirs on each card");
});

test("3c · the wheel's month and the day of the last long rest come from the calendar's own definition, and only from it", () => {
  loadFeatures();
  const Cal = require("../js/chronicle-calendar.js"), raw = loadFrozenData(), m = build(raw), n = N.nowOf(m), month = Cal.monthAt(m, n.date.day);
  assert.deepEqual([n.month.name, n.month.days, n.month.date], [month.name, month.days, month.date], "how long it is, and which day of it is today");
  assert.ok(n.date.label.startsWith(`${n.month.date} ${n.month.name}`), `the same day as in words: ${n.date.label}`);
  const next = N.nowOf(m).commitments.map(c => c.state.due && c.state.due.to).filter(d => d != null && d >= n.date.day).sort((x, y) => x - y)[0];
  assert.equal(n.month.due, next - month.first + 1, "the next deadline's day");
  // One that has passed, or that falls in another month, leaves no mark; nor does the wheel ever point at it.
  const due = (...days) => { const r = clone(raw); r.commitments = days.map((day, i) => ({ id: `d${i}`, title: `D${i}`, status: "pending", deadline: { day, precision: "exact" } })); return N.nowOf(build(r)).month.due; };
  assert.deepEqual([due(n.date.day - 1), due(month.first + month.days), due(n.date.day), due(n.date.day - 2, month.first + month.days - 1)], [null, null, month.date, month.days]);
  assert.equal(due(), null, "nothing owed");
  // The logs' own count of days, read by the calendar; what it cannot read stays in the log's words alone.
  assert.equal(n.rest.day, Cal.readDay(m, n.rest.text)); assert.ok(n.rest.day < n.date.day);
  const vague = clone(raw); vague.sessions[latestOf(raw)].ig.rest = "Some night at the inn";
  assert.deepEqual([N.nowOf(build(vague)).rest.text, N.nowOf(build(vague)).rest.day], ["Some night at the inn", null]);
});

test("3c2 · the last long rest and the effect that tells it are one line only when the effect names the long rest and the very day the log gives", () => {
  loadFeatures();
  const raw = loadFrozenData(), upTo = no => { const r = clone(raw); Object.keys(r.sessions).filter(k => +k > no).forEach(k => delete r.sessions[k]); r.events = r.events.filter(e => e.session <= no); return r; };
  const told = (r, code) => { const n = N.nowOf(build(r, code)); return { rest: n.rest, i: n.effects.indexOf(n.rest.effect), all: n.effects.length + n.party.reduce((k, p) => k + p.effects.length, 0) }; };
  // 16 and 17 say "no long rest since the night of 39 Horisal"; 15, only that three of them had none "since the night before", and more.
  for (const [no, one] of [[15, false], [16, true], [17, true]]) for (const code of ["en", "es-AR"]) {
    const r = upTo(no), x = told(r, code), at = `session ${no}, ${code}`, es = loadFrozenContent("es-AR").sessions[no].effects;
    assert.equal(x.rest.session, no); assert.equal(x.i >= 0, one, `${at}: one line, or two`);
    if (one) assert.equal(x.rest.effect, (code === "en" ? raw.sessions[no].effects : es)[raw.sessions[no].effects.findIndex(e => /no long rest since the night of 39 Horisal/.test(e))], `${at}: the effect, word for word`);
    else assert.equal(x.rest.effect, null, at);
    assert.equal(x.all, raw.sessions[no].effects.length, `${at}: no effect lost`); assert.match(x.rest.text, /^39 Horisal 867/, `${at}: the log's own date kept`);
  }
  // Another night, a rest that is not the long one, another number that ends the same, or no date in the log: two lines.
  const last = latestOf(raw), one = (effect, rest = "39 Horisal 867 — the night before") => { const r = clone(raw); Object.assign(r.sessions[last], { effects: [effect], ig: { ...r.sessions[last].ig, rest } }); return N.nowOf(Model.build(r, { locale: "en", t: I18N.createTranslator("en") })).rest.effect; };
  assert.equal(one("No LONG REST since 39 horisal."), "No LONG REST since 39 horisal.");
  ["No long rest since 38 Horisal.", "No long rest since 139 Horisal.", "No long rest since 39 Horisalia.", "No short rest since 39 Horisal.", "A long rest heals it."].forEach(x => assert.equal(one(x), null, x));
  assert.equal(one("No long rest since 39 Horisal.", "Some night at the inn"), null);
  // What names one member alone is on their card: the last long rest keeps its own line.
  assert.equal(one("Mortis has had no long rest since 39 Horisal."), null);
});

test("3d · whoever a line of the log names, all of them, in the party's order; the same in both languages", () => {
  const en = build(loadFrozenData()), es = build(loadFrozenData(), "es-AR");
  assert.deepEqual(N.namedIn(en, "Mortis hears Ereldra, and Morgas answers."), ["ereldra", "mortis"], "once each, by name or alias");
  assert.deepEqual([N.namedIn(en, "Everybody sleeps."), N.namedIn(en, "The Mortisian guard")], [[], []]);
  const last = en.sessionByNo.get(N.nowOf(en).through), other = es.sessionByNo.get(last.no);
  last.effects.forEach((x, i) => assert.deepEqual(N.namedIn(en, x), N.namedIn(es, other.effects[i]), x));
});

test("3e · the page: what has a deadline or is under way behind no tab and no fold, short names never the only ones, and only drawn what words say", () => {
  const view = readText("js/chronicle-now-view.js"), tabs = view.slice(view.indexOf("const tabs = ["), view.indexOf("].filter(x => x.n)"));
  assert.deepEqual([...tabs.matchAll(/\bid: "(\w+)"/g)].map(x => x[1]), ["fates", "arcs", "quests", "objectives"]);
  assert.doesNotMatch(tabs, /ongoing|deadlines|commitment/);
  assert.match(view, /phone && dated\.length \? h\("details"/, "the only fold: what has no deadline, on a phone, under what has one");
  assert.match(view, /className: "cc-now-wheel", "aria-hidden": "true"/); assert.match(view, /title: c\.title/); assert.match(view, /short === c\.title \? null : sr\(`: \$\{c\.title\}`\)/);
  // The counted places are the party's, never the map's sixteen: that number only decides whether there is a map to go to.
  assert.deepEqual([...view.matchAll(/now\.spots[^,;]{0,3}/g)].map(x => x[0].trim()), ["now.spots ?"]);
});

test("4 · a new session moves everything by itself: nothing copied, nothing stale", () => {
  const raw = clone(loadFrozenData()), no = latestOf(raw) + 1, place = "emon";
  raw.sessions[String(no)] = { title: "A new session", playedOn: "2027-01-02", endedHere: "They part ways at dawn.", effects: ["A fresh curse", "Ayante is alone."] };
  const day = Math.max(...raw.events.map(e => e.campaignDay || 0)) + 1;
  // Logged before its events: everyone as of the previous session, the party unknown.
  let n = N.nowOf(build(raw));
  assert.deepEqual([n.through, n.group.state, n.group.places, n.party.some(p => p.current)], [no, "unknown", [], false]);
  assert.ok(n.party.every(p => p.eventId && p.place && p.session < no), "their latest scene, with its own session");
  raw.events.push({ id: `s${no}_01`, session: no, campaignDay: day, title: "Dawn", summary: "Ayante leaves.", type: "decision", locationId: place, characterIds: ["ayante"] });
  const q = raw.quests.find(x => x.status === "active"); q.sessions = [...(q.sessions || []), no]; q.objectives = ["Find the bell."];
  n = N.nowOf(build(raw));
  assert.equal(n.situation.text, "They part ways at dawn.");
  assert.deepEqual([n.effects, n.party.map(p => p.effects.length)], [["A fresh curse"], [1, 0, 0, 0]], "only the latest session's effects, never merged with older ones");
  const ay = n.party.find(p => p.id === "ayante");
  assert.deepEqual([ay.place.placeId, ay.current, ay.eventId], [place, true, `s${no}_01`]);
  assert.deepEqual([n.group.state, n.group.unknown], ["unknown", ["ereldra", "mortis", "sorfon"]], "one member at Emon is not the party at Emon");
  assert.equal(n.quests[0].id, q.id, "the quest updated in the new session comes first");
  assert.deepEqual(n.objectives, [{ questId: q.id, text: "Find the bell." }], "a quest's recorded objective, as written");
  assert.equal(n.date.day, day);
});

test("5 · no session recorded: nothing to show, and no error", () => {
  const raw = clone(loadFrozenData()); raw.sessions = {}; raw.events = []; raw.quests = [];
  assert.equal(N.has(build(raw)), false);
  assert.equal(N.has(build(loadFrozenData())), true);
});

test("6 · unknown is never fact, and the strings: every one used, in both languages; no words of other features", () => {
  const en = require("../locales/now.en.js").now, es = require("../locales/now.es-AR.js").now;
  assert.match(en.group.together, /Last seen/); assert.match(es.group.together, /última vez/);
  assert.match(en.group.samePlace, /not recorded as together/); assert.match(es.group.samePlace, /no consta que sigan juntos/);
  const view = readText("js/chronicle-now-view.js");
  const get = (o, path) => path.split(".").reduce((x, k) => (x == null ? x : x[k]), o);
  const used = [...new Set([...view.matchAll(/"now\.([a-zA-Z.]+)"/g)].map(x => x[1]))];
  assert.ok(used.length > 30, "the view's keys were found");
  used.forEach(k => { assert.ok(get(en, k) != null, `en now.${k}`); assert.ok(get(es, k) != null, `es now.${k}`); });
  // The keys built at run time: the group's states.
  ["together", "samePlace"].forEach(k => ["", "Log"].forEach(x => assert.ok(en.group[k + x] && es.group[k + x])));
  ["partial", "several", "unknown", "apart", "apartLog", "src", "srcLog"].forEach(k => assert.ok(en.group[k] && es.group[k], k));
  // The counters at the head: a short word on screen, the whole phrase for a screen reader.
  ["commitments", "quests", "arcs", "places"].forEach(k => [en, es].forEach(o => assert.ok(o.count[k] && o.count[`${k}Full`].one && o.count[`${k}Full`].other, `count.${k}`)));
  const dynamic = /^(group\.(together|samePlace|partial|several|unknown|apart|src)|count\.)/, leaves = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && !("other" in v) ? leaves(v, `${p}${k}.`) : [`${p}${k}`]));
  assert.deepEqual(leaves(en).filter(k => !used.includes(k) && !dynamic.test(k)), [], "no unused string");
  // A deadline's and a fate's words are the calendar's and the battle log's, a member's numbers the page's: also that nobody
  // is recorded as answering for a commitment.
  ["en", "es-AR"].forEach(code => { const t = I18N.createTranslator(code); ["battles.personal.captured", "battles.personal.escaped", "fact.commitmentsFull", "fact.questsFull", "fact.arcsFull"].forEach(k => assert.notEqual(t(k, { count: 2 }), k, k));
    assert.notEqual(t("calendar.whoUnknown"), "calendar.whoUnknown"); });
  assert.doesNotMatch(JSON.stringify([en, es]), /captur|escap|overdue|vencid|days left|quedan? \{/i);
  assert.doesNotMatch(readText("js/chronicle-now.js"), /\b(priority|nextStep)\s*:/, "no priority or next step is ever computed");
});

test("7 · fast enough to derive on every render (and cached per model)", () => {
  const m = build(loadFrozenData());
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
  const raw = clone(loadFrozenData()), got = {}, last = latestOf(raw), real = stateOf(build(raw));
  assert.deepEqual([real.state, real.confirmed, shape(real)], ["several", true, ["temple-of-sarenrae: ereldra | mortis", "vasselheim-mountain: ayante", "tyrs-forge: sorfon"]], "as the DM recorded it: under one roof, not together");
  // Without that record, what the scenes alone say.
  Object.keys(raw.sessions).forEach(no => { delete raw.sessions[no].partyAt; });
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
  assert.deepEqual(got[last].split(" · ").slice(1), ["temple-of-sarenrae: ereldra+mortis", "vasselheim-mountain: ayante", "tyrs-forge: sorfon"], "Ereldra and Mortis share their latest scene: not 'each in a different place'");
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
  const pcs = ["ayante", "ereldra", "mortis", "sorfon"], group = "group group group group", raw = clone(loadFrozenData());
  const rolesOf = m => Object.fromEntries(m.quests.filter(q => q.status === "active").map(q => [q.id, pcs.map(id => N.questRole(m, q, id) || "-").join(" ")]));
  const real = rolesOf(build(raw));
  assert.deepEqual([real["pelor-charge"], real["soul-forge"]], ["direct incidental incidental personal", "- personal direct -"], "the two quests whose owner the DM recorded");
  raw.quests.forEach(q => { delete q.protagonistIds; });
  assert.deepEqual(rolesOf(build(raw)), {
    ashardalon: "secondary personal secondary incidental", "raven-queen": "incidental secondary personal incidental",
    "temple-sarenrae": "secondary secondary incidental personal", aristeia: "personal - - secondary",
    "pelor-charge": "direct incidental incidental direct", "soul-forge": "- direct direct -", "voice-beneath-temple": "- direct direct -",
    cassandra: group, "the-fourteen": group, strahd: group, "corrupted-dragon": group, locus: group, hunted: group, "greyskull-debt": group,
  });
});

test("12a · the other sections read whose quest it is through peer(\"now\"): the party's, somebody's own, or named with others", () => {
  const api = Model.peer("now");
  assert.deepEqual([api && api.questRole, api && api.questOwner], [N.questRole, N.questOwner], "the functions of this page, not a copy");
  const m = build(loadFrozenData()), all = m.people.filter(p => p.kind === "pc").map(p => p.id), of = id => api.questOwner(m, m.questById.get(id));
  const got = m.quests.filter(q => q.status === "active").map(q => api.questOwner(m, q)), kinds = k => got.filter(x => x.kind === k);
  assert.deepEqual([kinds("group").length, kinds("personal").length, kinds("named")], [7, 6, [{ kind: "named", ids: ["ereldra", "mortis"] }]]);
  assert.ok(kinds("group").every(x => x.ids.join() === all.join()), "the party's: all of them, in the party's order");
  assert.deepEqual(of("pelor-charge"), { kind: "personal", ids: ["sorfon"] }, "somebody's own goal, though it names another member too");
  m.quests.forEach(q => { const o = api.questOwner(m, q); assert.ok(o === null || o.ids.length, `${q.id}: whatever its status`); });
  const c = campaign([ev("e1", ["ayante"], { questIds: ["q"] })], { quests: [{ id: "q", title: "Q", status: "completed", characterIds: [] }] });
  assert.deepEqual([N.questRole(c, c.questById.get("q"), "ayante"), api.questOwner(c, c.questById.get("q"))], ["secondary", null], "taking part is not having the quest");
});

test("12b · on a card, a goal shared with others is told apart from one recorded as somebody else's", () => {
  const n = N.nowOf(build(loadFrozenData())), of = id => n.party.find(p => p.id === id);
  assert.deepEqual(of("ayante").shared, [{ withIds: ["sorfon"], theirs: true, questIds: ["pelor-charge"] }], "Pelor charged Sorfon; the quest only names Ayante");
  assert.deepEqual(of("ereldra").shared, [{ withIds: ["mortis"], theirs: false, questIds: ["voice-beneath-temple"] }], "nobody's own is recorded: shared by whom it names");
  assert.deepEqual(of("mortis").shared, [{ withIds: ["ereldra"], theirs: true, questIds: ["soul-forge"] }, { withIds: ["ereldra"], theirs: false, questIds: ["voice-beneath-temple"] }], "with the same person, two different things");
  assert.deepEqual([of("ereldra").goalIds.includes("soul-forge"), of("sorfon").goalIds.includes("pelor-charge")], [true, true], "their own, on their own cards");
  // The number beside a name counts what is theirs: the same quests as «De Mortis» in Quests, never somebody else's.
  const m = build(loadFrozenData()), mine = id => m.quests.filter(q => q.status === "active" && (o => o && o.kind !== "group" && o.ids.includes(id))(N.questOwner(m, q))).map(q => q.id).sort();
  n.party.forEach(p => assert.deepEqual([...p.questIds].sort(), mine(p.id), p.id));
  assert.deepEqual([of("mortis").questIds.includes("soul-forge"), of("ayante").questIds.includes("pelor-charge")], [false, false]);
});

test("13 · protagonistIds says whose goal it is where the names cannot; nobody else changes", () => {
  const raw = clone(loadFrozenData()), soul = raw.quests.find(q => q.id === "soul-forge");
  delete soul.protagonistIds;
  const before = build(raw), was = before.questById.get("soul-forge");
  assert.deepEqual([N.questRole(before, was, "ereldra"), N.questRole(before, was, "mortis")], ["direct", "direct"]);
  soul.protagonistIds = ["ereldra"];
  const m = build(raw), q = m.questById.get("soul-forge");
  assert.deepEqual([N.questRole(m, q, "ereldra"), N.questRole(m, q, "mortis")], ["personal", "direct"]);
  assert.equal(m.issues.length, build(loadFrozenData()).issues.length);
  // One name, but another protagonist recorded: the record wins.
  const c = campaign([ev("e1", ["ayante"], { questIds: ["q"] })], { quests: [{ id: "q", title: "Q", status: "active", characterIds: ["ayante", "sorfon"], protagonistIds: ["sorfon"] }] });
  assert.deepEqual(["ayante", "sorfon", "mortis"].map(id => N.questRole(c, c.questById.get("q"), id)), ["direct", "personal", null]);
});

test("14 · a line of the log belongs to the one member it names, the same in both languages", () => {
  const raw = loadFrozenData(), en = build(raw, "en"), es = build(raw, "es-AR");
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
const issuesOf = change => { const raw = clone(loadFrozenData()); change(raw); return Model.validateData(raw, { translations: { "es-AR": loadFrozenContent("es-AR") } }).issues.filter(i => /^now\./.test(i.code || "")); };
const codes = change => issuesOf(change).map(i => i.code);

test("15 · validation: every now.* code, and silence when the fields are right or absent", () => {
  const no = latestOf(loadFrozenData()), at = v => raw => { raw.sessions[no].partyAt = v; }, own = v => raw => { raw.quests.find(q => q.id === "soul-forge").protagonistIds = v; };
  const bare = raw => { Object.values(raw.sessions).forEach(s => { delete s.partyAt; }); raw.quests.forEach(q => { delete q.protagonistIds; }); };
  assert.deepEqual(codes(() => {}), [], "as recorded");
  assert.deepEqual(codes(bare), [], "absent");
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
  const raw = clone(loadFrozenData()); bare(raw); at([{ characterIds: ["pike", "ereldra"], locationId: "emon" }, { characterIds: ["mortis"], locationId: "nowhere" }])(raw); own(["sorfon"])(raw);
  const m = build(raw);
  assert.deepEqual(m.now.partyAt.get(no), [{ placeId: "emon", characterIds: ["ereldra"] }]);
  assert.equal(m.now.protagonists.size, 0);
});

test("16 · the Taller keeps both fields through an edit, and catches the edit that breaks one", () => {
  const E = require("../js/chronicle-editor.js"), raw = clone(loadFrozenData()), content = loadFrozenContent("es-AR"), no = String(latestOf(raw));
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

// ── The cast: what the Characters section lists and filters ─────────────────
test("17 · castOf: ties, how battles left them, the present — recorded only, each with its doubt and its session", () => {
  const m = build(loadFrozenData()), cast = N.castOf(m), of = id => cast.byId.get(id);
  assert.equal(N.castOf(m), cast, "one derivation per model");
  assert.deepEqual(cast.people.map(p => p.id), m.people.map(p => p.id), "everybody, the party too");
  assert.equal(cast.through, latestOf(loadFrozenData()));
  // Ties are the party member's own relations, in the log's words.
  assert.deepEqual(of("elias").ties.map(t => t.id), ["ayante", "ereldra"]);
  m.people.filter(p => p.kind === "pc").forEach(pc => cast.people.forEach(x => { const t = x.ties.find(k => k.id === pc.id), said = pc.relations.filter(r => r.id === x.id).map(r => r.label);
    assert.deepEqual(t ? t.labels : [], x.id === pc.id ? [] : said, `${pc.id} · ${x.id}`); }));
  assert.deepEqual(cast.people.filter(x => x.ties.some(t => t.suspected)).map(x => x.id).sort(), ["gerard-cousland", "la-toma"], "suspected when no tie between the two is confirmed");
  assert.equal(of("fungrim").ties[0].suspected, false, "one confirmed tie is enough");
  // How a battle left them: the battle log's outcome, its session and what was documented later; nothing when unknown.
  assert.deepEqual(of("hungar").fates.map(f => [f.battleId, f.fate, f.session, f.later]), [["hunt-for-elias", "dead", 15, null]]);
  assert.deepEqual(of("cassandra").fates.map(f => [f.fate, f.session, f.later.session]), [["dead", 8, 13]], "an old death never stands alone");
  assert.deepEqual(of("fungrim").fates.map(f => f.battleId), ["hunt-for-elias"], "an outcome nobody recorded is not one");
  const last = Model.latestSession(m);
  cast.people.forEach(x => { assert.equal(x.inLast, last.npcIds.includes(x.id) || last.characterIds.includes(x.id), x.id); x.commitmentIds.forEach(id => assert.ok(m.commitmentById.get(id).personIds.includes(x.id) && m.commitmentById.get(id).status === "pending", id)); });
  assert.doesNotMatch(JSON.stringify(cast.people.map(x => Object.keys(x))), /alive|active|status/, "nobody is said to be alive or active");
});

test("18 · castFilter and castOptions: combined, among a search's matches, only values that match somebody, with how many", () => {
  const m = build(loadFrozenData()), all = m.people.map(p => p.id), F = f => N.castFilter(m, f), O = (f, ids) => N.castOptions(m, f, ids);
  assert.deepEqual([F({}), F(null)], [all, all], "no filter: everybody");
  assert.deepEqual(F({ tie: "ereldra", fate: "captured" }), ["elias", "eskliga"]);
  assert.deepEqual(F({ fate: "dead" }).sort(), ["cassandra", "hungar"]);
  assert.deepEqual(N.castFilter(m, { tie: "any" }, ["pike", "elias", "melissa"]), ["elias", "melissa"], "words AND filters");
  assert.deepEqual(F({ kind: "deity", fate: "dead" }), [], "nobody");
  const o = O({});
  assert.equal(o.kind.reduce((n, x) => n + x.count, 0), all.length, "each one has one kind");
  assert.deepEqual(o.kind.map(x => x.value), ["party", "person", "deity", "creature", "faction"]);
  assert.deepEqual(o.tie.map(x => x.value), ["any", ...m.people.filter(p => p.kind === "pc").map(p => p.id)]);
  // Every value offered gives exactly as many as it says, whatever else is chosen.
  for (const f of [{}, { kind: "person" }, { tie: "sorfon", now: "session" }, { fate: "survived" }]) Object.entries(O(f)).forEach(([k, list]) => list.forEach(x => {
    assert.ok(x.count > 0 || f[k] === x.value, `${k} ${x.value}`); assert.equal(F({ ...f, [k]: x.value }).length, x.count, `${JSON.stringify(f)} + ${k} ${x.value}`); }));
  assert.deepEqual(O({ kind: "faction" }).fate, [], "no value that would leave nobody");
  assert.ok(O({ kind: "faction", fate: "dead" }).fate.some(x => x.value === "dead" && x.count === 0), "the one chosen stays, to be taken back");
  assert.deepEqual(O({}, ["pike"]).kind, [{ value: "person", count: 1 }], "among the search's matches");
});

test("18b · lastOf: a member was in the event and has its place; whoever an event only names never gets a place from it", () => {
  const m = build(loadFrozenData());
  m.people.forEach(p => { const x = N.lastOf(m, p.id), e = m.eventById.get(p.eventIds[p.eventIds.length - 1]), logged = p.sessionNos[p.sessionNos.length - 1];
    if (!e && logged == null) return assert.equal(x, null, `${p.id}: nowhere`);
    // A later log that names them, with no event of it that does, is the last word: «Última mención» is really the last.
    if (p.kind !== "pc" && (!e || logged > e.session)) return assert.deepEqual(x, { eventId: null, session: logged, present: false, placeId: null }, `${p.id}: named by a log`);
    assert.deepEqual([x.eventId, x.session], [e.id, e.session], p.id);
    if (p.kind === "pc") assert.deepEqual([x.present, x.placeId], [true, e.locationId || null], `${p.id}: there, with its place`);
    else assert.deepEqual([x.present, x.placeId], [false, null], `${p.id}: named, no place`); });
  assert.ok(m.people.some(p => p.kind !== "pc" && p.eventIds.length && m.eventById.get(p.eventIds[p.eventIds.length - 1]).locationId), "and some of those events have one");
  assert.deepEqual([N.lastOf(m, "allura").session, m.eventById.get(m.personById.get("allura").eventIds.slice(-1)[0]).session], [10, 2], "named in session 10's log, after her last event");
  assert.equal(N.lastOf(m, "nobody"), null);
});

test("18c · the map's number: one per position of every recorded event, whatever filter is on", () => {
  const m = build(loadFrozenData());
  assert.equal(N.nowOf(m).spots, new Set(m.events.filter(e => e.hasCoords).map(e => `${e.xp},${e.yp}`)).size); assert.equal(N.nowOf(m).spots, 16);
});

test("19 · the cast without the other features, and memberOf: the dashboard's own record", () => {
  const raw = loadFrozenData();
  const m = build(raw), n = N.nowOf(m);
  assert.equal(N.memberOf(m, "mortis"), n.party.find(p => p.id === "mortis")); assert.equal(N.memberOf(m, "pike"), null);
  assert.deepEqual([Model.peer("now").castOf, Model.peer("now").castFilter, Model.peer("now").castOptions, Model.peer("now").memberOf, Model.peer("now").lastOf], [N.castOf, N.castFilter, N.castOptions, N.memberOf, N.lastOf]);
  // The last long rest is the log's own words, or nothing.
  assert.equal(n.rest ? n.rest.text : "", m.sessionByNo.get(n.through).igRest || "");
  withPeers({ calendar: {}, battles: {} }, () => { const bare = build(raw), x = N.castOf(bare).byId.get("elias");
    assert.deepEqual([x.fates, x.commitmentIds, x.ties.length], [[], [], 2], "no battles nor commitments: the base model's relations alone"); assert.deepEqual(N.castOptions(bare, {}).fate, []); });
});
