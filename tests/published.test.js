// The published campaign (data/*.json) with every feature loaded: only what must hold whatever is logged next. Anything
// that names an entry, a count, a day or a state belongs to the frozen campaign (tests/helpers.js › buildFrozen).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, loadRealData, loadContent, buildReal } = require("./helpers");
require("../tools/feature-modules.js").loadFeatures();

test("1 · no rule is broken, the features' included (warnings are advice: tools/validate-data.js prints them)", () => {
  const { issues } = Model.validateData(loadRealData(), { translations: { "es-AR": loadContent("es-AR") } });
  assert.deepEqual(issues.filter(i => i.level === "error").map(i => i.msg), []);
});

test("2 · every arc, battle and commitment is told in Spanish too, and no text is left over from a removed one", () => {
  const raw = loadRealData(), es = loadContent("es-AR");
  ["arcs", "battles", "commitments"].forEach(kind => {
    assert.deepEqual(Object.keys(es[kind] || {}).sort(), raw[kind].map(r => r.id).sort(), kind);
    raw[kind].forEach(r => ["title", "summary", "situation", "resolution", "context"].filter(f => typeof r[f] === "string")
      .forEach(f => assert.ok(es[kind][r.id][f], `${kind} ${r.id}: ${f}`)));
  });
});

test("3 · the features stand on the latest session: the current day, the dashboard, each dated event on one day", () => {
  const m = buildReal("es-AR"), last = Model.latestSession(m), N = require("../js/chronicle-now.js");
  assert.equal(N.nowOf(m).through, last.no);
  assert.equal(N.nowOf(m).situation.text, last.endedHere, "its closing line, as written");
  assert.deepEqual(N.nowOf(m).party.map(p => p.id), m.pcs.map(p => p.id));
  assert.equal(N.nowOf(m).date.day, m.calendar.current.day);
  const due = N.nowOf(m).deadlines.flatMap(g => g.ids.map(id => [id, g.ownerIds]));
  assert.deepEqual(due.map(([id]) => id).sort(), Model.peer("calendar").openCommitments(m).map(c => c.id).sort(), "every open commitment, once");
  N.nowOf(m).party.forEach(p => assert.deepEqual([...p.commitmentIds].sort(), due.filter(([, who]) => who.includes(p.id)).map(([id]) => id).sort(), `${p.id}: the ones they answer for`));
  const cells = [...m.calendar.index.values()].flatMap(v => v.eventIds);
  assert.equal(new Set(cells).size, cells.length, "no event on two days");
  assert.equal(cells.length, m.events.filter(e => e.when.from != null).length, "every dated event has its day");
});
