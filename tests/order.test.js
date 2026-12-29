// Default list orders — the Chronicle opens on the latest events, Sessions on the first session —
// and the rules behind them: numeric session order, stable narrative order inside a day, independent
// per-section preferences, and no dependence on the interface language or the filters.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, campaign, ev, buildFrozen, ids } = require("./helpers");

const flat = groups => groups.flatMap(g => g.events.map(e => e.id));
const keys = groups => groups.map(g => g.key);

test("1 · defaults: Chronicle latest first, Sessions oldest first", () => {
  assert.deepEqual(Model.DEFAULT_ORDER, { chronicle: "desc", sessions: "asc" });
  assert.deepEqual(Model.sortOrders(null), { chronicle: "desc", sessions: "asc" });
  assert.deepEqual(Model.sortOrders({}), { chronicle: "desc", sessions: "asc" });
});

test("2 · an explicit saved choice wins, per section and independently", () => {
  assert.deepEqual(Model.sortOrders({ chronicleOrder: "asc" }), { chronicle: "asc", sessions: "asc" });
  assert.deepEqual(Model.sortOrders({ sessionsOrder: "desc" }), { chronicle: "desc", sessions: "desc" });
  assert.deepEqual(Model.sortOrders({ chronicleOrder: "asc", sessionsOrder: "desc" }), { chronicle: "asc", sessions: "desc" });
  assert.deepEqual(Model.sortOrders({ chronicleOrder: "sideways", sessionsOrder: 3 }), { chronicle: "desc", sessions: "asc" }, "junk is ignored");
});

test("3 · legacy prefs: only a choice the user must have made survives", () => {
  // The old app stored {groupBy, sortDesc, sessionsDesc} together whenever any of them changed.
  assert.deepEqual(Model.normalizePrefs({ groupBy: "session", sortDesc: false, sessionsDesc: false }), { groupBy: "session" });
  assert.deepEqual(Model.sortOrders({ sortDesc: false }), { chronicle: "desc", sessions: "asc" }, "an old default does not pin the Chronicle to oldest");
  assert.deepEqual(Model.normalizePrefs({ sessionsDesc: true }), { sessionsOrder: "desc" }, "latest-first sessions was explicit (old default: false)");
  assert.deepEqual(Model.normalizePrefs({ sessionsDesc: true, sessionsOrder: "asc" }), { sessionsOrder: "asc" }, "the new key wins");
  assert.deepEqual(Model.normalizePrefs("garbage"), {});
  assert.deepEqual(Model.normalizePrefs({ groupBy: "week" }), {});
});

test("3b · how much the lists say: one stored choice, compact until there is one, never frozen or guessed", () => {
  assert.equal(Model.DEFAULT_VIEW, "compact");
  assert.deepEqual([...Model.VIEWS], ["compact", "detailed"]);
  assert.deepEqual(Model.normalizePrefs({ view: "detailed" }), { view: "detailed" });
  assert.deepEqual(Model.normalizePrefs({ view: "compact", groupBy: "session" }), { view: "compact", groupBy: "session" });
  assert.deepEqual(["cards", "", null, 1, { compact: 1 }].map(view => Model.normalizePrefs({ view })), [{}, {}, {}, {}, {}], "anything else is dropped");
  assert.deepEqual(Model.normalizePrefs({ groupBy: "day" }), { groupBy: "day" }, "the default is never written for the reader");
  assert.deepEqual(Model.sortOrders({ view: "detailed" }), { chronicle: "desc", sessions: "asc" }, "it orders nothing");
});

test("3c · how the Characters are seen: a choice of its own, settled once from what the lists said before", () => {
  assert.deepEqual([...Model.PEOPLE_VIEWS], ["gallery", "list", "detailed"]);
  const from = stored => { const p = Model.migratePrefs(stored); return [p.view, p.people]; };
  for (const [stored, view, people, why] of [
    [null, undefined, "auto", "a first visit"], ["garbage", undefined, "auto", "unreadable"], [{ groupBy: "session" }, undefined, "auto", "nobody chose a density"],
    [{ view: "compact" }, "compact", "auto", "compact was the default too"], [{ view: "detailed" }, "detailed", "detailed", "every list detailed, the Characters among them"],
    [{ view: "detailed", people: "auto" }, "detailed", "auto", "settled already: the other lists say nothing of them"], [{ view: "compact", people: "detailed" }, "compact", "detailed", "each its own"],
    [{ people: "gallery" }, undefined, "gallery", "chosen"], [{ people: "list" }, undefined, "list", "chosen"], [{ people: "cards" }, undefined, "auto", "a view that does not exist"],
    [{ view: "detailed", people: "cards" }, "detailed", "auto", "nor is it guessed"],
  ]) { assert.deepEqual(from(stored), [view, people], why); assert.deepEqual(Model.migratePrefs(Model.migratePrefs(stored)), Model.migratePrefs(stored), `${why}: once`); }
  assert.deepEqual(Model.normalizePrefs({ people: "list", view: "detailed" }), { people: "list", view: "detailed" }, "neither moves the other");
  assert.deepEqual([["auto", false], ["auto", true], ["gallery", true], ["list", false], ["detailed", true], [undefined, false], ["cards", true]].map(([c, small]) => Model.peopleView(c, small)),
    ["gallery", "list", "gallery", "list", "detailed", "gallery", "list"], "until there is a choice: the gallery where there is room, the list where there is not");
});

test("4 · Chronicle latest first: newest day on top, each day still in narrative order", () => {
  const m = buildFrozen("es-AR");
  const desc = Model.chronicleGroups(m.events, { groupBy: "day", order: "desc" });
  const asc = Model.chronicleGroups(m.events, { groupBy: "day", order: "asc" });
  assert.equal(desc[0].key, `d${Math.max(...m.days)}`, "latest day first");
  assert.equal(desc[desc.length - 1].key, `d${Math.min(...m.days)}`, "first day last");
  assert.deepEqual(keys(desc), keys(asc).slice().reverse(), "groups reversed");
  desc.forEach(g => {
    const ci = g.events.map(e => e.chronoIndex);
    assert.deepEqual(ci, ci.slice().sort((a, b) => a - b), `${g.key} keeps its recorded order`);
    assert.deepEqual(ids(g.events), ids(asc.find(a => a.key === g.key).events), `${g.key}: same entries, same order`);
  });
  assert.deepEqual(flat(asc), ids(m.events), "oldest first = the chronological list");
  assert.equal(flat(desc).length, m.events.length, "nothing lost or duplicated");
});

test("4b · a day told in several sessions is divided by them, in the chosen order; inside each one the recorded order", () => {
  const m = buildFrozen("es-AR"), nos = g => g.parts.map(p => p.no), ci = evs => evs.map(e => e.chronoIndex);
  for (const order of ["asc", "desc"]) {
    const groups = Model.chronicleGroups(m.events, { groupBy: "day", order });
    groups.forEach(g => {
      assert.deepEqual(nos(g), nos(g).slice().sort((a, b) => (order === "desc" ? b - a : a - b)), `${order} ${g.key}: sessions by number`);
      assert.deepEqual(ids(g.parts.flatMap(p => p.events)).sort(), ids(g.events).sort(), `${g.key}: nothing lost or repeated`);
      g.parts.forEach(p => {
        assert.ok(p.events.length && p.events.every(e => e.session === p.no), `${g.key} · session ${p.no}`);
        assert.deepEqual(ci(p.events), ci(p.events).slice().sort((a, b) => a - b), `${g.key} · session ${p.no}: recorded order`);
      });
    });
  }
  const last = Math.max(...m.sessions.map(s => s.no)), top = Model.chronicleGroups(m.events, { order: "desc" })[0];
  assert.equal(top.parts[0].no, last, "latest first starts with the latest session, however many one day took");
  assert.ok(top.parts.length > 1, "the campaign has such a day");
  assert.ok(Model.chronicleGroups(m.events, { groupBy: "session" }).every(g => !g.parts), "grouped by session there is nothing to divide");
  assert.deepEqual(Model.chronicleGroups([], {}), []);
});

test("5 · grouped by session: latest session first, numeric (10 after 8, 12 first)", () => {
  const m = buildFrozen("en");
  const desc = Model.chronicleGroups(m.events, { groupBy: "session", order: "desc" });
  const nos = desc.map(g => Number(g.key.slice(1)));
  assert.deepEqual(nos, nos.slice().sort((a, b) => b - a));
  assert.equal(nos[0], Math.max(...m.sessions.map(s => s.no)));
});

test("6 · same-day ties: recorded `order`, then file order — stable in both directions", () => {
  const m = campaign([
    ev("late", [], { campaignDay: 5, order: 3 }),
    ev("early", [], { campaignDay: 5, order: 1 }),
    ev("filed-1", [], { campaignDay: 5 }),          // no order → file position (2) decides
    ev("other-day", [], { campaignDay: 4 }),
  ]);
  for (const order of ["asc", "desc"]) {
    const d5 = Model.chronicleGroups(m.events, { order }).find(g => g.key === "d5");
    assert.deepEqual(ids(d5.events), ["early", "filed-1", "late"], order);
  }
  assert.deepEqual(keys(Model.chronicleGroups(m.events, { order: "desc" })), ["d5", "d4"]);
});

test("7 · undated events stay last in both orders", () => {
  const m = campaign([ev("dated", [], { campaignDay: 2 }), ev("undated", [], { campaignDay: undefined, session: 2 }), ev("dated2", [], { campaignDay: 3 })]);
  for (const order of ["asc", "desc"]) {
    const k = keys(Model.chronicleGroups(m.events, { order }));
    assert.equal(k[k.length - 1], "d?", order);
  }
});

test("8 · the interface language never changes the order", () => {
  const es = buildFrozen("es-AR"), en = buildFrozen("en");
  for (const groupBy of ["day", "session"]) for (const order of ["asc", "desc"])
    assert.deepEqual(flat(Model.chronicleGroups(es.events, { groupBy, order })), flat(Model.chronicleGroups(en.events, { groupBy, order })), `${groupBy}/${order}`);
  assert.deepEqual(Model.sessionListItems(es, { order: "desc" }).map(i => i.gap ? `gap${i.from}` : i.session.no),
    Model.sessionListItems(en, { order: "desc" }).map(i => i.gap ? `gap${i.from}` : i.session.no));
});

test("9 · filters and order are independent: same entries either way", () => {
  const m = buildFrozen("es-AR");
  for (const f of [{ pcs: ["mortis"] }, { type: "vision" }, { text: "pelor" }, { quest: "cassandra" }]) {
    const evs = Model.filterEvents(m, f);
    const asc = flat(Model.chronicleGroups(evs, { order: "asc" })), desc = flat(Model.chronicleGroups(evs, { order: "desc" }));
    assert.deepEqual(asc.slice().sort(), desc.slice().sort(), JSON.stringify(f));
    assert.deepEqual(asc, ids(evs), `${JSON.stringify(f)}: oldest first is the filtered chronology`);
  }
});

test("10 · Sessions oldest first: numeric order with gap markers; latest first reverses it", () => {
  const m = Model.build({
    characters: [], npcs: [], locations: [], routes: {}, quests: [], events: [],
    sessions: { "10": { title: "Ten" }, "2": { title: "Two" }, "1": { title: "One" }, "9": { title: "Nine" }, "12": { title: "Twelve" } },
  });
  const show = order => Model.sessionListItems(m, { order }).map(i => i.gap ? `gap ${i.from}-${i.to}` : i.session.no);
  assert.deepEqual(show("asc"), [1, 2, "gap 3-8", 9, 10, "gap 11-11", 12], "never 1, 10, 12, 2, 9");
  assert.deepEqual(show("desc"), [12, "gap 11-11", 10, 9, "gap 3-8", 2, 1]);
  assert.deepEqual(show(undefined), show("asc"), "default");
});
