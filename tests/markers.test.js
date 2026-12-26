// Map markers: one pin per exact coordinate, zoom-dependent clusters for nearby pins,
// no event lost, original coordinates untouched.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, MapL, campaign, ev, ids } = require("./helpers");

// A 375px-wide phone map: 3.75 px per 1 % horizontally, 2.5 px vertically (3:2 image).
const PHONE = { pxX: 3.75, pxY: 2.5, threshold: 42 };
const cluster = (evs, scale) => MapL.clusterSpots(MapL.groupSpots(evs), { ...PHONE, scale });
const allIds = markers => markers.flatMap(mk => ids(mk.events)).sort();

const m = campaign([
  ev("a1", ["mortis"], { xp: 30, yp: 26.3 }),
  ev("a2", ["sorfon"], { xp: 30, yp: 26.3 }),
  ev("b1", ["mortis"], { xp: 29.6, yp: 25.9 }),
  ev("c1", ["ayante"], { xp: 29.2, yp: 25.5 }),
  ev("far", ["ayante"], { xp: 70, yp: 60 }),
  ev("nopos", ["ayante"]),
  ev("half", ["ayante"], { xp: 10 }),
]);

test("1 · events with identical coordinates share one marker", () => {
  const spots = MapL.groupSpots(m.events);
  const s = spots.find(x => x.xp === 30 && x.yp === 26.3);
  assert.deepEqual(ids(s.events), ["a1", "a2"]);
});

test("2 · nearby (different) coordinates merge into a cluster at low zoom", () => {
  const mk = cluster(m.events, 1);
  const near = mk.find(x => x.isCluster);
  assert.ok(near, "cluster exists");
  assert.equal(near.spots.length, 3, "three distinct places, not one");
  assert.deepEqual(ids(near.events).sort(), ["a1", "a2", "b1", "c1"]);
  assert.equal(mk.find(x => ids(x.events).includes("far")).isCluster, false);
});

test("3 · markers separate as the zoom increases", () => {
  const counts = [1, 6, 20, 60].map(s => cluster(m.events, s).length);
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] >= counts[i - 1], counts.join(","));
  assert.equal(counts[counts.length - 1], 4, "at extreme zoom every distinct spot has its own marker");
  // No two markers ever overlap at the zoom they were computed for.
  for (const s of [1, 2, 4, 6]) {
    const mk = cluster(m.events, s);
    for (let i = 0; i < mk.length; i++) for (let j = i + 1; j < mk.length; j++)
      assert.ok(MapL.screenDist(mk[i], mk[j], s, PHONE.pxX, PHONE.pxY) >= PHONE.threshold, `scale ${s}`);
  }
});

test("4 · filters update the grouping", () => {
  const onlyMortis = Model.filterEvents(m, { pcs: ["mortis"] });
  const mk = cluster(onlyMortis, 1);
  assert.deepEqual(allIds(mk), ["a1", "b1"]);
  assert.ok(!mk.some(x => ids(x.events).includes("a2")), "a2 is Sorfon's only");
});

test("5 · every event of a grouped marker is reachable (list) and keeps its own coordinates", () => {
  const mk = cluster(m.events, 1);
  assert.deepEqual(allIds(mk), ["a1", "a2", "b1", "c1", "far"], "nothing lost, nothing duplicated");
  const near = mk.find(x => x.isCluster);
  near.events.forEach(e => assert.ok(m.eventById.get(e.id).xp === e.xp && m.eventById.get(e.id).yp === e.yp));
  // The cluster sits at the centroid for display only.
  assert.notDeepEqual([near.xp, near.yp], [30, 26.3]);
  assert.equal(m.eventById.get("a1").xp, 30);
  // Zooming in: either it separates fully, or the list remains the way in.
  const sep = MapL.separationScale(near, { ...PHONE, scale: 1, maxScale: 6 });
  assert.ok(sep && sep.scale > 1 && sep.scale <= 6);
  assert.equal(MapL.separationScale(near, { ...PHONE, scale: 6, maxScale: 6 }), null, "no zoom left");
});

test("6 · invalid or missing coordinates never break the map", () => {
  const bad = [...m.events, { id: "weird", hasCoords: true, xp: NaN, yp: 3 }, { id: "out", hasCoords: true, xp: 150, yp: 3 }, null];
  const spots = MapL.groupSpots(bad);
  const got = spots.flatMap(s => ids(s.events));
  assert.ok(!got.includes("nopos") && !got.includes("half") && !got.includes("weird") && !got.includes("out"));
  assert.doesNotThrow(() => cluster(bad, 1));
  assert.ok(m.issues.some(i => /incomplete map coordinates/.test(i.msg)));
});

test("captions: none over a neighbour's body or another caption; the selected marker keeps its own", () => {
  const cap = (w = 60) => ({ w, h: 18, top: 24 }), hide = marks => [...MapL.captionsToHide(marks)];
  const a = { x: 100, y: 100, r: 19, n: 1, caption: cap() };
  assert.deepEqual(hide([a, { x: 400, y: 100, r: 19, n: 1, caption: cap() }]), [], "far apart, both stay");
  assert.deepEqual(hide([a, { x: 110, y: 140, r: 19, n: 3, caption: cap() }]), [0], "it would cover the marker below");
  assert.deepEqual(hide([a, { x: 150, y: 100, r: 19, n: 5, caption: cap() }]), [0], "two captions that touch: the marker with more events keeps its own");
  assert.deepEqual(hide([{ ...a, selected: true }, { x: 150, y: 100, r: 19, n: 5, caption: cap() }]), [1], "…unless the other one is selected");
  assert.deepEqual(hide([a, { x: 100, y: 125, r: 19, n: 1, caption: null }]), [0], "a marker without a caption still counts as a neighbour");
  assert.deepEqual(hide([]), []);
});

test("a map whose box changes size keeps what was at its centre, as big as the zoom allows; its first box gives the same view back", () => {
  const ar = 5400 / 8100, Z = { min: 1, max: 6, ar }, centre = v => [(v.w / 2 - v.x) / (v.w * v.scale), (v.h / 2 - v.y) / (v.w * v.scale * ar)], near = (a, b) => a.every((n, i) => Math.abs(n - b[i]) < 1e-9);
  const tall = { scale: 5.4, x: -800, y: -400, w: 390, h: 720 }, wide = MapL.refit(tall, 844, 334, Z);
  assert.ok(near(centre(wide), centre(tall)), "the same point at the centre");
  assert.ok(Math.abs(wide.scale * 844 - 5.4 * 390) < 1e-9, "as big on screen: the zoom is relative to the box's width");
  assert.deepEqual([wide.w, wide.h, wide.from], [844, 334, tall]);
  assert.equal(MapL.refit(wide, 390, 720, Z), tall, "turned back: the very same view");
  let v = tall; for (const [w, h] of [[844, 334], [1366, 648], [320, 444], [844, 334], [390, 720]]) v = MapL.refit(v, w, h, Z);
  assert.equal(v, tall, "however many sizes in between");
  assert.equal(MapL.refit(wide, 844, 334, Z), wide, "the same box: nothing to do");
  // A limit of the zoom on the way costs nothing on the way back.
  const close = { scale: 5, x: -2000, y: -900, w: 844, h: 334 }, small = MapL.refit(close, 390, 720, Z);
  assert.equal(small.scale, 6); assert.ok(near(centre(small), centre(close)));
  assert.equal(MapL.refit(small, 844, 334, Z), close);
  // A map that filled its box fills the next one; one the reader zoomed out until it did not is left so.
  assert.ok(MapL.refit({ scale: 2.57, x: -300, y: 0, w: 390, h: 667 }, 390, 720, Z).scale * 390 * ar >= 720 - 1e-9, "no empty strip where there was none");
  assert.equal(MapL.refit({ scale: 1, x: 0, y: 230, w: 390, h: 720 }, 390, 667, Z).scale, 1);
  const first = { scale: 1, x: 0, y: 0 };
  assert.equal(MapL.refit(first, 390, 720, Z), first, "a view made in no box yet");
});

test("popups stay inside the viewport horizontally", () => {
  assert.equal(MapL.clampShift(187, 280, 375, 10), 0);
  assert.equal(MapL.clampShift(20, 280, 375, 10), 130);         // near the left edge → pushed right
  assert.equal(MapL.clampShift(370, 280, 375, 10), -145);       // near the right edge → pushed left
  const left = 20 - 140 + MapL.clampShift(20, 280, 375, 10);
  assert.ok(left >= 10 && left + 280 <= 365);
});
