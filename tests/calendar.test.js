// The campaign calendar (js/chronicle-calendar.js): the calendar definition's arithmetic, day keys, event.when,
// session spans, the current narrative date, the day index, spans of event sets and labels — on the real campaign
// and on fixtures — and that the base model is the same with the module loaded.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, PCS, ev, loadFrozenData, loadFrozenContent, loadRealData, readText } = require("./helpers");

const { baseView, EXTENSION_PROPS } = require("../tools/feature-modules.js");
const realBuild = (locale = "es-AR") => Model.build(loadFrozenData(), { locale, t: I18N.createTranslator(locale),
  translations: { "es-AR": loadFrozenContent("es-AR") }, searchTs: I18N.LOCALES.map(l => I18N.createTranslator(l.code)) });
// Before the module loads: the base model to compare with.
const baseline = realBuild();
const Cal = require("../js/chronicle-calendar.js");
I18N.LOCALES.forEach(l => I18N.extend(l.code, require(`../locales/calendar.${l.code}.js`)));
const CANON = Cal.CALENDARS.exandria;
// A table's own variant (decision D1, option B): a longer Horisal. Only the definition changes.
const LONG = { ...CANON, id: "long", months: [{ key: "horisal", name: "Horisal", days: 45 }, ...CANON.months.slice(1)] };
// The same calendar before and after the DM confirms it; `withDef` runs fn with a definition as the active one.
const OPEN = { ...CANON, confirmed: false }, SURE = { ...CANON, confirmed: true };
const withDef = (def, fn) => { Cal.CALENDARS.exandria = def; try { return fn(); } finally { Cal.CALENDARS.exandria = CANON; } };

// A fixture campaign with sessions whose logs carry in-world dates.
const fixture = (events, sessions, more) => Model.build({
  characters: PCS, npcs: [{ id: "percy", name: "Percy" }], locations: [], routes: {},
  sessions: sessions || { 1: { title: "One", ig: { start: "3 Horisal 867 — dawn", end: "5 Horisal 867 — dusk" } }, 2: { title: "Two" } },
  quests: [{ id: "q1", title: "Quest one", status: "active", sessions: [1, 2] }],
  events, ...(more || {}),
});

test("1 · the base model is deep-equal with the calendar loaded (but for its declared properties), no new issues", () => {
  const now = realBuild(), keys = Object.keys(baseline), base = baseView(baseline, keys), got = baseView(now, keys);
  keys.filter(k => k in base).forEach(k => assert.deepStrictEqual(got[k], base[k], `model.${k} unchanged`));
  assert.equal(now.issues.length, baseline.issues.length);
  assert.ok(now.calendar && now.events.every(e => e.when), "the namespace and event.when are there");
  assert.ok(now.events.every(e => Array.isArray(e.commitmentIds)) && now.people.every(p => Array.isArray(p.commitmentIds)) && now.quests.every(q => Array.isArray(q.commitmentIds)));
  assert.deepEqual({ ...now.events[0] }.when, now.events[0].when, "ordinary properties: a copy keeps them");
  // Only the declared properties were added to the base entities.
  const added = (a, b) => Object.keys(b).filter(k => !(k in a));
  assert.deepEqual(added(baseline.events[0], now.events[0]).sort(), ["commitmentIds", "when"]);
  assert.deepEqual(added(baseline.people[0], now.people[0]), ["commitmentIds"]);
  assert.deepEqual(added(baseline.quests[0], now.quests[0]), ["commitmentIds"]);
  assert.ok(added(baseline.events[0], now.events[0]).every(k => EXTENSION_PROPS.includes(k)));
  // The commitments the DM approved: Ashardalon's four demands are one deadline, "within 24 hours", never made exact.
  const demands = now.commitments.filter(c => c.setBy && c.setBy.personId === "ashardalon");
  assert.equal(demands.length, 4);
  demands.forEach(c => assert.deepEqual([c.deadline.precision, c.deadline.after, Cal.commitmentState(now, c).display], ["approximate", { amount: 24, unit: "hour" }, "pending"], c.id));
});

test("1b · other features reach the calendar through Model.peer(\"calendar\"): the same pure functions", () => {
  const api = Model.peer("calendar");
  assert.ok(api, "registered");
  assert.equal(api.spanOf, Cal.spanOf);
  assert.deepEqual(Object.keys(api).sort(), ["commitmentState", "currentDate", "dateInfo", "dateKey", "dayIndex", "groupCommitments", "labelFor", "monthAt", "openCommitments", "readDay", "sessionSpan", "settledIn", "spanOf"]);
  Object.keys(api).forEach(k => assert.equal(api[k], Cal[k], k));
  const m = realBuild("en");
  assert.equal(api.dateKey(40), "d0040");
  assert.equal(api.labelFor(m, 40, "date"), "11 Misuthar 867", "the date in Exandria's calendar (the DM's answer to D1)");
  assert.equal(api.dateInfo(m, 40).recorded, "40 Horisal 867", "and what the logs wrote, beside it");
});

test("1c · the month of a day, and the day of a date as a log wrote it: from the definition and the logs' own table, never a constant", () => {
  const m = realBuild("en"), last = CANON.months.length - 1, year = CANON.months.reduce((n, x) => n + x.days, 0);
  assert.deepEqual(Cal.monthAt(m, 40), { name: CANON.months[1].name, year: 867, days: CANON.months[1].days, date: 11, first: 30 });
  assert.deepEqual(Cal.monthAt(m, 29), { name: "Horisal", year: 867, days: 29, date: 29, first: 1 }, "a month's last day is still its own");
  assert.deepEqual(Cal.monthAt(m, year), { name: CANON.months[last].name, year: 867, days: CANON.months[last].days, date: CANON.months[last].days, first: year - CANON.months[last].days + 1 });
  [null, undefined, 0, 2.5, "40", 1e7].forEach(d => assert.equal(Cal.monthAt(m, d), null, String(d)));
  withDef(OPEN, () => assert.equal(Cal.monthAt(realBuild("en"), 40), null, "an unconfirmed calendar's months are never shown"));
  withDef(LONG, () => assert.deepEqual(Cal.monthAt(realBuild("en"), 40), { name: "Horisal", year: 867, days: 45, date: 40, first: 1 }));
  assert.equal(Cal.readDay(m, "40 Horisal 867 — dusk"), 40, "a day the logs went on counting");
  assert.equal(Cal.readDay(m, "39 Horisal 867 — the night before"), 39, "one no event recorded, by the same count");
  ["", null, undefined, "some night", "39 Nowhere 867"].forEach(x => assert.equal(Cal.readDay(m, x), null, String(x)));
  assert.equal(Cal.monthAt({}, 40), null); assert.equal(Cal.readDay({}, "40 Horisal 867"), null);
});

test("2 · definition arithmetic: day ↔ date round trip across months and years; month grids; any definition", () => {
  assert.equal(Cal.yearLength(CANON), 328);
  assert.deepEqual(Cal.resolveDay(CANON, 1), { year: 867, month: 0, date: 1, monthName: "Horisal", monthKey: "m0867-01" });
  assert.equal(Cal.resolveDay(CANON, 29).date, 29);
  assert.deepEqual(Cal.resolveDay(CANON, 30), { year: 867, month: 1, date: 1, monthName: "Misuthar", monthKey: "m0867-02" });
  assert.equal(Cal.formatDate(Cal.resolveDay(CANON, 40)), "11 Misuthar 867", "canon: day 40 = 11 Misuthar");
  assert.equal(Cal.formatDate(Cal.resolveDay(LONG, 40)), "40 Horisal 867", "a variant: 40 Horisal stays 40 Horisal");
  assert.equal(Cal.formatDate(Cal.resolveDay(CANON, 329)), "1 Horisal 868", "next year");
  assert.equal(Cal.formatDate(Cal.resolveDay(CANON, 0)), "32 Duscar 866", "the day before the epoch");
  for (let d = -400; d <= 800; d += 7) assert.equal(Cal.dayOf(CANON, Cal.resolveDay(CANON, d)), d, `round trip ${d}`);
  assert.equal(Cal.dayOf(CANON, { year: 867, month: 0, date: 32 }), null, "no 32 Horisal in canon");
  assert.equal(Cal.dayOf(LONG, { year: 867, month: 0, date: 32 }), 32);
  const g = Cal.monthGrid(CANON, 867, 1);
  assert.equal(g.name, "Misuthar"); assert.equal(g.days.length, 30); assert.equal(g.days[0].day, 30); assert.equal(g.days[10].key, "d0040");
  assert.equal(g.prev.key, "m0867-01"); assert.equal(g.next.key, "m0867-03"); assert.equal(g.prevYear, null, "a year before day 1: nothing to go to"); assert.equal(g.nextYear.key, "m0868-02");
  assert.equal(Cal.monthGrid(CANON, 868, 0).prev.key, "m0867-11", "January's previous month is last year's last");
  assert.equal(Cal.monthGrid(CANON, 867, 10).next.key, "m0868-01");
  // The calendar's reach is days 1–9999, the ones with a key: no month before or after them.
  assert.equal(Cal.monthGrid(CANON, 867, 0).prev, null, "nothing before day 1");
  const end = Cal.resolveDay(CANON, 9999), lastGrid = Cal.monthGrid(CANON, end.year, end.month);
  assert.equal(lastGrid.next, null); assert.equal(lastGrid.nextYear, null); assert.ok(lastGrid.prev);
  assert.ok(lastGrid.days.some(d => d.key === "d9999") && lastGrid.days.every(d => (d.day <= 9999) === (d.key != null)));
  assert.equal(Cal.monthGrid(CANON, 867, 11), null);
});

test("3 · keys are ASCII, sortable, language-free; garbage keys parse to null", () => {
  assert.equal(Cal.dateKey(40), "d0040"); assert.equal(Cal.dateKey(1), "d0001");
  [0, -3, 1.5, "40", null, 10000].forEach(x => assert.equal(Cal.dateKey(x), null, String(x)));
  assert.ok([Cal.dateKey(9), Cal.dateKey(40), Cal.dateKey(100)].every((k, i, a) => !i || a[i - 1] < k), "sorts as text");
  assert.equal(Cal.monthKey(867, 1), "m0867-02");
  assert.deepEqual(Cal.parseDateKey("d0040"), { type: "day", day: 40 });
  assert.deepEqual(Cal.parseDateKey("m0867-02", CANON), { type: "month", year: 867, month: 1 });
  ["d0000", "d40", "dxxxx", "m0866-11", "m0866-01", "m0999-01", "m0867-12", "m0867-00", "m867-01", "", null, "D0040", "d0040x"].forEach(k => assert.equal(Cal.parseDateKey(k, CANON), null, String(k)));
  assert.deepEqual(Cal.parseIgDay("40 Horisal 867 — morning, the forge"), { date: 40, monthName: "Horisal", year: 867, text: "40 Horisal 867" });
  assert.equal(Cal.parseIgDay("Aboard the skyship from Damali"), null);
});

test("4 · the real campaign: every dated event in exactly one day, counts per day, gaps, several sessions in one day", () => {
  const m = realBuild(), idx = m.calendar.index;
  const dated = m.events.filter(e => e.campaignDay != null);
  const cells = [...idx.values()].flatMap(v => v.eventIds);
  assert.equal(cells.length, dated.length, "each dated event once");
  assert.equal(new Set(cells).size, cells.length);
  dated.forEach(e => assert.ok(idx.get(e.campaignDay).eventIds.includes(e.id), `${e.id} on its day`));
  // Counts per day straight from the data (they grow with every session): no other source.
  const counts = {}; dated.forEach(e => { counts[e.campaignDay] = (counts[e.campaignDay] || 0) + 1; });
  [...idx.values()].filter(v => v.eventIds.length).forEach(v => assert.equal(v.eventIds.length, counts[v.day], `day ${v.day}`));
  // The selected day lists exactly its events, in the Chronicle's order, grouped into its sessions.
  const d40 = idx.get(40);
  assert.deepEqual(d40.eventIds, m.events.filter(e => e.campaignDay === 40).map(e => e.id));
  assert.deepEqual([...new Set(d40.eventIds.map(id => m.eventById.get(id).session))], d40.sessionNos.filter(n => m.sessionByNo.get(n).eventIds.some(id => m.eventById.get(id).campaignDay === 40)));
  assert.ok(d40.sessionNos.length >= 5, "day 40 is told across several sessions");
  [30, 31, 36, 37].forEach(d => assert.equal(idx.has(d), false, `no record on day ${d}`));
  assert.deepEqual(idx.get(26).eventIds, m.events.filter(e => e.campaignDay === 26).map(e => e.id));
  // How each day stands, and the agenda's rows: newest first, with what the session numbers around a gap already tell.
  assert.deepEqual([25, 26, 27, 34, 36, 40, 41].map(d => Cal.dayKind(m, d)), ["before", "recorded", "blank", "recorded", "blank", "recorded", "future"]);
  const rows = Cal.agendaRows(m, 40), gaps = rows.filter(r => r.day == null);
  assert.deepEqual(rows.map(r => r.day || r.from), [...rows.map(r => r.day || r.from)].sort((a, b) => b - a), "newest first");
  assert.deepEqual(rows.filter(r => r.day != null).map(r => r.day).reverse(), [...idx.keys()], "every indexed day once");
  assert.deepEqual(gaps, [{ from: 36, to: 37, missing: [9, 9], between: null }, { from: 30, to: 31, missing: [3, 7], between: null }, { from: 27, to: 28, missing: null, between: [1, 2] }]);
  assert.deepEqual(Cal.agendaRows(m, 36), rows, "a day inside a gap is held by it");
  assert.deepEqual(Cal.agendaRows(m, 45)[0], { day: 45 }); assert.deepEqual(Cal.agendaRows(m, 3).slice(-1), [{ day: 3 }]);
  assert.deepEqual(Cal.agendaRows(m, null), rows);
  // Real (played) dates never enter the index.
  const playedDays = new Set(m.sessions.map(s => s.playedOn).filter(Boolean));
  assert.ok([...idx.keys()].every(k => typeof k === "number" && !playedDays.has(String(k))));
});

test("5 · session spans and the current date come from the logs; day 40 is now", () => {
  const m = realBuild();
  assert.deepEqual(Cal.sessionSpan(m, 8), { from: 32, to: 35, precision: "exact", source: "ig" });
  assert.deepEqual(Cal.sessionSpan(m, 11), { from: 38, to: 39, precision: "exact", source: "ig" });
  assert.deepEqual(Cal.sessionSpan(m, 99), { from: null, to: null, precision: "unknown", source: null });
  const last = m.sessions.filter(s => !s.isStub).slice(-1)[0];
  assert.deepEqual(Cal.currentDate(m), { day: 40, precision: "exact", source: { session: last.no } });
  assert.equal(m.calendar.first, 26); assert.equal(m.calendar.last, 40);
  assert.ok(m.calendar.index.get(34).sessionNos.includes(8), "session 8 spans day 34");
});

test("6 · event.when: exact, inferred, multi-day, recorded precision, unknown; spanOf over a set", () => {
  const m = fixture([
    ev("a", ["ayante"], { campaignDay: 3, igDate: "3 Horisal 867" }),
    ev("b", ["ayante"], { campaignDay: undefined }),                      // inferred from its neighbour in session 1
    ev("c", ["ayante"], { campaignDay: 4, campaignDayEnd: 6 }),           // a journey over three days (D4)
    ev("d", ["ayante"], { campaignDay: 5, datePrecision: "approximate" }),
    ev("e", ["ayante"], { session: 2, campaignDay: undefined }),          // no day anywhere in its session
    ev("f", ["ayante"], { campaignDay: 9, campaignDayEnd: 7 }),  // a bad end is ignored (validator: badDayEnd)
  ]);
  const w = id => m.eventById.get(id).when;
  assert.deepEqual(w("a"), { from: 3, to: 3, precision: "exact", source: "campaignDay", label: "3 Horisal 867", key: "d0003" });
  assert.equal(w("b").source, "inferred"); assert.equal(w("b").precision, "approximate");
  assert.deepEqual([w("c").from, w("c").to], [4, 6]);
  assert.equal(w("d").precision, "approximate");
  assert.deepEqual(w("e"), { from: null, to: null, precision: "unknown", source: null, label: "", key: null });
  assert.deepEqual([w("f").from, w("f").to], [9, 9]);
  const idx = m.calendar.index;
  assert.deepEqual(idx.get(4).eventIds, ["c"]); assert.deepEqual(idx.get(5).spanIds, ["c"]); assert.deepEqual(idx.get(6).spanIds, ["c"]);
  assert.deepEqual(Cal.spanOf(m, ["a", "c"]), { from: 3, to: 6, precision: "exact" });
  assert.deepEqual(Cal.spanOf(m, ["a", "d"]), { from: 3, to: 5, precision: "approximate" });
  assert.deepEqual(Cal.spanOf(m, ["a", "e"]), { from: 3, to: 3, precision: "approximate" }, "an undated event widens what we do not know");
  assert.deepEqual(Cal.spanOf(m, ["e", "nope"]), { from: null, to: null, precision: "unknown" });
  assert.deepEqual(Cal.spanOf(m, []), { from: null, to: null, precision: "unknown" });
  // dayIndex over a filtered list: only those events, spans and sessions stay.
  const only = Cal.dayIndex(m, [m.eventById.get("a")]);
  assert.deepEqual(only.get(3).eventIds, ["a"]); assert.deepEqual(only.get(4).eventIds, []); assert.deepEqual(only.get(4).sessionNos, [1]);
});

test("7 · session spans: unreadable and reversed logs fall back to the events; the definition reads what no event recorded", () => {
  const m = fixture([ev("a", ["ayante"], { campaignDay: 3 }), ev("b", ["ayante"], { campaignDay: 4 }), ev("c", ["ayante"], { session: 2, campaignDay: 10 })], {
    1: { title: "One", ig: { start: "somewhere at dusk", end: "5 Horisal 867" } },
    2: { title: "Two", ig: { start: "12 Horisal 867", end: "10 Horisal 867" } },
    3: { title: "Three", ig: { start: "1 Misuthar 867", end: "2 Misuthar 867" } },
  });
  assert.deepEqual(Cal.sessionSpan(m, 1), { from: 3, to: 5, precision: "exact", source: "events" });
  assert.deepEqual(Cal.sessionSpan(m, 2), { from: 10, to: 10, precision: "exact", source: "events" });
  assert.deepEqual(Cal.sessionSpan(m, 3), { from: 30, to: 31, precision: "exact", source: "ig" }, "no event: read through the definition");
  assert.deepEqual(Cal.currentDate(m), { day: 31, precision: "exact", source: { session: 3 } });
  const raw = { characters: PCS, routes: {}, quests: [], events: [ev("a", ["ayante"], { campaignDay: 3 }), ev("c", ["ayante"], { session: 2, campaignDay: 10 })],
    sessions: { 1: { title: "One", ig: { start: "somewhere", end: "5 Horisal 867" } }, 2: { title: "Two", ig: { start: "12 Horisal 867", end: "10 Horisal 867" } } } };
  const codes = Model.validateData(raw).issues.map(i => i.code).filter(Boolean);
  assert.ok(codes.includes("calendar.sessionIgUnparsed")); assert.ok(codes.includes("calendar.sessionIgReversed"));
  const ok = Model.validateData({ ...raw, sessions: { 1: { title: "One", ig: { start: "3 Horisal 867", end: "3 Horisal 867" } }, 2: { title: "Two", ig: { start: "10 Horisal 867", end: "12 Horisal 867" } } } });
  assert.deepEqual(ok.issues.filter(i => i.code), [], "clean logs: no calendar issue");
  // A date no event records is counted as the DM's pairs of that month count, past canon Horisal's 29 days: the next
  // session's "41 Horisal 867" moves the current date even before any event is written on it.
  const next = (ig, igDate) => fixture([ev("a", ["ayante"], { campaignDay: 40, igDate: "40 Horisal 867" }), ev("b", ["ayante"], { campaignDay: 39, igDate: igDate || "39 Horisal 867" })],
    { 1: { title: "One", ig: { start: "39 Horisal 867", end: "40 Horisal 867" } }, 2: { title: "Two", ig } });
  const on = (ig, igDate) => { const m2 = next(ig, igDate); return [Cal.currentDate(m2).day, m2.calendar.sessionSpans.get(2).unparsed]; };
  assert.deepEqual(on({ start: "40 Horisal 867 — night", end: "41 Horisal 867 — dawn" }), [41, []]);
  assert.deepEqual(on({ start: "40 Horisal 867", end: "12 Misuthar 867" }), [41, []], "a month without pairs: through the definition");
  assert.deepEqual(on({ start: "40 Horisal 867", end: "3 Horisal 868" }), [331, []], "the same month of another year is not that count");
  // Pairs that disagree on how the month is counted: its other dates stay unread (reported), never guessed.
  assert.deepEqual(on({ start: "40 Horisal 867", end: "41 Horisal 867" }, "30 Horisal 867"), [40, ["end"]]);
  const mixed = { characters: PCS, routes: {}, quests: [], events: [ev("a", ["ayante"], { campaignDay: 40, igDate: "40 Horisal 867" }), ev("b", ["ayante"], { campaignDay: 39, igDate: "30 Horisal 867" })],
    sessions: { 1: { title: "One" }, 2: { title: "Two", ig: { start: "40 Horisal 867", end: "41 Horisal 867" } } } };
  assert.ok(Model.validateData(mixed).issues.some(i => i.code === "calendar.sessionIgUnparsed" && /Session 2: ig\.end/.test(i.msg)));
  // Nothing dated at all: no current date, no bounds.
  const none = fixture([ev("x", ["ayante"], { campaignDay: undefined })], { 1: { title: "One" } });
  assert.deepEqual(Cal.currentDate(none), { day: null, precision: "unknown", source: { session: null } });
  assert.equal(none.calendar.first, null);
  assert.deepEqual(Cal.agendaRows(none, null), []); assert.equal(Cal.dayKind(none, 4), "blank");
});

test("8 · validation of the calendar's own rules (each code positive and negative)", () => {
  const codes = raw => Model.validateData({ characters: PCS, routes: {}, quests: [], sessions: { 1: { title: "One" } }, ...raw }).issues.map(i => i.code).filter(Boolean);
  // igDateMismatch: a recorded date that fits its campaign day neither as the calendar's date nor in the logs' running
  // count from 1 Horisal 867 (how the DM's logs write it: "32…40 Horisal 867" raise nothing).
  const dated = (...pairs) => codes({ events: pairs.map(([campaignDay, igDate], i) => ev(`e${i}`, ["ayante"], { campaignDay, igDate })) });
  assert.deepEqual(dated([32, "32 Horisal 867"], [29, "29 Horisal 867"], [40, "11 Misuthar 867"], [41, "41 Horisal 867, at dawn"], [330, "2 Horisal 868"]), []);
  [[40, "39 Horisal 867"], [40, "40 Misuthar 867"], [40, "12 Misuthar 867"], [40, "40 Horisal 868"], [40, "11 Midsummer 867"]].forEach(x => assert.deepEqual(dated(x), ["calendar.igDateMismatch"], x.join(" ← ")));
  assert.deepEqual(dated([40, "40 Horisal 867"], [40, "39 Horisal 867"], [40, "39 Horisal 867"]), ["calendar.igDateMismatch"], "not only the day's first record; each slip once");
  assert.deepEqual(dated([40, "a cold night"], [40, undefined]), [], "a text without a date says nothing about the day");
  withDef(OPEN, () => assert.deepEqual(dated([40, "39 Horisal 867"]), [], "an unconfirmed definition calls no record wrong"));
  assert.deepEqual(Cal.dateMismatches(realBuild("en"), CANON), [], "the real campaign: every record fits");
  // eventOutsideSession
  const span = { 1: { title: "One", ig: { start: "3 Horisal 867", end: "4 Horisal 867" } } };
  assert.ok(codes({ sessions: span, events: [ev("a", ["ayante"], { campaignDay: 3 }), ev("b", ["ayante"], { campaignDay: 9 })] }).includes("calendar.eventOutsideSession"));
  assert.deepEqual(codes({ sessions: span, events: [ev("a", ["ayante"], { campaignDay: 3 }), ev("b", ["ayante"], { campaignDay: 4 })] }), []);
  // badDayEnd / badPrecision
  assert.ok(codes({ events: [ev("a", ["ayante"], { campaignDay: 5, campaignDayEnd: 4 })] }).includes("calendar.event.badDayEnd"));
  assert.ok(codes({ events: [ev("a", ["ayante"], { campaignDay: 5, campaignDayEnd: "6" })] }).includes("calendar.event.badDayEnd"));
  assert.deepEqual(codes({ events: [ev("a", ["ayante"], { campaignDay: 5, campaignDayEnd: 6 })] }), []);
  assert.ok(codes({ events: [ev("a", ["ayante"], { campaignDay: 5, datePrecision: "roughly" })] }).includes("calendar.event.badPrecision"));
  assert.ok(codes({ events: [ev("a", ["ayante"], { campaignDay: 5, datePrecision: "unknown" })] }).includes("calendar.event.badPrecision"));
  assert.deepEqual(codes({ events: [ev("a", ["ayante"], { campaignDay: 5, datePrecision: "approximate" }), ev("b", ["ayante"], { campaignDay: undefined, datePrecision: "unknown" })] }), []);
});

test("8b · a day out of the calendar's reach is an error, never a page that walks millions of them (ARQ-10)", () => {
  const huge = 20000000, camp = (events, commitments) => ({ characters: PCS, routes: {}, quests: [], sessions: { 1: { title: "One" } }, events, commitments });
  const errors = raw => Model.validateData(raw).issues.filter(i => i.level === "error").map(i => i.code);
  const t0 = process.hrtime.bigint();
  assert.deepEqual(errors(camp([ev("a", ["ayante"], { campaignDay: 5, campaignDayEnd: huge })])), ["calendar.event.badDayEnd"]);
  assert.deepEqual(errors(camp([ev("a", ["ayante"], { campaignDay: 5 }), ev("b", ["ayante"], { campaignDay: huge })])), ["calendar.event.badDay"], "in the day itself too: a session's span counts from it");
  [0, -3, 40.5].forEach(d => assert.deepEqual(errors(camp([ev("a", ["ayante"], { campaignDay: d })])), ["calendar.event.badDay"], String(d)));
  assert.deepEqual(errors(camp([ev("a", ["ayante"], { campaignDay: 9999, campaignDayEnd: 9999 })])), [], "the last day it has");
  const owed = deadline => camp([ev("a", ["ayante"], { campaignDay: 5 })], [{ id: "c", title: "C", status: "pending", setBy: { day: 5 }, deadline: { precision: "exact", ...deadline } }]);
  [{ day: huge }, { after: { amount: huge, unit: "day" } }, { after: { amount: huge, unit: "hour" } }].forEach(d => assert.deepEqual(errors(owed(d)), ["calendar.commitment.badDeadline"], JSON.stringify(d)));
  assert.deepEqual(errors(owed({ after: { amount: 10, unit: "day" } })), []);
  // What the page does with them: a day it cannot show is no day; the rest of the campaign stands.
  const m = Model.build(camp([ev("a", ["ayante"], { campaignDay: 5, campaignDayEnd: huge }), ev("b", ["ayante"], { campaignDay: huge })], [{ id: "c", title: "C", status: "pending", setBy: { day: 5 }, deadline: { precision: "exact", day: huge } }]));
  assert.deepEqual([m.eventById.get("a").when.to, m.eventById.get("b").when.from, m.calendar.current.day, [...m.calendar.index.keys()]], [5, null, 5, [5]]);
  assert.equal(Cal.commitmentState(m, m.commitmentById.get("c")).dueText, "");
  assert.ok(Number(process.hrtime.bigint() - t0) / 1e6 < 1500, "at once");
});

test("8c · a day's events by session, the latest first, and by scene: the place and which of the party was there", () => {
  const at = (id, session, locationId, pcs) => ev(id, pcs, { session, campaignDay: 5, locationId });
  const m = fixture([at("a", 1, "inn", ["ayante", "sorfon"]), at("b", 1, "inn", ["ereldra"]), at("c", 1, "road", []), at("d", 1, "inn", ["ayante"]), at("e", 2, undefined, ["mortis"]), at("f", 2, "inn", ["mortis"])],
    null, { locations: [{ id: "inn", name: "Inn" }, { id: "road", name: "Road" }] });
  const party = ids => m.pcs.map(p => p.id).filter(id => ids.includes(id));
  assert.deepEqual(Cal.dayScenes(m, m.calendar.index.get(5).eventIds), [
    { no: 2, eventIds: ["e", "f"], scenes: [{ placeId: null, personIds: ["mortis"], eventIds: ["e"] }, { placeId: "inn", personIds: ["mortis"], eventIds: ["f"] }] },
    { no: 1, eventIds: ["a", "b", "c", "d"], scenes: [{ placeId: "inn", personIds: party(["ayante", "sorfon", "ereldra"]), eventIds: ["a", "b"] }, { placeId: "road", personIds: [], eventIds: ["c"] }, { placeId: "inn", personIds: ["ayante"], eventIds: ["d"] }] }],
    "coming back to a place is another scene");
  assert.deepEqual(Cal.dayScenes(m, []), []);
  const real = realBuild(), day = real.calendar.index.get(40).eventIds, gs = Cal.dayScenes(real, day);
  assert.deepEqual(gs.map(g => g.no), [17, 16, 15, 14, 13, 12]);
  assert.deepEqual(gs.slice().reverse().flatMap(g => g.scenes.flatMap(s => s.eventIds)), day, "every event once, in the order recorded");
});

test("9 · dates: one place chooses them — the logs' wording until the definition is confirmed, then the computed date", () => {
  const info = (def, day) => withDef(def, () => Cal.dateInfo(realBuild("en"), day));
  assert.deepEqual(info(OPEN, 40), { day: 40, date: "40 Horisal 867", recorded: "", provisional: "11 Misuthar 867" }, "unconfirmed: the canon reading apart, never as the date");
  assert.deepEqual(info(OPEN, 41), { day: 41, date: "", recorded: "", provisional: "12 Misuthar 867" }, "no record: no date is made up");
  assert.deepEqual(info(OPEN, 29), { day: 29, date: "29 Horisal 867", recorded: "", provisional: "" }, "both agree: nothing to add");
  assert.deepEqual(info(SURE, 40), { day: 40, date: "11 Misuthar 867", recorded: "40 Horisal 867", provisional: "" }, "confirmed: the real date, and what the logs wrote");
  assert.deepEqual(info(SURE, 41), { day: 41, date: "12 Misuthar 867", recorded: "", provisional: "" }, "the next day follows on, recorded or not");
  assert.deepEqual(info(SURE, 29), { day: 29, date: "29 Horisal 867", recorded: "", provisional: "" });
  assert.deepEqual(info({ ...LONG, confirmed: true }, 40), { day: 40, date: "40 Horisal 867", recorded: "", provisional: "" }, "a table's own long Horisal: the logs' date is the date");
  assert.deepEqual(Cal.dateInfo(realBuild("en"), null), { day: null, date: "", recorded: "", provisional: "" });
  withDef(SURE, () => { const m = realBuild("es-AR"); assert.equal(Cal.labelFor(m, 40), "Día 40 · 11 Misuthar 867"); assert.equal(Cal.labelFor(m, 41, "date"), "12 Misuthar 867"); });
  // A label that only adds words around the same date is the same date.
  withDef(SURE, () => assert.equal(Cal.dateInfo(fixture([ev("a", ["ayante"], { campaignDay: 3, igDate: "3 Horisal 867, at dawn" })]), 3).recorded, ""));
  // As shipped: the DM's answer to D1 — the real Exandrian dates, day N = the Nth from 1 Horisal 867.
  assert.equal(CANON.confirmed, true);
  const en = realBuild("en"), es = realBuild("es-AR");
  assert.equal(Cal.labelFor(en, 40), "Day 40 · 11 Misuthar 867");
  assert.equal(Cal.labelFor(es, 40), "Día 40 · 11 Misuthar 867", "month names are proper names, the same in both languages");
  assert.equal(Cal.labelFor(en, 30), "Day 30 · 1 Misuthar 867", "a day without a record has its date too");
  assert.equal(Cal.labelFor(en, null), "");
  // Every recorded day: its date is the calendar's, the logs' wording is kept beside it exactly where it differs.
  Object.keys(en.dayLabels).map(Number).forEach(d => {
    const x = Cal.dateInfo(en, d);
    assert.equal(x.date, Cal.formatDate(Cal.resolveDay(CANON, d)), `day ${d}`); assert.equal(x.recorded, d > 29 ? en.dayLabels[d] : "", `day ${d}`);
  });
  assert.equal(en.eventById.get("s15_10").when.label, "40 Horisal 867", "the record itself is never rewritten");
  // Why the two differ is known only when the logs counted past the month's end; any other difference stays unexplained.
  assert.deepEqual([Cal.recordedWhy(en, 40), Cal.recordedWhy(en, 29), Cal.recordedWhy(en, 41)], [{ month: "Horisal", days: 29 }, null, null]);
  assert.equal(Cal.recordedWhy(fixture([ev("a", ["ayante"], { campaignDay: 5, igDate: "4 Horisal 867" })]), 5), null, "a slip is not explained away");
  withDef(OPEN, () => {
    const m = realBuild("en");
    assert.equal(Cal.labelFor(m, 40), "Day 40 · 40 Horisal 867"); assert.equal(Cal.labelFor(m, 30), "Day 30", "unconfirmed: no date is made up");
  });
});

test("10 · no device clock and no DOM in the calendar's modules", () => {
  ["js/chronicle-calendar.js", "js/chronicle-calendar-view.js"].forEach(f => {
    const src = readText(f).replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(src, /\bDate\.now\b|\bnew Date\b|\bDate\(/, f);
    assert.doesNotMatch(src, /innerHTML|document\.|window\.|localStorage|sessionStorage|fetch\(/, f);
  });
});

// ── Commitments (fixtures only: data/commitments.json waits for content decision D2) ──
const C_EVENTS = [
  ev("set1", ["mortis"], { session: 8, campaignDay: 32, igDate: "32 Horisal 867", title: "A soul in limbo" }),
  ev("done1", ["mortis"], { session: 13, campaignDay: 40, igDate: "40 Horisal 867", title: "Cassandra returns" }),
  ev("set2", ["ereldra"], { session: 15, campaignDay: 40, igDate: "40 Horisal 867", title: "The dragon's terms" }),
];
const C_SESSIONS = { 8: { title: "Eight", ig: { start: "32 Horisal 867 — dawn", end: "32 Horisal 867 — dusk" } },
  13: { title: "Thirteen", ig: { start: "40 Horisal 867", end: "40 Horisal 867" } }, 15: { title: "Fifteen", ig: { start: "40 Horisal 867", end: "40 Horisal 867" } } };
const COMMITMENTS = [
  { id: "limbo", title: "Raise Cassandra before her soul moves on", summary: "Her soul waits in limbo.", status: "fulfilled",
    setBy: { eventId: "set1" }, deadline: { after: { amount: 10, unit: "day" }, precision: "approximate", text: "roughly ten days" },
    resolution: { eventId: "done1", note: "Raised at the chapel." }, characterIds: ["mortis"], npcIds: ["percy"], questIds: ["q1"] },
  { id: "terms", title: "Answer the dragon within a day", status: "pending", setBy: { eventId: "set2" }, deadline: { after: { amount: 24, unit: "hour" }, precision: "exact" },
    characterIds: ["ereldra"], eventIds: ["set2"] },
  { id: "late", title: "Deliver the incense", status: "pending", deadline: { day: 35, precision: "exact" }, characterIds: ["ayante"] },
  { id: "someday", title: "Repay the debt", status: "pending", deadline: { precision: "unknown" }, characterIds: ["ayante"], questIds: ["q1"] },
  { id: "dropped", title: "Escort the caravan", status: "cancelled", deadline: { day: 38, precision: "exact" } },
  { id: "soon", title: "Hold the bind", status: "pending", setBy: { day: 40 }, deadline: { after: { amount: 2, unit: "hour" }, precision: "exact" } },
];
const C_ES = { commitments: { limbo: { title: "Revivir a Cassandra antes de que su alma parta", deadline: { text: "unos diez días" } } } };
const cRaw = more => ({ characters: PCS, npcs: [{ id: "percy", name: "Percy" }], locations: [], routes: {}, sessions: C_SESSIONS,
  quests: [{ id: "q1", title: "Quest one", status: "active", sessions: [8, 13, 15] }], events: C_EVENTS, commitments: COMMITMENTS, ...(more || {}) });
const cModel = (locale = "en", more) => Model.build(cRaw(more), { locale, t: I18N.createTranslator(locale), translations: { "es-AR": C_ES },
  searchTs: I18N.LOCALES.map(l => I18N.createTranslator(l.code)) });

test("11 · commitments: normalised, linked both ways, translated with English fallback", () => {
  const en = cModel("en"), es = cModel("es-AR");
  assert.deepEqual(en.commitments.map(c => c.id), COMMITMENTS.map(c => c.id));
  const c = en.commitmentById.get("limbo");
  assert.deepEqual(c.linkedEventIds, ["set1", "done1"]); assert.deepEqual(c.sessionNos, [8, 13]);
  assert.deepEqual(en.eventById.get("set1").commitmentIds, ["limbo"]);
  assert.deepEqual(en.eventById.get("set2").commitmentIds, ["terms"]);
  assert.deepEqual(en.personById.get("percy").commitmentIds, ["limbo"]);
  assert.deepEqual(en.personById.get("ayante").commitmentIds, ["late", "someday"]);
  assert.deepEqual(en.questById.get("q1").commitmentIds, ["limbo", "someday"]);
  assert.equal(Model.resolveRef(en, "commitment", "terms").title, "Answer the dragon within a day");
  assert.equal(Model.resolveRef(en, "commitment", "nope"), null);
  const t = es.commitmentById.get("limbo");
  assert.equal(t.title, "Revivir a Cassandra antes de que su alma parta"); assert.equal(t.titleEn, c.title);
  assert.equal(t.deadline.text, "unos diez días");
  assert.equal(t.summary, "Her soul waits in limbo.", "no Spanish summary: the English one");
  assert.equal(t.resolution.note, "Raised at the chapel.");
  // Who must keep it and who imposes it, beside who else is involved: one union for the pages, the search and the links.
  const mine = { id: "m", title: "Bring the stone", status: "pending", responsibleIds: ["ereldra"], setBy: { eventId: "set2", personId: "percy" }, deadline: { precision: "unknown" }, characterIds: ["ereldra", "mortis"] };
  const w = cModel("en", { commitments: [mine] }), k = w.commitmentById.get("m");
  assert.deepEqual([k.responsibleIds, k.setBy.personId, k.personIds], [["ereldra"], "percy", ["ereldra", "percy", "mortis"]]);
  ["ereldra", "percy", "mortis"].forEach(id => assert.deepEqual(w.personById.get(id).commitmentIds, ["m"], `${id}: once`));
  assert.deepEqual(Model.searchAll(w, "percy").groups.find(g => g.kind === "commitment").items.map(x => x.id), ["m"], "found by who imposes it");
  assert.deepEqual([c.responsibleIds, c.setBy.personId, c.personIds], [[], null, ["mortis", "percy"]], "a record without them: as before");
  const ghosts = cModel("en", { commitments: [{ ...mine, responsibleIds: ["ghost"], setBy: { personId: "ghost" } }] }).commitmentById.get("m");
  assert.deepEqual([ghosts.responsibleIds, ghosts.setBy.personId], [[], null]);
  // Unknown links never reach the model (the validator reports them).
  const bad = cModel("en", { commitments: [{ id: "x", title: "X", status: "pending", deadline: { precision: "unknown" }, characterIds: ["ghost"], eventIds: ["nope"] }] });
  assert.deepEqual(bad.commitmentById.get("x").characterIds, []); assert.deepEqual(bad.commitmentById.get("x").linkedEventIds, []);
});

test("11b · groupCommitments: one person's demands together, else one quest's; each keeps its own; only what they share is said of all", () => {
  const real = realBuild("es-AR"), [g, ...rest] = Cal.groupCommitments(real, Cal.openCommitments(real));
  assert.equal(rest.length, 0);
  assert.deepEqual([g.by, g.responsibleIds, g.title], [{ kind: "character", id: "ashardalon" }, ["ereldra"], "Lo que exige Ashardalon"]);
  assert.deepEqual(g.items, Cal.openCommitments(real), "all four, in the list's order, the records themselves");
  assert.deepEqual([g.display, g.dueText, g.leftText], ["pending", Cal.commitmentState(real, g.items[0]).dueText, Cal.commitmentState(real, g.items[0]).leftText]);

  const day = d => ({ deadline: { day: d, precision: "exact" } });
  const m = cModel("en", { commitments: [
    { id: "a", title: "A", status: "pending", responsibleIds: ["ereldra"], setBy: { personId: "percy", day: 30 }, ...day(35) },
    { id: "b", title: "B", status: "pending", responsibleIds: ["ereldra"], setBy: { personId: "percy", day: 30 }, ...day(44) },
    { id: "c", title: "C", status: "pending", responsibleIds: ["ayante"], setBy: { personId: "percy", day: 30 }, ...day(44) },
    { id: "d", title: "D", status: "pending", questIds: ["q1"], ...day(45) }, { id: "e", title: "E", status: "pending", questIds: ["q1"], ...day(45) },
    { id: "f", title: "F", status: "pending", ...day(46) }] });
  const gs = Cal.groupCommitments(m, Cal.openCommitments(m));
  assert.deepEqual(gs.map(x => x.items.map(c => c.id)), [["a", "b"], ["c"], ["d", "e"], ["f"]], "the same person asking someone else is another group");
  assert.deepEqual([gs[0].display, gs[0].dueText, gs[0].leftText], ["overdue", "", ""], "the most pressing state; deadlines that differ are not said of the group");
  assert.deepEqual([gs[1].by, gs[1].title, gs[2].by, gs[2].dueText], [null, "C", { kind: "quest", id: "q1" }, "Deadline: Day 45"]);
  assert.deepEqual(Cal.groupCommitments(m, []), []);
});

test("12 · commitmentState: narrative time only — overdue computed, approximate and hour windows, unknown, settled", () => {
  const m = cModel("es-AR"), st = id => Cal.commitmentState(m, m.commitmentById.get(id));
  assert.equal(Cal.currentDate(m).day, 40);
  const limbo = st("limbo");
  assert.deepEqual(limbo.due, { day: 42, from: 42, to: 42, precision: "approximate" }, "ten days after day 32");
  assert.equal(limbo.display, "fulfilled"); assert.equal(limbo.tone, "done"); assert.equal(limbo.remaining, null); assert.equal(limbo.label, "Cumplido");
  const terms = st("terms");
  assert.deepEqual(terms.due, { day: 41, from: 41, to: 41, precision: "approximate" }, "24 hours: day granularity, approximate");
  assert.deepEqual(terms.remaining, { days: 1, precision: "approximate" }); assert.equal(terms.dueNow, false); assert.equal(terms.tone, "pending");
  const late = st("late");
  assert.equal(late.status, "pending"); assert.equal(late.display, "overdue"); assert.equal(late.computed, true); assert.equal(late.tone, "failed");
  assert.equal(late.remaining, null); assert.equal(late.label, "Vencido");
  const someday = st("someday");
  assert.deepEqual(someday.due, { day: null, from: null, to: null, precision: "unknown" }); assert.equal(someday.remaining, null); assert.equal(someday.display, "pending");
  assert.equal(st("dropped").tone, "other", "cancelled reuses the other tone");
  const soon = st("soon");
  assert.deepEqual([soon.due.from, soon.due.to], [40, 41], "two hours after day 40: today or tomorrow");
  assert.equal(soon.dueNow, true); assert.deepEqual(soon.remaining, { days: 1, precision: "approximate" });
  // The day index marks deadlines on their (latest possible) day.
  assert.deepEqual(m.calendar.index.get(41).dueIds, ["terms", "soon"]);
  assert.deepEqual(m.calendar.index.get(35).dueIds, ["late"]);
  assert.equal(m.calendar.last, 40, "deadlines beyond the record do not stretch the narrative's bounds");
  // The source never reads the device clock (test 10); the same data gives the same state whatever day it is.
  assert.deepEqual(Cal.openCommitments(m).map(c => c.id), ["late", "terms", "soon", "someday"]);
  // That order is any list's, however it is given: what is owed first, the settled ones after it.
  const given = m.commitments.slice().reverse(), ordered = Cal.orderCommitments(m, given).map(c => c.id);
  assert.deepEqual(ordered.slice(0, 4), ["late", "terms", "soon", "someday"]);
  assert.deepEqual(ordered.slice(4).sort(), m.commitments.filter(c => ["fulfilled", "cancelled"].includes(c.status)).map(c => c.id).sort());
  assert.deepEqual(given.map(c => c.id), m.commitments.map(c => c.id).reverse(), "the list given is left as it was");
  assert.deepEqual(Cal.openCommitments(m, { personId: "ayante" }).map(c => c.id), ["late", "someday"]);
  assert.deepEqual(Cal.openCommitments(m, { questId: "q1" }).map(c => c.id), ["someday"]);
  // A settled commitment marks the day it was settled, never its old deadline (day 42) nor its cancelled one (no day known).
  assert.deepEqual(m.calendar.index.get(40).doneIds, ["limbo"]);
  assert.equal(m.calendar.index.has(42), false); assert.equal(m.calendar.index.has(38), false);
  assert.deepEqual(cModel("en", { commitments: [{ ...COMMITMENTS[4], resolution: { day: 39 } }] }).calendar.index.get(39).doneIds, ["dropped"]);
});

test("12b · the words every feature shows: dueText and leftText, in both languages; hours are never counted down", () => {
  const at = (locale, c, cur) => {
    const m = cModel(locale, { commitments: [{ id: "x", title: "X", status: "pending", ...c }],
      sessions: { ...C_SESSIONS, ...(cur ? { 16: { title: "Later", ig: { start: "40 Horisal 867", end: `${cur} Horisal 867` } } } : {}) } });
    const st = Cal.commitmentState(m, m.commitments[0]); return [st.dueText, st.leftText];
  };
  const both = (c, cur) => [at("es-AR", c, cur), at("en", c, cur)];
  const day = (n, precision = "exact") => ({ deadline: { day: n, precision } });
  const hours = (n, precision = "exact") => ({ setBy: { eventId: "set2" }, deadline: { after: { amount: n, unit: "hour" }, precision } });
  assert.deepEqual(both(day(43)), [["Plazo: Día 43", "Quedan 3 días"], ["Deadline: Day 43", "3 days left"]]);
  assert.deepEqual(both(day(41, "approximate")), [["Plazo: ≈ Día 41", "Queda alrededor de 1 día"], ["Deadline: ≈ Day 41", "about 1 day left"]]);
  assert.deepEqual(both(day(40)), [["Plazo: Día 40", "Vence hoy"], ["Deadline: Day 40", "Due today"]]);
  assert.deepEqual(both(day(40, "approximate")), [["Plazo: ≈ Día 40", "Vence por estos días"], ["Deadline: ≈ Day 40", "Due about now"]]);
  // Twenty-four hours from day 40, whose hour no log gives.
  assert.deepEqual(both(hours(24)), [["Plazo: ≈ Día 41", "Vence al día siguiente; la hora no está registrada"], ["Deadline: ≈ Day 41", "Due the next day; the hour is not recorded"]]);
  assert.deepEqual(both(hours(24, "approximate")), [["Plazo: ≈ Día 41", "Vence alrededor del día siguiente; la hora no está registrada"], ["Deadline: ≈ Day 41", "Due around the next day; the hour is not recorded"]]);
  assert.deepEqual(both(hours(24), 41), [["Plazo: ≈ Día 41", "Vence hoy; la hora no está registrada"], ["Deadline: ≈ Day 41", "Due today; the hour is not recorded"]]);
  assert.deepEqual(both(hours(2)), [["Plazo: ≈ Días 40–41", "Vence hoy o al día siguiente; la hora no está registrada"], ["Deadline: ≈ Days 40–41", "Due today or the next day; the hour is not recorded"]]);
  assert.deepEqual(both(hours(24, "approximate"), 41)[0][1], "Vence por estos días");
  assert.deepEqual(both(hours(72))[0][1], "Quedan alrededor de 3 días");
  assert.deepEqual(both(hours(24), 42), [["Plazo: ≈ Día 41", "Vencido según la fecha de la campaña (registrado como pendiente)"], ["Deadline: ≈ Day 41", "Overdue by the campaign's date (recorded as pending)"]]);
  // Nothing to say: no known deadline; and no time left once it is settled or its status is unknown.
  assert.deepEqual(both({ deadline: { precision: "unknown" } }), [["", ""], ["", ""]]);
  assert.deepEqual(both({ ...day(43), status: "fulfilled", resolution: { eventId: "done1" } }), [["Plazo: Día 43", ""], ["Deadline: Day 43", ""]]);
  assert.deepEqual(both({ ...day(35), status: "unknown" }), [["Plazo: Día 35", ""], ["Deadline: Day 35", ""]]);
  // Without a translator (Node tools): the same English.
  const bare = Model.build(cRaw({ commitments: [{ id: "x", title: "X", status: "pending", ...hours(24) }, { id: "y", title: "Y", status: "pending", ...day(43) }] }));
  assert.deepEqual(bare.commitments.map(c => { const s = Cal.commitmentState(bare, c); return [s.dueText, s.leftText]; }),
    [["Deadline: ≈ Day 41", "Due the next day; the hour is not recorded"], ["Deadline: Day 43", "3 days left"]]);
});

test("12b2 · the same for a list: dueShort and dueHint, in few words and never saying more than the whole phrases", () => {
  const at = (locale, c, cur) => {
    const m = cModel(locale, { commitments: [{ id: "x", title: "X", status: "pending", ...c }],
      sessions: { ...C_SESSIONS, ...(cur ? { 16: { title: "Later", ig: { start: "40 Horisal 867", end: `${cur} Horisal 867` } } } : {}) } });
    const st = Cal.commitmentState(m, m.commitments[0]); return [st.dueShort, st.dueHint];
  };
  const both = (c, cur) => [at("es-AR", c, cur), at("en", c, cur)];
  const day = (n, precision = "exact") => ({ deadline: { day: n, precision } });
  const hours = (n, precision = "exact") => ({ setBy: { eventId: "set2" }, deadline: { after: { amount: n, unit: "hour" }, precision } });
  assert.deepEqual(both(day(43)), [["Día 43", "quedan 3 días"], ["Day 43", "3 days left"]]);
  assert.deepEqual(both(day(41)), [["Día 41", "queda 1 día"], ["Day 41", "1 day left"]]);
  assert.deepEqual(both(day(41, "approximate")), [["≈ Día 41", "queda ≈ 1 día"], ["≈ Day 41", "≈ 1 day left"]]);
  assert.deepEqual(both(day(40)), [["Día 40", "vence hoy"], ["Day 40", "due today"]]);
  assert.deepEqual(both(day(40, "approximate")), [["≈ Día 40", "vence por estos días"], ["≈ Day 40", "due about now"]]);
  // Counted in hours, and no log gives the hour: that is what is said, never a countdown.
  assert.deepEqual(both(hours(24)), [["≈ Día 41", "hora no registrada"], ["≈ Day 41", "hour not recorded"]]);
  assert.deepEqual(both(hours(24, "approximate")), both(hours(24)));
  assert.deepEqual(both(hours(2)), [["≈ Días 40–41", "hora no registrada"], ["≈ Days 40–41", "hour not recorded"]]);
  assert.deepEqual(both(hours(24), 41), [["≈ Día 41", "vence hoy, hora no registrada"], ["≈ Day 41", "due today, hour not recorded"]]);
  assert.deepEqual(both(hours(24, "approximate"), 41)[0][1], "vence por estos días");
  assert.deepEqual(both(hours(72))[0][1], "quedan ≈ 3 días");
  assert.deepEqual(both(hours(24), 42), [["≈ Día 41", "vencido"], ["≈ Day 41", "overdue"]]);
  // Nothing to say: no known deadline; and no time left once it is settled or its status is unknown.
  assert.deepEqual(both({ deadline: { precision: "unknown" } }), [["", ""], ["", ""]]);
  assert.deepEqual(both({ ...day(43), status: "fulfilled", resolution: { eventId: "done1" } }), [["Día 43", ""], ["Day 43", ""]]);
  assert.deepEqual(both({ ...day(35), status: "unknown" }), [["Día 35", ""], ["Day 35", ""]]);
  // Without a translator (Node tools): the same English. A hint where, and only where, the whole phrase says something.
  const bare = Model.build(cRaw({ commitments: [{ id: "x", title: "X", status: "pending", ...hours(24) }, { id: "y", title: "Y", status: "pending", ...day(43) }] }));
  assert.deepEqual(bare.commitments.map(c => { const s = Cal.commitmentState(bare, c); return [s.dueShort, s.dueHint]; }), [["≈ Day 41", "hour not recorded"], ["Day 43", "3 days left"]]);
  const real = realBuild("es-AR"), states = real.commitments.map(c => Cal.commitmentState(real, c));
  states.forEach(s => { assert.equal(!!s.dueHint, !!s.leftText); assert.equal(s.dueText, s.dueShort ? `Plazo: ${s.dueShort}` : ""); });
  // A group says them when all of its commitments share them.
  const g = Cal.groupCommitments(real, Cal.openCommitments(real))[0], first = Cal.commitmentState(real, g.items[0]);
  assert.deepEqual([g.dueShort, g.dueHint], [first.dueShort, first.dueHint]); assert.ok(g.items.length > 1 && g.dueShort);
  const two = cModel("es-AR", { commitments: [{ id: "a", title: "A", status: "pending", setBy: { personId: "npc" }, ...day(41) }, { id: "b", title: "B", status: "pending", setBy: { personId: "npc" }, ...day(43) }] });
  Cal.groupCommitments(two, Cal.openCommitments(two)).filter(x => x.items.length > 1).forEach(x => assert.deepEqual([x.dueShort, x.dueHint], ["", ""]));
});

test("12d · an overdue commitment stays open, whether it was recorded so or computed: the validator's own advice never hides it", () => {
  const list = status => [
    { id: "late", title: "Hand over the vestige", status, responsibleIds: ["ereldra"], questIds: ["q1"], deadline: { day: 35, precision: "exact" } },
    { id: "lateNoDay", title: "An old debt", status, deadline: { precision: "unknown" } },
    { id: "soon", title: "Return by dawn", status: "pending", deadline: { day: 43, precision: "exact" } },
    { id: "kept", title: "Kept", status: "fulfilled", deadline: { precision: "unknown" }, resolution: { eventId: "done1" } }];
  const ids = (status, o) => { const m = cModel("es-AR", { commitments: list(status) }); return Cal.openCommitments(m, o).map(c => c.id); };
  assert.deepEqual(ids("overdue"), ["late", "soon", "lateNoDay"], "soonest deadline first, unknown ones last");
  assert.deepEqual(ids("overdue"), ids("pending"), "recorded or computed: the same list");
  assert.deepEqual([ids("overdue", { personId: "ereldra" }), ids("overdue", { questId: "q1" })], [["late"], ["late"]]);
  const m = cModel("es-AR", { commitments: list("overdue") }), st = Cal.commitmentState(m, m.commitmentById.get("late"));
  assert.deepEqual([st.display, st.computed, st.label], ["overdue", false, "Vencido"]);
});

test("12c · status unknown is neither open nor overdue; who is responsible counts as theirs; settledIn = one session's", () => {
  const list = [
    { id: "lost", title: "Lost track", status: "unknown", deadline: { day: 35, precision: "exact" }, characterIds: ["ereldra"] },
    { id: "mine", title: "Bring the stone", status: "pending", responsibleIds: ["ereldra"], setBy: { eventId: "set2", personId: "percy" }, deadline: { precision: "unknown" } },
    { id: "kept", title: "Kept", status: "fulfilled", deadline: { precision: "unknown" }, resolution: { eventId: "done1" } },
    { id: "off", title: "Called off", status: "cancelled", deadline: { precision: "unknown" }, resolution: { eventId: "set2" } },
    { id: "dayOnly", title: "Some day", status: "fulfilled", deadline: { precision: "unknown" }, resolution: { day: 40 } },
    { id: "odd", title: "Still pending", status: "pending", deadline: { precision: "unknown" }, resolution: { eventId: "done1" } },
  ];
  const m = cModel("es-AR", { commitments: list }), st = Cal.commitmentState(m, m.commitmentById.get("lost"));
  assert.deepEqual([st.display, st.computed, st.tone, st.label, st.remaining], ["unknown", false, "other", "Estado desconocido", null]);
  assert.deepEqual(Cal.openCommitments(m).map(c => c.id), ["mine", "odd"]);
  assert.deepEqual(Cal.openCommitments(m, { personId: "ereldra" }).map(c => c.id), ["mine"]);
  assert.deepEqual(Cal.openCommitments(m, { personId: "percy" }), [], "what someone imposes is not theirs to keep");
  assert.deepEqual([13, "13", 15, 16, null].map(no => Cal.settledIn(m, no).map(c => c.id)), [["kept"], ["kept"], ["off"], [], []]);
  assert.deepEqual(m.calendar.index.get(40).doneIds, ["kept", "off", "dayOnly"]);
});

test("13 · commitments validation: every code, positive and negative", () => {
  const codes = commitments => Model.validateData(cRaw({ commitments })).issues.map(i => i.code).filter(c => c && c.startsWith("calendar."));
  const ok = { id: "ok", title: "Fine", status: "pending", deadline: { day: 41, precision: "exact" } };
  assert.deepEqual(codes([ok, { ...COMMITMENTS[0] }]), [], "valid records: nothing");
  const has = (list, code) => assert.ok(codes(list).includes(code), code);
  const not = (list, code) => assert.ok(!codes(list).includes(code), `not ${code}`);
  assert.deepEqual(Model.validateData(cRaw({ commitments: { a: 1 } })).issues.filter(i => i.code === "calendar.notArray").length, 1);
  not([ok], "calendar.notArray");
  has([{ title: "No id", status: "pending", deadline: { precision: "unknown" } }], "calendar.commitment.noId");
  has(["text"], "calendar.commitment.noId");
  has([ok, { ...ok }], "calendar.commitment.duplicateId"); not([ok], "calendar.commitment.duplicateId");
  has([{ ...ok, title: " " }], "calendar.commitment.noTitle");
  has([{ ...ok, status: "done" }], "calendar.commitment.badStatus");
  ["fulfilled", "cancelled", "overdue", "unknown"].forEach(s => not([{ ...ok, status: s }], "calendar.commitment.badStatus"));
  [{ characterIds: ["ghost"] }, { npcIds: ["ghost"] }, { questIds: ["nope"] }, { eventIds: ["nope"] }, { setBy: { eventId: "nope" } }, { resolution: { eventId: "nope" } },
    { responsibleIds: ["ghost"] }, { setBy: { personId: "ghost" } }]
    .forEach(x => has([{ ...ok, ...x }], "calendar.commitment.unknownRef"));
  not([{ ...ok, responsibleIds: ["percy"], setBy: { personId: "ereldra" }, characterIds: ["mortis"], npcIds: ["percy"], questIds: ["q1"], eventIds: ["set1"] }], "calendar.commitment.unknownRef");
  [{ deadline: null }, { deadline: { day: 41 } }, { deadline: { day: 0, precision: "exact" } }, { deadline: { precision: "exact" } },
    { deadline: { after: { amount: 0, unit: "day" }, precision: "exact" }, setBy: { day: 40 } }, { deadline: { after: { amount: 2, unit: "week" }, precision: "exact" }, setBy: { day: 40 } },
    { deadline: { after: { amount: 2, unit: "day" }, precision: "exact" } }, { deadline: { day: 41, after: { amount: 2, unit: "day" }, precision: "exact" }, setBy: { day: 40 } },
    { setBy: { day: 2.5 } }, { resolution: { day: -1 } }]
    .forEach((x, i) => has([{ ...ok, ...x }], "calendar.commitment.badDeadline", i));
  not([{ ...ok, deadline: { after: { amount: 2, unit: "day" }, precision: "approximate" }, setBy: { eventId: "set1" } }], "calendar.commitment.badDeadline");
  not([{ ...ok, deadline: { precision: "unknown", text: "some day" } }], "calendar.commitment.badDeadline");
  has([{ ...ok, setBy: { day: 40 }, deadline: { day: 38, precision: "exact" } }], "calendar.commitment.deadlineBeforeStart");
  not([{ ...ok, setBy: { day: 38 }, deadline: { day: 40, precision: "exact" } }], "calendar.commitment.deadlineBeforeStart");
  has([{ ...ok, deadline: { day: 35, precision: "exact" } }], "calendar.commitment.overdueNotMarked");
  not([{ ...ok, deadline: { day: 40, precision: "exact" } }], "calendar.commitment.overdueNotMarked");
  not([{ ...ok, status: "unknown", deadline: { day: 35, precision: "exact" } }], "calendar.commitment.overdueNotMarked");
  has([{ ...ok, status: "overdue" }], "calendar.commitment.overdueNotDue");
  has([{ ...ok, status: "overdue", deadline: { precision: "unknown" } }], "calendar.commitment.overdueNotDue");
  not([{ ...ok, status: "overdue", deadline: { day: 35, precision: "exact" } }], "calendar.commitment.overdueNotDue");
  has([{ ...ok, status: "fulfilled" }], "calendar.commitment.resolvedWithoutEvent");
  has([{ ...ok, status: "cancelled" }], "calendar.commitment.resolvedWithoutEvent");
  not([{ ...ok, status: "fulfilled", resolution: { eventId: "done1" } }], "calendar.commitment.resolvedWithoutEvent");
  // Levels: references and shapes are errors, the narrative clock's remarks are warnings.
  const lv = Model.validateData(cRaw({ commitments: [{ ...ok, deadline: { day: 35, precision: "exact" } }, { ...ok, id: "x", status: "done" }] })).issues;
  assert.equal(lv.find(i => i.code === "calendar.commitment.overdueNotMarked").level, "warn");
  assert.equal(lv.find(i => i.code === "calendar.commitment.badStatus").level, "error");
});

test("13b · a commitment's icon: from the closed list, drawn by the shared set; anything else is reported and shown as the hourglass", () => {
  const ok = { id: "ok", title: "Fine", status: "pending", deadline: { precision: "unknown" } };
  const iconOf = icon => Model.build(cRaw({ commitments: [{ ...ok, icon }] })).commitmentById.get("ok").icon;
  const issues = icon => Model.validateData(cRaw({ commitments: [icon === undefined ? ok : { ...ok, icon }] })).issues.filter(i => i.code === "calendar.unknownIcon");
  assert.deepEqual(Cal.COMMITMENT_ICONS, ["heart", "gem", "page", "castle", "forge", "axe"]);
  const Icons = require("../js/chronicle-icons.js");
  Cal.COMMITMENT_ICONS.forEach(k => { assert.equal(iconOf(k), k); assert.deepEqual(issues(k), [], k); assert.ok(Icons.shapeOf(k), `${k} is drawn`); });
  assert.deepEqual([iconOf(undefined), issues(undefined)], [null, []], "optional: without it, nothing to report");
  ["sword", "", 3, "Heart", "toString"].forEach(k => { assert.equal(iconOf(k), null, `${k}: the hourglass`); assert.deepEqual(issues(k).map(i => i.level), ["warn"], `${k}: a warning, never an error`); });
  // The published records only use the list, and the field changes nothing else.
  loadRealData().commitments.filter(c => c.icon !== undefined).forEach(c => assert.ok(Cal.COMMITMENT_ICONS.includes(c.icon), c.id));
  const plain = Model.build(cRaw({ commitments: [ok] })).commitmentById.get("ok"), drawn = Model.build(cRaw({ commitments: [{ ...ok, icon: "axe" }] })).commitmentById.get("ok");
  assert.deepEqual({ ...drawn, icon: null }, plain);
});

test("13c · a commitment's short name: for a tile, in the language on screen; without one, the title; the title is never touched", () => {
  const ok = { id: "ok", title: "Hand over a piece of the white stone", status: "pending", deadline: { precision: "unknown" } }, title = "Entregar un trozo de la piedra";
  const cOf = (short, es, locale = "es-AR") => Model.build(cRaw({ commitments: [short === undefined ? ok : { ...ok, short }] }), { locale, translations: { "es-AR": { commitments: es ? { ok: es } : {} } }, t: I18N.createTranslator(locale) }).commitmentById.get("ok");
  assert.equal(cOf(undefined, { title }).short, title, "optional: without it, the title");
  assert.equal(cOf(" White stone ", { title, short: "Piedra blanca" }).short, "Piedra blanca");
  assert.equal(cOf("White stone", { title, short: "Piedra blanca" }, "en").short, "White stone");
  assert.equal(cOf("White stone", { title }).short, title, "the title translated and the short name not: never a word of English");
  assert.equal(cOf("White stone").short, "White stone", "nothing translated: the English one, like the title");
  assert.equal(cOf("White stone", { title, short: "x".repeat(Cal.SHORT_MAX + 1) }).short, title, "too long for a tile");
  assert.equal(cOf("White stone", { title, short: "Piedra blanca" }).title, title);
  const codes = (short, es) => Model.validateData(cRaw({ commitments: [{ ...ok, ...(short === undefined ? {} : { short }) }] }), { translations: { "es-AR": { commitments: { ok: { title, ...es } } } } }).issues.filter(i => i.code && /[sS]hort|noSource/.test(i.code)).map(i => `${i.level} ${i.code}`);
  assert.deepEqual(codes(undefined), []); assert.deepEqual(codes("á".repeat(Cal.SHORT_MAX), { short: "Piedra" }), []);
  ["", " ", 3, "x".repeat(Cal.SHORT_MAX + 1)].forEach(x => { assert.deepEqual(codes(x), ["error calendar.commitment.badShort"], JSON.stringify(x)); assert.equal(cOf(x, { title }).short, title); });
  assert.deepEqual(codes("White stone", { short: "x".repeat(Cal.SHORT_MAX + 1) }), ["warn calendar.i18n.longShort"]);
  assert.deepEqual(codes(undefined, { short: "Piedra" }), ["warn calendar.i18n.noSource"]);
  // The search finds it by either name; the frozen campaign, written before the field, reads as it always did.
  assert.ok(cOf("White stone", { title, short: "Piedra blanca" }).searchText.includes("piedra blanca"));
  realBuild().commitments.forEach(c => assert.equal(c.short, c.title));
});

test("14 · commitments' translations are checked: unknown ids, texts with no English source", () => {
  const issues = tr => Model.validateData(cRaw(), { translations: { "es-AR": { commitments: tr } } }).issues.filter(i => i.code && i.code.startsWith("calendar.i18n"));
  assert.deepEqual(issues(C_ES.commitments), []);
  const u = issues({ ghost: { title: "Fantasma" } });
  assert.equal(u.length, 1); assert.equal(u[0].code, "calendar.i18n.unknown"); assert.match(u[0].msg, /^i18n\/es-AR: unknown commitment "ghost"$/);
  assert.equal(issues({ terms: { summary: "Sin original" } })[0].code, "calendar.i18n.noSource");
  assert.equal(issues({ terms: { deadline: { text: "un día" } } })[0].code, "calendar.i18n.noSource");
  assert.equal(issues({ terms: { resolution: { note: "nota" } } })[0].code, "calendar.i18n.noSource");
  assert.deepEqual(issues({ limbo: { summary: "Su alma espera.", resolution: { note: "En la capilla." } } }), []);
});

test("15 · the universal search finds commitments in both languages; numbers mean sessions or days", () => {
  const es = cModel("es-AR"), en = cModel("en");
  const ids = (m, q) => (Model.searchAll(m, q).groups.find(g => g.kind === "commitment") || { items: [] }).items.map(x => x.id);
  assert.deepEqual(ids(es, "revivir"), ["limbo"]); assert.deepEqual(ids(en, "revivir"), ["limbo"], "Spanish words in English too");
  assert.deepEqual(ids(es, "Cassandra"), ["limbo"]); assert.deepEqual(ids(en, "diez dias"), ["limbo"], "deadline wording, accents folded");
  assert.deepEqual(ids(en, "percy"), ["limbo"], "linked people (context)");
  assert.equal(Model.searchAll(en, "Cassandra").groups.find(g => g.kind === "commitment").items[0].score, 2, "a word in the title");
  assert.deepEqual(ids(en, "13"), ["limbo"], "session 13: settled there");
  assert.deepEqual(ids(en, "41").sort(), ["soon", "terms"], "no session 41: campaign day 41, when they fall due");
  assert.deepEqual(ids(en, "zzz"), []);
  assert.deepEqual(Model.searchAll(en, "revivir").groups.map(g => g.kind).slice(-1), ["commitment"], "after the base kinds");
});

test("16 · a missing or broken commitments file: no commitments, the chronicle and calendar still work", () => {
  [undefined, null, { a: 1 }, "x"].forEach(v => {
    const m = cModel("en", { commitments: v });
    assert.deepEqual(m.commitments, []); assert.equal(m.commitmentById.size, 0);
    assert.equal(m.events.length, C_EVENTS.length); assert.equal(Cal.currentDate(m).day, 40);
    assert.ok(m.events.every(e => Array.isArray(e.commitmentIds) && !e.commitmentIds.length));
    assert.equal(m.issues.filter(i => i.level === "error").length, 0, "the build itself raises nothing (the validator does)");
  });
  assert.deepEqual(Cal.extension.files, ["commitments"]); assert.equal(Cal.extension.order, 10);
});
