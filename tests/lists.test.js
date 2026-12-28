// Quests, Sessions and the Chronicle: what the tabs of the quests stand for, the shelf with the latest session on top, and
// the turning points — which only ever repeat what an arc or a battle records, with whose it is. Named entries come from the
// frozen campaign.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, campaign, ev, buildFrozen, readText } = require("./helpers");
const base = campaign([ev("a", ["ayante"])]);                              // before any feature is loaded
const { FEATURES, loadFeatures } = require("../tools/feature-modules.js");
loadFeatures();
I18N.LOCALES.forEach(l => FEATURES.forEach(f => I18N.extend(l.code, require(`../locales/${f}.${l.code}.js`))));

const html = readText("index.html");
const between = (a, b) => { const i = html.indexOf(a); return html.slice(i, html.indexOf(b, i)); };

test("1 · turning points: only what an arc or a battle records as one, never a role worked out from the event's kind", () => {
  const EVENTS = [ev("e1", []), ev("e2", [], { type: "revelation" }), ev("e3", []), ev("e4", []), ev("e5", [])];
  const m = campaign(EVENTS, {
    arcs: [{ id: "one", title: "Arc one", summary: "s", status: "active", scope: "group", beats: [
      { eventId: "e1", role: "turning" }, { eventId: "e2" }, { eventId: "e3", role: "revelation", certainty: "suspected" }, { eventId: "e4", role: "step" }, { eventId: "e5", role: "conflict" }] }],
    battles: [{ id: "fight", title: "A fight", status: "finished", moments: [{ eventId: "e3", role: "turn" }, { eventId: "e4", role: "action" }, { eventId: "e5", role: "outcome" }] }],
  });
  assert.equal(m.arcById.get("one").beats.find(b => b.eventId === "e2").role, "revelation", "the arc shows it as a revelation, from its event's kind…");
  assert.deepEqual([...Model.turningPoints(m)], [
    ["e1", [{ kind: "arc", id: "one", title: "Arc one", role: "turning", suspected: false }]],
    ["e3", [{ kind: "arc", id: "one", title: "Arc one", role: "revelation", suspected: true }, { kind: "battle", id: "fight", title: "A fight", role: "turn", suspected: false }]],
    ["e5", [{ kind: "battle", id: "fight", title: "A fight", role: "outcome", suspected: false }]],
  ], "…but nobody recorded it as one of its turns: no mark");
  assert.equal(Model.turningPoints(base).size, 0, "without the features, none");
});

test("2 · turning points in the campaign: each one's arc or battle does record it, and its word exists in both languages", () => {
  for (const code of ["es-AR", "en"]) {
    const m = buildFrozen(code), t = I18N.createTranslator(code), turns = Model.turningPoints(m);
    assert.ok(turns.size > 0 && turns.size < m.events.length / 2, `${turns.size} of ${m.events.length}: the exception, not the rule`);
    for (const [id, list] of turns) for (const x of list) {
      const owner = (x.kind === "arc" ? m.arcById : m.battleById).get(x.id);
      assert.ok((owner.beats || owner.moments).some(b => b.eventId === id && b.role === x.role && !b.roleDerived), `${id}: ${x.id}`);
      const said = t(`chronicle.turn.${x.role}`, { title: x.title });
      assert.ok(said.includes(x.title) && !/chronicle\.turn/.test(said), said);
    }
    // It says whose turn it is: never that something is important, main or key.
    assert.ok(["turning", "revelation", "turn", "outcome"].every(k => !/importan|principal|clave|key|major|main/i.test(I18N.dicts[code].chronicle.turn[k])), code);
  }
  assert.ok(html.includes("turns=this._memoize(\"turns\",m,()=>M.turningPoints(m))"), "asked for once per model");
});

test("3 · quests: the tabs are a status and whose they are at once, in order; one that would be empty is not offered", () => {
  const build = between("  _buildQuests(){", "\n  // What is a party member's own");
  assert.ok(build.includes('s==="active"&&known?["group","members"]'), "whose they are, of the ones in progress");
  assert.ok(build.includes(".filter(x=>x.n)"), "no empty tab");
  assert.ok(build.includes("nLabel:t(\"fact.questsFull\",{count:x.n})"), "each count said whole");
  // The panel of what runs out holds only quests with a recorded deadline: never the ones owed «sometime».
  assert.ok(build.includes("due=items.filter(q=>owed.get(q.id).some(x=>x.s.dueShort))"), "a deadline that is recorded");
  for (const code of ["es-AR", "en"]) { const q = I18N.dicts[code].quests; assert.ok(!/urgen/i.test(JSON.stringify(q)), `${code}: nothing is called urgent`); assert.ok(q.colDue && q.colOther, code); }
  // As it opens, what is in progress; a tour gives back both parts of the choice; the counters of Now clear both.
  assert.ok(html.includes('questStatus:"active", questWhose:"all",'), "the default");
  assert.ok(html.includes("questStatus:st.questStatus, questWhose:st.questWhose, finds:") && html.includes("questStatus:snap.questStatus, questWhose:snap.questWhose}"), "the tour's snapshot");
  assert.ok(html.includes('section==="quests"?{questStatus:"all",questWhose:"all"'), "a counter's link");
});

test("4 · quests: every active quest has one place — the party's, its members', or nobody's named", () => {
  const m = buildFrozen("es-AR"), active = m.quests.filter(q => q.status === "active");
  assert.ok(active.length > 5);
  assert.ok(html.includes('const isGrp=q=>(owners.get(q.id)||{}).kind==="group", isOwn=q=>!!owners.get(q.id)&&!isGrp(q);'), "one or the other");
  assert.ok(html.includes("left.filter(q=>!owners.get(q.id))]"), "and what says neither has its own panel, not a guess");
});

test("5 · sessions: the latest is the cover over the shelf, once; a search looks at every one of them", () => {
  const build = between("  _buildSessions(){", "\n  // The quests, by what one comes to look for");
  assert.ok(build.includes('r.searching?r.hits.has(it.session.no):it.session!==latest'), "not repeated under itself; found like any other");
  assert.ok(build.includes("cover:latest&&!r.searching?cover(latest):null"), "no cover over a search's results");
  assert.ok(build.includes('this.href("recap",s.no)') && build.includes('this.href("session",s.no)'), "its recap and itself");
  assert.ok(build.includes("M.latestSession(m)"), "the highest number with a log, never a date");
  // Without a session there is neither cover nor shelf; with one, no empty gap.
  const one = campaign([], { sessions: { 4: { title: "Alone", playedOn: "2026-01-01" } } });
  assert.equal(Model.latestSession(one).no, 4);
  assert.deepEqual(Model.sessionListItems(one).map(i => !!i.gap), [false]);
});

test("6 · the entry pages have one head: what it is, its name, its facts — and its people as figures with their role said", () => {
  for (const [vm, next] of [["  _eventVm(", "\n  _sessionVm("], ["  _sessionVm(", "\n  }\n"], ["  _questVm(", "\n  }\n"]]) {
    const body = between(vm, next); assert.ok(body.length > 200 && /head:this\.(entryHeadEl|sessionHead)\(/.test(body), `${vm}: its head`);
  }
  const cast = between("  castEl(ids,subOf){", "\n  // When a session was played");
  assert.ok(cast.includes('what=p.role||this.t(`personCategoryOne.${p.category}`)') && cast.includes('sub?"cc-folk-s":"cc-sr"'), "their role or kind, written or said");
  assert.ok(cast.includes("title:what"), "and told to the mouse");
});
