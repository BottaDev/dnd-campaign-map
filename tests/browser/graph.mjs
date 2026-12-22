// Browser tests of the relationship graph (#/characters/graph) — run by tests/browser/features.mjs (npm run test:browser),
// or alone: node tests/browser/graph.mjs (from PowerShell/cmd on Windows). Desktop 1280 px and phone 375 px: the List |
// Graph switch, deep links, the centre's real relations, expand / collapse, filters and clearing them, arrowheads and
// dashed suspected lines, the card and the edge panel, the keyboard path, wheel / drag / touch, Back restoring the
// expansion, zoom, selection and filters, the language switch, the character page's link and block, the list unchanged.
// The classified relations are fixtures served through page.route (data/ is never written). Screenshots → test-results/.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "test-results");
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".css": "text/css", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

// The real npcs.json with a few relations classified as the plan proposes (fixtures: D10 is still with the DM).
const npcs = JSON.parse(fs.readFileSync(path.join(ROOT, "data/npcs.json"), "utf8"));
const relOf = (owner, target) => npcs.find(p => p.id === owner).relations.find(r => r.id === target);
Object.assign(relOf("diomedes", "ayante"), { type: "mentorship", role: "student", eventIds: ["s1_03"] });
Object.assign(relOf("fungrim", "ashardalon"), { type: "patronage", role: "patron", certainty: "suspected", eventIds: ["s13_03"] });
Object.assign(relOf("ashardalon", "ereldra"), { type: "patronage", role: "warlock", eventIds: ["s8_04", "s12_05"] });
Object.assign(relOf("fungrim", "ereldra"), { type: "friend" });
Object.assign(relOf("elias", "ereldra"), { type: "enemy", role: "target" });
const NPCS = JSON.stringify(npcs);

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge", headless: true });
const results = [], errors = [];
async function check(name, fn) {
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
  if (fixtures) await ctx.route("**/data/npcs.json", r => r.fulfill({ status: 200, contentType: "application/json", body: NPCS }));
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`${hash}: ${e.message}`));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(`${hash}: ${m.text()}`); });
  page.on("response", r => { if (r.status() >= 400 && !/favicon.ico$/.test(r.url())) errors.push(`${hash}: ${r.status()} ${r.url()}`); });
  await page.goto(BASE + hash);
  await page.waitForSelector(".cc-page, .cc-doc", { timeout: 15000 });
  if (/graph/.test(hash)) await page.waitForSelector(".cc-graph", { timeout: 5000 });
  return { ctx, page };
}
const hashOf = page => page.evaluate(() => location.hash);
const nodeIds = page => page.$$eval(".cc-graph [data-node]", ns => ns.map(n => n.getAttribute("data-node")));
const transform = page => page.$eval(".cc-graph-world", el => el.style.transform);
const settle = page => page.waitForTimeout(250);

await check("switch · List | Graph in the Characters toolbar; the URL follows; the search field stays; the list comes back unchanged", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters");
  const before = await page.$$eval(".cc-pcard, .cc-row", ns => ns.length);
  assert(before > 40, `the list shows everyone (${before})`);
  eq(await page.getAttribute(".cc-modes button[aria-pressed=true]", "aria-pressed"), "true", "one pressed");
  await page.click(".cc-modes button:has-text('Grafo')");
  await page.waitForSelector(".cc-graph-svg");
  eq(await hashOf(page), "#/characters/graph", "mode route");
  assert(await page.isVisible(".cc-toolbar input[type=search]"), "the Characters search stays above");
  eq(await page.$$eval(".cc-pcard, .cc-row", ns => ns.length), 0, "the list is replaced");
  const ids = await nodeIds(page);
  eq(ids[0], "sorfon", "default centre: the most connected");
  eq(ids.length, 9, "Sorfon and his eight direct relations");
  await page.screenshot({ path: path.join(OUT, "graph-desktop.png") });
  await page.click(".cc-modes button:has-text('Lista')");
  await page.waitForSelector(".cc-pcard");
  eq(await hashOf(page), "#/characters", "back to the list");
  eq(await page.$$eval(".cc-pcard, .cc-row", ns => ns.length), before, "the same list");
  await ctx.close();
});

await check("deep link · a centre by id: arrows on directed relations, dashed suspected ones, edges between the people shown", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/graph/ereldra");
  eq((await nodeIds(page))[0], "ereldra", "centre");
  eq(await page.$eval("[data-edge='ashardalon:0'] .cc-ge-l", p => p.getAttribute("marker-end")), "url(#cc-ga-arcane)", "patronage drawn with an arrowhead");
  eq(await page.$eval("[data-edge='fungrim:0'] .cc-ge-l", p => p.getAttribute("marker-end")), null, "friendship without one");
  assert(await page.$("[data-edge='fungrim:1'].is-suspected"), "the suspected patronage is marked");
  const dash = await page.$eval("[data-edge='fungrim:1'] .cc-ge-l", p => getComputedStyle(p).strokeDasharray);
  assert(dash && dash !== "none", `dashed (${dash})`);
  eq(await page.$eval("[data-edge='fungrim:1'] .cc-ge-t", t => t.textContent), "Patronazgo ?", "and labelled with a question mark");
  eq(await page.$eval("[data-node='ereldra']", n => n.getAttribute("tabindex")), "0", "one tab stop: the centre");
  eq(await page.$eval(".cc-graph-svg", s => s.getAttribute("aria-describedby")), "cc-graph-list", "the list is its description");
  assert(await page.$("#cc-graph-list a[href='#/characters/character/ashardalon']"), "the text alternative links each person");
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
  eq((await nodeIds(page)).sort(), ["elias", "ereldra"], "only the enmity");
  assert(/ocultas? por los filtros/.test(await page.textContent(".cc-graph-filters")), "how many are hidden");
  assert(/Filtros \(1\)/.test(await page.textContent(".cc-graph-bar")), "the count of filters");
  await page.click(".cc-graph-filters button:has-text('Borrar filtros')");
  await settle(page);
  eq((await nodeIds(page)).length, n0, "cleared");
  await page.click(".cc-graph-filters .cc-seg button:has-text('Sospechadas')");
  await settle(page);
  eq(await nodeIds(page), ["ereldra"], "nothing suspected around Ereldra herself");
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
  await page.click(".cc-modes button:has-text('Lista')");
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
  assert(/Relaciones en detalle/.test(await page.textContent(".cc-detail")), "the block lists her classified relations");
  assert(await page.$(".cc-gblock a[href='#/characters/event/s8_04']"), "with their events");
  await page.click(".cc-detail .cc-actrow a[href='#/characters/graph/ereldra']");
  await page.waitForSelector(".cc-graph-svg");
  eq((await nodeIds(page))[0], "ereldra", "centred on her");
  await page.evaluate(() => { location.hash = "#/characters/character/gilmore"; });
  await page.waitForSelector(".cc-detail .cc-doc-h");
  eq(await page.$(".cc-detail a[href^='#/characters/graph']"), null, "nobody to show: no link");
  eq(await page.$(".cc-gblock"), null, "and no block");
  await ctx.close();
  // The real data (all unclassified): the link, no block.
  const real = await open(DESKTOP, "#/characters/character/sorfon", { fixtures: false });
  assert(await real.page.$(".cc-detail a[href='#/characters/graph/sorfon']"), "link on real data");
  eq(await real.page.$(".cc-gblock"), null, "unclassified relations are already listed on the page");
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

await browser.close();
server.close();
if (errors.length) { console.log("\nPage errors:\n  " + [...new Set(errors)].join("\n  ")); results.push(["FAIL", "no page errors"]); }
const failed = results.filter(r => r[0] === "FAIL");
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
