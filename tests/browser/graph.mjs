// Browser tests of the relationship graph (#/characters/graph) — run by tests/browser/features.mjs (npm run test:browser),
// or alone: node tests/browser/graph.mjs (from PowerShell/cmd on Windows). Desktop 1280 px and phone 375 px: the List |
// Graph switch, deep links, the centre's real relations, expand / collapse, filters and clearing them, arrowheads and
// dashed suspected lines, the card and the edge panel, the keyboard path, wheel / drag / touch, Back restoring the
// expansion, zoom, selection and filters, the language switch, the character page's link and block, the list unchanged;
// nobody and no words on top of anybody at the busiest centres, nothing resized or left under the card, two ties between
// one pair and an ended one, where the focus goes, the list and the drawing the same; the small map on a person's page, what
// their summary says of their ties, and nobody under the zoom buttons on a small phone.
// The classified relations are fixtures served through page.route (data/ is never written). Screenshots → test-results/.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { ROOT, siteFile, dataJson, myTurn } from "./site.mjs";

const OUT = path.join(ROOT, "test-results");
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".css": "text/css", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
  const file = siteFile(rel);
  if (!file) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

// The real people with their ties as bare as they can be recorded: no kind, no events, one tie per pair. What each check
// needs is classified here, so the campaign's own classification can change without breaking them; the checks named
// «as recorded» read the real files.
const bare = file => dataJson(file).map(p => (p.relations ? { ...p,
  relations: p.relations.filter((r, i, all) => all.findIndex(x => x.id === r.id) === i).map(({ id, label, reverseLabel }) => ({ id, label, reverseLabel })) } : p));
const npcs = bare("data/npcs.json"), PCS = JSON.stringify(bare("data/characters.json"));
const relOf = (owner, target) => npcs.find(p => p.id === owner).relations.find(r => r.id === target);
Object.assign(relOf("diomedes", "ayante"), { type: "mentorship", role: "student", eventIds: ["s1_03"] });
Object.assign(relOf("fungrim", "ashardalon"), { type: "patronage", role: "patron", certainty: "suspected", eventIds: ["s13_03"] });
Object.assign(relOf("ashardalon", "ereldra"), { type: "patronage", role: "client", eventIds: ["s8_04", "s12_05"] });
Object.assign(relOf("fungrim", "ereldra"), { type: "friend" });
Object.assign(relOf("elias", "ereldra"), { type: "enemy", role: "target" });
// Two ties between one pair, one of them over.
Object.assign(relOf("eskliga", "ereldra"), { type: "enemy", role: "target" });
npcs.find(p => p.id === "eskliga").relations.push({ id: "ereldra", label: "Fixture bond", reverseLabel: "Fixture bond", type: "binding", role: "bound", changes: [{ eventId: "s16_02", kind: "start" }, { eventId: "s16_04", kind: "end" }] });
const NPCS = JSON.stringify(npcs);
// Every other relation given a kind in turn, so that every line carries words (not a reading of the campaign).
const WORDED = (() => {
  const people = { npcs: JSON.parse(NPCS), characters: JSON.parse(PCS) }, kinds = [["binding"], ["acquaintance"], ["patronage", "client"], ["protection", "protected"], ["friend"], ["rival"]];
  let k = 0;
  Object.values(people).flat().forEach(p => (p.relations || []).filter(r => !r.type).forEach(r => { const [type, role] = kinds[k++ % kinds.length]; Object.assign(r, { type }, role ? { role } : {}, k % 4 ? {} : { certainty: "suspected" }); }));
  return Object.fromEntries(Object.entries(people).map(([n, v]) => [`data/${n}.json`, JSON.stringify(v)]));
})();

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge", headless: true });
const results = [], errors = [];
async function check(name, fn, { always } = {}) {
  if (!always && !myTurn()) return;
  try { await fn(); results.push(["ok", name]); console.log(`ok   ${name}`); }
  catch (e) { results.push(["FAIL", name, e.message]); console.log(`FAIL ${name}\n     ${e.message}`); }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => assert(JSON.stringify(a) === JSON.stringify(b), `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const DESKTOP = { viewport: { width: 1280, height: 820 } };
const PHONE = { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

async function open(opts, hash, { lang = "es-AR", fixtures = true } = {}) {
  const ctx = await browser.newContext({ ...opts, serviceWorkers: "block" });
  await ctx.addInitScript(l => { try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed"); localStorage.setItem("chronicle-lang", l); } catch (e) {} }, lang);
  const files = fixtures === true ? { "data/npcs.json": NPCS, "data/characters.json": PCS } : fixtures || {};
  for (const [name, body] of Object.entries(files)) await ctx.route(`**/${name}`, r => r.fulfill({ status: 200, contentType: "application/json", body }));
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`${hash}: ${e.message}`));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(`${hash}: ${m.text()}`); });
  page.on("response", r => { if (r.status() >= 400 && !/favicon.ico$/.test(r.url())) errors.push(`${hash}: ${r.status()} ${r.url()}`); });
  await page.goto(BASE + hash);
  await page.waitForSelector(".cc-page:visible, .cc-doc:visible", { timeout: 15000 });
  if (/graph/.test(hash)) await page.waitForSelector(".cc-graph", { timeout: 5000 });
  return { ctx, page };
}
const hashOf = page => page.evaluate(() => location.hash);
const nodeIds = page => page.$$eval(".cc-graph [data-node]", ns => ns.map(n => n.getAttribute("data-node")));
const transform = page => page.$eval(".cc-graph-world", el => el.style.transform);
const settle = page => page.waitForTimeout(250);
const activeNode = page => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-node"));
// The width on screen of a person's shape, and whether they and their name are clear of the card, the buttons and the edges.
const widthOf = (page, id) => page.$eval(`[data-node='${id}'] .cc-gn-shape`, n => Math.round(n.getBoundingClientRect().width * 10) / 10);
const covered = (page, id) => page.evaluate(id => {
  const R = e => e.getBoundingClientRect(), n = document.querySelector(`[data-node="${id}"]`), a = R(n.querySelector(".cc-gn-shape")), l = R(n.querySelector(".cc-gn-l")), v = R(document.querySelector(".cc-graph-vp"));
  const b = { l: Math.min(a.left, l.left), r: Math.max(a.right, l.right), t: a.top, b: l.bottom }, out = [];
  [".cc-graph-panel", ".cc-graph-ctl"].forEach(q => { const e = document.querySelector(q), r = e && R(e); if (r && Math.min(b.r, r.right) - Math.max(b.l, r.left) > 1 && Math.min(b.b, r.bottom) - Math.max(b.t, r.top) > 1) out.push(q); });
  if (b.l < v.left - 1 || b.r > v.right + 1 || b.t < v.top - 1 || b.b > v.bottom + 1) out.push("off the plate");
  return out;
}, id);
// Shapes, names and words on the lines that overlap on screen by more than 2 px.
const clashes = page => page.evaluate(() => {
  const boxes = [...document.querySelectorAll(".cc-graph [data-node]")].flatMap(n => [[n.dataset.node, n.querySelector(".cc-gn-shape")], [n.dataset.node, n.querySelector(".cc-gn-l")]])
    .concat([...document.querySelectorAll(".cc-graph [data-edge] .cc-ge-t")].map(t => [t.closest("[data-edge]").dataset.edge, t])).map(([id, e]) => ({ id, what: `${id} ${e.getAttribute("class")}`, r: e.getBoundingClientRect() }));
  const out = [];
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => { if (a.id !== b.id && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 2) out.push(`${a.what} × ${b.what}`); }));
  return out;
});

const PEOPLE = ":is(.cc-faces,.cc-pls)>a";      // the directory, in any of its views
await check("switch · List | Graph in the Characters toolbar; the URL follows; the search field stays; the list comes back unchanged", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters");
  const before = await page.$$eval(PEOPLE, ns => ns.length);
  assert(before > 0 && await page.$$eval(".cc-cats .cc-leaf-n", ns => ns.reduce((n, x) => n + +x.textContent, 0)) > 40, `a category on screen (${before}), everyone in the strip`);
  eq(await page.getAttribute(".cc-modes button[aria-pressed=true]", "aria-pressed"), "true", "one pressed");
  await page.click(".cc-modes button:has-text('Grafo')");
  await page.waitForSelector(".cc-graph-svg");
  eq(await hashOf(page), "#/characters/graph", "mode route");
  assert(await page.isVisible(".cc-toolbar input[type=search]"), "the Characters search stays above");
  eq(await page.$$eval(PEOPLE, ns => ns.length), 0, "the list is replaced");
  const ids = await nodeIds(page);
  eq(ids[0], "sorfon", "default centre: the most connected");
  eq(ids.length, 10, "Sorfon and his nine direct relations");
  await page.screenshot({ path: path.join(OUT, "graph-desktop.png") });
  await page.click(".cc-modes button:has-text('Lista')");
  await page.waitForSelector(".cc-pls>a");
  eq(await hashOf(page), "#/characters", "back to the list");
  eq(await page.$$eval(PEOPLE, ns => ns.length), before, "the same people");
  await ctx.close();
});

await check("opening · the title and the List | Graph switch are on screen, from the list or by a link; a new centre chosen inside brings the graph into view", async () => {
  for (const [width, height, touch] of [[1366, 768], [1024, 768], [320, 568, true], [844, 390, true], [667, 375, true]]) for (const how of ["list", "link"]) {
    const { ctx, page } = await open({ ...(touch ? PHONE : DESKTOP), viewport: { width, height } }, how === "list" ? "#/characters" : "#/characters/graph/strahd", { fixtures: false }), at = `${width}×${height} ${how}`;
    if (how === "list") await page.click(".cc-main .cc-modes button:has-text('Grafo')");
    await page.waitForSelector(".cc-graph-svg"); await page.waitForTimeout(500);
    const seen = await page.evaluate(() => { const under = document.querySelector(".cc-top").getBoundingClientRect().bottom, R = q => [...document.querySelectorAll(q)].find(e => e.getClientRects().length).getBoundingClientRect(); return [document.querySelector(".cc-main").scrollTop, ...[".cc-main h1", ".cc-main .cc-modes"].map(q => R(q).top >= under - 1 && R(q).bottom <= innerHeight)]; });
    eq(seen, [0, true, true], `${at}: scroll, title, switch`);
    if (height >= 768) assert(await page.evaluate(() => document.querySelector(".cc-graph-plate").getBoundingClientRect().bottom <= document.querySelector(".cc-main").getBoundingClientRect().bottom), `${at}: the whole plate on the first screen`);
    if (how === "link") {
      await page.selectOption(".cc-graph-bar select", "ereldra"); await page.waitForSelector("[data-graph=ereldra]"); await page.waitForTimeout(500);
      const plate = await page.evaluate(() => { const p = document.querySelector(".cc-graph-plate").getBoundingClientRect(), m = document.querySelector(".cc-main").getBoundingClientRect(); return [Math.round(p.bottom - m.bottom), Math.round(p.height), Math.round(m.height)]; });
      assert(plate[0] <= 0 || plate[1] > plate[2] - 120, `${at}: the graph after a new centre: ${plate}`);
    }
    await ctx.close();
  }
});

await check("deep link · a centre by id: arrows on directed relations, dashed suspected ones, edges between the people shown", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/ereldra");
  eq((await nodeIds(page))[0], "ereldra", "centre");
  eq(await page.$eval("[data-edge='ashardalon:0'] .cc-ge-l", p => p.getAttribute("marker-end")), "url(#cc-ga-arcane)", "patronage drawn with an arrowhead");
  eq(await page.$eval("[data-edge='fungrim:0'] .cc-ge-l", p => p.getAttribute("marker-end")), null, "friendship without one");
  assert(await page.$("[data-edge='fungrim:1'].is-suspected"), "the suspected patronage is marked");
  const dash = await page.$eval("[data-edge='fungrim:1'] .cc-ge-l", p => getComputedStyle(p).strokeDasharray);
  assert(dash && dash !== "none", `dashed (${dash})`);
  eq(await page.$eval("[data-edge='fungrim:1'] .cc-ge-t", t => t.textContent), "?", "between two others: marked with a question mark");
  eq(await page.$eval("[data-edge='ashardalon:0'] .cc-ge-t", t => t.textContent), "Patronazgo", "her own ties in words");
  eq(await page.$eval("[data-node='ereldra']", n => n.getAttribute("tabindex")), "0", "one tab stop: the centre");
  eq(await page.$eval(".cc-graph-svg", s => s.getAttribute("aria-describedby")), "cc-graph-list", "the list is its description");
  assert(/^Grafo de relaciones de Ereldra: \d+ personas, \d+ relaciones\./.test(await page.$eval(".cc-graph-svg", s => s.getAttribute("aria-label"))), "how many, in its name");
  assert(await page.$("#cc-graph-list a[href='#/characters/character/ashardalon']"), "the text alternative links each person");
  await page.focus("[data-node='fungrim']");
  await page.keyboard.press("Enter");
  await settle(page);
  eq(await page.$eval("[data-edge='fungrim:1'] .cc-ge-t", t => t.textContent), "Patronazgo ?", "once one of the two is chosen, in words too");
  eq(await page.$("[data-edge='ashardalon:0'] .cc-ge-t"), null, "and the ties of others go quiet");
  assert(await page.$("[data-edge='ashardalon:0'].is-dim") && await page.$("[data-node='agro'].is-dim") && !(await page.$("[data-node='ashardalon'].is-dim")), "what is not theirs recedes");
  // As recorded: a devotion starts at the one devoted and ends at the god, and its panel says so in the same order.
  const real = await open(DESKTOP, "#/characters/graph/pelor", { fixtures: false });
  const arrow = await real.page.evaluate(() => {
    const at = id => { const r = document.querySelector(`[data-node="${id}"] .cc-gn-shape`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    const edge = [...document.querySelectorAll("[data-edge]")].find(e => /Devoción/.test(e.textContent) && /Sorfon/.test(e.textContent)), p = edge.querySelector(".cc-ge-l"), m = p.getScreenCTM(), q = p.getPointAtLength(p.getTotalLength());
    const end = [m.a * q.x + m.e, m.d * q.y + m.f], far = id => Math.hypot(end[0] - at(id)[0], end[1] - at(id)[1]);
    return { head: !!p.getAttribute("marker-end"), atPelor: far("pelor") < far("sorfon"), title: edge.querySelector("title").textContent };
  });
  eq(arrow, { head: true, atPelor: true, title: "Sorfon → Pelor · Devoción" }, "Sorfon → Pelor");
  await real.ctx.close();
  const unknown = await open(DESKTOP, "#/characters/graph/nobody");
  assert(/No hay nadie llamado «nobody»/.test(await unknown.page.textContent(".cc-graph")), "an unknown person says so, with a picker");
  assert(await unknown.page.$(".cc-graph select"), "picker");
  await unknown.ctx.close();
  await ctx.close();
});

await check("card · select, expand and collapse; an edge's panel with its events; filters and clearing them", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/ereldra");
  const n0 = (await nodeIds(page)).length;
  await page.click("[data-node='ashardalon']");
  await page.waitForSelector(".cc-graph-panel");
  assert(/Ashardalon/.test(await page.textContent(".cc-graph-panel h3")), "the card names the person");
  await page.click(".cc-graph-panel button:has-text('Expandir')");
  await settle(page);
  const n1 = (await nodeIds(page)).length;
  assert(n1 > n0, `expanding shows more people (${n0} → ${n1})`);
  eq(await page.$$eval(".cc-graph [data-node]", ns => new Set(ns.map(n => n.getAttribute("data-node"))).size), n1, "nobody twice");
  await page.click(".cc-graph-panel button:has-text('Contraer')");
  await settle(page);
  eq((await nodeIds(page)).length, n0, "collapsing hides them again");
  await page.click(".cc-gedge-btn:has-text('Ereldra')");
  await page.waitForSelector(".cc-graph-panel .cc-evrow");
  assert(/Ashardalon → Ereldra/.test(await page.textContent(".cc-graph-panel h3")), "direction in words");
  eq(await page.$$eval(".cc-graph-panel .cc-evrow", rs => rs.map(r => r.getAttribute("href"))), ["#/characters/event/s8_04", "#/characters/event/s12_05"], "its events, earliest first");
  await page.click(".cc-gpanel-x");
  eq(await page.$(".cc-graph-panel"), null, "closed");
  await page.click(".cc-graph-bar button:has-text('Filtros')");
  await page.click(".cc-graph-filters .cc-gchip:has-text('Enemistad')");
  await settle(page);
  eq((await nodeIds(page)).sort(), ["elias", "ereldra", "eskliga"], "only the enmities");
  assert(/ocultas? por los filtros/.test(await page.textContent(".cc-graph-filters")), "how many are hidden");
  assert(/Filtros \(1\)/.test(await page.textContent(".cc-graph-bar")), "the count of filters");
  await page.click(".cc-graph-filters button:has-text('Borrar filtros')");
  await settle(page);
  eq((await nodeIds(page)).length, n0, "cleared");
  await page.click(".cc-graph-filters .cc-seg button:has-text('Sospechadas')");
  await settle(page);
  eq((await nodeIds(page)).sort(), ["ashardalon", "ereldra", "fungrim"], "the suspected tie on this graph, between two others");
  eq(await page.$$eval("[data-edge]", es => es.map(e => e.getAttribute("data-edge"))), ["fungrim:1"], "and only it");
  await page.click(".cc-graph-filters .cc-gchip:has-text('Enemistad')");
  await settle(page);
  eq(await nodeIds(page), ["ereldra"], "no suspected enmity");
  assert(await page.isVisible(".cc-graph-note"), "says the filters hide everything");
  await page.click(".cc-graph-note button");
  await settle(page);
  eq((await nodeIds(page)).length, n0, "cleared from the note");
  await ctx.close();
});

await check("Back · the person's page and back: centre, expansion, zoom, selection and filters as they were", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/ereldra");
  await page.click("[data-node='elias']");
  await page.click(".cc-graph-panel button:has-text('Expandir')");
  await page.click(".cc-graph-bar button:has-text('Filtros')");
  await page.click(".cc-graph-filters .cc-gchip:has-text('Personas')");
  await page.click(".cc-zbtn[aria-label='Acercar']");
  await settle(page);
  const before = { ids: await nodeIds(page), tf: await transform(page), card: await page.textContent(".cc-graph-panel h3") };
  await page.click(".cc-graph-panel a:has-text('Abrir ficha')");
  await page.waitForSelector(".cc-detail .cc-doc-h");
  eq(await hashOf(page), "#/characters/character/elias", "the page opens beside the graph");
  assert(await page.isVisible(".cc-graph-svg"), "≥1024 px: the graph stays on the left page");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/characters/graph/ereldra");
  await settle(page);
  eq(await nodeIds(page), before.ids, "expansion and filters");
  eq(await transform(page), before.tf, "zoom");
  eq(await page.textContent(".cc-graph-panel h3"), before.card, "selection");
  // Centre here pushes a route: Back returns to the previous centre.
  await page.click(".cc-graph-panel button:has-text('Centrar aquí')");
  await page.waitForFunction(() => location.hash === "#/characters/graph/elias");
  eq((await nodeIds(page))[0], "elias", "new centre");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/characters/graph/ereldra");
  eq((await nodeIds(page))[0], "ereldra", "previous centre");
  // The bare mode route returns to the centre used last.
  await page.click(".cc-modes button:has-text('Galería')");
  await page.click(".cc-modes button:has-text('Grafo')");
  await page.waitForSelector(".cc-graph-svg");
  eq((await nodeIds(page))[0], "ereldra", "the last centre of this visit");
  await ctx.close();
});

await check("keyboard · one tab stop, arrows between people, + / − expand and collapse, Enter opens, Esc closes", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/ereldra");
  await page.focus("[data-node='ereldra']");
  const active = () => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-node"));
  await page.keyboard.press("ArrowUp");
  await settle(page);
  const up = await active();
  assert(up && up !== "ereldra", `ArrowUp moved the focus (${up})`);
  eq(await page.$eval(`[data-node='${up}']`, n => n.getAttribute("tabindex")), "0", "the tab stop moves with it");
  const ids0 = (await nodeIds(page)).length;
  // Find someone with relations to show (+N) and expand them with "+".
  const expandable = await page.$eval(".cc-graph [data-node] .cc-gn-b", b => b.closest("[data-node]").getAttribute("data-node"));
  await page.focus(`[data-node='${expandable}']`);
  await page.keyboard.press("+");
  await settle(page);
  assert((await nodeIds(page)).length > ids0, "+ expands");
  eq(await active(), expandable, "the focus stays on the node");
  await page.keyboard.press("-");
  await settle(page);
  eq((await nodeIds(page)).length, ids0, "− collapses");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".cc-graph-panel");
  await page.focus(`[data-node='${expandable}']`);
  await page.keyboard.press("Escape");
  await settle(page);
  eq(await page.$(".cc-graph-panel"), null, "Esc closes the card");
  eq(await active(), expandable, "and the focus stays");
  await page.keyboard.press("Home");
  await settle(page);
  eq(await active(), "ereldra", "Home: the centre");
  await ctx.close();
});

await check("keyboard · 1366: the graph's controls are never hidden behind the sticky search when Tab reaches them", async () => {
  const { ctx, page } = await open({ viewport: { width: 1366, height: 768 } }, "#/characters/graph/ereldra");
  for (const [i, key] of [[0, "Tab"], [1, "Shift+Tab"], [2, "Shift+Tab"]]) {
    // Scrolled so the control sits exactly under the bar, the focus just before (or after) it.
    const name = await page.evaluate(([i, back]) => {
      const main = document.querySelector(".cc-main"), ctl = main.querySelectorAll(".cc-graph-bar select, .cc-graph-bar button, .cc-graph-bar input")[i];
      main.scrollTop = 0; main.scrollTop = ctl.getBoundingClientRect().top - main.getBoundingClientRect().top - 10;
      const all = [...main.querySelectorAll("a[href],button,input,select,summary,[tabindex='0']")].filter(e => e.getClientRects().length && !e.disabled);
      all[all.indexOf(ctl) + (back ? 1 : -1)].focus({ preventScroll: true });
      return ctl.textContent.trim().slice(0, 30) || ctl.getAttribute("aria-label") || ctl.tagName;
    }, [i, key !== "Tab"]);
    await page.keyboard.press(key);
    const at = await page.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(), b = document.querySelector(".cc-main .cc-toolbar").getBoundingClientRect(); return { inBar: !!a.closest(".cc-graph-bar"), clear: r.top >= b.bottom - 0.5 }; });
    eq(at, { inBar: true, clear: true }, `control ${i} (${name})`);
  }
  await ctx.close();
});

await check("viewport · wheel zooms, a drag pans and is not a click, fit returns to the whole graph", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/sorfon");
  const box = await page.$eval(".cc-graph-vp", el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const t0 = await transform(page);
  await page.mouse.move(box.x + box.w / 2, box.y + box.h / 2);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(450);
  const t1 = await transform(page);
  assert(t1 !== t0, `wheel zoomed (${t0} → ${t1})`);
  const pel = await page.$eval("[data-node='pelor']", n => { const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.move(pel.x, pel.y);
  await page.mouse.down();
  await page.mouse.move(pel.x + 60, pel.y + 40, { steps: 6 });
  await page.mouse.up();
  await settle(page);
  assert(await transform(page) !== t1, "dragged");
  eq(await page.$(".cc-graph-panel"), null, "a drag that started on a person did not select them");
  await page.click(".cc-zbtn[aria-label='Ajustar a la vista']");
  await settle(page);
  const tf = await transform(page);
  const s = +/scale\(([\d.]+)\)/.exec(tf)[1];
  assert(s <= 1, `fitted (${tf})`);
  await ctx.close();
});

await check("search · the Characters field lights matches in the graph and offers to centre on the others", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/sorfon");
  await page.fill(".cc-toolbar input[type=search]", "pelor");
  await settle(page);
  assert(await page.$("[data-node='pelor'].is-match"), "Pelor lit");
  assert(await page.$("[data-node='dargan'].is-dim"), "the rest dimmed");
  assert(/^\d+ de \d+ coincidencias? (está|están) en el grafo/.test(await page.textContent(".cc-graph-find .cc-results-t")), "count");
  await page.fill(".cc-toolbar input[type=search]", "ashardalon");
  await settle(page);
  await page.click(".cc-graph-find button:has-text('Centrar en Ashardalon')");
  await page.waitForFunction(() => location.hash === "#/characters/graph/ashardalon");
  eq((await nodeIds(page))[0], "ashardalon", "centred");
  await ctx.close();
});

await check("language · EN keeps the route, the centre and the expansion; the interface follows", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/ereldra");
  await page.click("[data-node='elias']");
  await page.click(".cc-graph-panel button:has-text('Expandir')");
  await settle(page);
  const ids = await nodeIds(page);
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  eq(await hashOf(page), "#/characters/graph/ereldra", "route kept");
  eq(await nodeIds(page), ids, "same people");
  assert(await page.isVisible(".cc-modes button:has-text('Graph')"), "switch in English");
  assert(await page.isVisible(".cc-graph-bar button:has-text('Filters')"), "bar in English");
  assert(await page.isVisible(".cc-graph-panel button:has-text('Collapse')"), "the card too");
  const text = await page.textContent(".cc-graph");
  ["Filtros", "Restablecer vista", "Contraer", "Abrir ficha", "Leyenda"].forEach(w => assert(!text.includes(w), `"${w}" left in Spanish`));
  await ctx.close();
});

await check("character page · “See in the graph” when there are relations; the classified ones in detail; none for the unrelated", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/character/ereldra");
  const link = await page.$(".cc-detail .cc-actrow a[href='#/characters/graph/ereldra']");
  assert(link, "the action links to the graph centred on her");
  eq((await link.textContent()).trim(), "Ver en el grafo de relaciones", "label");
  await page.click(".cc-doctabs [data-tab=relations]");
  eq((await page.$$(".cc-detail .cc-ph a[href='#/characters/graph/ereldra']")).length, 1, "and from the tab of her relationships");
  assert(/Relaciones en detalle/.test(await page.textContent(".cc-gblock > summary")), "the block lists the relations recorded in events");
  eq(await page.isVisible(".cc-gblock a[href='#/characters/event/s8_04']"), false, "folded");
  await page.click(".cc-gblock > summary");
  assert(await page.isVisible(".cc-gblock a[href='#/characters/event/s8_04']"), "with their events");
  const ties = await page.$$eval(".cc-gblock [data-tie]", ns => ns.map(n => n.getAttribute("data-tie")));
  eq(ties.length, new Set(ties).size, "each relation once");
  eq(await page.$$eval(".cc-gblock [data-tie='eskliga:2'] [data-change]", ns => ns.map(n => n.getAttribute("data-change"))), ["start", "end"], "what happened to it, in story order");
  await page.click(".cc-doctabs [data-tab=summary]");
  await page.click(".cc-detail .cc-actrow a[href='#/characters/graph/ereldra']");
  await page.waitForSelector(".cc-graph-svg");
  eq((await nodeIds(page))[0], "ereldra", "centred on her");
  await page.evaluate(() => { location.hash = "#/characters/character/gilmore"; });
  await page.waitForSelector(".cc-detail .cc-doc-h");
  eq(await page.$(".cc-detail a[href^='#/characters/graph']"), null, "nobody to show: no link");
  eq(await page.$(".cc-gblock"), null, "and no block");
  await ctx.close();
  // As recorded: the link, and each classified tie with the events that show it.
  const real = await open(DESKTOP, "#/characters/character/sorfon", { fixtures: false });
  assert(await real.page.$(".cc-detail a[href='#/characters/graph/sorfon']"), "link on real data");
  await real.page.click(".cc-doctabs [data-tab=relations]");
  await real.page.click(".cc-gblock > summary");
  assert(await real.page.$$eval(".cc-gblock [data-tie]", ns => ns.length > 5 && ns.every(n => n.querySelector("a[href*='/event/']"))), "every tie with its events");
  await real.ctx.close();
});

await check("phone 375 · the plate fits, a tap opens the card as a bottom sheet, a touch drag pans, the page and Back", async () => {
  const { ctx, page } = await open(PHONE, "#/characters/graph/ereldra");
  const w = await page.$eval(".cc-graph-plate", el => el.getBoundingClientRect().width);
  assert(w <= 375, `plate within the screen (${w})`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  assert(sw <= 375, `no sideways scroll (${sw})`);
  const hit = await page.$eval("[data-node='fungrim'] .cc-gn-hit", c => c.getBoundingClientRect().width);
  assert(hit >= 44, `44 px touch target (${hit})`);
  await page.tap("[data-node='fungrim']");
  await page.waitForSelector(".cc-graph-panel");
  const sheet = await page.$eval(".cc-graph-panel", el => { const r = el.getBoundingClientRect(), p = el.parentElement.getBoundingClientRect(); return { bottom: Math.round(p.bottom - r.bottom), w: r.width }; });
  assert(sheet.bottom < 20 && sheet.w > 300, `a bottom sheet (${JSON.stringify(sheet)})`);
  await settle(page);
  const under = await page.evaluate(() => { const r = document.querySelector(".cc-graph-panel").getBoundingClientRect(), at = y => { const e = document.elementFromPoint(r.left + r.width / 2, y); return !!(e && e.closest(".cc-graph-panel")); }; return [at(r.top + 6), at(r.bottom - 6)]; });
  eq(under, [true, true], "all of it on screen, clear of the bottom bar");
  await page.screenshot({ path: path.join(OUT, "graph-phone.png") });
  const t0 = await transform(page);
  // An empty spot of the plate (no person, no control, outside the card).
  const box = await page.$eval(".cc-graph-vp", el => {
    const r = el.getBoundingClientRect();
    for (let y = r.top + 20; y < r.bottom - 20; y += 16) for (let x = r.left + 20; x < r.right - 90; x += 16) {
      const at = document.elementFromPoint(x, y);
      if (at && el.contains(at) && !at.closest("[data-nopan],[data-node],[data-edge]")) return { x, y };
    }
    return null;
  });
  assert(box, "an empty spot to drag from");
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await touch("touchStart", box.x, box.y);
  for (let i = 1; i <= 5; i++) await touch("touchMove", box.x + i * 12, box.y + i * 10);
  await touch("touchEnd");
  await settle(page);
  assert(await transform(page) !== t0, "a one-finger drag pans");
  const tf = await transform(page);
  await page.tap(".cc-graph-panel a:has-text('Abrir ficha')");
  await page.waitForSelector(".cc-doc-h");
  eq(await hashOf(page), "#/characters/character/fungrim", "the page, full screen");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/characters/graph/ereldra");
  await page.waitForSelector(".cc-graph-panel");
  eq(await transform(page), tf, "the same view");
  await ctx.close();
});

for (const [name, view, fixtures, lang] of [["desktop 1280", DESKTOP, WORDED], ["phone 375", PHONE, WORDED], ["desktop 1280, as recorded", DESKTOP, false], ["phone 375, as recorded, in English", PHONE, false, "en"]]) await check(`legible · ${name}: at the busiest centres nobody, no name and no words on top of another; the chosen person never under the card`, async () => {
  const { ctx, page } = await open(view, "#/characters/graph/sorfon", { fixtures, lang });
  for (const c of ["sorfon", "ereldra", "mortis"]) {
    await page.evaluate(id => { location.hash = `#/characters/graph/${id}`; }, c);
    await page.waitForSelector(`[data-graph='${c}'] [data-node='${c}'].is-centre`);
    await settle(page);
    const words = await page.$$eval("[data-edge] .cc-ge-t", ts => ts.length);
    assert(words >= 3, `${c}: the ties in words (${words})`);
    eq(await clashes(page), [], `${c}, at rest`);
    await page.locator(".cc-graph-plate").screenshot({ path: path.join(OUT, `graph-${view === PHONE ? "phone" : "desktop"}-${c}${fixtures ? "" : "-recorded"}.png`) });
    for (const id of await nodeIds(page)) {
      await page.focus(`[data-node='${id}']`);
      await page.keyboard.press("Enter");
      await page.waitForFunction(id => document.querySelector(`[data-node="${id}"].is-sel`), id);
      await page.waitForTimeout(30);
      eq(await covered(page, id), [], `${c}: ${id} chosen`);
    }
    eq(await clashes(page), [], `${c}, someone chosen`);
  }
  await ctx.close();
});

await check("expand · nobody on screen changes size or place for it; those who appear are brought into view", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/sorfon");
  const w0 = await widthOf(page, "pelor");
  await page.focus("[data-node='ayante']");
  await page.keyboard.press("+");
  await settle(page);
  eq(await widthOf(page, "pelor"), w0, "the same size with Ayante's people");
  for (const id of ["ayante", "diomedes", "elias"]) eq(await covered(page, id), [], `${id} in view`);
  await page.keyboard.press("-");
  await settle(page);
  eq(await widthOf(page, "pelor"), w0, "and without them");
  await ctx.close();
});

await check("one pair, two ties · drawn apart, the ended one thin and in words; what happened, dated by the calendar; the focus goes to the tie and comes back", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/ereldra");
  const d = id => page.$eval(`[data-edge='${id}'] .cc-ge-l`, p => p.getAttribute("d"));
  assert(await d("eskliga:1") !== await d("eskliga:2"), "side by side");
  const thick = id => page.$eval(`[data-edge='${id}'] .cc-ge-l`, p => parseFloat(getComputedStyle(p).strokeWidth));
  assert(await thick("eskliga:2") < await thick("eskliga:1"), "over: a thinner line");
  eq(await page.$eval("[data-edge='eskliga:2'] .cc-ge-l", p => getComputedStyle(p).strokeDasharray), "none", "never dashed: that is suspected");
  eq(await page.$$eval("[data-edge='eskliga:2'] .cc-ge-t tspan", ts => ts.map(t => t.textContent)), ["Vínculo mágico", "terminó"], "in words");
  await page.focus("[data-node='eskliga']");
  await page.keyboard.press("Enter");
  await page.focus(".cc-gedge-btn:has-text('Vínculo mágico')");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".cc-graph-panel .cc-gchanges");
  eq(await page.evaluate(() => document.activeElement.className), "cc-gpanel-t", "the focus goes to the tie's title");
  eq(await page.$$eval(".cc-graph-panel .cc-gchanges b", bs => bs.map(b => b.textContent)), ["Empezó", "Terminó"], "what happened");
  eq(await page.$$eval(".cc-graph-panel .cc-gchange-t", ps => ps.map(p => p.textContent)), ["Empezó · 11 Misuthar 867 · registrado como «40 Horisal 867»", "Terminó · 11 Misuthar 867 · registrado como «40 Horisal 867»"], "dated by the calendar, with what the log says");
  assert(/Vínculo mágico de Eskeliga sobre Ereldra/.test(await page.textContent(".cc-graph-panel")), "the direction in a sentence");
  await page.click(".cc-graph-panel .cc-gchanges .cc-evrow");
  await page.waitForSelector(".cc-detail .cc-doc-h");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/characters/graph/ereldra");
  await settle(page);
  assert(await page.$(".cc-graph-panel .cc-gchanges"), "Back from an event: the same tie open");
  await page.focus(".cc-gpanel-t");
  await page.keyboard.press("Escape");
  await settle(page);
  eq(await page.$(".cc-graph-panel"), null, "Esc closes it");
  eq(await activeNode(page), "eskliga", "back on the person");
  // A click without a press (a screen reader's) after pressing somewhere else is still a click.
  await page.mouse.click(...await page.$eval(".cc-graph-vp", el => { const r = el.getBoundingClientRect(); return [r.right - 12, r.bottom - 12]; }));
  await page.evaluate(() => document.querySelector("[data-node='elias']").dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await settle(page);
  eq(await page.textContent(".cc-graph-panel h3"), "Elías", "chosen");
  // Her own page says the same of each: one tie is over, the other is not.
  await page.goto(BASE + "#/characters/character/ereldra/relations");
  await page.waitForSelector(".cc-detail .cc-doc-h");
  const kinds = await page.$$eval(".cc-ptie[href$='/character/eskliga']", as => as.map(a => `${a.closest("[data-grp]").querySelector("h3").textContent}: ${a.textContent}`.replace(/\s+/g, " ")));
  assert(kinds.some(x => /Vínculo mágico · terminó/.test(x)) && kinds.some(x => /^Enemistades: /.test(x) && !/terminó/.test(x)), `the character's page: ${kinds}`);
  await ctx.close();
});

// Ties with a history of every kind, a hypothesis confirmed and one ruled out, one only a log records.
const STORIED = (() => {
  const people = JSON.parse(NPCS), rel = (owner, target) => people.find(p => p.id === owner).relations.find(r => r.id === target), at = (kind, eventId) => ({ eventId, kind });
  Object.assign(rel("melissa", "sorfon"), { type: "romance", changes: [at("start", "s16_15"), at("nature", "s16_16"), at("strengthen", "s16_17")] });
  Object.assign(rel("gerard-cousland", "sorfon"), { type: "family", certainty: "suspected", eventIds: ["s12_06"], changes: [at("refute", "s16_07")] });
  Object.assign(rel("aldis", "sorfon"), { type: "binding", certainty: "suspected", changes: [at("confirm", "s14_08")] });
  Object.assign(rel("locus", "sorfon"), { type: "protection", role: "protector", certainty: "suspected", sessions: [11] });
  return { "data/npcs.json": JSON.stringify(people), "data/characters.json": PCS };
})();

await check("history · from the person's card to the tie, what happened first, each change to its event; a hypothesis confirmed, ruled out, still open; a log as the source", async () => {
  for (const [name, view] of [["phone", PHONE], ["desktop", DESKTOP]]) {
    const { ctx, page } = await open(view, "#/characters/graph/sorfon", { fixtures: STORIED });
    const words = id => page.$$eval(`[data-edge='${id}'] .cc-ge-t tspan`, ts => ts.map(t => t.textContent)), cls = id => page.$eval(`[data-edge='${id}']`, e => ["is-suspected", "is-refuted", "is-past"].filter(c => e.classList.contains(c)));
    eq([await words("gerard-cousland:0"), await cls("gerard-cousland:0")], [["Familia", "se descartó"], ["is-refuted"]], `${name}: ruled out, no question mark left`);
    eq([await words("aldis:0"), await cls("aldis:0")], [["Vínculo mágico"], []], `${name}: confirmed, drawn like any other`);
    eq([await words("locus:0"), await cls("locus:0")], [["Protección ?"], ["is-suspected"]], `${name}: still open`);
    // The card says the last thing that happened and opens the tie.
    await page.evaluate(() => document.querySelector("[data-node='melissa']").dispatchEvent(new MouseEvent("click", { bubbles: true })));
    const tie = page.locator(".cc-graph-panel .cc-gedge-btn[data-tie='melissa:1'], .cc-graph-panel .cc-gedge-btn[data-tie='melissa:0']").first();
    assert(/Se fortaleció · Sesión 16/.test((await tie.textContent()).replace(/\u00a0/g, " ")), `${name}: the last change on the card (${await tie.textContent()})`);
    const box = await tie.boundingBox(); assert(box.height >= 44, `${name}: a full target (${box.height})`);
    await settle(page);
    assert(await page.evaluate(() => { const b = document.querySelector(".cc-graph-panel .cc-gedge-btn").getBoundingClientRect(), p = document.querySelector(".cc-graph-panel").getBoundingClientRect(); return b.bottom <= p.bottom; }), `${name}: without scrolling the card`);
    await tie.click();
    await page.waitForSelector(".cc-graph-panel .cc-gchanges");
    eq(await page.$$eval(".cc-graph-panel .cc-gchanges b", bs => bs.map(b => b.textContent)), ["Empezó", "Cambió de naturaleza: romance", "Se fortaleció"], `${name}: in story order`);
    eq(await page.$$eval(".cc-graph-panel .cc-gchanges .cc-evrow", as => as.map(a => a.getAttribute("href"))), ["s16_15", "s16_16", "s16_17"].map(id => `#/characters/event/${id}`), `${name}: each to its event`);
    assert(await page.evaluate(() => { const a = document.querySelector(".cc-graph-panel .cc-gchanges"), b = document.querySelector(".cc-graph-panel .cc-gpanel-side"); return !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); }), `${name}: what happened before the words of each page`);
    await page.click(".cc-gpanel-x");
    // The same for every tie on the plate, below it.
    await page.click(".cc-graph-hist summary");
    const order = await page.$$eval(".cc-graph-hist .cc-evrow", as => as.map(a => a.getAttribute("href").split("/").pop()));
    eq(order, ["s14_08", "s16_07", "s16_15", "s16_16", "s16_17"], `${name}: the plate's history, in story order`);
    // Before the tie turned into a romance it is never called one.
    const told = await page.$$eval(".cc-graph-hist [data-of='melissa:1'], .cc-graph-hist [data-of='melissa:0']", ls => ls.map(l => [l.querySelector(".cc-gchange-p").textContent, l.querySelector("b").textContent, /cuando era de otro tipo/.test(l.textContent)]));
    eq(told, [["Melissa ↔ Sorfon", "Empezó", true], ["Melissa ↔ Sorfon · Romance", "Cambió de naturaleza: romance", false], ["Melissa ↔ Sorfon · Romance", "Se fortaleció", false]], `${name}: its kind only from the change on`);
    // A tie only a log says leads to that session.
    await page.evaluate(() => document.querySelector("[data-edge='locus:0'] .cc-ge-hit").dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await page.waitForSelector(".cc-graph-panel a[href='#/characters/session/11']");
    await page.click(".cc-graph-legend:not(.cc-graph-hist) summary");
    assert(/La flecha sale de quien hace lo que dice la palabra/.test(await page.textContent(".cc-gleg")) && await page.$(".cc-gleg-i.is-refuted"), `${name}: the legend says how to read the arrows, and the dots when there are some`);
    // The same on the person's own page.
    await page.evaluate(() => { location.hash = "#/characters/character/melissa/relations"; });
    await page.waitForSelector(".cc-detail .cc-gblock");
    await page.click(".cc-detail .cc-gblock summary");
    const own = page.locator(".cc-gblock-r", { hasText: "Sorfon" }).first();
    assert(!/Romance/.test(await own.locator("h3").textContent()), `${name}: her page does not head it by what it only became later`);
    eq(await own.locator(".cc-gchange-t").evaluateAll(ps => ps.map(p => [p.querySelector("b").textContent, /cuando era de otro tipo/.test(p.textContent)])), [["Empezó", true], ["Cambió de naturaleza: romance", false], ["Se fortaleció", false]], `${name}: and says when it became one`);
    await ctx.close();
  }
});

await check("Spanish · names with an article inside a sentence; a family in the words recorded for it", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/melissa", { fixtures: false });
  const panel = async (centre, tie) => {
    await page.evaluate(c => { location.hash = `#/characters/graph/${c}`; }, centre);
    await page.waitForSelector(`[data-graph='${centre}'] [data-edge='${tie}']`);
    await page.evaluate(id => document.querySelector(`[data-edge='${id}'] .cc-ge-hit`).dispatchEvent(new MouseEvent("click", { bubbles: true })), tie);
    await page.waitForSelector(".cc-graph-panel .cc-gpanel-side");
    return page.textContent(".cc-graph-panel");
  };
  const dog = await panel("melissa", "melissas-blink-dog:0");
  assert(/Servicio del perro intermitente de Melissa a Melissa/.test(dog) && /En la ficha del perro intermitente de Melissa/.test(dog), dog);
  const raven = await panel("mortis", "raven-queen:0");
  assert(/Patronazgo de la Reina Cuervo sobre Mortis/.test(raven) && /En la ficha de la Reina Cuervo/.test(raven), raven);
  const father = await panel("sorfon", "dargan:0");
  assert(/Dargan → Sorfon/.test(father) && /Su padre adoptivo/.test(father) && !/madre o padre/.test(father), father);
  await ctx.close();
});

await check("touch · on a phone every name and button that stands alone answers over 44 px, and none over another's", async () => {
  // What answers to a finger around the middle of each, point by point.
  const small = (page, q) => page.evaluate(q => [...document.querySelectorAll(q)].filter(e => e.getClientRects().length && !e.disabled).map(e => {
    e.scrollIntoView({ block: "center" });
    const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, own = (px, py) => { const t = document.elementFromPoint(px, py); return !!t && (t === e || e.contains(t)); };
    const reach = (dx, dy) => { let n = 0; while (n < 60 && own(x + dx * (n + 1), y + dy * (n + 1))) n++; return n; };
    return own(x, y) ? [e.textContent.trim().slice(0, 30), reach(-1, 0) + reach(1, 0) + 1, reach(0, -1) + reach(0, 1) + 1] : [e.textContent.trim().slice(0, 30), 0, 0];
  }).filter(r => r[1] < 43 || r[2] < 43), q);          // 44 px less the pixel the edges may lose
  for (const width of [375, 390]) {
    const { ctx, page } = await open({ ...PHONE, viewport: { width, height: 812 } }, "#/characters/graph/ereldra", { fixtures: false });
    await page.evaluate(() => document.querySelectorAll(".cc-graph details").forEach(d => { d.open = true; }));
    eq(await small(page, ".cc-graph a, .cc-graph button, .cc-graph summary"), [], `${width}: the graph's page, unfolded`);
    await page.click(".cc-graph-bar button:has-text('Filtros')");
    await page.waitForTimeout(300);                                           // the sheet has come up
    eq(await small(page, ".cc-sheet button"), [], `${width}: the filters, a sheet with its two buttons`);
    await page.click(".cc-sheet-h button"); await page.waitForSelector(".cc-sheet", { state: "detached" });
    await page.evaluate(() => document.querySelector("[data-node='ashardalon']").dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await page.waitForSelector(".cc-graph-panel");
    eq(await small(page, ".cc-graph-panel a, .cc-graph-panel button"), [], `${width}: a person's card`);
    await page.click(".cc-graph-panel .cc-gedge-btn");
    await page.waitForSelector(".cc-graph-panel .cc-gpanel-side");
    eq(await small(page, ".cc-graph-panel a, .cc-graph-panel button"), [], `${width}: a tie`);
    await page.evaluate(() => { location.hash = "#/characters/character/ereldra/relations"; });
    await page.waitForSelector(".cc-detail .cc-gblock");
    await page.click(".cc-detail .cc-gblock summary");
    eq(await small(page, ".cc-gblock a, .cc-gblock summary"), [], `${width}: the block on a page`);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}: nothing sideways`);
    await ctx.close();
  }
});

await check("phone · the centre, the filters and the whole graph on the first screen: nobody cut, nothing sideways; 320 px and a low window too", async () => {
  const { ctx, page } = await open(PHONE, "#/characters/graph/sorfon", { fixtures: false });
  for (const c of ["sorfon", "ereldra", "mortis"]) {
    await page.evaluate(id => { location.hash = `#/characters/graph/${id}`; }, c);
    await page.waitForSelector(`[data-graph='${c}'] [data-node='${c}'].is-centre`);
    await settle(page);
    for (const id of await nodeIds(page)) eq(await covered(page, id), [], `${c}: ${id} at rest`);
    const seen = await page.evaluate(() => { const R = q => document.querySelector(q).getBoundingClientRect(), top = R(".cc-main .cc-toolbar").bottom, end = R(".cc-main").bottom; return [".cc-graph-bar", ".cc-graph-plate"].map(q => R(q).top >= top - 0.5 && R(q).bottom <= end + 0.5); });
    eq(seen, [true, true], `${c}: the bar and the plate on screen`);
    const px = await page.$eval(".cc-gn-l", n => n.getBoundingClientRect().height ? parseFloat(getComputedStyle(n).fontSize) * n.getScreenCTM().a : 0);
    assert(px >= 10, `${c}: names of ${px.toFixed(1)} px`);
  }
  assert(/Tocá|tocá/.test(await page.textContent(".cc-graph-hint")), "the hint speaks of touch");
  await ctx.close();
  for (const [w, h] of [[320, 568], [320, 256]]) {
    const small = await open({ ...PHONE, viewport: { width: w, height: h } }, "#/characters/graph/sorfon", { fixtures: false });
    assert(await small.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector(".cc-main").scrollWidth <= document.querySelector(".cc-main").clientWidth), `${w}×${h}: nothing sideways`);
    const across = await small.page.$$eval(".cc-graph [data-node]", ns => { const v = document.querySelector(".cc-graph-vp").getBoundingClientRect(); return ns.filter(n => { const r = n.querySelector(".cc-gn-l").getBoundingClientRect(); return r.left < v.left - 1 || r.right > v.right + 1; }).map(n => n.dataset.node); });
    eq(across, [], `${w}×${h}: no name cut at the sides`);
    eq(await small.page.$$eval(".cc-graph-bar select, .cc-graph-bar button", bs => bs.filter(b => { const r = b.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).length), 0, `${w}×${h}: full targets`);
    await small.ctx.close();
  }
});

await check("arrows · no word, name nor «+N» on an arrowhead, at every centre, on a computer and on a phone", async () => {
  for (const [name, view] of [["1280", DESKTOP], ["375", PHONE]]) {
    const { ctx, page } = await open(view, "#/characters/graph/percy", { fixtures: false });
    const centres = await page.$$eval(".cc-graph-pick option", os => os.map(o => o.value).filter(Boolean)), hidden = [];
    let heads = 0;
    for (const c of centres) {
      await page.evaluate(id => { location.hash = `#/characters/graph/${id}`; }, c);
      await page.waitForSelector(`[data-graph='${c}'] [data-node='${c}'].is-centre`);
      const r = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll(".cc-graph .cc-ge-t, .cc-graph .cc-gn-l, .cc-graph .cc-gn-b circle")].map(e => [e.textContent, e.getBoundingClientRect()]), bad = [];
        const lines = [...document.querySelectorAll(".cc-graph [data-edge] .cc-ge-l[marker-end]")];
        lines.forEach(l => {
          const len = l.getTotalLength(), m = l.getScreenCTM(), pts = [1, 5, 9].map(k => l.getPointAtLength(len - k)).map(p => [p.x * m.a + m.e, p.y * m.d + m.f]);
          const on = boxes.find(([, b]) => pts.filter(([x, y]) => x > b.left + 1 && x < b.right - 1 && y > b.top + 2 && y < b.bottom - 2).length >= 2);
          if (on) bad.push(`${l.parentNode.dataset.edge} under ${on[0] || "a «+N»"}`);
        });
        return { n: lines.length, bad };
      });
      heads += r.n; hidden.push(...r.bad.map(x => `${c}: ${x}`));
    }
    assert(heads > 50, `${name}: ${heads} arrows`);
    eq(hidden, [], `${name}: hidden heads`);
    await ctx.close();
  }
});

await check("crowd · 40 ties around one centre: nobody and no name on another, the graph fits, the filters narrow it", async () => {
  const people = JSON.parse(NPCS), hub = people.find(p => p.id === "pike"), kinds = ["family", "friend", "ally", "enemy"];
  people.forEach(p => { if (p.relations) p.relations = p.relations.filter(r => r.id !== "pike"); });
  hub.relations = people.filter(p => p.id !== "pike").slice(0, 40).map((p, i) => ({ id: p.id, label: "a", reverseLabel: "b", type: kinds[i % 4] }));
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/pike", { fixtures: { "data/npcs.json": JSON.stringify(people), "data/characters.json": PCS } });
  eq((await nodeIds(page)).length, 41, "everybody drawn");
  eq((await clashes(page)).filter(x => !/cc-ge-t/.test(x)), [], "nobody on anybody");
  await page.click(".cc-zbtn[aria-label='Ajustar a la vista']");
  await settle(page);
  for (const id of await nodeIds(page)) eq((await covered(page, id)).filter(x => x !== ".cc-graph-ctl"), [], `${id} on the plate once fitted`);
  await page.click(".cc-graph-bar button:has-text('Filtros')");
  await page.click(".cc-graph-filters .cc-gchip:has-text('Enemistad')");
  await settle(page);
  eq((await nodeIds(page)).length, 11, "one kind of tie: ten people");
  await ctx.close();
});

await check("list · the same people and the same ties as drawn, with and without filters; each filter offered leaves something", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/ereldra", { fixtures: WORDED });
  await page.click(".cc-graph-alt summary");
  const both = () => page.evaluate(() => {
    const all = (q, k) => [...document.querySelectorAll(q)].map(n => n.dataset[k]).sort(), c = document.querySelector("[data-graph]").dataset.graph;
    return { people: [all("#cc-graph-list [data-person]", "person").concat(c).sort(), all(".cc-graph [data-node]", "node")], ties: [all("#cc-graph-list [data-tie]", "tie"), all(".cc-graph [data-edge]", "edge")] };
  });
  const same = async what => { const b = await both(); eq(b.people[0], b.people[1], `${what}: people`); eq(b.ties[0], b.ties[1], `${what}: ties`); return b.ties[1].length; };
  assert(await same("no filters") > 5, "some ties");
  await page.click(".cc-graph-bar button:has-text('Filtros')");
  const chips = await page.$$(".cc-graph-filters .cc-gchip");
  assert(chips.length > 6, `filters offered (${chips.length})`);
  for (let i = 0; i < chips.length; i++) {
    const chip = page.locator(".cc-graph-filters .cc-gchip").nth(i), name = await chip.textContent();
    await chip.click();
    await page.waitForTimeout(60);
    assert(await same(name) > 0, `${name} leaves something`);
    await page.click(".cc-graph-filters button:has-text('Borrar filtros')");
    await page.waitForTimeout(60);
  }
  await ctx.close();
});

// Every name, word, figure and seal of the small map, and which of them lie on another's (a touch of `slack` px is none).
const mapHits = (page, slack) => page.evaluate(max => {
  const all = [...document.querySelectorAll(".cc-mm-nm, .cc-mm-w, .cc-mm-n .cc-fig, .cc-mm-c .cc-fig, .cc-mm-k")].map(e => ({ of: e.closest(".cc-mm-n") || e, say: e.textContent, r: e.getBoundingClientRect() })), out = [];
  all.forEach((a, i) => all.slice(i + 1).forEach(b => { const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (a.of !== b.of && x > max && y > max) out.push(`${a.say} × ${b.say} ${x.toFixed()}×${y.toFixed()}`); }));
  return out;
}, slack);

await check("small map · whole on a phone under its bars; every tie also in the list; a person of two ties or none has none", async () => {
  const phone = { ...PHONE, viewport: { width: 390, height: 699 } }, es = await open(phone, "#/characters/character/sorfon/relations", { fixtures: false }), en = await open(phone, "#/characters/character/sorfon/relations", { fixtures: false, lang: "en" });
  for (const [id, lang] of [["sorfon", "es"], ["ereldra", "es"], ["raven-queen", "es"], ["mortis", "es"], ["elias", "es"], ["sorfon", "en"], ["ereldra", "en"]]) {
    const { page } = lang === "en" ? en : es;
    await page.evaluate(i => { location.hash = `#/characters/character/${i}/relations`; }, id);
    await page.waitForFunction(i => location.hash.includes(i) && document.querySelector(".cc-mm") && document.querySelector(`.cc-prof-p[data-blk=relations]`), id);
    await settle(page);
    const box = await page.evaluate(() => { const R = q => document.querySelector(q).getBoundingClientRect(), mm = R(".cc-mm"), free = R(".cc-bottom").top - 57 - R(".cc-doctabs").height;
      return { h: mm.height, free, side: document.documentElement.scrollWidth - innerWidth, n: document.querySelectorAll(".cc-mm-n").length }; });
    assert(box.h <= box.free, `${id} ${lang}: ${box.h} px of ${box.free}`); eq(box.side, 0, `${id}: nothing sideways`);
    assert(box.n >= 3 && box.n <= 6, `${id}: ${box.n} people`);
    eq(await mapHits(page, 1), [], `${id} ${lang}: nobody on anybody`);
    // The drawing is never the only way: its people are links with a name and a word, and the list has every tie.
    const said = await page.$$eval(".cc-mm li a", as => as.map(a => [a.getAttribute("href"), a.querySelector(".cc-mm-nm").textContent, [...a.querySelectorAll(".cc-mm-w")].every(w => w.textContent.trim())]));
    const listed = await page.$$eval(".cc-ptie", as => as.map(a => a.getAttribute("href")));
    assert(said.every(([href, name, words]) => name && words && listed.includes(href)), `${id}: ${JSON.stringify(said)}`);
    eq(await page.$$eval(".cc-mm-in svg, .cc-mm-s", es => es.every(e => e.closest("[aria-hidden=true]"))), true, "lines and seals are only drawn");
  }
  await en.ctx.close();
  for (const id of ["percy", "gilmore"]) {
    const { page } = es;
    await page.evaluate(i => { location.hash = `#/characters/character/${i}`; }, id); await page.waitForFunction(i => location.hash.endsWith(i), id); await settle(page);
    if (await page.$(".cc-doctabs [data-tab=relations]")) { await page.click(".cc-doctabs [data-tab=relations]"); await settle(page); assert(await page.$(".cc-ptie .cc-fig"), `${id}: tiles with their figures`); }
    eq(await page.$(".cc-mm"), null, `${id}: no map`);
  }
  await es.ctx.close();
});

await check("small map · «+N more» stays where it is with the focus on it, whole at 320 px, still as it was after a visit elsewhere", async () => {
  const { ctx, page } = await open({ ...PHONE, viewport: { width: 320, height: 640 } }, "#/characters/character/sorfon/relations", { fixtures: false });
  await page.waitForSelector(".cc-mm-k");
  const at = () => page.$eval(".cc-mm-k", b => { const r = b.getBoundingClientRect(); return [r.right, r.top, r.width >= 44 && r.height >= 44].map(x => (typeof x === "number" ? Math.round(x) : x)); });
  await page.focus(".cc-mm-k"); await settle(page);
  const before = await at(), top = await page.$eval(".cc-mm", e => Math.round(e.getBoundingClientRect().top));
  eq(before[2], true, "44 px"); eq(await page.textContent(".cc-mm-k"), "+3 más", "how many more"); eq(await page.getAttribute(".cc-mm-k", "aria-expanded"), "false", "shut");
  eq(await mapHits(page, 7), [], "at 320 px nobody on anybody");
  await page.keyboard.press("Enter"); await settle(page);
  eq([await at(), await page.$eval(".cc-mm", e => Math.round(e.getBoundingClientRect().top))], [before, top], "it did not move, nor what is over it");
  eq(await page.evaluate(() => [document.activeElement.className, document.activeElement.getAttribute("aria-expanded"), document.querySelectorAll(".cc-mm-n").length]), ["cc-mm-k", "true", 9], "the focus is still on it, everyone is there");
  eq(await page.$$eval(".cc-mm-s", ss => { const c = ss.map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; }); return c.some((a, i) => c.slice(i + 1).some(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < a[2])); }), false, "no seal on another");
  eq(await page.$eval("[data-blk=relations]>.cc-ph", h => { const a = h.querySelector(".cc-ph-t").getBoundingClientRect(), b = h.querySelector(".cc-ph-e").getBoundingClientRect(); return b.top < a.bottom; }), true, "the way to the graph, beside the heading");
  await page.keyboard.press("Tab");
  eq(await page.evaluate(() => document.activeElement.closest(".cc-mm-n") !== null), true, "then the people");
  await page.evaluate(() => { location.hash = "#/characters/character/percy"; }); await settle(page);
  await page.goBack(); await page.waitForSelector(".cc-mm-k"); await settle(page);
  eq(await page.$$eval(".cc-mm-n", ns => ns.length), 9, "as it was left");
  eq(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, "nothing sideways");
  await ctx.close();
});

await check("small map · a tie in doubt dashed, with «?» and in words; the reduced motion; without the feature's map, the list alone", async () => {
  const { ctx, page } = await open({ ...DESKTOP, reducedMotion: "reduce" }, "#/characters/character/mortis/relations", { fixtures: false });
  await page.waitForSelector(".cc-mm");
  const dash = await page.$$eval(".cc-mm-l", ls => ls.map(l => [l.classList.contains("is-suspected"), getComputedStyle(l).strokeDasharray !== "none"]));
  assert(dash.some(d => d[0]) && dash.every(d => d[0] === d[1]), "dashed: only what is suspected");
  assert(await page.$$eval(".cc-mm li a", as => as.some(a => /\?/.test(a.textContent) && /sin confirmar/.test(a.textContent))), "said, not only drawn");
  eq(await page.evaluate(() => document.getAnimations().length), 0, "nothing moves");
  // Beside the list where the page is wide; every tie of the tab in it, a line each.
  eq(await page.evaluate(() => { const a = document.querySelector(".cc-mm").getBoundingClientRect(), b = document.querySelector(".cc-tiegrps").getBoundingClientRect(); return a.right < b.left && Math.abs(a.top - b.top) < 2; }), true, "side by side");
  // A page without the graph's map (an older or missing file): the list, with its figures, and the summary's bonds.
  await page.route("**/js/chronicle-graph*.js", r => r.fulfill({ status: 200, contentType: "text/javascript", body: "" })); await page.reload(); await page.waitForSelector(".cc-ptie");
  eq([await page.$(".cc-mm"), await page.$$eval(".cc-ptie", ts => ts.length > 0 && ts.every(t => t.querySelector(".cc-fig")))], [null, true], "the list alone");
  await page.click(".cc-doctabs [data-tab=summary]"); await settle(page);
  assert(await page.$$eval(".cc-bond", bs => bs.length >= 3 && bs.every(b => b.textContent.trim())), "the bonds, by name");
  await ctx.close();
});

await check("summary · the ties with what each is; the last a log notes of whom no battle records; no alias the name already says; no name cut in two", async () => {
  const { ctx, page } = await open({ viewport: { width: 1440, height: 900 } }, "#/characters/character/sorfon", { fixtures: false });
  await page.waitForSelector(".cc-bond");
  const map = await page.$$eval(".cc-bond", bs => bs.map(b => [b.getAttribute("href"), [...b.querySelectorAll(".cc-mm-w")].map(w => w.textContent)]));
  eq(map.length, 6, "six"); assert(map.every(x => x[1].length && x[1].every(Boolean)), "each with its words");
  await page.click(".cc-doctabs [data-tab=relations]"); await page.waitForSelector(".cc-mm");
  eq((await page.$$eval(".cc-mm li a", as => as.map(a => a.getAttribute("href")))).sort(), map.map(x => x[0]).sort(), "the same six as the map");
  const on = async id => { await page.evaluate(i => { location.hash = `#/characters/character/${i}`; }, id); await page.waitForFunction(i => location.hash.endsWith(i), id); await settle(page); return (await page.textContent(".cc-detail .cc-prof")).replace(/\s+/g, " "); };
  let says = await on("gilmore");
  assert(/Lo último registrado/.test(says) && /Registro de la sesión 1(?!\d)/.test(says), `the latest log: ${says}`);
  says = await on("tessa"); assert(!/Tessa(?! \(\?\))/.test(says.split("También registrado como")[1] || ""), `only the other names: ${says}`);
  assert(/También registrado como ?La suma sacerdotisa de Sarenrae/.test(says), says);
  assert(!/También registrado como/.test(await on("pike")), "Pike Trickfoot: «Pike» is no other name");
  assert(/Después, Sesión 1\d/.test(await on("elias")), "whom a battle records: as before");
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 }); await on("haftifaflmorhen"); await on("torog");
    eq(await page.$$eval(".cc-bond-n", ns => ns.filter(n => /Haftifaflmorhen/.test(n.textContent)).map(n => n.getClientRects().length + Math.round(n.offsetHeight / parseFloat(getComputedStyle(n).lineHeight)))), [2], `${width}: the name on one line`);
  }
  await ctx.close();
});

await check("small map · in the Taller's preview: the draft's people, and nothing on it leads anywhere", async () => {
  const { ctx, page } = await open({ viewport: { width: 1440, height: 900 } }, "#/characters", { fixtures: false });
  await page.evaluate(() => { location.hash = "#/taller/character/sorfons-mother"; });
  const name = page.locator(".cc-main input[type=text], .cc-main input:not([type])").first();
  await name.fill("Elira del borrador"); await page.waitForTimeout(900);
  await page.evaluate(() => { location.hash = "#/taller/character/sorfon"; });
  await page.waitForSelector(".cc-detail .cc-mm"); await settle(page);
  assert((await page.textContent(".cc-detail .cc-mm")).includes("Elira del borrador"), "the draft's name");
  await page.click(".cc-detail .cc-mm li a"); await page.click(".cc-detail .cc-mm-k"); await settle(page);
  eq([await page.evaluate(() => location.hash), await page.$$eval(".cc-detail .cc-mm-n", ns => ns.length)], ["#/taller/character/sorfon", 6], "inert");
  await ctx.close();
});

await check("small phones · nobody starts under the zoom buttons, at any centre, and the centre is in sight", async () => {
  for (const [width, height] of [[320, 640], [360, 640], [375, 667], [390, 699]]) {
    const { ctx, page } = await open({ ...PHONE, viewport: { width, height } }, "#/characters/graph/sorfon", { fixtures: false });
    const centres = await page.$$eval(".cc-graph-pick option", os => os.map(o => o.value).filter(Boolean)), under = [];
    for (const c of centres) {
      await page.evaluate(id => { location.hash = `#/characters/graph/${id}`; }, c);
      await page.waitForSelector(`[data-graph='${c}'] [data-node='${c}'].is-centre`); await page.waitForTimeout(50);
      under.push(...await page.evaluate(id => { const R = e => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
        const btn = [...document.querySelectorAll(".cc-graph-ctl button")].map(R), plate = R(document.querySelector(".cc-graph-plate")), mid = R(document.querySelector(".cc-gn.is-centre .cc-gn-ring"));
        return [...document.querySelectorAll(".cc-graph-plate [data-node]")].filter(n => btn.some(b => hit(R(n.querySelector(".cc-gn-shape, .cc-gn-rim")), b) || hit(R(n.querySelector(".cc-gn-l")), b))).map(n => `${id}: ${n.dataset.node}`).concat(mid.bottom <= plate.bottom && mid.top >= plate.top ? [] : [`${id}: not in sight`]); }, c));
    }
    assert(centres.length > 30, `${centres.length} centres`); eq(under, [], `${width}×${height}`);
    await ctx.close();
  }
});

await browser.close();
server.close();
if (errors.length) { console.log("\nPage errors:\n  " + [...new Set(errors)].join("\n  ")); results.push(["FAIL", "no page errors"]); }
const failed = results.filter(r => r[0] === "FAIL");
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
