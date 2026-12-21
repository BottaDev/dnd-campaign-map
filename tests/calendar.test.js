// The campaign calendar (js/chronicle-calendar.js): the calendar definition's arithmetic, day keys, event.when,
// session spans, the current narrative date, the day index, spans of event sets and labels — on the real campaign
// and on fixtures — and that the base model is the same with the module loaded.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, PCS, ev, loadRealData, loadContent, readText } = require("./helpers");

const plain = m => Object.fromEntries(Object.entries(m).filter(([, v]) => typeof v !== "function"));
const realBuild = (locale = "es-AR") => Model.build(loadRealData(), { locale, t: I18N.createTranslator(locale),
  translations: { "es-AR": loadContent("es-AR") }, searchTs: I18N.LOCALES.map(l => I18N.createTranslator(l.code)) });
// Before the module loads: the base model to compare with.
const baseline = realBuild();
const Cal = require("../js/chronicle-calendar.js");
const CANON = Cal.CALENDARS.exandria;
// A table's own variant (decision D1, option B): a longer Horisal. Only the definition changes.
const LONG = { ...CANON, id: "long", months: [{ key: "horisal", name: "Horisal", days: 45 }, ...CANON.months.slice(1)] };

// A fixture campaign with sessions whose logs carry in-world dates.
const fixture = (events, sessions, more) => Model.build({
  characters: PCS, npcs: [{ id: "percy", name: "Percy" }], locations: [], routes: {},
  sessions: sessions || { 1: { title: "One", ig: { start: "3 Horisal 867 — dawn", end: "5 Horisal 867 — dusk" } }, 2: { title: "Two" } },
  quests: [{ id: "q1", title: "Quest one", status: "active", sessions: [1, 2] }],
  events, ...(more || {}),
});

test("1 · the base model is deep-equal with the calendar loaded, and gains no issues on the real data", () => {
  const now = realBuild(), base = plain(baseline), got = plain(now);
  Object.keys(base).forEach(k => assert.deepStrictEqual(got[k], base[k], `model.${k} unchanged`));
  assert.equal(now.issues.length, baseline.issues.length);
  assert.ok(now.calendar && now.events.every(e => e.when), "the namespace and event.when are there");
  assert.equal(Object.keys(now.events[0]).includes("when"), false, "event.when is not enumerable");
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
  assert.equal(g.prev.key, "m0867-01"); assert.equal(g.next.key, "m0867-03"); assert.equal(g.prevYear.key, "m0866-02"); assert.equal(g.nextYear.key, "m0868-02");
  assert.equal(Cal.monthGrid(CANON, 867, 0).prev.key, "m0866-11", "January's previous month is last year's last");
  assert.equal(Cal.monthGrid(CANON, 867, 10).next.key, "m0868-01");
  assert.equal(Cal.monthGrid(CANON, 867, 11), null);
});

test("3 · keys are ASCII, sortable, language-free; garbage keys parse to null", () => {
  assert.equal(Cal.dateKey(40), "d0040"); assert.equal(Cal.dateKey(1), "d0001");
  [0, -3, 1.5, "40", null, 10000].forEach(x => assert.equal(Cal.dateKey(x), null, String(x)));
  assert.ok([Cal.dateKey(9), Cal.dateKey(40), Cal.dateKey(100)].every((k, i, a) => !i || a[i - 1] < k), "sorts as text");
  assert.equal(Cal.monthKey(867, 1), "m0867-02");
  assert.deepEqual(Cal.parseDateKey("d0040"), { type: "day", day: 40 });
  assert.deepEqual(Cal.parseDateKey("m0867-02", CANON), { type: "month", year: 867, month: 1 });
  ["d0000", "d40", "dxxxx", "m0867-12", "m0867-00", "m867-01", "", null, "D0040", "d0040x"].forEach(k => assert.equal(Cal.parseDateKey(k, CANON), null, String(k)));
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
  // Nothing dated at all: no current date, no bounds.
  const none = fixture([ev("x", ["ayante"], { campaignDay: undefined })], { 1: { title: "One" } });
  assert.deepEqual(Cal.currentDate(none), { day: null, precision: "unknown", source: { session: null } });
  assert.equal(none.calendar.first, null);
});

test("8 · validation of the calendar's own rules (each code positive and negative)", () => {
  const codes = raw => Model.validateData({ characters: PCS, routes: {}, quests: [], sessions: { 1: { title: "One" } }, ...raw }).issues.map(i => i.code).filter(Boolean);
  // igDateMismatch: a recorded date a CONFIRMED definition reads differently. While D1 is open the definition is not
  // confirmed, so the real data's "32…40 Horisal 867" raise nothing (the validator stays at 0 warnings) — the
  // mismatches are still listed by dateMismatches for the docs.
  const d32 = { events: [ev("a", ["ayante"], { campaignDay: 32, igDate: "32 Horisal 867" })] };
  assert.deepEqual(codes(d32), [], "unconfirmed: no warning");
  const real = realBuild("en");
  assert.deepEqual(Cal.dateMismatches(real, CANON).map(x => x.day), Object.keys(real.dayLabels).map(Number).filter(d => d > 29));
  assert.deepEqual(Cal.dateMismatches(real, CANON).find(x => x.day === 40), { day: 40, recorded: "40 Horisal 867", computed: "11 Misuthar 867" });
  assert.deepEqual(Cal.dateMismatches(real, LONG), [], "a table's variant with a long Horisal agrees with the records");
  CANON.confirmed = true;
  try {
    assert.ok(codes(d32).includes("calendar.igDateMismatch"));
    assert.deepEqual(codes({ events: [ev("a", ["ayante"], { campaignDay: 29, igDate: "29 Horisal 867" })] }), []);
  } finally { CANON.confirmed = false; }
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

test("9 · labels: the recorded date verbatim; a computed one only from a confirmed definition", () => {
  const en = realBuild("en"), es = realBuild("es-AR");
  assert.equal(Cal.labelFor(en, 40), "Day 40 · 40 Horisal 867");
  assert.equal(Cal.labelFor(es, 40), "Día 40 · 40 Horisal 867", "month names are proper names, verbatim in both languages");
  assert.equal(Cal.labelFor(en, 40, "date"), "40 Horisal 867");
  assert.equal(CANON.confirmed, false, "D1 pending: the definition is not confirmed");
  assert.equal(Cal.labelFor(en, 30), "Day 30", "no recorded date and an unconfirmed definition: no date is made up");
  assert.equal(Cal.labelFor(en, 30, "date"), "");
  assert.equal(Cal.labelFor(en, null), "");
});

test("10 · no device clock and no DOM in the calendar's modules", () => {
  ["js/chronicle-calendar.js", "js/chronicle-calendar-view.js"].forEach(f => {
    const src = readText(f).replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(src, /\bDate\.now\b|\bnew Date\b|\bDate\(/, f);
    assert.doesNotMatch(src, /innerHTML|document\.|window\.|localStorage|sessionStorage|fetch\(/, f);
  });
});
