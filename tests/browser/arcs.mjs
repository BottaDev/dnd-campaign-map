// Browser tests of the narrative arcs (run by tests/browser/features.mjs, or on their own from PowerShell/cmd:
// node tests/browser/arcs.mjs). The arcs come from fixtures served with page.route — data/arcs.json is never written —
// over the real campaign's events: the section and its filters, an arc's page, the blocks on other pages, the universal
// search, favourites and history, deep links, Back, the language switch, the keyboard, a phone (its targets too), and no
// file at all.
// Screenshots → test-results/arcs-*.png.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { ROOT, siteFile, myTurn } from "./site.mjs";

const OUT = path.join(ROOT, "test-results");
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".css": "text/css", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html", file = siteFile(rel);
  if (!file) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

// Test-only arcs over real events (their texts say they are fixtures; nothing here is campaign content).
const ARCS = [
  { id: "fx-sorfon", title: "Fixture arc of Sorfon", summary: "Fixture summary about a revelation.", status: "active", scope: "individual",
    protagonistIds: ["sorfon"], questIds: ["temple-sarenrae"],
    beats: [{ eventId: "s16_07", role: "turning", note: "Fixture note on the father." }, { eventId: "s1_02" }, { eventId: "s2_03" }, { eventId: "s12_02", certainty: "suspected" }, { eventId: "s16_16" }],
    open: [{ text: "Fixture open item.", eventIds: ["s16_16"] }, { text: "Fixture hypothesis.", certainty: "suspected" }], relatedArcIds: ["fx-mortis"] },
  { id: "fx-mortis", title: "Fixture arc of Mortis", summary: "Fixture summary of the past.", status: "suspended", scope: "individual",
    protagonistIds: ["mortis"], beats: [{ eventId: "s2_04" }, { eventId: "s10_02" }, { eventId: "s12_03" }, { eventId: "s16_12" }, { eventId: "s16_14" }] },
  { id: "fx-world", title: "Fixture world arc", summary: "Fixture world summary.", status: "resolved", scope: "world",
    beats: [{ eventId: "s12_06" }, { eventId: "s16_06" }], resolution: "Fixture resolution.", parentId: "fx-sorfon" },
];
const ES = { "fx-sorfon": { title: "Arco de prueba de Sorfon", summary: "Resumen de prueba sobre una revelación.", beats: [{ note: "Nota de prueba sobre el padre." }, {}, {}, {}, {}] } };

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

// arcs: a list (fixtures), [] or 404. The service worker is kept out so every data request reaches the routes.
async function open(ctxOpts, hash, { arcs = ARCS, lang } = {}) {
  const ctx = await browser.newContext({ ...ctxOpts, serviceWorkers: "block" });
  await ctx.addInitScript(l => { try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed"); if (l) localStorage.setItem("chronicle-lang", l); } catch (e) {} }, lang || null);
  await ctx.route("**/data/arcs.json", r => (arcs === 404 ? r.fulfill({ status: 404, body: "not found" }) : r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(arcs) })));
  await ctx.route("**/data/i18n/es-AR.json", async r => { const res = await r.fetch(); const json = await res.json(); json.arcs = ES; r.fulfill({ response: res, body: JSON.stringify(json) }); });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`${hash}: ${e.message}`));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(`${hash}: ${m.text()}`); });
  page.on("response", r => { if (r.status() >= 400 && !/favicon.ico$/.test(r.url()) && !(arcs === 404 && /arcs\.json$/.test(r.url()))) errors.push(`${hash}: ${r.status()} ${r.url()}`); });
  await page.goto(BASE + (hash || ""));
  await page.waitForSelector(".cc-page, .cc-doc", { timeout: 15000 });
  return { ctx, page };
}
const hashOf = page => new URL(page.url()).hash;
/** The titles in the list, in either density: a card's, or a line's (without the word its state adds for a screen reader). */
const cards = page => page.$$eval(".cc-arccard .cc-ctitle, .cc-arccard .cc-line-t > span:first-child", els => els.map(e => e.textContent.trim()));
const density = (page, n) => page.click(`.cc-arcs .cc-density button:nth-child(${n === "detailed" ? 2 : 1})`);
const clean = s => (s || "").replace(/\s+/g, " ").trim();
const openFilters = async page => { if (!await page.locator("#cc-arcs-filters").count()) await page.click("[aria-controls=cc-arcs-filters]"); await page.waitForSelector("#cc-arcs-filters"); };
const pick = async (page, key, value) => { await openFilters(page); await page.selectOption(`#cc-arcs-filters select[name=arcs-${key}]`, value); };
/** On phones the filters are a sheet: its last button closes it and says how many arcs are left. */
const shut = async page => { if (await page.locator(".cc-sheet-f").count()) { await page.click(".cc-sheet-f .cc-btn:last-child"); await page.waitForSelector(".cc-sheet", { state: "detached" }); } };
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

const part = async (page, id) => { await page.click(`.cc-arc [role=tab][data-tab=${id}]`); await page.waitForSelector(`.cc-arc-part.is-${id}:visible`); };     // one of an arc's parts
await check("arcs · no file (404) or an empty one: no tab, the empty state, the rest of the chronicle intact", async () => {
  for (const arcs of [404, []]) {
    const { ctx, page } = await open(DESKTOP, "#/chronicle", { arcs });
    await page.click("[data-more=tab]");
    eq(await page.locator(".cc-menu-i", { hasText: "Arcos" }).count(), 0, `${JSON.stringify(arcs)}: not offered under «Más»`);
    await page.keyboard.press("Escape");
    assert((await page.$$eval(".cc-gcount", ns => ns.reduce((s, n) => s + +n.textContent, 0))) > 50 && await page.locator(".cc-evlist [data-ev]").count() > 20, "the Chronicle still lists its events");
    await page.evaluate(() => { location.hash = "#/arcs"; });
    await page.waitForSelector(".cc-arcs .cc-empty");
    eq((await page.textContent(".cc-arcs .cc-empty")).trim(), "Aún no hay arcos narrativos registrados.", "empty state");
    await page.evaluate(() => { location.hash = "#/characters/character/sorfon"; });
    await page.waitForSelector(".cc-doc-h");
    eq(await page.locator(".cc-arc-block").count(), 0, "no block without arcs");
    await ctx.close();
  }
});

await check("arcs · desktop: the tab, the list, the filters panel (status, kind, character), both orders", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  await page.click("[data-more=tab]");
  await page.click(".cc-menu-i:has-text('Arcos')");
  await page.waitForSelector(".cc-arccard");
  eq(hashOf(page), "#/arcs", "route");
  eq(await cards(page), ["Arco de prueba de Sorfon", "Fixture arc of Mortis", "Fixture world arc"], "latest update first (ties by English title)");
  assert(/Activos: 1 de 3/.test(await page.textContent(".cc-sec-sub")), "subtitle");
  eq(await page.locator("#cc-arcs-filters").count(), 0, "the filters start folded");
  const filterBtn = "[aria-controls=cc-arcs-filters]";
  await pick(page, "status", "suspended");
  eq(await cards(page), ["Fixture arc of Mortis"], "status");
  eq([await page.getAttribute(filterBtn, "aria-label"), await page.getAttribute(filterBtn, "aria-expanded")], ["Filtros (1 activo)", "true"], "the button says how many are on");
  assert(/^1 de 3 arcos/.test(await page.textContent("#cc-arcs-status")), "the count");
  eq(await page.$$eval("select[name=arcs-status] option", els => els.map(e => e.textContent + (e.disabled ? " –" : ""))), ["Todos", "Activo (1)", "Suspendido (1)", "Resuelto (1)", "Abandonado (0) –"], "every status, with its count");
  await page.click("#cc-arcs-filters button:has-text('Borrar filtros')");
  eq([(await cards(page)).length, await page.locator("#cc-arcs-filters").count()], [3, 1], "cleared, the panel still open");
  await pick(page, "scope", "world");
  eq(await cards(page), ["Fixture world arc"], "kind");
  await pick(page, "scope", "");
  await pick(page, "person", "ayante");
  const withAyante = await cards(page);
  assert(withAyante.includes("Arco de prueba de Sorfon") && withAyante.includes("Fixture world arc"), `character: ${withAyante}`);
  assert(/Aparece/.test(await page.textContent(".cc-arccard .cc-arc-line")), "the line says that its moments name them, not that they took part");
  await density(page, "detailed");
  assert(/Aparece/.test(await page.textContent(".cc-arccard .cc-cmeta")), "and so does the card");
  await density(page, "compact");
  await pick(page, "person", "");
  await page.click(".cc-arcs-sort button:has-text('Inicio cronológico')");
  eq(await cards(page), ["Arco de prueba de Sorfon", "Fixture arc of Mortis", "Fixture world arc"], "chronological start");
  await page.screenshot({ path: path.join(OUT, "arcs-desktop-list.png") });
  await ctx.close();
});

await check("arcs · one status for all: the filter is still there, saying so; a person's page: the arcs they lead first, the others folded, in words", async () => {
  const beat = eventId => ({ eventId }), arc = (id, title, protagonistIds, beats) => ({ id, title, summary: "Fixture.", status: "active", scope: "individual", protagonistIds, beats: beats.map(beat) });
  const arcs = [arc("fx-own", "Led by Sorfon", ["sorfon"], ["s1_02"]), arc("fx-a", "Of Ayante", ["ayante"], ["s1_02", "s1_03"]), arc("fx-b", "Of Ayante too", ["ayante"], ["s1_03", "s2_01"]), arc("fx-c", "Of Mortis", ["mortis"], ["s2_01", "s2_04"])];
  const { ctx, page } = await open(DESKTOP, "#/arcs", { arcs });
  await page.waitForSelector(".cc-arccard");
  await openFilters(page);
  eq(await page.$$eval("select[name=arcs-status] option:not([disabled])", els => els.map(e => e.textContent)), ["Todos", "Activo (4)"], "only what exists can be chosen");
  await page.evaluate(() => { location.hash = "#/characters/character/sorfon"; });
  await page.waitForSelector(".cc-doctabs [data-tab=arcs]");
  eq(await page.$(".cc-arc-block"), null, "the arcs are in their own tab");
  eq((await page.textContent(".cc-doctabs [data-tab=arcs] .cc-leaf-n")).trim(), "1", "the tab counts the same as Now: his own");
  await page.click(".cc-doctabs [data-tab=arcs]");
  await page.waitForSelector(".cc-arc-block");
  const titles = grp => page.$$eval(`.cc-arc-block [data-grp=${grp}] .cc-ptile`, els => els.map(e => e.querySelector(".cc-ptile-t").textContent.trim()));
  eq(await titles("leads"), ["Led by Sorfon"], "what is his own, and only that, first");
  eq((await titles("takesPart")).length, 3, "those that only name him, apart");
  eq((await page.textContent(".cc-arc-block .cc-ph-n")).trim(), "1 propio · 3 más con su nombre", "and the heading says both in words");
  // Nobody else has arcs of their own: as many as there are, three shown.
  await page.evaluate(() => { location.hash = "#/characters/character/mortis"; }); await page.waitForFunction(() => /Mortis/.test(document.querySelector(".cc-detail .cc-doc-h").textContent));
  await page.click(".cc-doctabs [data-tab=arcs]"); await page.waitForSelector(".cc-arc-block");
  eq(await titles("leads"), ["Of Mortis"], "each member, their own");
  await ctx.close();
});

await check("arcs · the section's search: accents, reasons, a session number, Esc clears; combined with a filter", async () => {
  const { ctx, page } = await open(DESKTOP, "#/arcs");
  await page.fill(".cc-arcs .cc-search input", "revelacion");
  await page.waitForTimeout(80);
  eq(await cards(page), ["Arco de prueba de Sorfon"], "accent-insensitive");
  await page.fill(".cc-arcs .cc-search input", "Caval");
  await page.waitForTimeout(80);
  eq(await cards(page), ["Fixture arc of Mortis"], "an event's people");
  assert(/^(Acontecimiento|Personaje)/.test(await page.textContent(".cc-arccard .cc-line-w")), "the reason line names where");
  eq(await page.locator(".cc-arccard mark").count() > 0, true, "the words are marked");
  await page.fill(".cc-arcs .cc-search input", "12");
  await page.waitForTimeout(80);
  eq((await cards(page)).length, 3, "session 12: every arc with a beat there");
  assert(/^3 de 3 arcos/.test(await page.textContent("#cc-arcs-status")), "the count");
  await pick(page, "status", "resolved");
  eq(await cards(page), ["Fixture world arc"], "status AND words");
  await page.focus(".cc-arcs .cc-search input");
  await page.keyboard.press("Escape");
  eq(await page.inputValue(".cc-arcs .cc-search input"), "", "Esc clears");
  eq(await page.evaluate(() => document.activeElement.type), "search", "the focus stays");
  await page.fill(".cc-arcs .cc-search input", "zzzz");
  await page.waitForSelector(".cc-arcs .cc-empty");
  assert(/No encontramos arcos/.test(await page.textContent(".cc-arcs .cc-empty")), "none");
  await ctx.close();
});

await check("arcs · an arc beside the list: timeline, open items, links keep the section, Back, the favourite star", async () => {
  const { ctx, page } = await open(DESKTOP, "#/arcs");
  await page.click(".cc-arccard:has-text('Arco de prueba de Sorfon')");
  await page.waitForSelector(".cc-detail .cc-doc-h");
  eq(hashOf(page), "#/arcs/arc/fx-sorfon", "route");
  eq((await page.textContent(".cc-doc-h")).trim(), "Arco de prueba de Sorfon", "title");
  assert((await page.textContent(".cc-doc .cc-kick")).trim().startsWith("Arco narrativo"), "kind, over the title");
  eq(await page.locator(".cc-arccard.is-sel").count(), 1, "the open card has the ribbon");
  const beats = await page.$$eval(".cc-arc-tl .cc-beat-t", els => els.map(e => e.textContent.trim()));
  eq(beats.length, 5, "five beats");
  const look = await page.evaluate(() => ["turning", "step"].map(r => { const li = document.querySelector(`.cc-arc-tl .cc-beat[data-role=${r}]`), s = getComputedStyle(li.querySelector(".cc-beat-a")); return [parseFloat(getComputedStyle(li.querySelector(".cc-beat-t")).fontSize), parseFloat(s.borderLeftWidth), getComputedStyle(li.querySelector(".cc-beat-k .cc-arc-role")).fontWeight]; }));
  assert(look[0][0] > look[1][0] && look[0][1] > look[1][1] && +look[0][2] > +look[1][2], `a turning point stands out from a step: ${JSON.stringify(look)}`);
  eq((await page.$$eval(".cc-arc-tl .cc-beat.is-suspected .cc-beat-k", els => els.map(e => e.textContent.replace(/\s+/g, " ").trim()))).map(s => s.split(" , ").pop().split(", ").pop()), ["vínculo con el arco sin confirmar"], "a marked beat: its link with the arc is in doubt, not the event");
  eq([await page.getAttribute(".cc-arc-last", "href"), (await page.textContent(".cc-arc-last")).trim()], ["#/arcs/event/s16_16", "Último momento (sesión 16): Vino y padres"], "what happened last, one click away");
  assert(/También nombra a/.test(await page.textContent(".cc-arc-sec.is-people")), "whoever else its moments name");
  assert(/Punto\sde\sinflexión/.test(await page.textContent(".cc-arc-tl")) && /Nota de prueba sobre el padre\./.test(await page.textContent(".cc-arc-tl")), "role and note");
  assert(/Fixture hypothesis\.\s*Hipótesis/.test(await page.textContent(".cc-arc-sec.is-open")), "a hypothesis says so");
  assert(/Último momento registrado/.test(await page.textContent(".cc-arc-sec.is-situation")), "no invented situation");
  eq(await page.locator(".cc-arc-sec.is-children .cc-relrow").count(), 1, "secondary arc");
  eq(await page.locator(".cc-arc-sec.is-related .cc-relrow").count(), 1, "related arc");
  assert(/Fixture arc of Mortis/.test(await page.textContent(".cc-arc-sec.is-related")), "which one");
  assert(/Suspendido, Sesiones 2, 10, 12, 16/.test(clean(await page.textContent(".cc-arc-sec.is-related"))), "with no moment in common: its state and sessions");
  eq(await page.$$eval(".cc-arc [role=tab]", ts => ts.map(x => [x.dataset.tab, document.getElementById(x.getAttribute("aria-controls")).checkVisibility()])), [["now", true], ["story", false], ["links", false]], "one part at a time, where it stands first; all of them on the page");
  await part(page, "story");
  await page.click(".cc-arc-tl .cc-beat-a >> nth=0");
  await page.waitForFunction(() => /^#\/arcs\/event\//.test(location.hash));
  assert(/En los arcos narrativos/.test(await page.textContent(".cc-detail")), "the event page's block");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/arcs/arc/fx-sorfon/story");
  await page.click(".cc-arc-tl .cc-beat.is-suspected .cc-beat-a");
  await page.waitForSelector(".cc-arc-block.is-event");
  assert(/Paso, vínculo con el arco sin confirmar, Activo/.test(clean(await page.textContent(".cc-arc-block.is-event"))), "the event's page words the mark the same way");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/arcs/arc/fx-sorfon/story");
  await page.screenshot({ path: path.join(OUT, "arcs-desktop-detail.png") });
  await ctx.close();
});

await check("arcs · the favourite star, Saved and history", async () => {
  const { ctx, page } = await open(DESKTOP, "#/arcs/arc/fx-sorfon");
  await page.waitForSelector(".cc-detail .cc-favbtn");
  eq(await page.getAttribute(".cc-detail .cc-favbtn", "aria-pressed"), "false", "not a favourite yet");
  await page.click(".cc-detail .cc-favbtn");
  eq(await page.getAttribute(".cc-detail .cc-favbtn", "aria-pressed"), "true", "favourite");
  await page.waitForTimeout(1400);                                         // counts as viewed (RECENT_DWELL)
  await page.evaluate(() => { location.hash = "#/saved"; });
  await page.waitForSelector(".cc-savedrow");
  const saved = await page.$$eval(".cc-savedrow .cc-hit-t", els => els.map(e => e.textContent.trim()));
  eq(saved.filter(x => x === "Arco de prueba de Sorfon").length, 2, "in favourites and in history");
  assert(/Activo\s·\sIndividual\s·\sSesiones\s1,\s2,\s12,\s16/.test(await page.textContent(".cc-savedrow")), "its row");
  await ctx.close();
});

await check("arcs · deep links: another section keeps its place; an unknown arc is not found", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle/arc/fx-mortis");
  await page.waitForSelector(".cc-doc-h");
  eq((await page.textContent(".cc-doc-h")).trim(), "Fixture arc of Mortis", "opened from the Chronicle");
  eq((await page.textContent(".cc-tab.is-on")).trim(), "Crónica", "the section stays");
  const href = await page.getAttribute(".cc-arc-tl .cc-beat-a >> nth=0", "href");
  assert(href.startsWith("#/chronicle/event/"), `links keep the section: ${href}`);
  await page.evaluate(() => { location.hash = "#/arcs/arc/nope"; });
  await page.waitForSelector(".cc-notfound");
  await ctx.close();
});

await check("arcs · blocks on character, quest, session and place pages; protagonist vs. participant", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/character/sorfon/arcs");
  await page.waitForSelector(".cc-arc-block");
  const rows = async () => page.$$eval(".cc-arc-block :is(.cc-relrow,.cc-ptile)", els => els.map(e => e.textContent.replace(/\s+/g, " ").trim()));
  const sorfon = await rows();
  assert(sorfon.some(r => /Arco de prueba de Sorfon.*Protagonista/.test(r)) && sorfon.some(r => /Fixture arc of Mortis.*Aparece/.test(r)), `Sorfon: ${sorfon}`);
  eq(sorfon.filter(r => !/Individual|Mundo/.test(r)), [], "each row says what kind of arc it is");
  eq(await page.$$eval(".cc-arc-block .cc-arc-state", els => els.map(e => e.title.replace(/\s/g, " ")).filter(Boolean).every(x => /^(Activo|Suspendido) · Individual$/.test(x))), true, "and so does the state's title");
  for (const [hash, title] of [["#/quests/quest/temple-sarenrae/arcs", "Forma parte de los arcos"], ["#/sessions/session/16/arcs", "Arcos que avanzaron"], ["#/places/place/temple-of-sarenrae/arcs", "Arcos que pasan por acá"]]) {
    await page.evaluate(h => { location.hash = h; }, hash);
    await page.waitForFunction(t => [...document.querySelectorAll(".cc-arc-block .cc-h2")].some(e => e.textContent.includes(t)), title);
  }
  eq((await rows()).length >= 2, true, "the place's arcs");
  await page.evaluate(() => { location.hash = "#/quests/quest/cassandra"; });
  await page.waitForSelector(".cc-doc-h");
  eq(await page.locator(".cc-arc-block").count(), 0, "nothing when no arc lists it");
  await ctx.close();
});

await check("arcs · Ctrl+K finds an arc in either language and opens it; one Back returns", async () => {
  const { ctx, page } = await open(DESKTOP, "#/sessions");
  await page.focus(".cc-searchbtn");
  await page.keyboard.press("Control+K");
  await page.waitForSelector("[data-dialog=search]");
  await page.keyboard.type("fixture arc of sorfon");
  await page.waitForSelector(".cc-sgh:has-text('Arcos narrativos')");
  eq((await page.textContent(".cc-hit.is-active .cc-hit-t")).trim(), "Arco de prueba de Sorfon", "the English title finds the Spanish entry");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => location.hash === "#/sessions/arc/fx-sorfon");
  eq(await page.evaluate(() => document.activeElement.className), "cc-doc-h", "focus on the arc's heading");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/sessions");
  await ctx.close();
});

await check("arcs · keyboard: Tab reaches the search, the filters and a card; Enter opens it", async () => {
  const { ctx, page } = await open(DESKTOP, "#/arcs");
  await page.focus(".cc-arcs .cc-search input");
  const seen = [];
  for (let i = 0; i < 14; i++) { await page.keyboard.press("Tab"); seen.push(await page.evaluate(() => { const a = document.activeElement; return a.closest(".cc-arccard") ? "card" : a.matches("[aria-controls=cc-arcs-filters]") ? "filters" : a.tagName === "SELECT" ? a.name : a.closest(".cc-arcs-sort") ? "sort" : a.tagName; }));
    if (seen[seen.length - 1] === "filters") { await page.keyboard.press("Enter"); await page.waitForSelector("#cc-arcs-filters"); eq(await page.evaluate(() => document.activeElement.getAttribute("aria-expanded")), "true", "opened, the focus kept"); }
    if (seen[seen.length - 1] === "card") break; }
  ["filters", "arcs-status", "arcs-scope", "arcs-person", "sort", "card"].forEach(k => assert(seen.includes(k), `Tab reaches ${k}: ${seen}`));
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => /^#\/arcs\/arc\//.test(location.hash));
  await ctx.close();
});

await check("arcs · clearing the filters with the keyboard keeps the focus: on the Filters button, or in the search when the words are cleared", async () => {
  for (const [where, ctxOpts] of [["desktop", DESKTOP], ["phone", PHONE]]) {
    const { ctx, page } = await open(ctxOpts, "#/arcs");
    const on = () => page.evaluate(() => { const a = document.activeElement; return a.getAttribute("aria-controls") || a.type || a.tagName; });
    const press = async sel => { await page.focus(sel); await page.keyboard.press("Enter"); await page.waitForSelector(sel, { state: "detached" }); };
    await pick(page, "scope", "world");
    if (where === "phone") {
      const said = () => page.textContent(".cc-sheet-f .cc-btn:last-child");
      eq(await said(), "Ver 1 arco", "the sheet says how many are left");
      await page.focus(".cc-sheet-f .cc-btn"); await page.keyboard.press("Enter");
      await page.waitForFunction(() => /3/.test(document.querySelector(".cc-sheet-f .cc-btn:last-child").textContent));
      eq([await page.evaluate(() => document.activeElement.textContent.trim()), (await cards(page)).length, await said()], ["Borrar filtros", 3, "Ver 3 arcos"], "phone: cleared in the sheet, the focus where it was");
      await page.keyboard.press("Tab"); await page.keyboard.press("Enter"); await page.waitForSelector(".cc-sheet", { state: "detached" });
      eq(await on(), "cc-arcs-filters", "phone: closed, the focus on the button that opened it");
    } else {
      await press("#cc-arcs-filters button:has-text('Borrar filtros')");
      eq([await on(), (await cards(page)).length], ["cc-arcs-filters", 3], `${where}: cleared in the panel`);
      await page.keyboard.press("Tab");
      eq(await page.evaluate(() => document.activeElement.name), "arcs-status", `${where}: the next Tab enters the panel`);
    }
    const none = async () => { await page.fill(".cc-arcs .cc-search input", "Caval"); await pick(page, "scope", "world"); await shut(page); await page.waitForSelector(".cc-arcs .cc-empty"); };   // only Mortis's arc has the word
    await none();
    await press(".cc-arcs .cc-empty button:has-text('Borrar filtros')");
    eq([await on(), await cards(page)], ["cc-arcs-filters", ["Fixture arc of Mortis"]], `${where}: cleared in the message without results`);
    await none();
    await press(".cc-arcs .cc-empty button:has-text('Borrar la búsqueda')");
    eq([await on(), await cards(page)], ["search", ["Fixture world arc"]], `${where}: the words cleared, the focus in the search`);
    await ctx.close();
  }
});

await check("arcs · the language switch keeps the route and translates the arc, its labels and its blocks", async () => {
  const { ctx, page } = await open(DESKTOP, "#/arcs/arc/fx-sorfon");
  await page.waitForSelector(".cc-doc-h");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  eq(hashOf(page), "#/arcs/arc/fx-sorfon", "route kept");
  eq((await page.textContent(".cc-doc-h")).trim(), "Fixture arc of Sorfon", "English original");
  assert((await page.textContent(".cc-doc .cc-kick")).trim().startsWith("Narrative arc"), "kind, over the title");
  assert(/How it unfolded/.test(await page.textContent(".cc-detail")) && /Turning\spoint/.test(await page.textContent(".cc-arc-tl")), "labels");
  eq((await page.textContent(".cc-tab.is-on .cc-tab-label")).trim(), "Arcs", "tab");
  assert(/Active/.test(await page.textContent(".cc-arccard")), "the list too");
  await page.click(".cc-lang button:has-text('ES')");
  await page.waitForFunction(() => document.documentElement.lang === "es-AR");
  eq((await page.textContent(".cc-doc-h")).trim(), "Arco de prueba de Sorfon", "back to Spanish");
  await page.evaluate(() => { location.hash = "#/arcs/arc/fx-mortis"; });
  await page.waitForFunction(() => document.querySelector(".cc-doc-h") && document.querySelector(".cc-doc-h").textContent.includes("Mortis"));
  eq(await page.getAttribute(".cc-arc .cc-lead", "lang"), "en", "an untranslated summary says its language");
  assert(/Todavía no está traducido/.test(await page.textContent(".cc-arc")), "and says so");
  await ctx.close();
});

await check("arcs · phone 375: More → Arcos, filters fit, a card opens full screen, Back to the list", async () => {
  const { ctx, page } = await open(PHONE, "#/chronicle");
  await page.tap("[data-more=sheet]");
  await page.locator(".cc-sheet-item", { hasText: "Arcos" }).tap();
  await page.waitForSelector(".cc-arccard");
  eq(hashOf(page), "#/arcs", "route");
  eq(await fits(page), true, "no sideways scroll");
  assert(await page.evaluate(() => document.querySelector(".cc-arccard").getBoundingClientRect().top) < 300, "the first arc is on the first screen's upper half");
  await page.locator("[aria-controls=cc-arcs-filters]").tap();
  await page.waitForSelector("#cc-arcs-filters");
  eq(await fits(page), true, "nor with the filters open");
  const boxes = await page.$$eval("#cc-arcs-filters select, .cc-arcs-sort, [aria-controls=cc-arcs-filters], .cc-arccard", els => els.map(e => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }));
  assert(boxes.every(([l, r]) => l >= 0 && r <= 375.5), `inside the screen: ${JSON.stringify(boxes)}`);
  const small = await page.$$eval("[aria-controls=cc-arcs-filters], #cc-arcs-filters select, .cc-arcs-sort button", els => els.filter(e => e.getBoundingClientRect().height < 44).length);
  eq(small, 0, "44 px targets");
  const cut = () => page.evaluate(() => { const pen = document.createElement("canvas").getContext("2d");
    return [...document.querySelectorAll("#cc-arcs-filters select")].slice(0, 2).flatMap(s => { const c = getComputedStyle(s), room = s.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); pen.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
      return [...s.options].filter(o => pen.measureText(o.textContent).width > room).map(o => `${o.textContent} in ${room}px`); }); });
  eq(await cut(), [], "no status or kind is cut");
  await page.setViewportSize({ width: 320, height: 700 });
  eq([await cut(), await fits(page)], [[], true], "nor at 320 px");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: path.join(OUT, "arcs-phone-list.png"), fullPage: true });
  await shut(page);
  await page.locator(".cc-arccard", { hasText: "Fixture arc of Mortis" }).tap();
  await page.waitForSelector(".cc-doc-h");
  eq(hashOf(page), "#/arcs/arc/fx-mortis", "opened");
  eq(await fits(page), true, "the entry fits");
  await page.screenshot({ path: path.join(OUT, "arcs-phone-detail.png"), fullPage: true });
  await page.locator(".cc-docbar .cc-back").first().tap();
  await page.waitForFunction(() => location.hash === "#/arcs");
  await page.waitForSelector(".cc-arccard");
  await ctx.close();
});

await check("arcs · a screen reader hears a card's title and state as its name, the rest as its description, both languages", async () => {
  for (const lang of ["es-AR", "en"]) {
    const { ctx, page } = await open(DESKTOP, "#/arcs", { lang });
    await page.waitForSelector(".cc-arccard");
    // Compact: the title and the state are its name; its facts, in full, its description.
    const lines = await page.$$eval("a.cc-line.cc-arccard", as => as.map(a => { const said = at => (a.getAttribute(at) || "").split(" ").filter(Boolean).map(id => document.getElementById(id)), text = e => { const c = e.cloneNode(true); c.querySelectorAll("[aria-hidden=true]").forEach(x => x.remove()); return c.textContent.trim().replace(/\s+/g, " "); };
      return { name: said("aria-labelledby").map(text).join(" "), desc: said("aria-describedby").map(text).join(" | "), state: a.querySelector(".cc-arc-state .cc-fact-v").textContent }; }));
    assert(lines.length > 1, "lines to read");
    for (const l of lines) {
      assert(l.name.endsWith(` ${l.state}`), `${lang}: «${l.name}» says its state`);
      eq(await page.getByRole("link", { name: l.name, exact: true }).count(), 1, `${lang}: a link called «${l.name}»`);
      assert((lang === "en" ? /\d+ moments?.*Latest news: session \d+/ : /\d+ momentos?.*Última novedad: sesión \d+/).test(l.desc) && !l.desc.includes(l.state), `${lang} «${l.name}»: its facts in full, the state once: ${l.desc}`);
    }
    await density(page, "detailed");
    await page.waitForSelector(".cc-arccard.is-full");
    const all = await page.$$eval("a.cc-arccard", as => as.map(a => { const x = s => { const e = a.querySelector(s); return e ? e.textContent.trim().replace(/\s+/g, " ") : ""; };
      return { name: `${x(".cc-ctitle")} ${x(".cc-badge")}`, text: x(".cc-ctext"), meta: x(".cc-cmeta"), said: (a.getAttribute("aria-describedby") || "").split(" ").map(id => { const e = document.getElementById(id); return e ? e.textContent.trim().replace(/\s+/g, " ") : ""; }).join(" | ") }; }));
    assert(all.length > 1, "cards to read");
    for (const c of all) {
      eq(await page.getByRole("link", { name: c.name, exact: true }).count(), 1, `${lang}: a link called «${c.name}»`);
      assert(c.text && c.said.includes(c.text) && c.said.includes(c.meta), `${lang} «${c.name}»: described by its text and its line: ${c.said}`);
    }
    await ctx.close();
  }
});

await check("arcs · phone: everything that can be tapped on an arc's page takes a finger (44 px, none over another); the marks fit at 320", async () => {
  const { ctx, page } = await open(PHONE, "#/arcs");
  await page.evaluate(() => { location.hash = "#/arcs/arc/fx-sorfon"; });
  await page.waitForSelector(".cc-arc-last");
  // The real target: how far from its middle a tap still lands on the link, up and down.
  const small = () => page.evaluate(() => [...document.querySelectorAll(".cc-arc a[href], .cc-arc button, .cc-arc summary")].filter(e => e.checkVisibility()).map(e => {
    e.scrollIntoView({ block: "center" });
    const r = e.getClientRects()[0], x = r.left + Math.min(r.width / 2, 40), y = r.top + r.height / 2;
    const own = py => { const at = document.elementFromPoint(x, py); return !!at && (at === e || e.contains(at)); };
    let up = 0, down = 0;
    if (own(y)) { while (up < 40 && own(y - up - 1)) up++; while (down < 40 && own(y + down + 1)) down++; }
    return [up + down + 1, e.textContent.trim().slice(0, 30)];
  }).filter(([h]) => h < 43).map(([h, s]) => `${s} ${h}`));
  assert(await page.locator(".cc-arc-refs .cc-a").count() > 0 && await page.locator(".cc-arc-facts .cc-a").count() > 1 && await page.locator(".cc-arc-tl .cc-beats-h").count() > 1 && await page.locator(".cc-arc-sec.is-situation .cc-a").count() === 1, "every kind of link is on the page");
  for (const width of [375, 390, 320]) {
    await page.setViewportSize({ width, height: 812 });
    for (const id of ["now", "links", "story"]) { await part(page, id); eq([await small(), await fits(page)], [[], true], `${width} px, ${id}`); }
  }
  assert(await page.locator(".cc-beat-k .cc-facts > *").count() > 5, "marks to measure");
  const over = await page.$$eval(".cc-beat-k .cc-facts > :not(.cc-sr)", els => els.filter(e => e.getBoundingClientRect().right > e.closest(".cc-beat-a").getBoundingClientRect().right + .5).map(e => e.textContent));
  eq(over, [], "no mark is cut at 320 px");
  await page.screenshot({ path: path.join(OUT, "arcs-phone-320.png"), fullPage: true });
  await ctx.close();
});

await check("arcs · compact: a line per arc with its facts whole — nothing cut, nothing sideways, a finger high — at every width and in both languages", async () => {
  for (const lang of ["es-AR", "en"]) for (const width of [320, 375, 390, 768, 1024, 1440]) {
    const { ctx, page } = await open(width < 720 ? { ...PHONE, viewport: { width, height: 812 } } : { viewport: { width, height: 820 } }, "#/arcs", { lang });
    await page.waitForSelector(".cc-line.cc-arccard");
    const r = await page.evaluate(() => { const all = [...document.querySelectorAll(".cc-line.cc-arccard")];
      const cut = all.flatMap(a => [...a.querySelectorAll("*")].filter(e => { const s = getComputedStyle(e); return !e.closest(".cc-sr") && (s.textOverflow === "ellipsis" || s.webkitLineClamp !== "none" || (s.overflow === "hidden" && e.scrollWidth > e.clientWidth + 1 && !e.matches(".cc-fig-p") && e.clientWidth > 1)); }).map(e => e.className));     // 1 px wide: only read, beside the figure that shows it
      return { n: all.length, cut, low: all.filter(a => a.getBoundingClientRect().height < 44).length, out: all.flatMap(a => { const b = a.getBoundingClientRect(); return [...a.querySelectorAll(".cc-fact,.cc-fig,.cc-sig,.cc-line-t")].filter(e => { const x = e.getBoundingClientRect(); return x.width && (x.right > b.right + 1 || x.left < b.left - 1); }).map(e => e.textContent); }),
        icons: all.every(a => a.querySelector(".cc-arc-state .cc-ico") && a.querySelector(".cc-arc-state .cc-fact-v").textContent.trim()) }; });
    eq([r.n, r.cut, r.low, r.out, r.icons, await fits(page)], [3, [], 0, [], true, true], `${lang} ${width}: whole lines, each state its icon and its word`);
    await ctx.close();
  }
});

await check("arcs · the density switch: Detallada shows each arc's summary, Compacta takes it back; an open arc's page is the same in both", async () => {
  const { ctx, page } = await open(DESKTOP, "#/arcs");
  await page.waitForSelector(".cc-line.cc-arccard");
  eq([await page.locator(".cc-arcs .cc-density").count(), await page.locator(".cc-arccard .cc-ctext").count()], [1, 0], "compact first: no summary");
  const order = await cards(page);
  await density(page, "detailed");
  await page.waitForSelector(".cc-arccard.is-full");
  eq([await cards(page), await page.locator(".cc-arccard .cc-ctext").count()], [order, 3], "the same arcs in the same order, with their summaries");
  const read = async () => { await page.click(".cc-arccard:has-text('Arco de prueba de Sorfon')"); await page.waitForSelector(".cc-arc-strip"); const s = await page.evaluate(() => document.querySelector(".cc-arc").innerHTML);
    await page.goBack(); await page.waitForFunction(() => location.hash === "#/arcs"); return s; };
  const detailed = await read();
  await density(page, "compact");
  await page.waitForSelector(".cc-line.cc-arccard");
  eq(await read() === detailed, true, "the page does not depend on it");
  await ctx.close();
});

await check("arcs · where an arc stands, at the top of its page: state, sessions, moments, open questions, days — each its icon; the days lead to the calendar", async () => {
  for (const [lang, want] of [["es-AR", ["Activo", "Sesiones 1, 2, 12, 16", "5 momentos"]], ["en", ["Active", "Sessions 1, 2, 12, 16", "5 moments"]]]) {
    const { ctx, page } = await open(PHONE, "#/arcs", { lang });
    await page.evaluate(() => { location.hash = "#/arcs/arc/fx-sorfon"; });
    await page.waitForSelector(".cc-arc-strip");
    const facts = await page.$$eval(".cc-arc-strip .cc-fact", els => els.map(e => [e.querySelector(".cc-fact-v").textContent.replace(/\s+/g, " ").trim(), !!e.querySelector("svg")]));
    eq(facts.slice(0, 3), want.map(x => [x, true]), `${lang}: in this order`);
    assert(facts.every(f => f[1]) && facts.length === 5, `${lang}: every fact its icon: ${JSON.stringify(facts)}`);
    assert(await page.evaluate(() => document.querySelector(".cc-arc-strip").getBoundingClientRect().bottom < 320), `${lang}: before anything else, on a phone's first screen`);
    await page.locator(".cc-arc-span").tap();
    await page.waitForFunction(() => /^#\/chronicle\/calendar\/d\d{4}$/.test(location.hash));
    await ctx.close();
  }
});

await check("arcs · a long arc: each session folds but the latest, saying what weighed in it; every moment stays one tap away, none lost", async () => {
  const beats = [["s1_02", "revelation"], ["s1_03", "step"], ["s2_01", "decision"], ["s2_04", "conflict"], ["s12_01", "turning"], ["s12_02", "step"], ["s16_01", "revelation"], ["s16_02", "step"]].map(([eventId, role]) => ({ eventId, role }));
  const { ctx, page } = await open(PHONE, "#/arcs", { arcs: [{ id: "fx-long", title: "Fixture long arc", summary: "Fixture.", status: "active", scope: "individual", protagonistIds: ["sorfon"], beats }] });
  await page.evaluate(() => { location.hash = "#/arcs/arc/fx-long/story"; });
  await page.waitForSelector(".cc-arc-fold");
  const folds = await page.$$eval(".cc-arc-fold", ds => ds.map(d => [d.open, d.querySelectorAll(".cc-arc-key .cc-em").length, d.querySelectorAll(".cc-beat-a").length, d.querySelector("a.cc-beats-h").getAttribute("href")]));
  eq(folds, [[false, 1, 2, "#/arcs/session/1"], [false, 2, 2, "#/arcs/session/2"], [false, 1, 2, "#/arcs/session/12"], [true, 1, 2, "#/arcs/session/16"]], "the latest open; the marks of what weighed; each session's own page");
  eq(await page.$$eval(".cc-arc-fold .cc-beat-a", as => as.map(a => a.getAttribute("href").split("/").pop())), beats.map(b => b.eventId), "all of them, in order");
  assert(/Decisión: /.test(await page.locator(".cc-arc-fold summary").nth(1).innerText()), "the word goes with the mark");
  eq(await page.$$eval(".cc-arc-tl .cc-beat", ls => ls.filter(l => l.dataset.role !== "step" && !l.querySelector(".cc-arc-mark svg")).length), 0, "each role its own mark");
  await page.locator(".cc-arc-fold summary").first().tap();
  assert(await page.locator(".cc-arc-fold").first().locator(".cc-beat-a").first().isVisible(), "unfolded");
  eq(await fits(page), true, "nothing sideways");
  await ctx.close();
});

await check("arcs · a long summary starts short and opens whole; a word longer than its line wraps, on the list and the page, at every width", async () => {
  const W = "Donaudampfschifffahrtselektrizitätenhauptbetrieb", summary = `Fixture: ${W} was there with everybody else. Then it went on for a while, with more to say than anybody would read at once, and still a little more after that, until it was over and everybody left.`;
  const arcs = ARCS.map(a => ({ ...a, title: `${W} ${a.id}`, summary, situation: W, beats: a.beats.map(b => ({ ...b, note: W })), open: [{ text: W, eventIds: [a.beats[0].eventId] }] }));
  const { ctx, page } = await open(DESKTOP, "#/arcs", { arcs, lang: "en" }), wide = () => page.$$eval(".cc-main,.cc-detail", es => es.filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => `${e.className} ${e.scrollWidth} > ${e.clientWidth}`));
  for (const [width, height] of [[320, 700], [768, 1024], [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => { location.hash = "#/arcs"; }); await page.waitForSelector(".cc-arccard:visible");
    for (const view of ["detailed", "compact"]) { await density(page, view); eq(await wide(), [], `${width}, ${view}`); }
    await page.evaluate(() => { location.hash = "#/arcs/arc/fx-sorfon"; }); await page.waitForSelector(".cc-arc-strip");
    for (const id of ["story", "links", "now"]) { await part(page, id); await page.$$eval(".cc-arc details", ds => ds.forEach(d => { d.open = true; })); eq(await wide(), [], `${width}, the page, ${id}`); }
  }
  await page.reload(); await page.waitForSelector(".cc-arc .cc-more");
  const shown = () => page.$eval(".cc-arc .cc-more", e => e.innerText.replace(/\s+/g, " ").trim());
  assert(/with everybody else… Read on$/.test(await shown()), `short: ${await shown()}`);
  await page.focus(".cc-arc .cc-more > summary"); await page.keyboard.press("Enter");
  eq(await shown(), `Show less ${summary}`, "whole, once; the way back is drawn under it");
  await ctx.close();
});

await check("arcs · what is open and what is over apart, each under its heading, in the order chosen; one kind only: no headings", async () => {
  const { ctx, page } = await open(DESKTOP, "#/arcs");
  await page.waitForSelector(".cc-arccard");
  eq(await page.$$eval(".cc-arc-group", gs => gs.map(g => [g.querySelector("h2").textContent.trim(), g.querySelectorAll(".cc-arccard").length])), [["Abiertos 2", 2], ["Cerrados 1", 1]], "two groups");
  await pick(page, "status", "active");
  eq([await page.locator(".cc-arc-group").count(), (await cards(page)).length], [0, 1], "narrowed to one");
  await ctx.close();
});

await check("arcs · no errors in the console or the network", async () => { eq(errors, [], "errors"); }, { always: true });

await browser.close();
server.close();
const failed = results.filter(r => r[0] !== "ok");
console.log(`\n${results.length - failed.length}/${results.length} arcs checks passed`);
process.exit(failed.length ? 1 : 0);
