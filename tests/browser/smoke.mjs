// Browser smoke tests (real browser, real page) — npm run test:browser
// Serves the repo with a tiny static server, drives the installed Edge/Chrome through
// playwright-core (no browser download) and checks language, routing, filters, routes,
// clustered markers, touch gestures and the responsive widths. Screenshots → test-results/.
//   BROWSER_CHANNEL=chrome npm run test:browser   (default: msedge)
//   SMOKE_ONLY=map node tests/browser/smoke.mjs     (a subset, as a regular expression over the checks' names)
//   SMOKE_PART=2/4 node tests/browser/smoke.mjs     (one of four parts to run side by side: together they are every check)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { ROOT, siteFile, dataJson, PUBLISHED } from "./site.mjs";

const OUT = path.join(ROOT, "test-results");
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript", ".json": "application/json; charset=utf-8", ".jpeg": "image/jpeg", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".css": "text/css", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };

// A static server like `npx serve`. `rewrite(rel, text)` may change a text file on the fly (used to
// publish "new content" in the offline/update test); `status(rel)` other than 200 answers with that error;
// `data` = another campaign folder than the frozen one; `close()` drops every connection (= offline).
function startServer({ port = 0, rewrite, status, data } = {}) {
  const sockets = new Set();
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
    const file = siteFile(rel, data);
    if (!file) { res.writeHead(404); return res.end("not found"); }
    const code = status ? status(rel) : 200;
    if (code !== 200) { res.writeHead(code); return res.end("error"); }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
    if (rewrite && /\.(json|js|html)$/.test(file)) return res.end(rewrite(rel, fs.readFileSync(file, "utf8")));
    fs.createReadStream(file).pipe(res);
  });
  server.on("connection", s => { sockets.add(s); s.on("close", () => sockets.delete(s)); });
  return new Promise(r => server.listen(port, "127.0.0.1", () => r({
    server, port: server.address().port, base: `http://127.0.0.1:${server.address().port}/`,
    close: () => new Promise(done => { sockets.forEach(s => s.destroy()); server.close(() => done()); }),
  })));
}
const main = await startServer();
const server = main.server;
const BASE = main.base;

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge", headless: true });
const results = [];
const errors = [];
const only = process.env.SMOKE_ONLY ? new RegExp(process.env.SMOKE_ONLY, "i") : null;
const [part, parts] = (process.env.SMOKE_PART || "1/1").split("/").map(Number);
let turn = 0;
async function check(name, fn, { always } = {}) {
  if (!always && ((only && !only.test(name)) || turn++ % parts !== part - 1)) return;
  try { await fn(); results.push(["ok", name]); console.log(`ok   ${name}`); }
  catch (e) { results.push(["FAIL", name, e.message]); console.log(`FAIL ${name}\n     ${e.message}`); }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const json = name => dataJson(name + ".json");
const eq = (a, b, msg) => assert(JSON.stringify(a) === JSON.stringify(b), `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

async function open(ctxOpts, hash, { keepGuide = false, base = BASE } = {}) {
  const ctx = await browser.newContext(ctxOpts);
  if (!keepGuide) await ctx.addInitScript(() => { try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed"); } catch (e) {} });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`${hash}: ${e.message}`));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(`${hash}: ${m.text()}`); });
  // Every failed request is reported by URL (the site has no favicon, which browsers always ask for).
  page.on("response", r => { if (r.status() >= 400 && !/favicon.ico$/.test(r.url())) errors.push(`${hash}: ${r.status()} ${r.url()}`); });
  await page.goto(base + (hash || ""));
  // Any of them: on a phone an entry opened directly hides its section's page.
  await page.waitForFunction(() => [...document.querySelectorAll(".cc-page, .cc-mapwrap, .cc-doc")].some(el => el.getClientRects().length), null, { timeout: 15000 });
  return { ctx, page };
}
const markerTotal = page => page.$$eval(".cc-marker", bs => bs.reduce((n, b) => { const m = /^(\d+) /.exec(b.getAttribute("title")); return n + (m ? +m[1] : 1); }, 0));
const routeInks = page => page.$$eval(".cc-routes polyline", ps => ps.map(p => `${p.getAttribute("stroke")}|${p.getAttribute("stroke-dasharray") || ""}`).filter(s => !s.startsWith("rgba")));
const DESKTOP = { viewport: { width: 1280, height: 820 } };
const PHONE = { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
// The language switch: in the top bar, or inside «Más» on phones.
const switchLang = async (page, lang) => {
  const phone = await page.locator(".cc-bottom").isVisible();
  if (phone) await page.click("[data-more=sheet]");
  await page.click(`.cc-lang button:has-text('${lang}')`);
  if (phone) { await page.click(".cc-sheet-h button"); await page.waitForSelector(".cc-sheet", { state: "detached" }); }
};

// ── Language ────────────────────────────────────────────────────────────────
await check("i18n · Spanish is the initial language (no saved preference)", async () => {
  const { ctx, page } = await open(DESKTOP, "", { keepGuide: true });
  eq(await page.getAttribute("html", "lang"), "es-AR", "html lang");
  eq(await page.title(), "Crónica de Exandria", "title");
  assert(await page.isVisible(".cc-welcome:has-text('Descubrí las aventuras de Bund Der Vier')"), "the first-visit welcome is in Spanish");
  eq((await page.textContent(".cc-tab.is-on")).trim(), "Ahora", "the home's tab");
  eq((await page.textContent(".cc-lang .is-on")).trim(), "ES", "ES pressed");
  await ctx.close();
});

await check("i18n · ES → EN keeps the open entry, translates UI + content, persists; EN → ES", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle/event/s11_04");
  const esTitle = await page.textContent(".cc-doc-h");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  eq(new URL(page.url()).hash, "#/chronicle/event/s11_04", "route kept");
  const enTitle = await page.textContent(".cc-doc-h");
  eq(enTitle, "What the Witch's Book Says of Locus", "English original");
  assert(esTitle !== enTitle, "content changed language");
  eq((await page.textContent(".cc-tab.is-on")).trim(), "Chronicle", "tab label");
  eq(await page.evaluate(() => localStorage.getItem("chronicle-lang")), "en", "saved");
  await page.reload();
  await page.waitForSelector(".cc-doc-h");
  eq(await page.textContent(".cc-doc-h"), enTitle, "restored after reload");
  await page.click(".cc-lang button:has-text('ES')");
  await page.waitForFunction(() => document.documentElement.lang === "es-AR");
  eq(await page.textContent(".cc-doc-h"), esTitle, "back to Spanish");
  eq((await page.textContent(".cc-doc .cc-kick-k")).trim(), "Acontecimiento", "detail kind, over the title");
  await ctx.close();
});

await check("i18n · no interface text left in English on the main screens (ES)", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  await page.click("button[aria-controls=cc-filters]");
  const leftovers = [];
  for (const hash of ["#/chronicle", "#/sessions", "#/quests", "#/characters", "#/places", "#/map", "#/saved", "#/chronicle/session/8", "#/chronicle/recap/12", "#/quests/quest/cassandra", "#/characters/character/pike", "#/places/place/vasselheim"]) {
    await page.evaluate(h => { location.hash = h; }, hash);
    await page.waitForTimeout(250);
    const text = await page.evaluate(() => document.querySelector(".cc-app").innerText);
    for (const w of ["Filters", "Session ", "Quests", "Characters", "Back", "Show in Chronicle", "What happened", "Unresolved threads", "Party member", "Events on the map", "Zoom in", "Read entry", "Played ", "Day ", "Previously on", "Saved", "Favourites", "Search"])
      if (text.includes(w)) leftovers.push(`${hash}: "${w}"`);
  }
  eq(leftovers, [], "English UI strings found");
  await ctx.close();
});

await check("search · bilingual and accent-insensitive in the UI", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  const count = async q => { await page.fill("input[type=search]", q); await page.waitForTimeout(120); return page.textContent(".cc-results-t"); };
  const a = await count("revelation"), b = await count("revelación"), c = await count("revelacion");
  eq([b, c], [a, a], "same results");
  assert(/^23 de 97/.test(a), `got "${a}"`);
  await ctx.close();
});

// ── Map: filters, routes, markers ───────────────────────────────────────────
await check("map · party filter uses OR for shared events; routes follow the selection only", async () => {
  const { ctx, page } = await open(DESKTOP, "#/map");
  await page.waitForTimeout(700);
  eq(await markerTotal(page), 97, "every event in exactly one marker");
  eq(await routeInks(page), ["#5a1f24|2 7"], "one shared journey line (not four, not chronological), dotted in sealing wax");
  await page.click(".cc-mapbtn");
  await page.waitForSelector(".cc-mappanel");
  const row = name => page.locator(".cc-partyrow", { hasText: name }).click();
  await row("Ayante");
  eq(await markerTotal(page), 92, "only Ayante's solo events hide; shared ones stay");
  await row("Ereldra"); await row("Sorfon");
  eq(await routeInks(page), ["#858590|11 4 2 4"], "Mortis alone: his own route in his colour");
  eq(await markerTotal(page), 63, "Mortis's events incl. shared");
  // A quest filter changes pins, never the routes.
  await page.evaluate(() => { location.hash = "#/chronicle"; });
  await page.click("button[aria-controls=cc-filters]");
  await page.selectOption(".cc-field:has-text('Misión') select", "cassandra");
  await page.evaluate(() => { location.hash = "#/map"; });
  await page.waitForTimeout(400);
  eq(await routeInks(page), ["#858590|11 4 2 4"], "quest filter leaves routes alone");
  assert(await markerTotal(page) < 63, "quest filter narrows pins");
  await ctx.close();
});

await check("map · phone: tap a cluster → list → event, popup inside the screen, no page scroll", async () => {
  const { ctx, page } = await open(PHONE, "#/map");
  await page.waitForTimeout(900);
  const big = page.locator(".cc-marker", { hasText: /^\d+$/ }).first();
  const n = +(await big.textContent());
  await big.tap();
  await page.waitForSelector(".cc-plist");
  eq(await page.$$eval(".cc-plist-i", l => l.length), n, "list shows every event of the cluster");
  await page.locator(".cc-plist-i").nth(1).tap();
  await page.waitForFunction(() => /#\/map\/at\//.test(location.hash));
  const box = await page.locator("[data-nopan]:has(.cc-popup-t)").boundingBox();
  assert(box.x >= 0 && box.x + box.width <= 375, `popup at ${box.x}..${box.x + box.width}`);
  eq(await page.evaluate(() => document.documentElement.scrollWidth), 375, "no horizontal scroll");
  await page.screenshot({ path: path.join(OUT, "map-phone-popup.png") });
  await ctx.close();
});

await check("map · small phone (320×640): every marker's popup fits on screen, below the map bar", async () => {
  const { ctx, page } = await open({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true }, "#/map");
  await page.waitForTimeout(900);
  const bounds = async () => {
    const vp = await page.locator(".cc-vp").boundingBox(), bar = await page.locator(".cc-mapbar").boundingBox();
    return { top: bar.y + bar.height, bottom: vp.y + vp.height, left: vp.x, right: vp.x + vp.width };
  };
  const inside = async (sel, label) => {
    await page.waitForTimeout(250);                                   // let the pop-in animation settle
    const b = await page.locator(sel).last().boundingBox(), r = await bounds();
    assert(b.x >= r.left && b.x + b.width <= r.right + 0.5, `${label}: x ${b.x.toFixed(0)}..${(b.x + b.width).toFixed(0)}`);
    assert(b.y >= r.top - 0.5 && b.y + b.height <= r.bottom + 0.5, `${label}: y ${b.y.toFixed(0)}..${(b.y + b.height).toFixed(0)} not within ${r.top.toFixed(0)}..${r.bottom.toFixed(0)}`);
  };
  const n = await page.locator(".cc-marker").count();
  for (let i = 0; i < n; i++) {
    await page.evaluate(() => { location.hash = "#/map"; });
    await page.waitForTimeout(300);
    const mk = page.locator(".cc-marker").nth(i);
    const title = await mk.getAttribute("title");
    await mk.tap();
    if (await page.locator(".cc-plist").count()) {
      await inside("[data-nopan]:has(.cc-plist)", `list "${title}"`);
      await page.locator(".cc-plist-i").first().tap();
    }
    await page.waitForSelector(".cc-popup-t");
    await inside("[data-nopan]:has(.cc-popup-t)", `popup "${title}"`);
  }
  await page.screenshot({ path: path.join(OUT, "map-320-popup.png") });
  await ctx.close();
});

await check("map · touch gestures: pinch zooms, one finger pans", async () => {
  const { ctx, page } = await open(PHONE, "#/map");
  await page.waitForTimeout(900);
  const cdp = await ctx.newCDPSession(page);
  const zoom = () => page.textContent(".cc-zlabel").then(t => parseInt(t, 10));
  const world = () => page.$eval(".cc-vp > div", d => d.style.transform);
  const z0 = await zoom();
  const pts = (d) => [{ x: 187 - d, y: 500 }, { x: 187 + d, y: 500 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pts(30) });
  for (let d = 40; d <= 120; d += 10) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pts(d) });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  const z1 = await zoom();
  assert(z1 > z0, `pinch zoom ${z0}% → ${z1}%`);
  const w0 = await world();
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 200, y: 450 }] });
  for (let i = 1; i <= 6; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 200 - i * 15, y: 450 - i * 10 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  assert((await world()) !== w0, "pan moved the map");
  await ctx.close();
});

await check("map · back to the Chronicle from the bottom nav keeps filters", async () => {
  const { ctx, page } = await open(PHONE, "#/map");
  await page.locator(".cc-bn", { hasText: "Crónica" }).tap();
  await page.waitForSelector(".cc-results-t");
  eq(new URL(page.url()).hash, "#/chronicle", "route");
  await ctx.close();
});

// ── The top bar and «Más» ───────────────────────────────────────────────────
// Every section offered at once: the Arcs need a record, so one is served here (never written to data/; no service worker,
// which would answer first).
const ARC = [{ id: "fx-arc", title: "Fixture arc", summary: "Test.", status: "active", scope: "world", beats: [{ eventId: "s1_01" }] }];
const withArcs = page => page.route("**/data/arcs.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ARC) })).then(() => page.reload()).then(() => page.waitForSelector(".cc-page, .cc-mapwrap"));
const ALL_SECTIONS = ["now", "chronicle", "sessions", "quests", "characters", "map", "places", "arcs", "battles"];
for (const lang of ["ES", "EN"]) {
  await check(`bar · ${lang}: every control on screen and named at nine widths, whichever of the nine sections is open`, async () => {
    const { ctx, page } = await open({ viewport: { width: 1440, height: 760 }, serviceWorkers: "block" }, "#/chronicle");
    await withArcs(page);
    await page.click(`.cc-lang button:has-text('${lang}')`);
    for (const w of [720, 768, 900, 1024, 1160, 1180, 1280, 1366, 1440]) {
      await page.setViewportSize({ width: w, height: 760 });
      for (const s of ALL_SECTIONS) {
        await page.evaluate(h => { location.hash = h; }, `#/${s}`);
        await page.waitForTimeout(40);
        const bad = await page.evaluate(() => {
          const seen = e => e.getClientRects().length > 0, box = document.querySelector(".cc-tabs-in").getBoundingClientRect();
          const all = [...document.querySelectorAll(".cc-top a, .cc-top button")].filter(seen).map(e => ({ n: e.textContent.trim() || e.title, tab: !!e.closest(".cc-tabs-in"), r: e.getBoundingClientRect() })).sort((a, b) => a.r.left - b.r.left);
          const out = all.filter((x, i) => x.r.left < -0.5 || x.r.right > innerWidth + 0.5 || (x.tab && (x.r.left < box.left - 0.5 || x.r.right > box.right + 0.5)) || (i && x.r.left < all[i - 1].r.right - 0.5)).map(x => x.n);
          // The name is always written, whole and at a readable size: a touch screen has no hover to tell an icon's name.
          const names = [...document.querySelectorAll(".cc-top .cc-tab")].map(e => { const l = e.querySelector(".cc-tab-label"), r = l.getBoundingClientRect(), b = e.getBoundingClientRect();
            return r.width && r.left >= b.left - 0.5 && r.right <= b.right + 0.5 && r.bottom <= b.bottom && parseFloat(getComputedStyle(l).fontSize) >= 11 ? null : `${l.textContent}: no readable name`; }).filter(Boolean);
          return [...out, ...names, ...(document.querySelectorAll(".cc-top .cc-tab.is-on").length === 1 ? [] : ["no single current tab"]), ...(all.length === 13 ? [] : [`${all.length} controls`]), ...(document.documentElement.scrollWidth > innerWidth ? ["sideways scroll"] : [])];
        });
        eq(bad, [], `${w}px, #/${s}`);
      }
    }
    await ctx.close();
  });
}
await check("bar · «Más»: by mouse and by keyboard; it takes the open section's name; another tab still takes one click", async () => {
  const { ctx, page } = await open({ ...DESKTOP, serviceWorkers: "block" }, "#/chronicle");
  await withArcs(page);
  const menu = () => page.locator(".cc-menu").count(), more = page.locator("[data-more=tab]");
  eq(await page.$$eval(".cc-tabs-in .cc-tab", as => as.map(a => a.textContent.trim())), ["Ahora", "Crónica", "Sesiones", "Misiones", "Personajes", "Mapa"], "the tabs");
  eq([await more.getAttribute("aria-expanded"), await menu()], ["false", 0], "closed");
  await more.click();
  eq([await more.getAttribute("aria-expanded"), await page.$$eval(".cc-menu a", as => as.map(a => a.textContent.trim()))], ["true", ["Lugares", "Arcos", "Combates"]], "the other sections");
  assert(await page.$$eval(".cc-menu a", as => as.every(a => a.getBoundingClientRect().height >= 44)), "44 px rows");
  await page.screenshot({ path: path.join(OUT, "more-1280.png") });
  await page.keyboard.press("Tab");
  eq(await page.evaluate(() => document.activeElement.textContent.trim()), "Lugares", "Tab enters the menu");
  await page.keyboard.press("Escape");
  eq([await menu(), await page.evaluate(() => document.activeElement.dataset.more)], [0, "tab"], "Esc closes it and gives the focus back");
  await page.keyboard.press("Enter");
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  eq(await menu(), 0, "leaving it with Tab closes it");
  await more.click();
  await page.click(".cc-menu a[href='#/battles']");
  await page.waitForSelector(".cc-bt-page");
  eq([await menu(), (await more.locator(".cc-tab-label").textContent()).trim(), /is-on/.test(await more.getAttribute("class"))], [0, "Combates", true], "the open section names the tab");
  await more.click();
  eq(await page.getAttribute(".cc-menu a[href='#/battles']", "aria-current"), "page", "marked in the menu");
  await page.click(".cc-tab[href='#/sessions']");
  await page.waitForSelector(".cc-list [data-se]");
  eq([await menu(), (await more.locator(".cc-tab-label").textContent()).trim()], [0, "Más"], "one click to another tab");
  await more.click();
  await page.mouse.click(40, 500);
  eq([await menu(), await page.evaluate(() => location.hash)], [0, "#/sessions"], "a click outside only closes it");
  await ctx.close();
});
await check("bar · phone 320: five fixed places that fit, the rest in the sheet with the language; «Más» keeps its name; Esc gives the focus back", async () => {
  const { ctx, page } = await open({ ...PHONE, viewport: { width: 320, height: 640 }, serviceWorkers: "block" }, "#/now");
  await withArcs(page);
  const buttons = await page.$$eval(".cc-bn", bs => bs.map(b => { const l = b.querySelector("span:last-child"); return [b.textContent.trim(), l.scrollWidth <= l.clientWidth + 1 && b.getBoundingClientRect().height >= 44]; }));
  eq(buttons, [["Ahora", true], ["Crónica", true], ["Misiones", true], ["Personajes", true], ["Más", true]], "whole labels");
  await page.tap("[data-more=sheet]");
  eq(await page.$$eval(".cc-sheet-item", es => es.map(e => e.textContent.trim())), ["Sesiones", "Lugares", "Arcos", "Combates", "Mapa", "Guardados", "Ayuda", "Íconos y colores"], "the sheet: what the bar does not have");
  eq(await page.$$eval(".cc-sheet .cc-lang button", bs => bs.map(b => [b.textContent.trim(), b.getBoundingClientRect().height >= 44, b.getBoundingClientRect().width >= 44])), [["ES", true, true], ["EN", true, true]], "the language");
  await page.screenshot({ path: path.join(OUT, "more-320.png") });
  await page.focus(".cc-sheet-item");
  await page.keyboard.press("Escape");
  eq([await page.locator(".cc-sheet").count(), await page.evaluate(() => document.activeElement.dataset.more)], [0, "sheet"], "closed");
  await page.tap("[data-more=sheet]");
  await page.locator(".cc-sheet-item", { hasText: "Arcos" }).tap();
  await page.waitForSelector(".cc-arccard");
  eq([(await page.textContent("[data-more=sheet]")).trim(), await page.getAttribute("[data-more=sheet]", "aria-current")], ["Más", "true"], "it keeps its name, and says the open section is inside");
  await page.tap("[data-more=sheet]");
  eq(await page.$$eval(".cc-sheet-item[aria-current=page]", es => es.map(e => e.textContent.trim())), ["Arcos"], "which one, in the sheet");
  await ctx.close();
});

// ── What opens over the page on a touch screen ──────────────────────────────
await check("layers · phone: Back closes «Más», the filters, the map's panel and a marker's card, and stays in the section; the focus returns to what opened them", async () => {
  const { ctx, page } = await open(PHONE, "#/sessions");
  const at = () => page.evaluate(() => location.hash), go = async (h, sel) => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForSelector(sel); await page.waitForTimeout(250); };
  const opens = async (opener, sel, hash) => {
    await page.tap(opener); await page.waitForSelector(sel);
    eq(await page.evaluate(s => !!document.activeElement.closest(s), sel), true, `${sel}: the focus goes in`);
    await page.goBack(); await page.waitForSelector(sel, { state: "detached" });
    // The focus goes back on the frame after the sheet has gone: wait for it, not for a fixed time.
    const back = await page.waitForFunction(s => document.activeElement.matches(s), opener, { timeout: 2000 }).then(() => true, () => false);
    eq([await at(), back], [hash, true], `${sel}: Back closes it, the section stays, the focus is on what opened it`);
  };
  await opens("[data-more=sheet]", ".cc-sheet[data-dialog=more]", "#/sessions");
  // A link of the sheet takes its place in the history: one Back is enough to return.
  await page.tap("[data-more=sheet]");
  await page.locator(".cc-sheet-item", { hasText: "Lugares" }).tap();
  await page.waitForFunction(() => location.hash === "#/places");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/sessions");
  eq(await page.locator(".cc-sheet").count(), 0, "no sheet on the way back");
  await go("#/chronicle", ".cc-evlist [data-ev]");
  await opens("[aria-controls=cc-filters]", ".cc-sheet", "#/chronicle");
  // What was chosen in the sheet stays after Back.
  await page.tap("[aria-controls=cc-filters]");
  await page.locator("#cc-filters select").first().selectOption({ index: 1 });
  await page.goBack(); await page.waitForSelector(".cc-sheet", { state: "detached" });
  assert(/activo/.test(await page.getAttribute("[aria-controls=cc-filters]", "aria-label")), "the filter is kept, and the button says so");
  await go("#/map", ".cc-marker");
  await page.locator(".cc-mapbar .cc-mapbtn[aria-expanded]").first().tap(); await page.waitForSelector(".cc-mappanel");
  await page.goBack(); await page.waitForSelector(".cc-mappanel", { state: "detached" });
  eq(await at(), "#/map", "the map's panel");
  await page.evaluate(() => { location.hash = "#/map/at/s17_10"; }); await page.waitForSelector("[data-popup]"); await page.waitForTimeout(400);
  await page.goBack(); await page.waitForSelector("[data-popup]", { state: "detached" });
  eq(await at(), "#/map", "a marker's card");
  await ctx.close();
});
await check("layers · phone: a second tap anywhere on «Más», however quick, closes the sheet or does nothing: never the language, never another page", async () => {
  for (const [width, height, lang] of [[320, 568, "ES"], [390, 844, "ES"], [390, 844, "EN"], [667, 375, "ES"]]) {
    const { ctx, page } = await open({ ...PHONE, viewport: { width, height } }, "#/quests");
    if (lang === "EN") await switchLang(page, lang);
    const b = await page.locator("[data-more=sheet]").boundingBox(), at = () => page.evaluate(() => [document.documentElement.lang.slice(0, 2).toUpperCase(), location.hash, document.querySelectorAll("[data-dialog=more]").length]);
    for (const [fx, fy, ms] of [[.5, .5, 40], [.5, .5, 180], [.5, .5, 600], [.05, .1, 180], [.95, .1, 180], [.05, .9, 180], [.95, .9, 180]]) {
      const x = b.x + b.width * fx, y = b.y + b.height * fy, where = `${width}×${height} ${lang}, ${fx}/${fy} of the button, ${ms} ms`;
      await page.touchscreen.tap(x, y); await page.waitForTimeout(ms); await page.touchscreen.tap(x, y); await page.waitForTimeout(350);
      const [l, hash, open] = await at();
      eq([l, hash], [lang, "#/quests"], where);
      if (fx === .5) eq(open, 0, `${where}: closed`);
      if (open) { await page.keyboard.press("Escape"); await page.waitForSelector("[data-dialog=more]", { state: "detached" }); }
    }
    await ctx.close();
  }
});
await check("layers · a reload with a panel, the search or the filters open leaves no Back press that does nothing", async () => {
  const cases = [[PHONE, "#/quests", p => p.tap("[data-more=sheet]"), "[data-dialog=more]"], [PHONE, "#/quests", p => p.tap(".cc-top .cc-searchbtn"), "[data-dialog=search]"],
    [PHONE, "#/chronicle", p => p.tap("[aria-controls=cc-filters]"), ".cc-sheet"], [PHONE, "#/map", p => p.locator(".cc-mapbar .cc-mapbtn[aria-expanded]").first().tap(), ".cc-mappanel"], [DESKTOP, "#/quests", p => p.keyboard.press("Control+k"), "[data-dialog=search]"]];
  for (const [opts, hash, act, sel] of cases) {
    const { ctx, page } = await open(opts, "#/sessions"), at = h => page.waitForFunction(x => location.hash === x, h, { timeout: 3000 }).then(() => h, () => page.evaluate(() => location.hash));
    await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(500);
    await act(page); await page.waitForSelector(sel); await page.waitForTimeout(200);
    await page.reload(); await page.waitForFunction(() => [...document.querySelectorAll(".cc-page, .cc-mapwrap")].some(e => e.getClientRects().length)); await page.waitForTimeout(400);
    eq([await page.locator(sel).count(), await page.evaluate(() => location.hash)], [0, hash], `${sel}: the page itself after the reload`);
    await page.goBack(); eq(await at("#/sessions"), "#/sessions", `${sel}: one Back leaves`);
    await page.goForward(); eq(await at(hash), hash, `${sel}: and Forward returns`);
    await ctx.close();
  }
});
await check("entries · phone: one bar at the top (Back and the entry's actions), the title in the first third, the bars back with the list", async () => {
  const { ctx, page } = await open(PHONE, "#/chronicle/event/s11_04");
  await page.waitForSelector(".cc-doc-h");
  const seen = () => page.evaluate(() => { const v = s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length); const h = document.querySelector(".cc-doc-h"); return [v(".cc-top"), v(".cc-docbar"), v(".cc-bottom"), !h || h.getBoundingClientRect().top < innerHeight / 3]; });
  eq(await seen(), [false, true, true, true], "the entry");
  await page.tap(".cc-docbar .cc-back");
  await page.waitForFunction(() => location.hash === "#/chronicle");
  eq((await seen()).slice(0, 3), [true, false, true], "the list");
  await ctx.close();
});
const mapAt = page => page.evaluate(() => { const w = document.querySelector("[data-world]").getBoundingClientRect(), v = document.querySelector(".cc-vp").getBoundingClientRect(); return { x: (v.left + v.width / 2 - w.left) / w.width * 100, y: (v.top + v.height / 2 - w.top) / w.height * 100, w: w.width, strip: Math.round(Math.max(0, w.top - v.top, v.bottom - w.bottom)) }; });
const sizeTo = async (page, [width, height]) => { await page.setViewportSize({ width, height }); await page.waitForTimeout(600); };
await check("map · turning the phone or resizing the window keeps what was at the centre, as big as the zoom allows; turning back changes nothing", async () => {
  for (const [opts, from, to] of [[PHONE, [390, 844], [844, 390]], [PHONE, [844, 390], [390, 844]], [DESKTOP, [1366, 768], [900, 700]]]) {
    const { ctx, page } = await open({ ...opts, viewport: { width: from[0], height: from[1] } }, "#/map"), what = `${from.join("×")} → ${to.join("×")}`;
    await page.waitForSelector(".cc-marker"); await page.waitForTimeout(800);
    for (let i = 0; i < 2; i++) await page.locator(".cc-zoom .cc-zbtn").first().click();
    const v = await page.locator(".cc-vp").boundingBox(), x = v.x + v.width * .8, y = v.y + v.height * .8;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 110, y - 60, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(200);
    const a = await mapAt(page);
    for (let i = 0; i < 3; i++) {
      await sizeTo(page, to);
      const b = await mapAt(page), box = await page.$eval(".cc-vp", e => e.clientWidth);
      assert(Math.hypot(a.x - b.x, a.y - b.y) < .2, `${what}: ${a.x.toFixed(2)},${a.y.toFixed(2)} became ${b.x.toFixed(2)},${b.y.toFixed(2)}`);
      assert(Math.abs(b.w - Math.min(a.w, box * 6)) < 2, `${what}: as big (${Math.round(a.w)} → ${Math.round(b.w)} px)`);
      await sizeTo(page, from);
      const c = await mapAt(page);
      assert(Math.hypot(a.x - c.x, a.y - c.y) < .02 && Math.abs(a.w - c.w) < 1, `${what}, turn ${i + 1}: back at ${c.x.toFixed(2)},${c.y.toFixed(2)}, ${Math.round(c.w)} px`);
    }
    await ctx.close();
  }
});
await check("map · an open card keeps its marker on screen when the phone is turned; the offline note coming and going leaves no strip under the map", async () => {
  const { ctx, page } = await open({ ...PHONE, viewport: { width: 844, height: 390 } }, "#/map/at/s11_04");
  await page.waitForSelector("[data-popup]"); await page.waitForTimeout(800);
  const seen = () => page.evaluate(() => { const m = [...document.querySelectorAll(".cc-marker")].find(b => b.dataset.ev.split(" ").includes("s11_04")).getBoundingClientRect(), v = document.querySelector(".cc-vp").getBoundingClientRect(); return m.left >= v.left && m.right <= v.right && m.top >= v.top && m.bottom <= v.bottom; });          // on the smallest phone the card covers it, as when it is opened there
  for (const size of [[390, 844], [844, 390], [320, 568], [844, 390]]) { await sizeTo(page, size); eq(await seen(), true, `${size.join("×")}: the card's marker`); }
  await sizeTo(page, [390, 844]);
  const net = on => page.evaluate(on => { Object.defineProperty(navigator, "onLine", { configurable: true, get: () => on }); dispatchEvent(new Event(on ? "online" : "offline")); }, on);
  await page.evaluate(() => { location.hash = "#/sessions"; }); await page.waitForSelector(".cc-list [data-se]"); await net(false); await page.waitForSelector(".cc-offline");
  await page.evaluate(() => { location.hash = "#/map"; }); await page.waitForSelector(".cc-marker"); await page.waitForTimeout(800);
  await page.evaluate(() => { location.hash = "#/map/at/s11_04"; }); await page.waitForTimeout(800);
  await page.locator(".cc-offline button").click(); await page.waitForTimeout(600);
  eq([await page.locator(".cc-offline").count(), (await mapAt(page)).strip], [0, 0], "the note hidden");
  await ctx.close();
});
await check("map · a phone on its side: every control of a marker's card can be tapped without moving the map; the 15 MB image waits for a zoom", async () => {
  const preview = path.join(ROOT, "assets", "exandria-map-preview.jpeg");
  for (const [width, height] of [[844, 390], [667, 375]]) {
    const { ctx, page } = await open({ ...PHONE, viewport: { width, height }, serviceWorkers: "block" }, "#/map");
    let asked = 0;
    await page.route("**/exandria-map.jpeg", r => { asked++; return r.fulfill({ path: preview }); });
    await page.waitForSelector(".cc-marker");
    for (const h of ["#/map/at/s17_10", "#/map/at/s11_04"]) {
      await page.evaluate(x => { location.hash = x; }, h); await page.waitForSelector("[data-popup]"); await page.waitForTimeout(500);
      const off = await page.$$eval("[data-popup] a, [data-popup] button", es => es.filter(e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !t || !e.contains(t); }).map(e => e.textContent.trim() || e.getAttribute("aria-label")));
      eq(off, [], `${width}×${height} ${h}: out of reach`);
    }
    eq(asked, 0, `${width}: not asked for before a zoom`);
    await page.evaluate(() => { location.hash = "#/map"; }); await page.waitForTimeout(200);
    for (let i = 0; i < 5; i++) await page.locator(".cc-zoom .cc-zbtn").first().tap();
    await page.waitForTimeout(400);
    assert(asked > 0, `${width}: asked for once zoomed in`);
    await ctx.close();
  }
});
await check("map · on the smallest phones a card that does not fit scrolls: every control can be reached, on its side and with the offline note", async () => {
  for (const [width, height, note] of [[568, 320, false], [568, 320, true], [320, 568, true], [320, 454, false]]) for (const id of ["s11_04", "s1_02"]) {
    const { ctx, page } = await open({ ...PHONE, viewport: { width, height } }, "#/sessions"), at = `${width}×${height}${note ? " with the note" : ""}, ${id}`;
    if (note) { await page.evaluate(() => { Object.defineProperty(navigator, "onLine", { configurable: true, get: () => false }); dispatchEvent(new Event("offline")); }); await page.waitForSelector(".cc-offline"); }
    await page.evaluate(h => { location.hash = h; }, `#/map/at/${id}`); await page.waitForSelector("[data-popup]"); await page.waitForTimeout(900);
    const card = page.locator("[data-popup]"), view = await page.locator(".cc-mapwrap").boundingBox(), box = await card.boundingBox();
    assert(box.y >= view.y && box.y + box.height <= view.y + view.height + 1, `${at}: the card inside the map (${Math.round(box.y + box.height)} of ${Math.round(view.y + view.height)})`);
    eq(await card.evaluate(p => { const q = p.getBoundingClientRect(); return [...document.querySelectorAll(".cc-mapbar button,.cc-zoom button")].filter(b => { const r = b.getBoundingClientRect(); return b.checkVisibility() && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top; }).map(b => b.className); }), [], `${at}: the map's controls over the card`);
    assert(box.width >= 270, `${at}: a card as wide as elsewhere (${Math.round(box.width)})`);
    const bar = await page.$$eval(".cc-bn", bs => bs.map(b => { const g = document.createRange(); g.selectNodeContents(b); const r = g.getBoundingClientRect(); return [r.left, r.right]; }).filter(([l, r]) => r > l));
    eq(bar.slice(1).filter(([l], i) => l - bar[i][1] < 4).length, 0, `${at}: the bar's names apart`);
    const names = await card.locator("a,button").count(), off = [];
    for (let i = 0; i < names; i++) {
      const c = card.locator("a,button").nth(i);
      await c.evaluate(e => { const p = e.closest("[data-popup]"), r = e.getBoundingClientRect(), q = p.getBoundingClientRect(); p.scrollTop += r.top - q.top - (q.height - r.height) / 2; });      // as a finger does: only the card moves
      if (!await c.evaluate(e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!t && e.contains(t); })) off.push(await c.textContent());
    }
    eq([names >= 5, off], [true, []], `${at}: out of reach`);
    assert(await card.locator(".cc-popup-s").evaluate(e => e.clientHeight >= 40), `${at}: the summary shows`);
    await ctx.close();
  }
});
await check("filters · on a touch screen what each selector shows is whole, and the link to the recap says a word beside its icon", async () => {
  for (const [width, height] of [[320, 568], [360, 740], [768, 1024], [844, 390]]) for (const lang of ["ES", "EN"]) {
    const { ctx, page } = await open({ ...PHONE, viewport: { width, height } }, "#/chronicle");
    if (lang === "EN") await switchLang(page, lang);
    assert(await page.locator(".cc-latest .cc-latest-s").isVisible(), `${lang} ${width}: the word`);
    await page.tap("[aria-controls=cc-filters]"); await page.waitForSelector("#cc-filters");
    const cut = await page.$$eval("#cc-filters select", all => { const pen = document.createElement("canvas").getContext("2d");
      return all.filter(s => { const c = getComputedStyle(s); pen.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; return pen.measureText(s.selectedOptions[0].textContent).width > s.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) + 1; }).map(s => s.selectedOptions[0].textContent); });
    eq(cut, [], `${lang} ${width}: cut`);
    await ctx.close();
  }
});

await check("band · the title, the recap and the switch: on phones 12 px apart at any width; from 720 px up all with their words, in one row, both languages", async () => {
  const band = page => page.evaluate(() => { const H = [...document.querySelectorAll(".cc-main .cc-sechead")].find(e => e.offsetWidth), seen = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
    const text = document.createRange(); text.selectNodeContents(H.querySelector("h1")); const t = text.getBoundingClientRect(), ctl = [...H.children].filter(e => !/^(H1|P)$/.test(e.tagName) && seen(e)), rs = ctl.map(e => e.getBoundingClientRect());
    const row = rs.filter(r => r.top < t.bottom && r.bottom > t.top), latest = H.querySelector(".cc-latest");
    return { gap: Math.round(Math.min(...row.map(r => r.left)) - t.right), over: document.documentElement.scrollWidth - innerWidth, inRow: row.length === rs.length && rs.every((r, i) => !i || r.left - rs[i - 1].right >= 8),
      recap: !latest || [...latest.querySelectorAll("span")].some(seen), words: [...H.querySelectorAll(".cc-seg button>span")].every(seen), sub: (r => !row.some(q => r.right > q.left && r.bottom > q.top && r.top < q.bottom))((() => { const g = document.createRange(); g.selectNodeContents(H.querySelector("p")); return g.getBoundingClientRect(); })()) }; });
  for (const lang of ["ES", "EN"]) {
    let { ctx, page } = await open(PHONE, "#/chronicle");
    if (lang === "EN") await switchLang(page, lang);
    await page.evaluate(() => document.fonts.ready);
    for (const hash of ["#/chronicle", "#/sessions", "#/characters"]) { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForFunction(h => document.querySelector(".cc-main .cc-density, .cc-main .cc-modes") && location.hash === h, hash); await page.waitForTimeout(80);
      for (let width = 360; width <= 430; width += 4) { await page.setViewportSize({ width, height: 800 }); const b = await band(page); assert(b.gap >= 12 && b.recap && b.over <= 0, `${lang} ${hash} ${width}: ${JSON.stringify(b)}`); } }
    await ctx.close();
    ({ ctx, page } = await open({ viewport: { width: 768, height: 900 } }, "#/chronicle"));       // a mouse: it was the icon alone
    if (lang === "EN") await switchLang(page, lang);
    await page.evaluate(() => document.fonts.ready);
    for (const hash of ["#/chronicle", "#/chronicle/calendar", "#/sessions", "#/characters", "#/characters/graph"]) { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForFunction(h => document.querySelector(".cc-main .cc-density, .cc-main .cc-modes") && location.hash === h, hash); await page.waitForTimeout(80);
      for (const width of [720, 768, 820, 860, 900, 960, 1024, 1280]) { await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(30); const b = await band(page); assert(b.gap >= 8 && b.recap && b.words && b.inRow && b.sub && b.over <= 0, `${lang} ${hash} ${width}: ${JSON.stringify(b)}`); } }
    await ctx.close();
  }
});

// ── In-world dates ─────────────────────────────────────────────────────────
await check("dates · day 40 is 11 Misuthar 867 on every page, in both languages; what the log wrote stays beside it, untouched", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle/event/s17_17");
  const text = async sel => (await page.textContent(sel)).replace(/\s+/g, " ");
  const go = async (h, sel) => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForSelector(sel, { state: "attached" }); await page.waitForTimeout(80); };
  for (const [lang, day, wrote] of [["ES", "Día 40", "registrado como «40 Horisal 867»"], ["EN", "Day 40", "recorded as “40 Horisal 867”"]]) {
    await page.click(`.cc-lang button:has-text("${lang}")`);
    await go("#/chronicle/event/s17_17", ".cc-detail .cc-spot");
    const facts = await text(".cc-detail .cc-ehead") + await text(".cc-detail .cc-spot");
    assert(facts.includes(`${day} · 11 Misuthar 867`) && facts.includes(wrote), `${lang} event: ${facts}`);
    assert(/11 Misuthar 867/.test(await text(".cc-main .cc-group")), `${lang}: the Chronicle's day`);
    await go("#/sessions/session/10", ".cc-detail .cc-byline");
    assert(/9 Misuthar 867/.test(await text(".cc-detail .cc-byline")), `${lang}: the session's line`);
    assert(/38 Horisal 867/.test(await text(".cc-detail")), `${lang}: the log's own clock, quoted as written`);
    await go("#/now", ".cc-now");
    assert((await text(".cc-now")).includes("11 Misuthar 867"), `${lang}: Now`);
  }
  await ctx.close();
});

// ── The home ────────────────────────────────────────────────────────────────
await check("home · an empty or unknown address and the brand open Ahora; every old address still opens what it named; Back works", async () => {
  const { ctx, page } = await open(DESKTOP, "");
  const at = () => page.evaluate(() => [document.querySelector(".cc-tab.is-on").getAttribute("href"), (document.querySelector(".cc-main :is(.cc-sec-h,.cc-now-h)") || {}).textContent]);
  await page.waitForSelector(".cc-now");
  eq(await at(), ["#/now", "Ahora"], "no address");
  for (const h of ["#/", "#/nope", "#/nope/event/s1_01"]) { await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(80); eq((await at())[0], "#/now", h); }
  for (const [h, tab, title] of [["#/chronicle", "#/chronicle", null], ["#/chronicle/event/s11_04", "#/chronicle", "Lo que el libro de la bruja dice de Locus"], ["#/sessions/session/8", "#/sessions", null], ["#/quests/quest/cassandra", "#/quests", null],
    ["#/characters/character/sorfon", "#/characters", "Sorfon"], ["#/chronicle/recap/17", "#/chronicle", null], ["#/chronicle/calendar/d0040", "#/chronicle", null], ["#/characters/graph/ereldra", "#/characters", null]]) {
    await page.evaluate(x => { location.hash = x; }, h);
    await page.waitForTimeout(150);
    eq([(await at())[0], await page.evaluate(() => location.hash)], [tab, h], "an old address");
    if (/\/(event|session|quest|character|recap)\//.test(h)) assert(await page.isVisible(".cc-detail .cc-doc-h"), `${h}: its entry`);
    if (title) eq((await page.textContent(".cc-detail .cc-doc-h")).trim(), title, h);
  }
  await page.click(".cc-brand");
  await page.waitForSelector(".cc-now");
  eq(await page.evaluate(() => location.hash), "#/now", "the brand");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/characters/graph/ereldra");
  await ctx.close();
});
// ── Responsive widths ───────────────────────────────────────────────────────
for (const [w, h] of [[320, 640], [360, 740], [390, 844], [430, 932], [768, 1024], [1280, 820]]) {
  await check(`responsive · ${w}px: no horizontal scroll, header fits, language switch reachable`, async () => {
    const phone = w < 720;
    const { ctx, page } = await open({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone }, "#/chronicle");
    for (const hash of ["#/chronicle", "#/chronicle/event/s12_03", "#/chronicle/recap/12", "#/sessions", "#/quests/quest/cassandra", "#/characters", "#/places", "#/saved", "#/map"]) {
      await page.evaluate(x => { location.hash = x; }, hash);
      await page.waitForTimeout(300);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      assert(sw <= w, `${hash}: scrollWidth ${sw} > ${w}`);
    }
    // The search and the help (both views, every answer open) fit too — no sideways scroll inside them either.
    const inside = sel => page.$eval(sel, el => [el.scrollWidth, el.clientWidth, document.documentElement.scrollWidth]);
    await page.evaluate(() => { location.hash = "#/chronicle"; });
    await page.click(".cc-top .cc-searchbtn");
    await page.fill(".cc-spanel input", "Vasselheim");
    await page.waitForTimeout(150);
    { const [a, b, c] = await inside(".cc-sbody"); assert(a <= b && c <= w, `search ${a}/${b}, page ${c}`); }
    if (w === 390 || w === 1280) await page.screenshot({ path: path.join(OUT, `search-${w}.png`) });
    await page.keyboard.press("Escape");
    await page.evaluate(() => { location.hash = "#/chronicle"; });
    await page.locator(phone ? "[data-more=sheet]" : ".cc-actions button").first().click();
    if (phone) await page.locator(".cc-sheet-item", { hasText: "Ayuda" }).click();
    await page.waitForSelector("[data-dialog=help]");
    await page.$$eval(".cc-faq-i", ds => ds.forEach(d => { d.open = true; }));
    { const [a, b, c] = await inside(".cc-help"); assert(a <= b && c <= w, `help ${a}/${b}, page ${c}`); }
    if (w === 320 || w === 1280) await page.screenshot({ path: path.join(OUT, `help-${w}-open.png`) });
    await page.click(".cc-help-tabs button:last-child");
    { const [a, b, c] = await inside(".cc-help"); assert(a <= b && c <= w, `glossary ${a}/${b}, page ${c}`); }
    await page.keyboard.press("Escape");
    if (phone) { await page.click("[data-more=sheet]"); await page.$eval(".cc-sheet", el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished))); }     // on phones the language is inside «Más», once the sheet has come up
    const lang = await page.locator(".cc-lang").boundingBox(), brand = await page.locator(".cc-brand").boundingBox();
    assert(lang && lang.width > 0 && lang.x >= 0 && lang.x + lang.width <= w && lang.y + lang.height <= h, "language switch visible");
    if (phone) await page.keyboard.press("Escape"); else assert(brand.x + brand.width <= lang.x, "brand and switch do not overlap");
    assert(brand.x >= 0 && brand.x + brand.width <= w, "the brand fits");
    assert((await page.locator(".cc-bottom").isVisible()) === phone, "bottom nav only on phones");
    await page.evaluate(() => { location.hash = "#/chronicle"; });
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, `chronicle-${w}.png`) });
    await page.evaluate(() => { location.hash = "#/map"; });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT, `map-${w}.png`) });
    await ctx.close();
  });
}

// ── Canon lore ──────────────────────────────────────────────────────────────
// External pages are stubbed: the tests never reach Fandom, they only check what the app asks for.
const stubWiki = ctx => ctx.route(/^https:\/\/(criticalrole|forgottenrealms)\.fandom\.com\//, r => r.fulfill({ status: 200, contentType: "text/html", body: "<title>stub</title>" }));

await check("lore · collapsed by default; safe new-tab link; spoiler warning; ES ↔ EN; next entry folds again", async () => {
  const { ctx, page } = await open(DESKTOP, "#/places/place/taldorei");
  await stubWiki(ctx);
  const isOpen = () => page.locator(".cc-lore").evaluate(d => d.open);
  eq(await isOpen(), false, "collapsed");
  assert(!(await page.locator(".cc-lore-p").isVisible()), "summary hidden while collapsed");
  await page.click(".cc-lore summary");
  assert(await page.locator(".cc-lore-p").isVisible(), "summary shown");
  const a = page.locator(".cc-extlink");
  eq(await a.count(), 1, "one reference");
  eq(await a.getAttribute("href"), "https://criticalrole.fandom.com/wiki/Tal%27Dorei", "href");
  eq([await a.getAttribute("target"), await a.getAttribute("rel")], ["_blank", "noopener noreferrer"], "target/rel");
  assert((await a.textContent()).includes("Critical Role Wiki"), "source named");
  eq((await page.textContent(".cc-lore-hint")).trim(), "Información externa (Critical Role Wiki) · puede tener spoilers", "the folded row names its source");
  eq((await page.textContent(".cc-lore-warn")).trim(), "El artículo externo puede contener spoilers.", "spoiler warning");
  const [tab] = await Promise.all([ctx.waitForEvent("page"), a.click()]);
  await tab.waitForLoadState();
  eq(tab.url(), "https://criticalrole.fandom.com/wiki/Tal%27Dorei", "article opened in a new tab");
  eq(await tab.evaluate(() => window.opener), null, "no window.opener");
  await tab.close();
  eq(new URL(page.url()).hash, "#/places/place/taldorei", "the chronicle stays where it was");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  eq(await isOpen(), true, "still open after switching language");
  assert((await page.textContent(".cc-lore-p")).startsWith("One of the continents of Exandria"), "English summary");
  eq(await page.getAttribute(".cc-lore-p", "lang"), "en", "lang attribute");
  eq((await page.textContent(".cc-lore-warn")).trim(), "The external article may contain spoilers.", "English warning");
  await page.evaluate(() => { location.hash = "#/places/place/emon"; });
  await page.waitForFunction(() => document.querySelector(".cc-doc-h").textContent === "Emon");
  eq(await isOpen(), false, "the next entry starts collapsed");
  await page.evaluate(() => { location.hash = "#/characters/character/diomedes"; });
  await page.waitForFunction(() => document.querySelector(".cc-doc-h").textContent === "Diomedes");
  eq(await page.locator(".cc-lore").count(), 0, "no lore section for the DM's own NPC");
  await ctx.close();
});

await check("lore · a D&D entity from beyond Exandria cites the Forgotten Realms Wiki", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/character/strahd");
  await stubWiki(ctx);
  await page.waitForFunction(() => document.querySelector(".cc-doc-h")?.textContent === "Strahd von Zarovich");
  eq((await page.textContent(".cc-lore-h > span:first-child")).trim(), "Lore canónico", "heading names no single world");
  eq((await page.textContent(".cc-lore-hint")).trim(), "Información externa (Forgotten Realms Wiki) · puede tener spoilers", "its own source");
  await page.click(".cc-lore summary");
  assert((await page.textContent(".cc-lore-p")).startsWith("El conde Strahd von Zarovich"), "Spanish summary");
  const a = page.locator(".cc-extlink");
  eq(await a.getAttribute("href"), "https://forgottenrealms.fandom.com/wiki/Strahd_von_Zarovich", "href");
  assert((await a.textContent()).includes("Forgotten Realms Wiki — Strahd von Zarovich"), "source and article named");
  assert((await page.textContent(".cc-lore-foot")).includes("basado en Forgotten Realms Wiki"), "attribution");
  await ctx.close();
});

await check("lore · Chronicle → event → character → lore → back twice; search filter kept; campaign sections first", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  await page.fill("input[type=search]", "Allura");
  await page.waitForTimeout(150);
  const results = await page.textContent(".cc-results-t");
  await page.click("a[data-ev=s2_04]");
  await page.waitForFunction(() => location.hash === "#/chronicle/event/s2_04");
  await page.click(".cc-doc a[href='#/chronicle/character/allura']");
  await page.waitForFunction(() => location.hash === "#/chronicle/character/allura");
  const order = await page.$$eval(".cc-doc h2, .cc-doc .cc-lore", els => els.map(e => (e.matches(".cc-lore") ? "LORE" : "H2")));
  eq([order.indexOf("LORE"), order.filter(x => x === "LORE").length], [order.length - 1, 1], "lore comes after every campaign section");
  assert(order.filter(x => x === "H2").length >= 2, "campaign sections present");
  await page.click(".cc-lore summary");
  assert((await page.textContent(".cc-lore-p")).includes("abjuración"), "Spanish summary");
  await page.click(".cc-back");
  await page.waitForFunction(() => location.hash === "#/chronicle/event/s2_04");
  await page.click(".cc-back");
  await page.waitForFunction(() => location.hash === "#/chronicle");
  eq(await page.inputValue("input[type=search]"), "Allura", "search kept");
  eq(await page.textContent(".cc-results-t"), results, "same results");
  await ctx.close();
});

for (const w of [320, 360, 390, 430]) {
  await check(`lore · ${w}px phone: tap to expand, readable, comfortable link, no horizontal scroll`, async () => {
    // Phones show an entry full-screen (the list is hidden), so open the list first, then the entry.
    const { ctx, page } = await open({ viewport: { width: w, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, "#/characters");
    await page.evaluate(() => { location.hash = "#/characters/character/raven-queen"; });
    await page.waitForSelector(".cc-lore");
    const sum = page.locator(".cc-lore summary");
    const closedH = (await sum.boundingBox()).height;
    assert(closedH >= 44 && closedH <= 90, `collapsed section is one compact row (${closedH}px)`);
    await sum.scrollIntoViewIfNeeded();
    await sum.tap();
    await page.waitForFunction(() => document.querySelector(".cc-lore").open);
    const m = await page.evaluate(() => {
      const d = document.querySelector(".cc-detail"), a = document.querySelector(".cc-extlink").getBoundingClientRect();
      return { sw: document.documentElement.scrollWidth, dsw: d.scrollWidth, dcw: d.clientWidth, a: { x: a.x, r: a.right, h: a.height },
        font: parseFloat(getComputedStyle(document.querySelector(".cc-lore-p")).fontSize),
        warn: parseFloat(getComputedStyle(document.querySelector(".cc-lore-warn")).fontSize), facts: document.querySelectorAll(".cc-lore .cc-def").length };
    });
    assert(m.sw <= w && m.dsw <= m.dcw, `horizontal scroll: page ${m.sw}, pane ${m.dsw}/${m.dcw}`);
    assert(m.a.h >= 44 && m.a.x >= 0 && m.a.r <= w, `link box ${JSON.stringify(m.a)}`);
    assert(m.font >= 16 && m.warn >= 14, `font sizes ${m.font}/${m.warn}`);
    eq(m.facts, 4, "deity facts");
    await page.locator(".cc-lore").screenshot({ path: path.join(OUT, `lore-${w}.png`) });
    await sum.tap();
    await page.waitForFunction(() => !document.querySelector(".cc-lore").open);
    await ctx.close();
  });
}

// ── Places: the atlas index ─────────────────────────────────────────────────
const placeRows = page => page.$$eval(".cc-app .cc-node-row", rows => rows.filter(r => r.getClientRects().length).map(r => r.dataset.place));
const placeFind = ".cc-atlas input[type=search]";

await check("places · main places and their first level in view; a caret folds without opening (mouse, Enter, Space); expand / collapse all", async () => {
  const { ctx, page } = await open(DESKTOP, "#/places");
  const rows = await placeRows(page);
  eq(rows.slice(0, 5), ["taldorei", "emon", "kraghammer", "ozmit-sea", "vasselheim"], "story order, first level shown");
  assert(!rows.includes("academic-district") && !rows.includes("chapel-of-pelor"), "deeper places folded");
  eq(await page.$$eval(".cc-atlas-grp .cc-ph", hs => hs.map(h => `${h.querySelector("h2").textContent} ${h.querySelector(".cc-ph-n").textContent}`)), ["Atlas de Exandria 28", "Otros planos 5"], "the Atlas and the other planes apart");
  const caret = page.locator('[data-place="emon"] .cc-twisty');
  eq([await caret.getAttribute("aria-expanded"), await caret.getAttribute("aria-controls"), await caret.getAttribute("aria-label")], ["false", "cc-pt-emon", "2 lugares dentro de Emon"], "caret state and name");
  assert((await page.textContent('[data-place="emon"] .cc-node-k')).includes("2 lugares"), "a folded branch says what it holds");
  await caret.click();
  eq(await caret.getAttribute("aria-expanded"), "true", "unfolded");
  assert((await placeRows(page)).includes("academic-district"), "its places shown");
  eq(new URL(page.url()).hash, "#/places", "folding never opens the place");
  await caret.focus();
  await page.keyboard.press("Enter");
  eq(await caret.getAttribute("aria-expanded"), "false", "Enter folds");
  await page.keyboard.press(" ");
  eq(await caret.getAttribute("aria-expanded"), "true", "Space unfolds");
  eq(await caret.evaluate(el => getComputedStyle(el).outlineStyle), "solid", "visible focus");
  await page.click(".cc-atlas-tools button:has-text('Expandir todo')");
  eq((await placeRows(page)).length, 33, "every place");
  assert(await page.locator(".cc-atlas-tools button:has-text('Expandir todo')").isDisabled(), "nothing left to expand");
  await page.screenshot({ path: path.join(OUT, "places-1280-all.png"), fullPage: false });
  await page.click(".cc-atlas-tools button:has-text('Contraer todo')");
  eq((await placeRows(page)).length, 12, "the top level only");
  assert(await page.locator(".cc-atlas-tools button:has-text('Contraer todo')").isDisabled(), "nothing left to collapse");
  await ctx.close();
});

await check("places · opening a place: not unfolded, marked, its ancestors revealed; breadcrumbs go up; its places one tap away", async () => {
  const { ctx, page } = await open(DESKTOP, "#/places/place/chapel-of-pelor");
  await page.waitForSelector(".cc-crumbs");
  eq(await page.locator('[data-place="high-pass"] .cc-twisty').getAttribute("aria-expanded"), "true", "a deep link unfolds the ancestors");
  const row = page.locator('[data-place="chapel-of-pelor"]');
  assert(await row.isVisible(), "the open place is in view");
  eq(await row.locator(".cc-node-a").getAttribute("aria-current"), "true", "marked as current");
  assert(await row.evaluate(r => r.classList.contains("is-sel")), "raised, with the ribbon");
  eq(await page.$$eval(".cc-crumbs li", ls => ls.map(l => l.textContent.trim())), ["Vasselheim", "High Pass, Vasselheim", "Capilla de Pelor, High Pass"], "the recorded path, the place last");
  eq(await page.getAttribute(".cc-crumb.is-here", "aria-current"), "location", "the last step is where we are");
  await page.click(".cc-crumbs a:has-text('Vasselheim')");
  await page.waitForFunction(() => location.hash === "#/places/place/vasselheim");
  eq(await page.textContent(".cc-doc-h"), "Vasselheim", "one level up");
  eq(await page.locator(".cc-crumbs").count(), 0, "a top-level place has no invented path");
  eq(await page.locator('[data-place="vasselheim"] .cc-twisty').getAttribute("aria-expanded"), "true", "selecting does not fold it either");
  await page.locator('[data-place="high-pass"] .cc-twisty').click();                        // fold it, then open it from the page
  await page.click(".cc-doc .cc-chip.is-place:has-text('High Pass')");
  await page.waitForFunction(() => location.hash === "#/places/place/high-pass");
  eq(await page.locator('[data-place="high-pass"] .cc-twisty').getAttribute("aria-expanded"), "false", "opening a branch never unfolds it");
  eq((await page.textContent(".cc-doc .cc-h2:has-text('Dentro')")).replace(/\s+/g, " ").trim(), "Dentro 2", "what it holds, counted");
  await page.screenshot({ path: path.join(OUT, "places-1280-open.png") });
  await ctx.close();
});

await check("places · search: nested places with their context, highlighted; kinds and English; none → the whole chronicle; clearing restores the tree", async () => {
  const { ctx, page } = await open(DESKTOP, "#/places");
  await page.locator('[data-place="vasselheim"] .cc-twisty').click();                       // the visitor's own folding
  const before = await placeRows(page);
  await page.fill(placeFind, "gilmore");
  await page.waitForTimeout(120);
  eq(await placeRows(page), ["taldorei", "emon", "academic-district", "gilmores-shop"], "the shop and where it lies");
  eq(await page.$$eval(".cc-node-row.is-ctx", rs => rs.map(r => r.dataset.place)), ["taldorei", "emon", "academic-district"], "ancestors as context");
  eq(await page.$$eval(".cc-node-n mark", ms => ms.map(m => m.textContent)), ["Gilmore"], "highlighted");
  eq((await page.textContent("#cc-atlas-status")).trim(), "1 de 33 lugares coincide", "count, announced");
  eq(await page.locator(".cc-atlas .cc-twisty:not(.none)").count(), 0, "no carets while filtering");
  await page.fill(placeFind, "DISTRICT");
  await page.waitForTimeout(120);
  eq(await page.$$eval(".cc-node-row:not(.is-ctx)", rs => rs.map(r => r.dataset.place)), ["academic-district", "high-pass", "main-avenue", "war-district"], "a kind, in English, in capitals");
  await page.fill(placeFind, "xyzzy");
  await page.waitForTimeout(120);
  assert((await page.textContent(".cc-atlas .cc-empty")).includes("Ningún lugar coincide con «xyzzy»."), "no-results message");
  await page.click(".cc-atlas .cc-empty button:has-text('Buscar en toda la crónica')");
  await page.waitForSelector("[data-dialog=search]");
  eq(await page.inputValue(".cc-spanel input"), "xyzzy", "the universal search takes the words");
  await page.keyboard.press("Escape");
  await page.click(".cc-atlas .cc-search-x");
  await page.waitForTimeout(120);
  eq(await placeRows(page), before, "the folding comes back as it was");
  eq(await page.evaluate(() => document.activeElement.getAttribute("type")), "search", "focus back in the field");
  await ctx.close();
});

await check("places · the map: a row's map action, the page's preview (never for other planes, a note when no event has a position)", async () => {
  const { ctx, page } = await open(DESKTOP, "#/places/place/gilmores-shop");
  await page.waitForSelector(".cc-placemap");
  eq(await page.getAttribute(".cc-placemap .cc-minimap", "href"), "#/map/place/gilmores-shop", "the preview opens the map");
  assert((await page.textContent(".cc-placemap .cc-mini-cap")).includes("El encuentro en lo de Gilmore"), "says which event places it");
  eq(await page.getAttribute('[data-place="vasselheim"] .cc-node-map', "href"), "#/map/place/vasselheim", "row action (wide: map + its page)");
  eq(await page.locator('[data-place="whitestone"] a.cc-node-map').count(), 0, "no map action without a position");
  await page.click('[data-place="vasselheim"] .cc-node-map');
  await page.waitForFunction(() => location.hash === "#/map/place/vasselheim");
  await page.waitForSelector(".cc-mapwrap");
  eq(await page.textContent(".cc-doc-h"), "Vasselheim", "the place beside the map");
  eq(await page.locator(".cc-doc .cc-placemap").count(), 0, "no preview beside the full map");
  for (const [id, note] of [["shadowfell", "Otro plano de existencia"], ["whitestone", "Sin marcador en el mapa"]]) {
    await page.evaluate(h => { location.hash = h; }, `#/places/place/${id}`);
    await page.waitForFunction(i => location.hash.endsWith(i), id);
    await page.waitForTimeout(200);
    eq(await page.locator(".cc-doc .cc-placemap").count(), 0, `${id}: no preview`);
    assert((await page.textContent(".cc-doc")).includes(note), `${id}: says why`);
  }
  await ctx.close();
});

// ── Today's campaign (data/): nothing here names an entry, so logging a session never breaks it ──
await check("published · every section of today's campaign opens in both languages, with its latest session, and nothing fails", async () => {
  const srv = await startServer({ data: PUBLISHED }), last = Math.max(...Object.keys(dataJson("sessions.json", PUBLISHED)).map(Number)), before = errors.length;
  const { ctx, page } = await open(DESKTOP, "#/now", { base: srv.base });
  for (const lang of ["ES", "EN"]) {
    await page.click(`.cc-lang button:has-text('${lang}')`);
    for (const hash of ["#/now", "#/chronicle", "#/chronicle/calendar", "#/sessions", "#/quests", "#/characters", "#/characters/graph", "#/places", "#/arcs", "#/battles", "#/map", `#/chronicle/recap/${last}`, `#/sessions/session/${last}`]) {
      await page.evaluate(h => { location.hash = h; }, hash);
      await page.waitForTimeout(120);
      const seen = await page.evaluate(() => ({ hash: location.hash, text: document.querySelector(".cc-body").innerText, banner: document.querySelectorAll(".cc-banner").length }));
      assert(seen.hash === hash && seen.text.trim().length > 40 && !seen.banner && !/undefined|\[object|NaN/.test(seen.text), `${lang} ${hash}: ${seen.text.slice(0, 80)}`);
    }
    assert((await page.textContent(".cc-detail")).includes(String(last)), "the latest session's page");
  }
  eq(errors.slice(before), [], "errors");
  await ctx.close(); await srv.close();
});

await check("published · phone 375: every page of today's campaign fits its width, whatever its texts", async () => {
  const srv = await startServer({ data: PUBLISHED });
  const list = f => dataJson(f + ".json", PUBLISHED), of = (f, to) => list(f).map(x => `#/${to}/${x.id}`);
  const hashes = [...of("characters", "characters/character"), ...of("npcs", "characters/character"), ...of("locations", "places/place"), ...of("quests", "quests/quest"),
    ...of("events", "chronicle/event"), ...of("battles", "battles/battle"), ...of("arcs", "arcs/arc"), ...of("commitments", "chronicle/commitment"), ...Object.keys(list("sessions")).map(n => `#/sessions/session/${n}`)];
  const { ctx, page } = await open(PHONE, "#/characters", { base: srv.base });
  const wide = await page.evaluate(async all => {
    const out = [];
    for (const hash of all) {
      location.hash = hash; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const d = document.querySelector(".cc-detail");
      if (!d || location.hash !== hash) out.push(`${hash}: not open`); else if (d.scrollWidth > d.clientWidth + 1) out.push(`${hash}: ${d.scrollWidth}/${d.clientWidth}`);
    }
    return out;
  }, hashes);
  eq(wide, [], "wider than the screen");
  await ctx.close(); await srv.close();
});

for (const [w, h] of [[320, 640], [375, 812]]) {
  await check(`places · ${w}px phone: everything expanded fits, carets and map actions are comfortable, Back keeps the folding`, async () => {
    const { ctx, page } = await open({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, "#/places");
    await page.locator(".cc-atlas-tools button:has-text('Expandir todo')").tap();
    eq((await placeRows(page)).length, 33, "every place");
    eq(await page.evaluate(() => [document.documentElement.scrollWidth, document.querySelector(".cc-main").scrollWidth]), [w, w], "no horizontal scroll");
    const boxes = await page.$$eval(".cc-twisty:not(.none), .cc-node-map:not(.none)", els => els.map(e => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, "::after"); return [r.width + (a.content !== "none" ? 8 : 0), r.height, r.right]; }));
    assert(boxes.every(([bw, bh, right]) => bw >= 36 && bh >= 42 && right <= w), `targets ${JSON.stringify(boxes.slice(0, 4))}`);
    await page.screenshot({ path: path.join(OUT, `places-${w}-all.png`) });
    await page.locator('[data-place="tyrs-forge"] .cc-node-a').tap();
    await page.waitForFunction(() => location.hash === "#/places/place/tyrs-forge");
    await page.waitForSelector(".cc-crumbs");
    eq(await page.evaluate(() => [document.documentElement.scrollWidth, document.querySelector(".cc-detail").scrollWidth]), [w, w], "the page fits too");
    if (w === 375) await page.screenshot({ path: path.join(OUT, "places-375-open.png") });
    await page.locator(".cc-back").first().tap();
    await page.waitForFunction(() => location.hash === "#/places");
    eq((await placeRows(page)).length, 33, "the list as it was left");
    await ctx.close();
  });
}

await check("places · ES → EN keeps the filter and the folding; labels translated", async () => {
  const { ctx, page } = await open(DESKTOP, "#/places");
  await page.locator('[data-place="emon"] .cc-twisty').click();
  await page.fill(placeFind, "pelor");
  await page.waitForTimeout(120);
  const es = await placeRows(page);
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  eq([await page.inputValue(placeFind), await placeRows(page)], ["pelor", es], "same filter, same places");
  eq((await page.textContent("#cc-atlas-status")).trim(), "2 of 33 places match", "English count");
  await page.fill(placeFind, "");
  await page.waitForTimeout(120);
  eq(await page.locator('[data-place="emon"] .cc-twisty').getAttribute("aria-expanded"), "true", "folding kept");
  eq(await page.$$eval(".cc-atlas-grp .cc-ph", hs => hs.map(h => `${h.querySelector("h2").textContent} ${h.querySelector(".cc-ph-n").textContent}`)), ["Atlas of Exandria 28", "Other planes 5"], "group names");
  await ctx.close();
});

// ── Sessions and Quests: their own searches ────────────────────────────────
const QFILTERS = "[aria-controls=cc-quests-filters]";      // phones and low windows: whose they are, in a sheet
const QTAB = name => `.cc-qtabs [role=tab]:has-text('${name}')`;
const sessionFind = 'input[aria-label="Buscar sesiones"]', questFind = 'input[aria-label="Buscar misiones"]', charFind = 'input[aria-label="Buscar un personaje"]';
// The latest session is the cover over the others, whatever their order; a search shows the ones it finds, in it or not.
const sessionNos = page => page.$$eval(".cc-main .cc-shelf .cc-vol-n", els => els.map(e => +e.textContent)), coverNo = page => page.$$eval(".cc-main .cc-cover", cs => cs.map(c => +c.dataset.se));
// Quests and sessions are tiles in both densities, other entries a line (compact, as it opens) or a card (detailed): the same hooks find them.
const QUEST = ".cc-main .cc-qcol a", TITLE = ":is(.cc-line-t>span:first-child,.cc-ctitle)", TEXT = ":is(.cc-line-w,.cc-ctext)";
const detailed = async page => { await page.click(".cc-main .cc-density button:last-child"); await page.waitForSelector(".cc-main .cc-density button:last-child[aria-pressed=true]"); };
const questTitles = page => page.$$eval(`${QUEST} ${TITLE}`, els => els.map(e => e.textContent));
const typeIn = async (page, sel, q) => { await page.fill(sel, q); await page.waitForTimeout(120); };
const whyLabels = page => page.$$eval(`.cc-main .cc-shelf>[data-se], ${QUEST}`, cs => cs.map(c => { const k = c.querySelector(".cc-why-k"); return k ? k.textContent.replace(/:\s*$/, "").trim() : ""; }));
const fold = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

await check("sessions · search: a number, a title, what was recorded, accents and case; the count and why each appeared; the order kept; no results", async () => {
  const { ctx, page } = await open(DESKTOP, "#/sessions");
  eq([await coverNo(page), await sessionNos(page)], [[17], [1, 2, 8, 10, 11, 12, 13, 14, 15, 16]], "the latest, then every other session, oldest first");
  eq(await page.locator(".cc-main .cc-gap").count(), 2, "the unchronicled runs are marked (3–7, 9)");
  eq(await page.locator("#cc-sessions-status").count(), 0, "no count until something is typed");
  for (const q of ["12", "Sesión 12", "session 12"]) { await typeIn(page, sessionFind, q); eq(await sessionNos(page), [12], q); }
  await typeIn(page, sessionFind, "1");
  eq([await coverNo(page), await sessionNos(page)], [[], [1]], "1 is session 1 — not 10 to 17");
  eq(await page.locator(".cc-main .cc-gap").count(), 0, "a search leaves the gap markers out");
  await typeIn(page, sessionFind, "vigilados");
  eq(await page.$$eval(`.cc-list ${TITLE} mark`, ms => ms.map(m => m.textContent)), ["Vigilados"], "the title's words, marked");
  // A word told in the logs: an event, an opening line, a plot, an effect — each card says where.
  await typeIn(page, sessionFind, "incienso");
  eq(await sessionNos(page), [8, 10, 11, 12, 13, 17], "what was recorded");
  eq((await page.textContent("#cc-sessions-status")).trim(), "6 de 11 sesiones", "the count");
  eq(await whyLabels(page), ["Acontecimiento", "Comenzó", "Hilo", "Efecto", "Acontecimiento", "Acontecimiento"], "where the words were found");
  eq(await page.$$eval(`.cc-list ${TEXT} mark`, ms => ms.map(m => m.textContent.toLowerCase())), ["incienso", "incienso", "incienso", "incienso", "incienso", "incienso"], "the word marked in its sentence");
  const markBg = await page.$eval(`.cc-list ${TEXT} mark`, m => getComputedStyle(m).backgroundColor);
  eq(markBg, "rgba(203, 166, 93, 0.3)", "a faint gilt underlay, not a bright yellow");
  eq(await page.getAttribute(sessionFind, "aria-describedby"), "cc-sessions-status", "the field is described by its count");
  await page.screenshot({ path: path.join(OUT, "find-sessions-1280.png") });
  // The order the reader chose applies to the results too.
  await page.click(".cc-seg.cc-lt button:last-child");
  eq(await sessionNos(page), [17, 13, 12, 11, 10, 8], "latest first");
  eq(await page.inputValue(sessionFind), "incienso", "the words stay");
  await page.click(".cc-seg.cc-lt button:first-child");
  eq(await sessionNos(page), [8, 10, 11, 12, 13, 17], "oldest first again");
  // Accents and case.
  await typeIn(page, sessionFind, "PELÓR");
  const pelor = await sessionNos(page);
  await typeIn(page, sessionFind, "pelor");
  eq(await sessionNos(page), pelor, "PELÓR = pelor");
  assert(pelor.length > 1, `pelor: ${pelor}`);
  // Nothing found: said plainly, with the way out; an unchronicled number says so.
  await typeIn(page, sessionFind, "Sesión 3");
  const empty = (await page.textContent(".cc-main .cc-empty")).replace(/\s+/g, " ");
  assert(empty.includes("No encontramos sesiones que coincidan con tu búsqueda.") && empty.includes("La sesión 3 no tiene crónica."), empty);
  eq((await page.textContent("#cc-sessions-status")).trim(), "0 de 11 sesiones", "the count says none");
  await page.screenshot({ path: path.join(OUT, "find-sessions-none.png") });
  await page.click(".cc-main .cc-empty button:has-text('Borrar la búsqueda')");
  await page.waitForTimeout(120);
  eq([await page.inputValue(sessionFind), (await sessionNos(page)).length], ["", 10], "cleared: every session back");
  eq(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Buscar sesiones", "the focus stays in the field");
  // ✕ and Esc clear too, the focus kept in the field.
  await typeIn(page, sessionFind, "Locus");
  eq(await page.getAttribute(".cc-main .cc-search-x", "aria-label"), "Borrar la búsqueda", "the ✕ has a name");
  await page.click(".cc-main .cc-search-x");
  await page.waitForTimeout(120);
  eq([await page.inputValue(sessionFind), await page.evaluate(() => document.activeElement.getAttribute("aria-label"))], ["", "Buscar sesiones"], "✕");
  await typeIn(page, sessionFind, "Locus");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(120);
  eq([await page.inputValue(sessionFind), (await sessionNos(page)).length, new URL(page.url()).hash], ["", 10, "#/sessions"], "Esc clears, and stays");
  await page.fill(sessionFind, "zzqq");
  await page.click(".cc-main .cc-empty button:has-text('Buscar en toda la crónica')");
  await page.waitForSelector("[data-dialog=search]");
  eq(await page.inputValue(".cc-spanel input"), "zzqq", "the universal search takes the words");
  await page.keyboard.press("Escape");
  await ctx.close();
});

await check("event, battle · the links in the line under the title never take each other's tap", async () => {
  for (const [width, hash, links] of [[375, "chronicle/event/s10_04", 2], [320, "chronicle/event/s10_04", 2], [320, "chronicle/event/s12_04", 2], [1280, "chronicle/event/s15_11", 2], [375, "battles/battle/hunt-for-elias", 7], [1280, "battles/battle/hunt-for-elias", 7]]) {
    const { ctx, page } = await open(width < 720 ? { ...PHONE, viewport: { width, height: 740 } } : { viewport: { width, height: 800 } }, "#/" + hash);
    await page.waitForSelector(".cc-detail .cc-byline .cc-a");
    const wrong = await page.$$eval(".cc-detail .cc-byline .cc-a", (as, phone) => as.flatMap(a => {
      const words = document.createRange(); words.selectNodeContents(a);
      if (words.getBoundingClientRect().right > a.closest(".cc-byline").getBoundingClientRect().right + 0.5) return ["out: " + a.textContent];
      return [...words.getClientRects()].filter(r => r.height > 4).flatMap(r => [r.top + 2, r.bottom - 2].map(y => document.elementFromPoint(r.left + r.width / 2, y))).filter(el => !a.contains(el)).map(() => a.textContent).concat(phone && a.getBoundingClientRect().height < 44 ? ["low: " + a.textContent] : []);
    }), width < 720);
    eq([await page.locator(".cc-detail .cc-byline .cc-a").count(), wrong], [links, []], `${hash}, ${width}: each link answers for its own words`);
    await ctx.close();
  }
});

await check("chronicle · clearing the filters from the message without results leaves the keyboard in the search field", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  const field = page.locator(".cc-main input[type=search]").first();
  await field.fill("zzqq");
  const clear = page.locator(".cc-main .cc-empty button");
  await clear.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => !document.querySelector(".cc-main .cc-empty") && document.activeElement.type === "search");   // not lost with the button
  eq(await field.inputValue(), "", "cleared");
  await ctx.close();
});

await check("sessions · the count is said once typing pauses, not at every key", async () => {
  const { ctx, page } = await open(DESKTOP, "#/sessions");
  await page.evaluate(() => { const el = document.querySelector(".cc-app > .cc-sr[aria-live]"); window.__said = []; new MutationObserver(() => window.__said.push(el.textContent.trim())).observe(el, { childList: true, subtree: true, characterData: true }); });
  await page.locator(sessionFind).pressSequentially("cassandra", { delay: 60 });
  await page.waitForTimeout(200);
  eq(await page.evaluate(() => window.__said.filter(Boolean)), [], "nothing said while typing");
  await page.waitForTimeout(1200);
  eq([...new Set(await page.evaluate(() => window.__said.filter(Boolean)))], ["7 de 11 sesiones"], "then the count, once");
  await ctx.close();
});

await check("sessions · a search survives opening a session and coming back — beside the list on desktop, Back on a phone (words, order, scroll); not the next visit", async () => {
  let { ctx, page } = await open(DESKTOP, "#/sessions");
  await typeIn(page, sessionFind, "Vasselheim");
  const found = await sessionNos(page);
  await page.click('.cc-list a[href="#/sessions/session/11"]');
  await page.waitForFunction(() => location.hash === "#/sessions/session/11");
  await page.waitForSelector(".cc-detail .cc-doc-h");
  eq([await page.inputValue(sessionFind), await sessionNos(page)], ["Vasselheim", found], "the list beside the entry keeps its search");
  eq(await page.locator(".cc-list .is-sel .cc-vol-n").textContent(), "11", "the open session is marked in the results");
  await page.screenshot({ path: path.join(OUT, "find-sessions-1280-open.png") });
  await page.click(".cc-docbar .cc-wide-only");                                    // ✕ closes the entry
  await page.waitForFunction(() => location.hash === "#/sessions");
  eq(await page.inputValue(sessionFind), "Vasselheim", "closed: still searching");
  await ctx.close();
  ({ ctx, page } = await open(PHONE, "#/sessions"));
  await detailed(page);
  await page.click(".cc-order");                                                  // latest first: on a phone, one button that says the order on screen
  await typeIn(page, sessionFind, "Cassandra");
  const nos = await sessionNos(page);
  eq(nos, [16, 15, 13, 12, 11, 10, 8], "latest first, found");
  const scrolled = await page.evaluate(() => { const m = document.querySelector(".cc-main"); m.scrollTop = 300; return m.scrollTop; });
  assert(scrolled > 50, `the results scroll (${scrolled})`);
  await page.waitForTimeout(150);
  await page.locator(".cc-list [data-se]").nth(2).tap();
  await page.waitForFunction(() => location.hash === "#/sessions/session/13");
  await page.locator(".cc-back").first().tap();
  await page.waitForFunction(() => location.hash === "#/sessions");
  await page.waitForTimeout(250);
  eq([await page.inputValue(sessionFind), await sessionNos(page)], ["Cassandra", nos], "Back: the same words, the same order");
  const top = await page.evaluate(() => document.querySelector(".cc-main").scrollTop);
  assert(Math.abs(top - scrolled) <= 4, `the scroll position too (${top}, left at ${scrolled})`);
  // Another section and back: still there (this visit); the next visit starts empty.
  await page.locator(".cc-bn", { hasText: "Crónica" }).tap();
  await page.waitForSelector(".cc-results-t");
  await page.tap("[data-more=sheet]");
  await page.locator(".cc-sheet-item", { hasText: "Sesiones" }).tap();
  await page.waitForSelector(sessionFind);
  eq(await page.inputValue(sessionFind), "Cassandra", "kept across sections");
  await page.reload();
  await page.waitForSelector(sessionFind);
  eq([await page.inputValue(sessionFind), (await sessionNos(page)).length], ["", 10], "a new visit starts with the whole list");
  await ctx.close();
});

await check("quests · search AND status: the words survive status changes, the status survives clearing; ‘see N in other statuses’; no results explain both", async () => {
  const { ctx, page } = await open(DESKTOP, "#/quests");
  const tab = name => page.locator(QTAB(name));
  const on = () => page.$eval(".cc-qtabs [aria-selected=true] .cc-leaf-l", b => b.textContent);
  const counts = () => page.$$eval(".cc-qtabs .cc-leaf-n", cs => cs.map(c => +c.textContent));
  const all = await counts();
  eq([await on(), all], ["En curso", [14, 7, 7, 7, 21]], "the active ones, as it opens: all of them, the party's, its members'; the completed ones; every one");
  await tab("En curso").click();
  await typeIn(page, questFind, "Cassandra");
  const active = await questTitles(page);
  eq(active.length, 8, `active quests holding Cassandra: ${active}`);
  eq(await page.$$eval(".cc-main .cc-qt", cs => cs.every(c => c.matches(".tone-active"))), true, "only active ones");
  eq((await page.textContent("#cc-quests-status")).trim(), "8 de 21 misiones", "the count against every quest");
  eq(await counts(), all, "the tabs keep counting every quest of theirs");
  eq((await page.textContent(".cc-main .cc-results .cc-linkbtn")).trim(), "Ver 2 en otros estados", "the matches the status hides, one tap away");
  assert((await whyLabels(page)).includes("Sesión 8"), "a session note says which session");
  eq(await page.$$eval(`${QUEST} mark`, ms => [...new Set(ms.map(m => m.textContent))]), ["Cassandra"], "marked in titles and reasons");
  await page.screenshot({ path: path.join(OUT, "find-quests-1280.png") });
  await tab("Completadas").click();
  await page.waitForTimeout(120);
  eq(await page.inputValue(questFind), "Cassandra", "changing the status keeps the words");
  eq((await questTitles(page)).length, 2, "completed quests holding Cassandra");
  await tab("Todas").click();
  await page.waitForTimeout(120);
  eq((await questTitles(page)).length, 10, "every status: still searching");
  // Nothing in this status: both criteria are named, the way to the others offered — nothing is changed by itself.
  await tab("Completadas").click();
  await typeIn(page, questFind, "Percy");
  const empty = (await page.textContent(".cc-main .cc-empty")).replace(/\s+/g, " ");
  assert(empty.includes("No encontramos misiones que coincidan con tu búsqueda.") && empty.includes("Solo se muestran las misiones «Completadas»."), empty);
  eq(await on(), "Completadas", "the status filter is not removed by itself");
  await page.screenshot({ path: path.join(OUT, "find-quests-none.png") });
  await page.click(".cc-main .cc-empty button:has-text('en otros estados')");
  await page.waitForTimeout(120);
  eq([await on(), await page.inputValue(questFind), (await questTitles(page)).length], ["Todas", "Percy", 8], "every status, the same words");
  // Clearing the words keeps the status.
  await tab("En curso").click();
  await page.click(".cc-main .cc-search-x");
  await page.waitForTimeout(120);
  eq([await on(), await page.inputValue(questFind), (await questTitles(page)).length], ["En curso", "", 14], "cleared: the status stays");
  eq(await page.locator("#cc-quests-status").count(), 0, "no count without words");
  await ctx.close();
});

await check("quests · status and words survive opening a quest and Back (phone)", async () => {
  const { ctx, page } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, "#/quests");
  await page.tap(QTAB("De sus miembros"));
  await page.tap(QFILTERS);
  await page.locator(".cc-sheet .cc-pcchip", { hasText: "Ereldra" }).tap();
  await page.locator(".cc-sheet-f .cc-btn:not(.ghost)").tap();
  await page.waitForSelector(".cc-sheet", { state: "detached" });
  await typeIn(page, questFind, "Cassandra");
  const titles = await questTitles(page), tabOn = () => page.textContent(".cc-qtabs [aria-selected=true] .cc-leaf-l");
  await page.locator(QUEST).nth(1).tap();
  await page.waitForFunction(() => /^#\/quests\/quest\//.test(location.hash));
  await page.waitForSelector(".cc-doc-h");
  await page.locator(".cc-back").first().tap();
  await page.waitForFunction(() => location.hash === "#/quests");
  await page.waitForTimeout(200);
  eq([await tabOn(), /De Ereldra/.test(await page.textContent("#cc-quests-status")), (await page.textContent(`${QFILTERS} .cc-count`)).trim(), await page.inputValue(questFind), await questTitles(page)],
    ["De sus miembros", true, "1", "Cassandra", titles], "the same tab, member, words and quests");
  await ctx.close();
});

// Whoever is on screen; and everybody: what each category's tile opens, one after the other, ending where it was.
const PEOPLE = ".cc-main :is(.cc-faces,.cc-pls)>a";
const cast = page => page.$$eval(PEOPLE, as => as.map(a => a.getAttribute("href").split("/").pop()));
const catTiles = page => page.$$eval(".cc-cats [role=tab]", ts => ts.map(t => ({ id: t.dataset.tab, on: t.getAttribute("aria-selected") === "true", off: t.disabled, name: t.querySelector(".cc-leaf-l").textContent, n: +t.querySelector(".cc-leaf-n").textContent })));
const everyone = async page => { const out = [], tiles = await catTiles(page), was = tiles.find(t => t.on).id; for (const t of tiles) { await page.click(`.cc-cats [data-tab=${t.id}]`); const got = await cast(page); eq(got.length, t.n, `${t.name}: as many as its tile says`); out.push(...got); } await page.click(`.cc-cats [data-tab=${was}]`); return out; };
await check("characters · search: the same matches with a count; the reason on a row's quiet line (alias, kind, role); names marked; no results with its way out; ES ↔ EN", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters");
  const rows = () => cast(page);
  const sub = id => page.$eval(`.cc-main a[href$="/character/${id}"] .cc-row-sub`, s => ({ label: s.querySelector(".cc-why-k") ? s.querySelector(".cc-why-k").textContent.replace(/:\s*$/, "").trim() : "",
    text: s.textContent.replace(/\s+/g, " ").trim(), marks: [...s.querySelectorAll("mark")].map(m => m.textContent) }));
  eq([(await everyone(page)).length, (await rows()).length], [55, 4], "everyone, a category at a time; the party first");
  eq(await page.locator("#cc-characters-status").count(), 0, "no count until something is typed");
  await typeIn(page, charFind, "Morgas");
  eq(await rows(), ["mortis"], "an alias");
  eq((await page.textContent("#cc-characters-status")).trim(), "1 de 55 personajes", "the count");
  eq(await page.getAttribute(charFind, "aria-describedby"), "cc-characters-status", "the field is described by its count");
  eq(await sub("mortis"), { label: "Alias", text: "Alias: Morgas", marks: ["Morgas"] }, "the reason, marked, on the card's own line");
  await typeIn(page, charFind, "nigromancia");
  eq([await rows(), await sub("mortis")], [["mortis"], { label: "Rol", text: "Rol: Mago · Escuela de Nigromancia / Clérigo · Dominio de la Muerte", marks: ["Nigromancia"] }], "a compact card shows the class: the rest of the role is the reason");
  await typeIn(page, charFind, "clérigo");
  eq(await sub("mortis"), { label: "", text: "Mago / Clérigo", marks: ["Clérigo"] }, "the class the card already shows, just marked");
  await page.click(".cc-modes button:has-text('Detallada')");
  await typeIn(page, charFind, "nigromancia");
  eq([await rows(), await sub("mortis")], [["mortis"], { label: "", text: "Mago · Escuela de Nigromancia / Clérigo · Dominio de la Muerte", marks: ["Nigromancia"] }], "detailed: the role the card already shows, just marked");
  await page.click(".cc-modes button:has-text('Lista')");
  await typeIn(page, charFind, "clérigo");
  eq(await sub("mortis"), { label: "", text: "Mago / Clérigo", marks: ["Clérigo"] }, "and so does the list");
  await typeIn(page, charFind, "dampiro");
  eq([await rows(), await sub("locus")], [["locus"], { label: "", text: "dampiro", marks: ["dampiro"] }], "the kind the row already shows, just marked");
  await typeIn(page, charFind, "custodio");
  eq([await rows(), await sub("marco")], [["marco"], { label: "Alias", text: "Alias: El custodio de la capilla de Pelor", marks: ["custodio"] }], "an alias the row did not show");
  await page.screenshot({ path: path.join(OUT, "find-characters-1280.png") });
  await typeIn(page, charFind, "Bahamut");
  const names = await page.$$eval(".cc-main .cc-ctitle mark", ms => ms.map(m => m.textContent));
  assert(names.length > 0 && names.every(n => n === "Bahamut"), `names marked: ${names}`);
  // Nothing found: said plainly, with the way out; Esc clears too.
  await typeIn(page, charFind, "zzqq");
  const empty = (await page.textContent(".cc-main .cc-empty")).replace(/\s+/g, " ");
  assert(empty.includes("No encontramos personajes que coincidan con tu búsqueda.") && empty.includes("Borrar la búsqueda") && empty.includes("Buscar en toda la crónica"), empty);
  eq((await page.textContent("#cc-characters-status")).trim(), "0 de 55 personajes", "the count says none");
  await page.click(".cc-main .cc-empty button:has-text('Borrar la búsqueda')");
  await page.waitForTimeout(120);
  eq([await page.inputValue(charFind), (await rows()).length, await page.evaluate(() => document.activeElement.getAttribute("aria-label"))], ["", 4, "Buscar un personaje"], "cleared, back at the category it was open at, the focus kept in the field");
  await typeIn(page, charFind, "Pike");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(120);
  eq([await page.inputValue(charFind), (await rows()).length], ["", 4], "Esc clears");
  // The other language: the same people, the reason in English.
  await typeIn(page, charFind, "custodian");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  const enFind = 'input[aria-label="Find a character"]';
  eq([await page.inputValue(enFind), await rows()], ["custodian", ["marco"]], "same words, same people");
  eq((await page.textContent("#cc-characters-status")).trim(), "1 of 55 characters", "English count");
  eq(await sub("marco"), { label: "Alias", text: "Alias: The custodian of Pelor's chapel", marks: ["custodian"] }, "English reason");
  await ctx.close();
});

// The Characters' filters (what is recorded, never how anybody is today), with the words and in both densities.
const castWords = page => page.$eval("#cc-characters-status", e => e.textContent.replace(/\u00a0/g, " ").trim());
await check("characters · filters: tie with the party, how a battle ended, the present; combined with one another and with the words; counts that hold; kept for the visit", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters");
  const btn = "[aria-controls=cc-cast-filters]", pick = (k, v) => page.selectOption(`#cc-cast-filters [name=characters-${k}]`, v);
  const offered = k => page.$$eval(`#cc-cast-filters [name=characters-${k}] option`, os => os.slice(1).map(o => o.textContent));
  eq([await page.getAttribute(btn, "aria-expanded"), await page.locator("#cc-cast-filters").count()], ["false", 0], "folded");
  await page.click(btn); await page.waitForSelector("#cc-cast-filters");
  eq((await catTiles(page)).map(x => `${x.name} (${x.n})`), ["Bund Der Vier (4)", "NPC (33)", "Deidades (5)", "Criaturas y espíritus (8)", "Facciones y órdenes (5)"], "the kinds are the categories, each with how many");
  eq(await page.locator("#cc-cast-filters [name=characters-kind]").count(), 0, "so there is no filter of kind");
  eq(await offered("fate"), ["Murió (2)", "Cayó en cautiverio (2)", "Escapó (1)", "Se retiró antes del final (1)", "Sobrevivió (6)"], "the battle log's words");
  assert((await page.$$eval("#cc-cast-filters option", os => os.map(o => o.textContent))).every(x => !/\bviv[oa]\b|\bactiv[oa]\b/i.test(x)), "nobody is said to be alive or active");
  await pick("fate", "dead");
  eq([await cast(page), await castWords(page)], [["cassandra", "hungar"], "2 de 55 personajes · Murió"], "whoever died in a battle");
  eq(await page.$eval('.cc-main a[href$="/cassandra"] .cc-fact-v', e => e.textContent.replace(/\u00a0/g, " ")), "Pike la trae de vuelta · S13", "a death with something documented after it is told by what came after");
  eq((await catTiles(page)).filter(x => !x.off).map(x => `${x.name} (${x.n})`), ["Todas (2)", "NPC (2)"], "only the categories that still hold somebody can be chosen");
  await pick("fate", "captured"); await pick("tie", "ereldra");
  eq([await cast(page), await castWords(page)], [["elias", "eskliga"], "2 de 55 personajes · Con Ereldra · Cayó en cautiverio"], "one and the other");
  await typeIn(page, charFind, "Elías");
  eq(await cast(page), ["elias"], "and the words");
  await typeIn(page, charFind, "Pike");
  assert((await page.textContent(".cc-main")).includes("Ningún personaje cumple con todos los filtros."), "nobody: said plainly");
  // Kept through an entry and the graph; only the filters are taken back, the focus on their button.
  await typeIn(page, charFind, "");
  await page.click('.cc-main a[href$="/elias"]'); await page.waitForSelector(".cc-detail .cc-doc-h"); await page.goBack(); await page.waitForTimeout(150);
  eq(await cast(page), ["elias", "eskliga"], "kept after an entry");
  await page.click(".cc-results .cc-linkbtn");
  eq([(await everyone(page)).length, (await catTiles(page)).some(x => x.id === "all")], [55, false], "everybody again, a category at a time");
  await pick("now", "session");
  const words = await page.$$eval(`${PEOPLE} .cc-fact-v`, fs => [...new Set(fs.map(f => f.textContent))]);
  eq(words, ["Mención en la sesión 17"], "each row says what the filter looks for: that it names them, not that they were there");
  eq(await offered("now"), ["Nombrados en la sesión 17, la última (19)", "Nombrados en un compromiso abierto (8)"], "and so do its options");
  eq(await page.evaluate(() => Object.keys(sessionStorage).concat(Object.keys(localStorage)).filter(k => /cast/.test(k))), [], "never stored");
  await ctx.close();
  // On a phone, a sheet: Back closes it, the button says how many are on.
  const ph = await open(PHONE, "#/characters");
  await ph.page.tap(btn); await ph.page.waitForSelector(".cc-sheet #cc-cast-filters");
  await ph.page.selectOption("[name=characters-tie]", "any");
  eq((await ph.page.textContent(".cc-sheet-f .cc-btn:last-child")).trim(), "Ver 23 personajes", "what it leaves");
  await ph.page.goBack(); await ph.page.waitForSelector(".cc-sheet", { state: "detached" });
  eq([await ph.page.evaluate(() => location.hash), await ph.page.textContent(`${btn} .cc-count`), (await cast(ph.page)).length], ["#/characters", "1", 23], "Back closes the sheet and keeps the filter");
  await ph.ctx.close();
});

await check("characters · gallery, list and detailed: the same people in the same order; one quiet fact or everything recorded; a symbol per kind; doubts in sight; what came later speaks for a death; nothing cut, 320 to 1440", async () => {
  for (const [w, height] of [[320, 640], [390, 844], [1440, 900]]) {
    const { ctx, page } = await open({ viewport: { width: w, height } }, "#/characters"), at = `${w} px`;
    const cut = () => page.$$eval(".cc-main .cc-ctitle, .cc-main .cc-row-sub, .cc-main .cc-cast-tie", es => es.filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2).map(e => e.textContent));
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.querySelector(".cc-main").scrollWidth > document.querySelector(".cc-main").clientWidth);
    const to = async id => { await page.click(`.cc-cats [data-tab=${id}]`); await page.waitForSelector(`#cc-cat-p-${id}`); }, short = {}, see = n => page.click(`.cc-modes button:nth-child(${n})`);
    await see(1); await page.waitForSelector(".cc-faces.is-party");
    eq(await page.$$eval(".cc-face.is-hero", cs => cs.map(c => c.querySelector(".cc-row-sub").textContent)), ["Guerrero", "Bruja", "Mago / Clérigo", "Paladín"], `${at}: the class`);
    for (const x of await catTiles(page)) { await to(x.id); short[x.id] = await cast(page); eq([short[x.id].length, await cut(), await wide()], [x.n, [], false], `${at}, ${x.name}: the gallery`);
      if (["deity", "creature", "faction"].includes(x.id)) eq(await page.$$eval(".cc-face>.cc-fig", es => es.every(e => e.querySelectorAll("svg").length > 1 && !e.textContent)), true, `${at}, ${x.name}: a symbol in its frame`); }
    await to("person");
    assert((await page.textContent('.cc-main a[href$="/gerard-cousland"] .cc-cast-ties')).includes("Vínculo con Sorfon (?)"), `${at}: a suspected tie says so`);
    eq(await page.textContent('.cc-main a[href$="/pike"] .cc-fig'), "PT", `${at}: a person, their initials`);
    assert(!/compromiso/.test(await page.textContent(".cc-main .cc-faces")), `${at}: an open commitment is not news of anybody`);
    await see(2); await page.waitForSelector(".cc-pls");
    for (const id of Object.keys(short)) { await to(id); eq([await cast(page), await cut(), await wide()], [short[id], [], false], `${at}, ${id}: the list`);
      eq(await page.$$eval(PEOPLE, as => as.filter(a => a.getBoundingClientRect().height < 44 || !a.querySelector(".cc-pl-s").textContent.trim()).map(a => a.textContent)), [], `${at}, ${id}: a line each, to press, and never a name alone`); }
    await to("person");
    assert((await page.textContent('.cc-main a[href$="/gerard-cousland"] .cc-cast-ties')).includes("Vínculo con Sorfon (?)"), `${at}: a suspected tie, in the list too`);
    await see(3); await page.waitForSelector(".cc-faces.is-full");
    assert((await page.textContent('.cc-main a[href$="/elira"], .cc-main a[href$="/sorfons-mother"]')).includes("Sorfon: Su madre"), `${at}: the tie in words`);
    const cass = (await page.textContent('.cc-main a[href$="/cassandra"]')).replace(/\u00a0/g, " ");
    assert(/Sesión 13 · Pike la trae de vuelta: vuelve a respirar/.test(cass) && !/Murió/.test(cass), `${at}: what came later speaks for her: ${cass}`);
    eq(await page.$$eval(`${PEOPLE} .cc-said`, es => es.filter(e => !/^S\d+Sesión \d+ · ./.test(e.textContent)).map(e => e.textContent)), [], `${at}: the log's words, always with their session`);
    assert(/ · Alguna vez paladín; traicionado,/.test(await page.textContent('.cc-main a[href$="/zerxus"] .cc-said')), `${at}: a few words alone say too little`);
    eq(await page.$$eval(PEOPLE, as => as.filter(a => { const b = a.querySelector(".cc-face-b"), l = b.lastElementChild.getBoundingClientRect(), r = a.getBoundingClientRect(), f = a.querySelector(".cc-fig").getBoundingClientRect(); return b.children.length < 1 || r.bottom - Math.max(l.bottom, f.bottom) > 30; }).map(a => a.textContent)), [], `${at}: as tall as what it says`);
    for (const id of Object.keys(short)) { await to(id); eq([await cast(page), await cut(), await wide()], [short[id], [], false], `${at}, ${id}: detailed`); }
    await ctx.close();
  }
});

await check("characters · three views of their own: the gallery where there is room, the list where there is not; chosen, kept, and apart from the other lists' density; the switch in one row, 320 to 1280", async () => {
  const on = page => page.$eval(".cc-modes button[aria-pressed=true]", b => b.textContent.trim()), prefs = page => page.evaluate(() => JSON.parse(localStorage.getItem("chronicle-prefs")));
  const go = async (page, hash, sel) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForSelector(sel); };
  const row = page => page.$$eval(".cc-modes button", bs => { const r = bs.map(b => b.getBoundingClientRect()); return [bs.length, new Set(r.map(b => Math.round(b.top))).size, r.every(b => b.width >= 43.5 && b.height >= 38), r[3].right <= innerWidth]; });
  let { ctx, page } = await open(DESKTOP, "#/characters");
  eq(await page.$$eval(".cc-modes button", bs => bs.map(b => [b.textContent.trim(), b.title.includes(": "), !!b.querySelector("svg")])), ["Galería", "Lista", "Detallada", "Grafo"].map((n, i) => [n, i < 3, true]), "the four, each with its drawing and what it gives");
  eq([await on(page), (await prefs(page)).people], ["Galería", "auto"], "where there is room, the gallery; nothing written as if it were chosen");
  // Whoever is on screen stays there as the cards become lines.
  await page.click(".cc-cats [data-tab=person]"); await page.evaluate(() => { document.querySelector(".cc-main").scrollTop = 900; }); await page.waitForTimeout(100);
  const who = await page.evaluate(s => { const t = document.querySelector(".cc-main .cc-toolbar").getBoundingClientRect().bottom; return [...document.querySelectorAll(s)].find(a => a.getBoundingClientRect().top >= t).getAttribute("href"); }, PEOPLE);
  await page.evaluate(() => document.querySelectorAll(".cc-modes button")[1].click()); await page.waitForSelector(".cc-pls"); await page.waitForTimeout(100);
  assert(await page.evaluate(h => { const r = document.querySelector(`.cc-pls>a[href="${h}"]`).getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }, who), `${who} still on screen`);
  eq([await on(page), (await prefs(page)).people, (await prefs(page)).view], ["Lista", "list", undefined], "chosen, and only for the Characters");
  await go(page, "#/quests", ".cc-density"); eq(await page.$eval(".cc-density button[aria-pressed=true]", b => b.textContent.trim()), "Compacta", "the quests as they were");
  await page.click(".cc-density button:nth-child(2)"); await go(page, "#/characters", PEOPLE); eq(await on(page), "Lista", "and the other way round");
  await page.click(".cc-modes button:nth-child(4)"); await page.waitForSelector(".cc-graph-svg"); await page.click(".cc-modes button:nth-child(3)"); await page.waitForSelector(".cc-faces.is-full");
  eq(await page.evaluate(() => location.hash), "#/characters", "from the graph, back to them in the view chosen");
  await page.reload(); await page.waitForSelector(PEOPLE); eq([await on(page), (await prefs(page)).people, (await prefs(page)).view], ["Detallada", "detailed", "detailed"], "both kept");
  await ctx.close();
  // Before the views had a choice of their own: whoever read every list detailed goes on so, whatever the lists do next.
  ({ ctx, page } = await open(DESKTOP, "#/quests")); await page.evaluate(() => localStorage.setItem("chronicle-prefs", '{"view":"detailed"}')); await page.reload(); await page.waitForSelector(".cc-density");
  await page.click(".cc-density button:nth-child(1)"); await page.reload(); await page.waitForSelector(".cc-density"); await go(page, "#/characters", PEOPLE); eq(await on(page), "Detallada", "settled once");
  await ctx.close();
  for (const [opts, view] of [[PHONE, "Lista"], [{ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }, "Lista"], [{ viewport: { width: 768, height: 1024 } }, "Galería"]]) {
    ({ ctx, page } = await open(opts, "#/characters")); eq(await on(page), view, `${opts.viewport.width} × ${opts.viewport.height}`); await ctx.close(); }
  for (const lang of ["ES", "EN"]) { ({ ctx, page } = await open({ viewport: { width: 1280, height: 820 } }, "#/characters")); if (lang === "EN") await switchLang(page, lang); await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 340, 360, 390, 719, 720, 760, 800, 1024, 1280]) { await page.setViewportSize({ width, height: 820 }); await page.waitForTimeout(60);
      eq([await row(page), await page.$eval(".cc-main", m => m.scrollWidth - m.clientWidth)], [[4, 1, true, true], 0], `${lang} ${width}: one row, big enough, nothing sideways`);
      if (width >= 720) assert(await page.$eval(".cc-sechead", h => h.getBoundingClientRect().height) < 60, `${lang} ${width}: beside the name`); }
    await ctx.close(); }
});

// The pictures are made here (a dark gradient: nobody's face) and the records changed on their way to the page: never in data/.
await check("characters · portraits: shown in the directory, the page, a seal and the graph; one that does not come leaves the letters or the symbol; whoever has none, as ever; a member's only where large", async () => {
  const { ctx, page } = await open({ ...DESKTOP, serviceWorkers: "block" }, "#/now"), broken = ["cassandra", "bahamut"], good = ["percy", "pike", "mortis", "pelor", "ashardalon"];
  const webp = Buffer.from(await page.evaluate(() => { const k = document.createElement("canvas"); k.width = k.height = 256; const g = k.getContext("2d"), f = g.createLinearGradient(0, 0, 256, 256); f.addColorStop(0, "#1f4d48"); f.addColorStop(1, "#123"); g.fillStyle = f; g.fillRect(0, 0, 256, 256); return k.toDataURL("image/webp", .8).split(",")[1]; }), "base64");
  await page.route("**/assets/portraits/*", r => (broken.some(id => r.request().url().includes(id)) ? r.fulfill({ status: 404, body: "" }) : r.fulfill({ contentType: "image/webp", body: webp })));
  for (const f of ["npcs", "characters"]) await page.route(`**/data/${f}.json`, async r => { const response = await r.fetch(), people = await response.json(); people.forEach(p => { if (broken.includes(p.id) || good.includes(p.id)) Object.assign(p, { portrait: `assets/portraits/${p.id}.webp` }, p.id === "cassandra" ? {} : { portraitCredit: "Taller de pruebas, CC0" }); }); await r.fulfill({ response, body: JSON.stringify(people) }); });
  // Bright ink in the middle of a figure: its letters or its symbol. The stand-in has none.
  const ink = async loc => { await loc.evaluate(e => e.scrollIntoView({ block: "center" })); await page.waitForTimeout(150); const png = (await loc.screenshot()).toString("base64");
    return page.evaluate(async d => { const im = new Image(); im.src = `data:image/png;base64,${d}`; await im.decode(); const k = document.createElement("canvas"), w = k.width = im.width, h = k.height = im.height, g = k.getContext("2d"); g.drawImage(im, 0, 0); const a = g.getImageData(w * .3, h * .3, w * .4, h * .4).data; let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] + a[i + 1] + a[i + 2] > 420) n++; return n > 3; }, png); };
  const fig = id => page.locator(`${PEOPLE}[href$="/${id}"]>.cc-fig`), size = loc => loc.evaluate(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
  await page.evaluate(() => { location.hash = "#/characters"; }); await page.reload(); await page.waitForSelector(PEOPLE);
  for (const [n, view] of [[1, "gallery"], [2, "list"], [3, "detailed"]]) {
    await page.click(`.cc-modes button:nth-child(${n})`); await page.click(".cc-cats [data-tab=person]"); await page.waitForTimeout(300);
    eq([await ink(fig("pike")), await ink(fig("percy")), await ink(fig("cassandra")), await ink(fig("caval"))], [false, false, true, true], `${view}: two portraits; the one that did not come and whoever has none, their letters`);
    eq([await fig("caval").locator("img").count(), await fig("cassandra").locator("img").isVisible(), await size(fig("cassandra")), await size(fig("pike"))], [0, false, await size(fig("caval")), await size(fig("caval"))], `${view}: the same place for all`);
    eq(await fig("pike").locator("img").evaluate(i => [i.alt, i.loading, i.closest("[aria-hidden=true]") !== null, i.naturalWidth]), ["", "lazy", true, 256], `${view}: a picture beside a name, said once`);
    await page.click(".cc-cats [data-tab=deity]"); await page.waitForTimeout(150); eq(await ink(fig("bahamut")), true, `${view}: a deity's symbol`);
    // What somebody is, never by a colour alone: the category's shape goes on showing around the picture.
    const around = loc => loc.evaluate(e => { const f = e.querySelector(".cc-fig-f"), i = e.querySelector("img"); return getComputedStyle(f).visibility === "visible" && i.getBoundingClientRect().width < f.getBoundingClientRect().width * .8; });
    eq(await around(fig("pelor")), true, `${view}: a deity's points`); await page.click(".cc-cats [data-tab=creature]"); await page.waitForTimeout(150); eq(await around(fig("ashardalon")), true, `${view}: a creature's diamond`);
    await page.click(".cc-cats [data-tab=party]"); await page.waitForTimeout(150); eq([await ink(fig("mortis")), await ink(fig("sorfon"))], [view === "list", true], `${view}: a member's portrait only where the figure is large, their symbol elsewhere`);
  }
  // Their pages: the portrait and who made it.
  const head = async id => { await page.evaluate(h => { location.hash = h; }, `#/characters/character/${id}`); await page.waitForSelector(`${PEOPLE}[aria-current][href$="/${id}"]`); await page.waitForTimeout(300); const f = page.locator(".cc-detail .cc-ehead .cc-fig").first(), c = page.locator(".cc-detail .cc-credit"); return [await ink(f), await c.count() ? await c.textContent() : ""]; };
  eq([await head("pike"), await head("cassandra"), await head("mortis"), await head("caval")], [[false, "Retrato: Taller de pruebas, CC0"], [true, ""], [false, "Retrato: Taller de pruebas, CC0"], [true, ""]], "pages");
  // The graph: Cassandra among her own, Percy one of them.
  await page.evaluate(() => { location.hash = "#/characters/graph/cassandra"; }); await page.waitForSelector(".cc-graph-svg image"); await page.waitForTimeout(400);
  const node = id => page.locator(`.cc-graph-svg image[href*="${id}.webp"] + .cc-gn-rim`).first();
  eq([await ink(node("cassandra")), await ink(node("percy"))], [true, false], "nodes");
  // A seal (the graph's panel): the ground over two letters.
  const seal = async id => { await node(id).click(); const s = page.locator(`.cc-gpanel-h .cc-seal[style*="portraits/${id}"]`); await s.waitFor(); await page.waitForTimeout(300); return ink(s); };
  eq([await seal("cassandra"), await seal("percy")], [true, false], "seals");
  const lost = errors.filter(e => broken.some(id => e.endsWith(`assets/portraits/${id}.webp`))); assert(lost.length > 0, "they were asked for"); errors.splice(0, errors.length, ...errors.filter(e => !lost.includes(e)));      // the only failures meant
  await ctx.close();
});

await check("characters · the page: tabs whose numbers hold; where the records leave them, first; everything else under its emblem", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/character/ereldra"), tab = async id => { await page.click(`.cc-doctabs [data-tab=${id}]`); await page.waitForSelector(`#cc-entry-p-${id}`); };
  const go = async (id, name) => { await page.evaluate(h => { location.hash = h; }, `#/characters/character/${id}`); await page.waitForFunction(n => new RegExp(n).test(document.querySelector(".cc-detail .cc-doc-h").textContent), name); }, sum = async () => (await page.textContent(".cc-detail .cc-prof")).replace(/\u00a0/g, " ");
  await page.waitForSelector(".cc-doctabs");
  const tabs = Object.fromEntries(await page.$$eval(".cc-doctabs [role=tab]", ts => ts.map(t => [t.dataset.tab, +(t.querySelector(".cc-leaf-n") || { textContent: 0 }).textContent])));
  eq(Object.keys(tabs), ["summary", "commitments", "quests", "relations", "arcs", "battles", "history"], "the summary, then each thing the records hold of her");
  const LISTED = { commitments: "[data-grp=own] .cc-cal-ctile", quests: "[data-grp=own] .cc-ptile", relations: ".cc-ptie", arcs: "[data-grp=leads] .cc-ptile", battles: ".cc-ptile", history: ".cc-folds .cc-evrow" };
  for (const [id, sel] of Object.entries(LISTED)) { await tab(id); eq(await page.locator(`.cc-detail .cc-prof ${sel}`).count(), tabs[id], `${id}: as many as listed`); }
  await tab("summary");
  eq((await page.$$eval(".cc-detail .cc-prof h2", hs => hs.map(h => h.textContent.trim())))[0], "Al cierre de la sesión 17", "the latest log's word, first");
  assert((await page.textContent(".cc-detail .cc-hchips")).includes("Templo de Sarenrae") && await page.locator(".cc-detail .cc-prof a[href$='/session/17']").count() > 0, "the place, and the log that says so");
  await page.click(".cc-detail .cc-prof-more a[href$='/relations']");
  eq([await page.evaluate(() => [location.hash, document.activeElement.id].join(" ")), await page.locator("#cc-entry-p-relations").count()], ["#/characters/character/ereldra/relations cc-entry-t-relations", 1], "a link to the rest opens its tab, the focus with it");
  // Somebody else: how a battle left them and what was documented later, each with its session; a deity has its symbol.
  await go("elias", "Elías");
  const sit = await sum(); assert(/Cayó en cautiverio.*Sesión 15.*Después, Sesión 16/.test(sit), sit);
  eq((await page.textContent(".cc-detail .cc-hchip.is-fate")).replace(/\u00a0/g, " ").trim(), "Cayó en cautiverio · S15", "how it ended, never how they are today");
  await go("torog", "Torog");
  eq([await page.locator(".cc-detail .cc-ehead .cc-fig.cat-deity .cc-em").count(), await page.locator(".cc-detail .cc-ehead .cc-fig").textContent()], [1, ""], "its symbol");
  // An event names whoever is not of the party; it does not say they were there: the last time it does, without a place.
  for (const [id, name] of [["torog", "Torog"], ["strahd", "Strahd"], ["pike", "Pike"]]) {
    await go(id, name);
    const row = await page.evaluate(() => { const d = document.querySelector(".cc-detail .cc-prof-s.is-scene"); return [d.querySelector("h2").textContent.trim(), [...d.querySelectorAll(".cc-ptile-s")].map(x => x.textContent.replace(/\u00a0/g, " ")), document.querySelectorAll(".cc-detail .cc-hchips a[href*='/place/']").length]; });
    assert(row[0] === "Última mención" && row[1].length === 1 && /^Sesión \d+ · Día \d+$/.test(row[1][0]) && row[2] === 0, `${id}: ${JSON.stringify(row)}`);
    await tab("history"); eq(await page.textContent(".cc-detail .cc-ph-t"), "Menciones", `${id}: mentions, not appearances`);
  }
  // Allura's last event is of session 2, and session 10's log names her: that is the last time.
  await go("allura", "Allura");
  eq(await page.evaluate(() => { const d = document.querySelector(".cc-detail .cc-prof-s.is-scene"); return [d.querySelector("h2").textContent.trim(), d.querySelector(".cc-ptile-s").textContent, d.querySelector("a").getAttribute("href")]; }), ["Última mención", "Sesión 10", "#/characters/session/10"], "allura: the log's, not her last event");
  await page.evaluate(() => { location.hash = "#/chronicle/event/s17_13"; }); await page.waitForSelector('.cc-detail .cc-folk-p[href$="/torog"]');
  eq(await page.locator('.cc-detail .cc-folk-p[href$="/torog"] .cc-fig .cc-em').count() > 0, true, "its symbol wherever it is named, not an initial");
  await ctx.close();
});

await check("characters · a member's numbers are the same in Now, on their card and on their page, where each block shows as many", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now"), KEYS = { Compromisos: "compromiso", Misiones: "misi", Arcos: "arco" };
  const of = (sel, words) => page.evaluate(([s, k]) => { const f = [...document.querySelectorAll(`${s} :is(.cc-fact,.cc-pip)`)].map(x => (x.querySelector(".cc-sr") || x).textContent.trim()); return Object.fromEntries(Object.entries(k).map(([n, w]) => [n, +((f.find(x => x.includes(w)) || "0").match(/\d+/)[0])])); }, [sel, words]);
  await page.waitForSelector(".cc-now-pc");
  const now = {}; for (const id of ["ayante", "ereldra", "mortis", "sorfon"]) now[id] = await of(`.cc-now-pc[data-pc=${id}] .cc-now-more`, KEYS);
  eq(now.ereldra, { Compromisos: 4, Misiones: 3, Arcos: 1 }, "in Now");
  for (const id of Object.keys(now)) {
    await page.evaluate(h => { location.hash = h; }, "#/characters"); await page.waitForSelector(".cc-face.is-hero"); await page.waitForTimeout(80);
    eq(await of(`.cc-main .cc-face[href$="/${id}"]`, KEYS), now[id], `${id}: on the card`);
    await page.evaluate(h => { location.hash = h; }, `#/characters/character/${id}`); await page.waitForSelector(`.cc-main a[href$="/${id}"][aria-current]`); await page.waitForTimeout(80);
    // On their page: the number of each tab, whose it is said with it, and as many in its panel under their own; with none, no number, and the panel says so.
    const KINDS = { Compromisos: ["commitments", "own"], Misiones: ["quests", "own"], Arcos: ["arcs", "leads"] };
    for (const [k, n] of Object.entries(now[id])) {
      const [tab, grp] = KINDS[k], t = page.locator(`.cc-doctabs [data-tab=${tab}]`); if (!(await t.count())) { eq(n, 0, `${id}: ${k}, nothing at all`); continue; }
      eq(+(await t.evaluate(e => (e.querySelector(".cc-leaf-n") || { textContent: 0 }).textContent)), n, `${id}: ${k}, on its tab`);
      await t.click(); await page.waitForSelector(`#cc-entry-p-${tab}`);
      const said = await page.textContent(".cc-detail .cc-ph-n");
      if (n) { eq(await page.locator(`.cc-detail .cc-prof [data-grp=${grp}] .cc-ptile`).count(), n, `${id}: ${k}, as many under what is theirs`); assert(said.startsWith(`${n} `) && new RegExp(`^${n}: .`).test(await t.locator(".cc-leaf-n").getAttribute("aria-label")), `${id}: whose, said: ${said}`); }
      else assert(/^ningun[oa] /.test(said), `${id}: none their own, said: ${said}`);
    }
  }
  await ctx.close();
});

await check("characters · categories: one at a time, by the mouse and the keyboard, kept for the visit and out of the address; an entry brings its own; a search looks in all of them, narrows and gives the place back", async () => {
  const { ctx, page } = await open({ viewport: { width: 1440, height: 900 } }, "#/characters");
  const on = async () => { const x = (await catTiles(page)).find(t => t.on); return [x.id, (await cast(page)).length === x.n]; }, top = y => page.evaluate(y => { const m = document.querySelector(".cc-main"); if (y != null) m.scrollTop = y; return Math.round(m.scrollTop); }, y);
  eq(await on(), ["party", true], "the party first");
  eq(await page.$$eval(".cc-cats [role=tab]", ts => ts.filter(t => t.tabIndex === 0).length), 1, "one stop for the keyboard");
  await page.focus("#cc-cat-t-party");
  for (const [key, id] of [["ArrowRight", "person"], ["End", "faction"], ["ArrowRight", "party"], ["ArrowLeft", "faction"], ["Home", "party"], ["ArrowRight", "person"]]) {
    await page.keyboard.press(key); await page.waitForTimeout(60);
    eq([await on(), await page.evaluate(() => document.activeElement.id)], [[id, true], `cc-cat-t-${id}`], `${key}: ${id}, the focus on it`);
  }
  // Another category starts at its top; an entry and back leave the list where it was; the address says nothing of it.
  await top(700); await page.evaluate(() => document.querySelector("#cc-cat-t-creature").click()); await page.waitForTimeout(80);
  assert(await top() < 300, `from its top: ${await top()}`);
  eq(await page.evaluate(() => location.hash), "#/characters", "never in the address");
  await page.click(".cc-face[href$='/ashardalon']"); await page.waitForSelector(".cc-detail .cc-doc-h");
  await page.click(".cc-detail .cc-bond[href$='/ereldra']"); await page.waitForFunction(() => /Ereldra/.test(document.querySelector(".cc-detail .cc-doc-h").textContent));
  eq([await on(), await page.locator(".cc-main .cc-face.is-sel[href$='/ereldra']").count()], [["party", true], 1], "whoever is open brings their category");
  await page.evaluate(() => { location.hash = "#/quests"; }); await page.waitForSelector(".cc-qtabs, [data-q], .cc-list"); await page.evaluate(() => { location.hash = "#/characters"; }); await page.waitForSelector(".cc-cats");
  eq(await on(), ["party", true], "kept on coming back"); await page.click("#cc-cat-t-person"); await top(600);
  // The words look in every category.
  await page.evaluate(() => { const i = document.querySelector('.cc-main .cc-toolbar input[type=search]'); i.focus({ preventScroll: true }); });
  await page.keyboard.type("sar"); await page.waitForTimeout(200);
  const tiles = await catTiles(page), all = tiles[0], found = await cast(page);
  eq([all.id, all.on, all.n, tiles.slice(1).reduce((n, t) => n + t.n, 0)], ["all", true, found.length, found.length], "all of them, each tile with its count");
  assert(tiles.filter(t => !t.off && t.id !== "all").length >= 2 && tiles.every(t => t.off === !t.n), "the ones with nothing cannot be chosen");
  eq((await page.$$eval(".cc-dir-h .n", ns => ns.map(n => +n.textContent))), tiles.slice(1).filter(t => t.n).map(t => t.n), "grouped by category, each with its number");
  await page.click("#cc-cat-t-deity"); await page.waitForTimeout(80);
  const few = (await cast(page)).length; eq((await page.textContent(".cc-results .cc-linkbtn")).trim(), `Ver ${found.length - few} en otras categorías`, "narrowed: what stays out is said");
  await page.click(".cc-results .cc-linkbtn"); await page.waitForTimeout(80);
  eq([(await cast(page)).length, await page.evaluate(() => document.activeElement.id)], [found.length, "cc-cat-t-all"], "and one tap away, the focus on it");
  await page.click("#cc-cat-t-deity"); await page.fill(charFind, "Pike"); await page.waitForTimeout(150);
  eq((await cast(page)).includes("pike"), true, "a word the narrowed category does not hold is looked for in all of them, never an empty page");
  await page.fill(charFind, ""); await page.waitForTimeout(150);
  eq([await on(), await top()], [["person", true], 600], "cleared: the category and the place where the reader was");
  await ctx.close();
});

await check("characters · the words over a colour of their own read well: every member's tile and banner, and one of each category, against the brightest point behind them", async () => {
  // Colours come from the records (a member's) and from the tokens (a category's): measured on the picture, with the words taken away.
  const worst = async (page, sel) => {
    const els = await page.$$eval(sel, es => es.filter(e => e.textContent.trim() && e.checkVisibility()).map(e => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 24), c: getComputedStyle(e).color, x: b.left, y: b.top, w: b.width, h: b.height, box: e.closest(".cc-detail,.cc-main").getBoundingClientRect() }; }).filter(b => b.y >= b.box.top && b.y + b.h <= b.box.bottom));     // what the bars leave in view
    const style = await page.addStyleTag({ content: ".cc-ehead-b,.cc-face-b,.cc-pl-b>*{opacity:0!important}" }), out = [];
    for (const e of els) {
      const png = (await page.screenshot({ clip: { x: Math.max(0, e.x), y: e.y, width: Math.max(1, e.w), height: Math.max(1, e.h) } })).toString("base64");
      out.push([e.t, await page.evaluate(async ([d, c]) => { const im = new Image(); im.src = `data:image/png;base64,${d}`; await im.decode(); const k = document.createElement("canvas"); k.width = im.width; k.height = im.height; const g = k.getContext("2d"); g.drawImage(im, 0, 0);
        const a = g.getImageData(0, 0, k.width, k.height).data, f = v => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), L = (r, g2, b) => 0.2126 * f(r) + 0.7152 * f(g2) + 0.0722 * f(b), q = c.match(/[\d.]+/g).map(Number), l = L(q[0], q[1], q[2]); let m = 99;
        for (let i = 0; i < a.length; i += 4) { const x = L(a[i], a[i + 1], a[i + 2]); m = Math.min(m, (Math.max(l, x) + 0.05) / (Math.min(l, x) + 0.05)); } return m; }, [png, e.c])]);
    }
    await style.evaluate(n => n.remove()); return out;
  };
  for (const opt of [{ viewport: { width: 1440, height: 900 } }, PHONE]) {
    const { ctx, page } = await open(opt, "#/characters"), HERO = ":is(.cc-face,.cc-pl).is-hero", TEXT = ":is(.cc-ctitle,.cc-row-sub,.cc-face-at)"; await page.waitForSelector(HERO);
    const said = [];
    for (const n of [2, 1]) { await page.click(`.cc-modes button:nth-child(${n})`); await page.waitForTimeout(250);         // the list, then the gallery
    const tiles = await page.locator(HERO).count();
    for (let i = 0; i < tiles; i++) { await page.locator(HERO).nth(i).evaluate(e => e.scrollIntoView({ block: "center" })); await page.waitForTimeout(60); const x = await worst(page, `${HERO}:nth-child(${i + 1}) ${TEXT}`); assert(x.length >= 2, `tile ${i + 1}: its name and its class`); said.push(...x); } }
    const ids = [...(await cast(page))]; for (const t of await catTiles(page)) if (t.id !== "party") { await page.click(`.cc-cats [data-tab=${t.id}]`); ids.push((await cast(page))[0]); }
    for (const id of ids) { await page.evaluate(h => { location.hash = h; }, `#/characters/character/${id}`); await page.waitForTimeout(350); const x = await worst(page, ".cc-ehead.is-person h1, .cc-ehead.is-person .cc-ehead-role, .cc-ehead.is-person .cc-kick"); assert(x.length, id); said.push(...x);
      if (opt !== PHONE) said.push(...await worst(page, `${HERO}.is-sel ${TEXT}`)); }     // and the chosen tile beside it
    eq(said.filter(x => x[1] < 4.5).map(x => `${x[0]}: ${x[1].toFixed(2)}`), [], `${opt.viewport.width} px`);
    await ctx.close();
  }
});

await check("character · tabs: in the address without a step of their own; Back leaves the entry; what is not there is the summary; the keyboard; under the bar as it scrolls; a single thing needs no strip", async () => {
  const { ctx, page } = await open({ viewport: { width: 1440, height: 900 } }, "#/characters");
  const at = () => page.evaluate(() => [location.hash, (document.querySelector(".cc-doctabs [aria-selected=true]") || { dataset: {} }).dataset.tab]), S = "#/characters/character/sorfon";
  await page.click(".cc-face[href$='/sorfon']"); await page.waitForSelector(".cc-doctabs");
  const length = await page.evaluate(() => history.length);
  await page.click(".cc-doctabs [data-tab=quests]"); await page.waitForSelector("#cc-entry-p-quests"); eq(await at(), [`${S}/quests`, "quests"], "in the address");
  eq(await page.getAttribute("#cc-entry-p-quests", "aria-labelledby"), "cc-entry-t-quests", "its panel is named by it");
  eq(await page.locator(".cc-main .cc-face.is-sel[aria-current][href$='/sorfon']").count(), 1, "the card stays marked");
  for (const [key, tab] of [["ArrowRight", "relations"], ["End", "history"], ["ArrowRight", "summary"], ["ArrowLeft", "history"], ["Home", "summary"]]) {
    await page.keyboard.press(key); await page.waitForFunction(x => document.activeElement.dataset.tab === x, tab, { timeout: 3000 }).catch(() => {});
    eq([await at(), await page.evaluate(() => document.activeElement.dataset.tab)], [[tab === "summary" ? S : `${S}/${tab}`, tab], tab], `${key}: the focus stays in the strip`);
  }
  // Read further down, another tab starts right under the strip, which stays in sight.
  await page.click(".cc-doctabs [data-tab=history]"); await page.waitForSelector("#cc-entry-p-history"); await page.evaluate(() => { document.querySelector(".cc-detail").scrollTop = 900; }); await page.waitForTimeout(100);
  const place = () => page.evaluate(() => { const R = q => document.querySelector(q).getBoundingClientRect(), b = R(".cc-docbar"), s = R(".cc-doctabs"), p = R(".cc-prof"); return { stuck: Math.abs(s.top - b.bottom) <= 2, start: Math.round(p.top - s.bottom) }; });
  assert((await place()).stuck, "stuck under the bar");
  await page.click(".cc-doctabs [data-tab=quests]"); await page.waitForSelector("#cc-entry-p-quests"); await page.waitForTimeout(100);
  const x = await place(); assert(x.stuck && x.start >= -1 && x.start < 40, `the panel from its top: ${JSON.stringify(x)}`);
  eq(await page.evaluate(() => history.length), length, "no step in the history");
  await page.goBack(); await page.waitForFunction(() => location.hash === "#/characters"); eq(await page.locator(".cc-detail .cc-doc-h").count(), 0, "Back leaves the entry");
  // By a link: a tab; one that does not exist; one this person has nothing for.
  for (const [id, tab, want] of [["elias", "relations", "relations"], ["elias", "nope", "summary"], ["la-toma", "battles", "summary"]]) {
    await page.evaluate(h => { location.hash = h; }, `#/characters/character/${id}/${tab}`); await page.waitForTimeout(150);
    eq((await at())[1], want, `${id}/${tab}`); assert((await page.textContent(".cc-detail .cc-prof")).trim().length > 20, "never an empty page");
  }
  // The same entry whatever its tab: one star, one line in what was seen.
  await page.evaluate(() => { location.hash = "#/characters/character/elias/relations"; }); await page.waitForTimeout(200); await page.click(".cc-detail .cc-docbar [aria-pressed]"); await page.click(".cc-doctabs [data-tab=summary]"); await page.waitForTimeout(100);
  eq(await page.getAttribute(".cc-detail .cc-docbar [aria-pressed]", "aria-pressed"), "true", "the star is the entry's");
  // Only notes of a log: no strip, all of it on one page.
  await page.evaluate(() => { location.hash = "#/characters/character/iron-fist"; }); await page.waitForFunction(() => /Hierro/.test(document.querySelector(".cc-detail .cc-doc-h").textContent));
  eq([await page.locator(".cc-doctabs").count(), await page.locator(".cc-detail .cc-note").count()], [0, 1], "a single thing needs no strip");
  await ctx.close();
});

for (const [w, h] of [[320, 640], [360, 740], [390, 844], [720, 1000], [768, 1024], [1024, 768], [1440, 900]]) {
  await check(`find · ${w}px: the Sessions, Quests and Characters fields fit with their hint, ✕ comfortable, no sideways scroll`, async () => {
    const phone = w < 720;
    const { ctx, page } = await open({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone }, "#/sessions");
    const hints = { sessions: ["Número, título o texto…", "Número, título o texto…"], quests: ["Buscar…", "Nombre o contenido…"],
      characters: ["Buscar en todas…", "Buscar en todas las categorías…"] };
    for (const [hash, sel, q, name] of [["#/sessions", sessionFind, "Cassandra", "sessions"], ["#/quests", questFind, "Vasselheim", "quests"], ["#/characters", charFind, "dragón", "characters"]]) {
      await page.evaluate(x => { location.hash = x; }, hash);
      await page.waitForSelector(sel);
      const hint = await page.$eval(sel, el => { const cs = getComputedStyle(el), c = document.createElement("canvas").getContext("2d");
        c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; return [c.measureText(el.placeholder).width, el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), el.placeholder]; });
      assert(hint[0] <= hint[1], `${name}: the hint “${hint[2]}” (${Math.round(hint[0])}px) fits its field (${hint[1]}px)`);
      eq(hint[2], hints[name][phone ? 0 : 1], `${name} hint`);
      await typeIn(page, sel, q);
      const box = await page.$eval(".cc-main .cc-search-x", b => { const r = b.getBoundingClientRect(), f = b.parentElement.getBoundingClientRect(); return [r.width, r.height, r.right <= f.right && r.left >= f.left]; });
      assert(box[0] >= 40 && box[1] >= 40 && box[2], `${name}: ✕ ${box}`);
      const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.querySelector(".cc-main").scrollWidth - document.querySelector(".cc-main").clientWidth]);
      assert(sw[0] <= w && sw[1] <= 0, `${name}: horizontal scroll ${sw}`);
      assert((await page.locator(`.cc-shelf>[data-se], ${QUEST}, .cc-main .cc-row, ${PEOPLE}`).count()) > 0, `${name}: results`);
      await page.screenshot({ path: path.join(OUT, `find-${name}-${w}.png`) });
    }
    if (w >= 1024) {                                                             // the open book: the list keeps its search beside the entry
      await page.evaluate(() => { location.hash = "#/quests"; });
      await page.waitForSelector(QUEST);
      eq(await page.inputValue(questFind), "Vasselheim", "back on Quests: its search is still there");
      await page.locator(QUEST).first().click();
      await page.waitForSelector(".cc-detail .cc-doc-h");
      eq(await page.inputValue(questFind), "Vasselheim", "beside the open quest");
      await page.screenshot({ path: path.join(OUT, `find-quests-${w}-open.png`) });
    }
    await ctx.close();
  });
}

await check("find · ES → EN keeps the words and the status; count, reasons and empty states in English", async () => {
  const { ctx, page } = await open(DESKTOP, "#/sessions");
  await typeIn(page, sessionFind, "Pelor");
  const es = await sessionNos(page);
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  const enFind = 'input[aria-label="Search the sessions"]';
  eq([await page.inputValue(enFind), await sessionNos(page)], ["Pelor", es], "same words, same sessions");
  eq((await page.textContent("#cc-sessions-status")).trim(), `${es.length} of 11 sessions`, "English count");
  eq(await page.getAttribute(enFind, "placeholder"), "Number, title or text…", "English hint");
  assert((await whyLabels(page)).some(l => ["Event", "Thread", "Effect", "Began", "Ended", "Character", "Place", "Quest"].includes(l)), `English reasons: ${await whyLabels(page)}`);
  await page.evaluate(() => { location.hash = "#/quests"; });
  const enQuest = 'input[aria-label="Search the quests"]';
  await page.waitForSelector(enQuest);
  await page.click(QTAB("Completed"));
  await typeIn(page, enQuest, "Percy");
  const empty = (await page.textContent(".cc-main .cc-empty")).replace(/\s+/g, " ");
  assert(empty.includes("We couldn't find any quests matching your search.") && empty.includes("Only “Completed” quests are shown.") && empty.includes("See 8 in other statuses"), empty);
  await page.click(".cc-lang button:has-text('ES')");
  await page.waitForFunction(() => document.documentElement.lang === "es-AR");
  eq(await page.inputValue(questFind), "Percy", "and back");
  await ctx.close();
});

// ── One dark theme ──────────────────────────────────────────────────────────
const lum = rgb => { const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
await check("theme · always dark: no toggle, an old light preference is ignored and removed, dark browser chrome", async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: "light" });
  await ctx.addInitScript(() => { try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed"); if (!sessionStorage.getItem("seeded")) { localStorage.setItem("chronicle-theme", JSON.stringify("light")); sessionStorage.setItem("seeded", "1"); } } catch (e) {} });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`theme: ${e.message}`));
  await page.goto(BASE + "#/places/place/vasselheim");
  await page.waitForSelector(".cc-lore");
  eq(await page.locator(".theme-light, .theme-dark").count(), 0, "no theme classes");
  eq(await page.evaluate(() => localStorage.getItem("chronicle-theme")), null, "old preference removed");
  eq(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), "dark", "color-scheme");
  eq(await page.getAttribute("meta[name=theme-color]", "content"), "#1b1513", "theme-color (the leather of the bars)");
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert(lum(bg) < 0.02, `body background ${bg}`);
  // The reading pane fills the phone screen; go back to a list to reach the bottom bar's More sheet.
  await page.evaluate(() => { location.hash = "#/places"; });
  await page.tap("[data-more=sheet]");
  await page.waitForSelector(".cc-sheet");
  const sheet = (await page.textContent(".cc-sheet")).toLowerCase();
  assert(!/modo|claro|oscuro|tema/.test(sheet), `sheet: ${sheet}`);
  eq(await page.locator(".cc-sheet-item").count(), 8, "Sessions, Places, Arcos, Combates, Map + Saved, Guide, Icons & colours");
  await page.keyboard.press("Escape");
  // Secondary surfaces use the dark tokens: lore text, popup panels, map controls.
  await page.evaluate(() => { location.hash = "#/places/place/vasselheim"; });
  await page.waitForSelector(".cc-lore");
  await page.locator(".cc-lore summary").tap();
  eq(await page.$eval(".cc-lore-p", el => getComputedStyle(el).color), "rgb(217, 209, 196)", "lore text uses --body, as any other reading");
  await page.screenshot({ path: path.join(OUT, "theme-dark-390.png") });
  await page.evaluate(() => { location.hash = "#/map"; });
  await page.waitForSelector(".cc-mapbtn");
  for (const sel of [".cc-mapbtn", ".cc-zbtn"]) {
    const c = await page.$eval(sel, el => getComputedStyle(el).backgroundColor);
    assert(lum(c) < 0.05, `${sel} background ${c} is dark`);
  }
  await page.reload();
  await page.waitForSelector(".cc-mapwrap");
  eq(await page.evaluate(() => localStorage.getItem("chronicle-theme")), null, "still no theme after reload");
  await ctx.close();
});

await check("theme · no light flash: the document is dark before the app boots", async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: "light" });
  const page = await ctx.newPage();
  let release;
  const held = new Promise(r => { release = r; });
  await page.route("**/support.js", async r => { await held; await r.continue(); });
  const nav = page.goto(BASE + "#/chronicle", { waitUntil: "commit" });
  await nav;
  await page.waitForFunction(() => !!document.documentElement && !!document.head && !!document.querySelector("head style"));
  const bg = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  release();
  assert(lum(bg) < 0.02, `html background before the runtime: ${bg}`);
  await ctx.close();
});

// ── Default orders ──────────────────────────────────────────────────────────
await check("order · Chronicle opens latest first, Sessions oldest first; both reversible, kept apart, kept across languages", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  const days = () => page.$$eval(".cc-glabel", els => els.map(e => parseInt(e.textContent.replace(/\D+/g, ""), 10)));
  const d0 = await days();
  assert(d0.length > 3 && d0.every((d, i) => !i || d < d0[i - 1]), `latest day first: ${d0}`);
  // Day 39 took sessions 11 and 12: the latest one first, each in its recorded order, under its own heading.
  const day39 = () => page.$$eval(".cc-group", gs => { const g = gs.find(x => /39/.test(x.querySelector(".cc-glabel").textContent));
    return [...g.querySelectorAll(".cc-part")].map(p => [p.querySelector(".cc-sess").textContent.trim(), [...p.querySelectorAll("a[data-ev]")].map(a => a.dataset.ev)]); });
  const parts39 = await day39();
  eq(parts39.map(p => p[0]), ["Sesión 12", "Sesión 11"], "a day told in two sessions: the latest first");
  parts39.forEach(([no, evs]) => eq(evs, evs.slice().sort(), `${no}: recorded order`));
  // Day 40 took six: only the latest is open, and it is where the story goes on.
  const day40 = () => page.$$eval(".cc-group:first-of-type .cc-sesshead", hs => hs.map(b => [b.querySelector(".cc-sess").textContent.trim(), b.getAttribute("aria-expanded")]));
  eq(await day40(), [["Sesión 17", "true"], ["Sesión 16", "false"], ["Sesión 15", "false"], ["Sesión 14", "false"], ["Sesión 13", "false"], ["Sesión 12", "false"]], "a long day: its latest session open, the rest one tap away");
  await page.click(".cc-sesshead:has-text('Sesión 16')");
  eq((await day40())[1], ["Sesión 16", "true"], "it opens");
  eq((await page.$$eval("a[data-ev]", as => as.map(a => a.dataset.ev))).filter(id => id.startsWith("s16_")).length, 17, "with all its events");
  const sortBtn = ".cc-lt .cc-seg:last-child button";
  eq((await page.textContent(sortBtn)).trim(), "Recientes primero", "label");
  await page.click(sortBtn);
  const d1 = await days();
  eq(d1, d0.slice().reverse(), "oldest first after one tap");
  eq(await page.evaluate(() => JSON.parse(localStorage.getItem("chronicle-prefs")).chronicleOrder), "asc", "explicit choice saved");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  eq(await days(), d1, "language switch keeps the order");
  eq((await page.textContent(sortBtn)).trim(), "Oldest first", "English label");
  // Sessions: its own default, its own preference.
  await page.evaluate(() => { location.hash = "#/sessions"; });
  await page.waitForSelector(".cc-list [data-se]");
  const nos = () => page.$$eval(".cc-shelf .cc-vol-n", els => els.map(e => +e.textContent));
  const s0 = await nos();
  eq(s0, s0.slice().sort((a, b) => a - b), "Sessions oldest first by default (numeric: 10 after 8)");
  await page.click(".cc-seg.cc-lt button:last-child");                            // beside the Sessions search
  eq([await nos(), await coverNo(page)], [s0.slice().reverse(), [17]], "latest first; the last one recorded is on top either way");
  await page.reload();
  await page.waitForSelector(".cc-list [data-se]");
  eq(await nos(), s0.slice().reverse(), "Sessions choice kept after reload");
  await page.evaluate(() => { location.hash = "#/chronicle"; });
  await page.waitForSelector(".cc-glabel");
  eq(await days(), d1, "the Chronicle choice is independent and kept too");
  await ctx.close();
});

await check("order · filters work with both orders (same entries, reversed days)", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  await page.fill("input[type=search]", "pelor");
  await page.waitForTimeout(150);
  const evs = () => page.$$eval("a[data-ev]", as => as.map(a => a.dataset.ev));
  const desc = await evs(), count = await page.textContent(".cc-results-t");
  await page.click(".cc-lt .cc-seg:last-child button");
  const asc = await evs();
  eq(asc.slice().sort(), desc.slice().sort(), "same entries");
  eq(await page.textContent(".cc-results-t"), count, "same count");
  assert(asc[0] !== desc[0], "different first entry");
  await ctx.close();
});

// ── Event cards: icon + label, three levels, compact ────────────────────────
await check("cards · every event card has its type icon (family colour) and label; title outranks metadata; a card is named by its title and kind", async () => {
  const { ctx, page } = await open({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }, "#/chronicle");
  await page.click(".cc-modes button:has-text('Detallada')");
  for (let b; (b = await page.$(".cc-sesshead[aria-expanded=false]"));) await b.click();
  // A screen reader hears the title and the kind, not the whole card; the text and the facts under it are its description.
  eq(await page.$$eval("a.cc-card", as => as.filter(a => {
    const said = a.getAttribute("aria-labelledby").split(" ").map(id => document.getElementById(id)), by = a.getAttribute("aria-describedby").split(" ").map(id => document.getElementById(id)), turn = a.querySelector(".cc-turns"), [d, foot, ...more] = turn ? by.slice(1) : by;      // of a turning point, first whose
    return !(said.length === 2 && said[0] === a.querySelector(".cc-card-t") && said[1] === a.querySelector(".cc-kind") && d === a.querySelector(".cc-card-s") && foot && foot === a.querySelector(".cc-card-f") && !more.length && (!turn || by[0] === turn));
  }).length), 0, "every card's name and description");
  const cards = await page.$$eval("a.cc-card", as => as.map(a => {
    const svg = a.querySelector(".cc-kind svg"), t = a.querySelector(".cc-card-t"), meta = a.querySelector(".cc-kind-l");
    const fam = [...a.classList].find(c => c.startsWith("ev-"));
    return { fam, svg: !!svg && svg.getAttribute("aria-hidden") === "true", label: meta && meta.textContent.trim(), iconColor: svg && getComputedStyle(svg).color,
      titlePx: parseFloat(getComputedStyle(t).fontSize), metaPx: parseFloat(getComputedStyle(meta).fontSize), h: a.getBoundingClientRect().height, turn: (a.querySelector(".cc-turns") || { offsetHeight: 0 }).offsetHeight };
  }));
  eq(cards.length, 97, "all cards");   // every folded session opened first
  for (const c of cards) {
    assert(c.fam && c.svg && c.label, `card ${JSON.stringify(c)}`);
    assert(c.titlePx >= 18 && c.metaPx >= 13 && c.titlePx > c.metaPx + 4, `hierarchy ${c.titlePx}/${c.metaPx}`);
    assert(c.h - c.turn <= 180, `compact card (${c.h}px)`);
  }
  const byFam = {};
  cards.forEach(c => { (byFam[c.fam] = byFam[c.fam] || new Set()).add(c.iconColor); });
  Object.entries(byFam).forEach(([f, cs]) => eq(cs.size, 1, `one colour for ${f}`));
  eq(new Set(Object.values(byFam).map(s => [...s][0])).size, Object.keys(byFam).length, "families have distinct colours");
  await page.screenshot({ path: path.join(OUT, "cards-360.png") });
  await ctx.close();
});

// ── How much the lists say: the compact line (the default) and the three ways to see the Chronicle ──
await check("density · the Chronicle opens compact: a line per event with its kind, its title and its people, named by title and kind", async () => {
  for (const width of [320, 390, 1280]) {
    const { ctx, page } = await open(width < 720 ? { viewport: { width, height: 780 }, hasTouch: true, isMobile: true } : DESKTOP, "#/chronicle");
    for (let b; (b = await page.$(".cc-sesshead[aria-expanded=false]"));) await b.click();
    const rows = await page.$$eval(".cc-evlist a.cc-line", as => as.map(a => {
      const by = n => (a.getAttribute(n) || "").split(" ").map(id => document.getElementById(id)), svg = a.querySelector(".cc-evico svg"), t = a.querySelector(".cc-line-t"), kind = t.querySelector(".cc-sr"), box = a.getBoundingClientRect(), R = e => e.getBoundingClientRect();
      const end = a.querySelector(".cc-line-e");
      return { ev: a.dataset.ev, h: box.height, fam: [...a.querySelector(".cc-evico").classList].find(c => c.startsWith("ev-")), svg: svg.getAttribute("aria-hidden"), named: by("aria-labelledby").map(e => e && e.textContent).join("").trim(), kind: kind.textContent.trim(),
        people: end ? [...end.querySelectorAll(".cc-sr")].map(e => e.textContent).join("") : "", said: by("aria-describedby").includes(end), lines: Math.round(R(t.firstElementChild).height / parseFloat(getComputedStyle(t).lineHeight)), turn: (g => g ? [by("aria-describedby").includes(g), Math.round(R(g).height / parseFloat(getComputedStyle(g.firstElementChild).lineHeight))] : null)(t.querySelector(".cc-turns")), inside: [...a.querySelectorAll("*")].every(e => !e.getClientRects().length || e.classList.contains("cc-sr") || (R(e).left >= box.left - 1 && R(e).right <= box.right + 1)) };
    }));
    eq(rows.length, 97, `${width}: every event`);
    for (const r of rows) {
      assert(r.fam && r.svg === "true" && r.kind && r.named.includes(r.kind) && r.named.length > r.kind.length, `${width}: ${JSON.stringify(r)}`);
      assert(!r.people || r.said, `${width}: its people are in its description ${JSON.stringify(r)}`);
      assert(r.h >= 44 && r.h <= 46 + 22 * (r.lines - 1) + (r.turn ? 20 * r.turn[1] : 0) + 6 && r.lines <= (width < 360 ? 3 : 2) && r.inside, `${width}: one line, two at most ${JSON.stringify(r)}`);
      assert(!r.turn || (r.turn[0] && r.turn[1] <= (width < 360 ? 3 : 2)), `${width}: whose turn it is, said, under or beside it ${JSON.stringify(r)}`);
    }
    assert(rows.filter(r => r.people).length > 80, "the party's members, in words"); assert(rows.some(r => r.turn), "some are turning points");
    eq(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${width}: no sideways scroll`);
    // The title, the views and the recap of the band never lie on each other.
    const over = await page.evaluate(() => { const hit = [];
      const text = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
      const els = [...document.querySelector(".cc-sechead").children].filter(e => e.getClientRects().length).map(e => [e.className || e.tagName, text(e)]);
      els.forEach(([n, x], i) => els.slice(i + 1).forEach(([m, y]) => { if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) hit.push(`${n} × ${m}`); })); return hit; });
    eq(over, [], `${width}: the band`);
    await page.screenshot({ path: path.join(OUT, `density-compact-${width}.png`) });
    await ctx.close();
  }
});

await check("density · Compacta · Detallada · Calendario: one switch, one choice kept; a density chosen from the calendar goes back to the timeline", async () => {
  const { ctx, page } = await open(PHONE, "#/chronicle");
  const sw = () => page.$$eval(".cc-modes button", bs => bs.map(b => [b.textContent.trim(), b.getAttribute("aria-pressed"), !!b.querySelector("svg"), !!b.title]));
  const prefs = () => page.evaluate(() => JSON.parse(localStorage.getItem("chronicle-prefs") || "{}"));
  eq(await sw(), [["Compacta", "true", true, true], ["Detallada", "false", true, true], ["Calendario", "false", true, true]], "compact unless the reader says otherwise");
  eq((await prefs()).view, undefined, "a default is not a choice");
  const small = await page.$$eval(".cc-modes button", bs => bs.map(b => b.getBoundingClientRect()).filter(r => r.width < 44 || r.height < 44).length); eq(small, 0, "44 px to press");
  const evs = () => page.$$eval(".cc-evlist [data-ev]", as => as.map(a => a.dataset.ev)), compact = await evs();
  await page.click(".cc-modes button:nth-child(2)"); await page.waitForSelector(".cc-evlist .cc-card");
  eq([await page.locator(".cc-evlist .cc-line").count(), await evs(), (await prefs()).view], [0, compact, "detailed"], "the same events, as cards");
  await page.click(".cc-modes button:nth-child(3)"); await page.waitForSelector(".cc-cal");
  eq([page.url().split("#")[1], (await sw()).map(b => b[1])], ["/chronicle/calendar", ["false", "false", "true"]], "the calendar has no density pressed");
  await page.click(".cc-modes button:nth-child(1)"); await page.waitForSelector(".cc-evlist .cc-line");
  eq([page.url().split("#")[1], (await sw()).map(b => b[1]), (await prefs()).view], ["/chronicle", ["true", "false", "false"], "compact"], "back on the timeline, compact");
  await page.click(".cc-modes button:nth-child(2)"); await page.waitForSelector(".cc-evlist .cc-card");
  await page.reload(); await page.waitForSelector(".cc-evlist .cc-card");
  eq((await sw()).map(b => b[1]), ["false", "true", "false"], "kept after a reload");
  await page.evaluate(() => localStorage.setItem("chronicle-prefs", JSON.stringify({ view: "cards", groupBy: "session" }))); await page.reload(); await page.waitForSelector(".cc-evlist .cc-line");
  eq((await sw()).map(b => b[1]), ["true", "false", "false"], "a value nobody could choose is compact");
  // Another tab chose something else: pressing here the option already lit is a choice too, and it is the one that stays.
  const other = await ctx.newPage(); await other.goto(BASE + "#/sessions"); await other.waitForSelector(".cc-density");
  await other.click(".cc-main .cc-density button:last-child"); eq((await prefs()).view, "detailed", "chosen in the other tab");
  await page.click(".cc-modes button:nth-child(1)"); eq((await prefs()).view, "compact", "chosen here, though it was lit");
  const order = ".cc-main .cc-order", says = async p => p.getAttribute(order, "aria-label"), was = await says(other);
  await other.click(order); assert(await says(other) !== was, "it says the order on screen"); await page.goto(BASE + "#/sessions"); await page.waitForSelector(order);
  await page.evaluate(() => localStorage.setItem("chronicle-prefs", JSON.stringify({ sessionsOrder: "asc" }))); await page.reload(); await page.waitForSelector(order); await page.click(order);
  eq((await prefs()).sessionsOrder, "desc", "the order of the sessions, the same");
  await page.evaluate(() => localStorage.setItem("chronicle-lang", "en")); await switchLang(other, "ES");
  eq(await page.evaluate(() => localStorage.getItem("chronicle-lang")), "es-AR", "and the language");
  await ctx.close();
});

await check("density · a compact line says why it was found, with the words marked; the open one is marked beside its entry", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  eq(await page.locator(".cc-line-w").count(), 0, "nothing to explain without a search");
  await page.fill(".cc-toolbar input[type=search]", "pelor"); await page.waitForFunction(() => document.querySelector(".cc-line-w mark"));
  const rows = await page.$$eval(".cc-evlist .cc-line", as => as.map(a => ({ title: !!a.querySelector(".cc-line-t mark"), why: (a.querySelector(".cc-line-w") || {}).textContent || "", marks: a.querySelectorAll(".cc-line-w mark").length, said: (a.getAttribute("aria-describedby") || "").split(" ").includes((a.querySelector(".cc-line-w") || {}).id) })));
  assert(rows.length > 5 && rows.every(r => r.title || (r.why && r.marks && r.said)), JSON.stringify(rows));
  const first = page.locator(".cc-evlist .cc-line").first(), id = await first.getAttribute("data-ev"); await first.click();
  await page.waitForSelector(".cc-detail h1");
  eq(await page.$$eval(".cc-evlist .cc-line.is-sel", as => as.map(a => [a.dataset.ev, a.getAttribute("aria-current")])), [[id, "true"]], "the open one");
  await ctx.close();
});

await check("density · Sessions and Quests open compact: a tile each, nothing cut, every fact in words too; the latest session and the dated quest first; Detallada gives the rest", async () => {
  for (const [lang, L] of [["es-AR", { played: /Jugada el \d/, day: /En el mundo: /, evs: /\d+ acontecimientos?/, last: "Última sesión", gaps: ["3–7 sin crónica", "9 sin crónica"], due: "Con plazo", when: /Plazo: ≈ Día 41 · Vence/, seen: /(Última novedad: sesión|Última vez en la sesión) \d+/, whose: /^(Del grupo|Personal · |Nombra a |\p{L}+)/u, gave: /Encargada por / }],
    ["en", { played: /Played \d/, day: /In-world: /, evs: /\d+ events?/, last: "Latest session", gaps: ["3–7 not chronicled", "9 not chronicled"], due: "With a deadline", when: /Deadline: ≈ Day 41/, seen: /ession \d+/, whose: /^\p{L}+/u, gave: /Given by / }]]) for (const width of [320, 390, 1280]) {
    const { ctx, page } = await open(width < 720 ? { viewport: { width, height: 844 }, hasTouch: true, isMobile: true } : DESKTOP, "#/sessions"), at = `${lang}, ${width}`;
    await page.evaluate(l => localStorage.setItem("chronicle-lang", l), lang); await page.reload(); await page.waitForSelector(".cc-shelf [data-se]");
    const lines = sel => page.$$eval(sel, as => as.map(a => { const R = e => e.getBoundingClientRect(), box = R(a), words = n => (a.getAttribute(n) || "").split(" ").map(id => { const e = document.getElementById(id); return e ? e.textContent : `no #${id}`; }).join(" ").replace(/\u00a0/g, " ").trim(), foot = document.querySelector(".cc-bottom"), low = foot && foot.offsetHeight ? R(foot).top : innerHeight;
      return { href: a.getAttribute("href"), named: words("aria-labelledby"), said: words("aria-describedby"), h: box.height, seen: box.top >= 0 && box.bottom <= low, out: [...a.querySelectorAll("*")].filter(e => e.getClientRects().length && !e.closest(".cc-sr") && (R(e).left < box.left - 1 || R(e).right > box.right + 1)).map(e => e.className),
        cut: [...a.querySelectorAll("*")].filter(e => { const s = getComputedStyle(e); return !e.closest(".cc-sr") && (s.webkitLineClamp !== "none" || s.textOverflow === "ellipsis"); }).map(e => e.className) }; }));
    const sound = (rows, what) => rows.forEach(r => assert(r.h >= 44 && !r.cut.length && !r.out.length && r.named && !/no #/.test(r.named + r.said), `${at}, ${what}: ${JSON.stringify(r)}`));
    const ss = await lines(".cc-shelf [data-se]"); sound(ss, "sessions");
    eq([ss.length, await coverNo(page)], [10, [17]], `${at}: every session, the latest once, over the others`);
    ss.forEach(r => assert(L.played.test(r.said) && L.day.test(r.said) && L.evs.test(r.said), `${at}: its facts, whole ${JSON.stringify(r)}`));
    if (width === 390) assert((await lines(".cc-main [data-se]")).filter(r => r.seen).length >= 5, `${at}: the cover and four sessions at least in the first screen`);
    eq(await page.$eval(".cc-cover", c => [c.querySelector(".cc-kick").textContent, [...c.querySelectorAll(".cc-fact")].map(f => (f.querySelector(".cc-sr") || f).textContent).length, [...c.querySelectorAll(".cc-btnrow a")].map(x => x.getAttribute("href"))]), [L.last, 3, ["#/sessions/recap/17", "#/sessions/session/17"]], `${at}: the cover: what it is, when, how much, its recap and itself`);
    eq(await page.$$eval(".cc-gap>[aria-hidden]", gs => gs.map(g => g.textContent)), L.gaps, `${at}: what has no chronicle`);
    eq(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${at}: no sideways scroll`);
    await page.click(".cc-main .cc-density button:last-child"); await page.waitForSelector(".cc-shelf .cc-ctext");
    const cards = await page.$$eval(".cc-shelf .cc-vol", as => as.map(a => [a.getAttribute("href"), !!a.querySelector(".cc-ctext").textContent, a.querySelectorAll(".cc-seals .cc-seal").length > 0]));
    eq(cards, ss.map(r => [r.href, true, true]), `${at}: the same sessions, how each ended and who was there`);
    // The choice is one for every section.
    await page.evaluate(() => { location.hash = "#/quests"; }); await page.waitForSelector(QUEST);
    assert(await page.$$eval(QUEST, (cs, re) => cs.some(c => new RegExp(re).test(c.textContent)), L.gave.source), `${at}: detailed: who gave it`);
    await page.click(".cc-main .cc-density button:first-child"); await page.waitForSelector(".cc-main .cc-density button:first-child[aria-pressed=true]");
    const qs = await lines(QUEST); sound(qs, "quests");
    eq([qs.length, await page.$$eval(".cc-qtabs .cc-leaf-n", cs => cs.map(c => +c.textContent))], [14, [14, 7, 7, 7, 21]], `${at}: every active quest, the tabs' counts`);
    eq(await page.$eval(".cc-qcol .cc-ph-t", x => x.textContent), L.due, `${at}: the dated ones first`);
    assert(/ashardalon$/.test(qs[0].href) && L.when.test(qs[0].said), `${at}: its deadline in full ${JSON.stringify(qs[0])}`);
    eq(await page.locator(".cc-qcols .tone-urgent, .cc-qcols .is-ember a").count(), 2, `${at}: urgent, only what has a recorded deadline`);
    qs.forEach(r => assert(L.seen.test(r.said) && L.whose.test(r.named), `${at}: its last session, whose it is ${JSON.stringify(r)}`));
    if (width === 390) assert(qs.filter(r => r.seen).length >= 5, `${at}: five quests at least in the first screen`);
    eq(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${at}: no sideways scroll, quests`);
    await page.screenshot({ path: path.join(OUT, `quests-compact-${lang}-${width}.png`) });
    await ctx.close();
  }
});
await check("session · its page: the facts whole, where it began and ended, the events by place, each thread opened on its own; 44 px for a finger, whatever is open", async () => {
  const { ctx, page } = await open(PHONE, "#/sessions/session/17");
  await page.waitForSelector(".cc-doc .cc-evparts");
  const facts = (await page.$$eval(".cc-doc .cc-byline .cc-fact", fs => fs.map(f => (f.querySelector(".cc-sr") || f).textContent))).map(s => s.replace(/\u00a0/g, " "));
  eq([facts.length, /^Jugada el /.test(facts[0]), /^En el mundo: Día 40 · 11 Misuthar 867$/.test(facts[1]), /^Último descanso largo: /.test(facts[2])], [3, true, true, true], `its facts: ${facts}`);
  // Two views of its events: a line each under their place, or with what happened. The same ones.
  const hrefs = sel => page.$$eval(sel, as => as.map(a => a.getAttribute("href"))), lines = await hrefs(".cc-evparts .cc-line");
  eq(lines.length, 17, "every event");
  eq(await page.$$eval(".cc-evparts section", ss => ss.map(s => [!!s.querySelector("h3 .cc-fact"), s.querySelectorAll(".cc-line").length > 0])).then(r => r.every(([a, b]) => a && b)), true, "each group says where");
  await page.click(".cc-h2row .cc-density button:last-child"); await page.waitForSelector(".cc-doc .cc-evrow-s");
  eq([await hrefs(".cc-doc .cc-evrow"), await page.locator(".cc-evparts").count()], [lines, 0], "detailed: the same, with what happened");
  await page.click(".cc-h2row .cc-density button:first-child"); await page.waitForSelector(".cc-evparts");
  eq(await page.$$eval(".is-end", ds => ds.map(d => d.open)), [false, false], "how it began and ended, folded");
  await page.locator(".is-end summary").last().click(); assert((await page.textContent(".is-end[open] p")).length > 100, "the whole scene");
  // The threads, in their tab: folded as it opens; one at a time.
  await page.click(".cc-doctabs [data-tab=threads]"); await page.waitForSelector("#cc-entry-p-threads .is-thread");
  const open1 = () => page.$$eval(".cc-doc .is-thread", ds => ds.map(d => d.open));
  eq(await open1(), Array(7).fill(false), "every thread folded");
  await page.locator(".is-thread summary").first().click();
  eq([await open1(), await page.isVisible(".is-thread .cc-plot-q")], [[true, ...Array(6).fill(false)], true], "one opens, the others stay");
  assert(/^Misión: /.test(await page.textContent(".is-thread[open] a.cc-act")), "its quest, by its name");
  for (const hash of ["#/sessions/session/17", ...["threads", "quests", "effects", "cast"].map(x => `#/sessions/session/17/${x}`), "#/sessions/recap/17", "#/quests/quest/ashardalon", "#/quests/quest/ashardalon/story", "#/chronicle/event/s17_13"]) {
    await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(300);
    for (let n = 1; n;) n = await page.evaluate(() => { const ds = [...document.querySelectorAll(".cc-doc details:not([open])")]; ds.forEach(d => { d.open = true; }); return ds.length; });
    await page.waitForTimeout(150);
    // A name inside a note's sentence answers from its whole row (.cc-plot-npcs li).
    const small = await page.$$eval(".cc-doc a[href],.cc-doc button,.cc-doc summary", els => els.filter(e => e.checkVisibility()).map(e => [e, (e.closest(".cc-plot-npcs li") || e).getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5).map(([e, r]) => `${e.className} ${Math.round(r.width)}×${Math.round(r.height)} ${e.textContent.trim().slice(0, 24)}`));
    eq(small, [], `${hash}: under 44 px`);
    eq(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.querySelector(".cc-detail").scrollWidth - document.querySelector(".cc-detail").clientWidth]), [0, 0], `${hash}: no sideways scroll`);
  }
  await ctx.close();
});
await check("quest · its page: what is owed first; a long summary shows its first sentences and folds the rest, word for word", async () => {
  const { ctx, page } = await open(DESKTOP, "#/quests/quest/ashardalon");
  await page.waitForSelector(".cc-doc .cc-byline .cc-fact");
  eq(await page.$$eval(".cc-doc .cc-byline .cc-fact", fs => fs.slice(0, 2).map(f => (f.querySelector(".cc-sr") || f).textContent.replace(/\u00a0/g, " ").slice(0, 16))), ["Plazo: ≈ Día 41 ", "4 compromisos"], "its deadline and its commitments, first");
  let folded = 0;
  for (const lang of ["ES", "EN"]) {
    await switchLang(page, lang);
    const texts = await page.evaluate(async l => { const q = await (await fetch("data/quests.json")).json(); if (l === "EN") return q.map(x => [x.id, x.summary]); const tr = (await (await fetch("data/i18n/es-AR.json")).json()).quests; return q.map(x => [x.id, (tr[x.id] || {}).summary || x.summary]); }, lang);
    for (const [id, whole] of texts) {
      await page.evaluate(h => { location.hash = h; }, `#/quests/quest/${id}`); await page.waitForTimeout(60);
      const one = s => s.replace(/\s+/g, " ").trim(), paras = await page.$$eval(".cc-doc p.cc-lead", ps => ps.map(p => p.textContent)), start = await page.$$eval(".cc-doc .cc-more-t.cc-lead", ts => ts.map(x => [x.textContent, x.closest("details").open])); folded += start.length;
      eq(paras.map(one), [one(whole)], `${lang} ${id}: the whole summary, once`);
      assert(!start.length || (!start[0][1] && start[0][0].endsWith("…") && one(whole).startsWith(one(start[0][0]).slice(0, -1)) && /^[.;:]/.test(one(whole).slice(one(start[0][0]).length - 1))), `${lang} ${id}: begins with whole clauses, the rest a tap away: ${start}`);
    }
  }
  assert(folded > 4, `some summaries are long (${folded})`);
  await ctx.close();
});

// ── Quest cards and people chips, as in the design ──────────────────────────
await check("cards · a quest's tile says whose it is, with their figures and in words, unless its panel does; the people of an entry are figures over their names, their role or kind said, the part they played written", async () => {
  // Every quest of the tab, in both densities: under its panel, whose it is, inside the list; nothing over anything else.
  const quests = page => page.$$eval(".cc-main .cc-qt", as => as.map(a => {
    const R = e => e.getBoundingClientRect(), box = R(a), col = a.closest(".cc-qcol"), figs = a.querySelector(":scope>.cc-figs,:scope>.cc-fig"), own = a.querySelector("[id$='-o']").textContent, parts = [...a.querySelectorAll(".cc-ctitle,.cc-ctext,.cc-fact,.cc-due,.cc-qt-lead"), ...(figs ? [figs] : [])].filter(e => e.getClientRects().length).map(e => [e.className, R(e)]);
    return { title: a.querySelector(".cc-ctitle").textContent, panel: col && col.querySelector(".cc-ph-t") ? col.querySelector(".cc-ph-t").textContent : "", own, figs: figs ? 1 : 0, repeats: !!a.querySelector(".cc-badge"), named: a.getAttribute("aria-labelledby").split(" ").some(id => id.endsWith("-o")),
      inside: parts.every(([, x]) => x.left >= box.left - 0.5 && x.right <= box.right + 0.5),
      over: parts.flatMap(([n, x], i) => parts.slice(i + 1).filter(([m, y]) => !/^(cc-due|cc-fact)/.test(n) && x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1).map(([m]) => `${n} × ${m}`)) };
  }));
  for (const width of [320, 390, 1280]) {
    const { ctx, page } = await open(width < 720 ? { viewport: { width, height: 844 }, hasTouch: true, isMobile: true } : DESKTOP, "#/quests");
    for (const density of ["compact", "detailed"]) {
      if (density === "detailed") await detailed(page);
      const tiles = await quests(page), at = `${width} px, ${density}`, of = p => tiles.filter(c => c.panel === p);
      eq([tiles.length, tiles.filter(c => c.repeats || !c.inside || c.over.length || !c.own || !c.named)], [14, []], `${at}: every active quest, whose it is in its name, its status left to the tab`);
      eq(of("Con plazo").map(c => [c.title, c.figs > 0]), [["El patrón en el tesoro", true]], `${at}: the one with a recorded deadline, first, with its owner`);
      eq([of("Del grupo").length, of("Del grupo").filter(c => c.own !== "Del grupo" || c.figs)], [7, []], `${at}: the party's, said by their panel`);
      eq([of("De sus miembros").length, of("De sus miembros").filter(c => !c.figs || !/^Personal · \p{L}+$|^\p{L}+(, \p{L}+)+$/u.test(c.own))], [6, []], `${at}: its members', each with their figure`);
    }
    if (width === 320) await page.screenshot({ path: path.join(OUT, "quests-320.png") });
    await ctx.close();
  }
  const people = (page, sel) => page.$$eval(`${sel} .cc-folk-p`, ps => ps.map(p => { const n = p.querySelector(".cc-folk-n"), row = p.parentElement.getBoundingClientRect(), r = p.getBoundingClientRect(); return { name: n.textContent, said: (p.querySelector(".cc-folk-s,.cc-sr") || {}).textContent.trim(), shown: !!p.querySelector(".cc-folk-s"), fig: !!p.querySelector(".cc-fig"), inside: r.left >= row.left - 0.5 && r.right <= row.right + 0.5 && p.scrollWidth <= p.clientWidth + 1, under: n.getBoundingClientRect().top >= p.querySelector(".cc-fig").getBoundingClientRect().bottom - 1 }; }));
  for (const width of [320, 1280]) {
    const { ctx, page } = await open(width < 720 ? { viewport: { width, height: 844 }, hasTouch: true, isMobile: true } : DESKTOP, "#/quests/quest/corrupted-dragon"), PEOPLE = "[data-tour=event-people]";
    await page.waitForSelector(".cc-detail .cc-folk-p");
    const giver = (await people(page, ".cc-detail")).find(c => c.name.startsWith("Bahamut"));
    eq([giver.said, giver.shown], ["encargó la misión", true], `${width}: the giver, and what they did`);
    await page.evaluate(() => { location.hash = "#/chronicle/event/s12_04"; }); await page.waitForSelector(`${PEOPLE} .cc-folk-p`);
    const es = await people(page, PEOPLE);
    eq(es.map(c => [c.name, c.said]), [["Sorfon", "Paladín · Juramento de Venganza"], ["Pelor", "Deidad"], ["Torog, el Rey Reptante", "Deidad"], ["Haftifaflmorhen", "Criatura"]], `${width}: a role or a kind, said`);
    eq(es.filter(c => !c.fig || !c.under || !c.inside), [], `${width}: each a figure over its name, inside its row`);
    if (width > 720) await page.locator(PEOPLE).screenshot({ path: path.join(OUT, "chips-1280.png") });
    await switchLang(page, "EN"); await page.waitForTimeout(200);
    eq((await people(page, PEOPLE)).map(c => c.said), ["Paladin · Oath of Vengeance", "Deity", "Deity", "Creature"], `${width}: in English too`);
    await ctx.close();
  }
});

// ── Onboarding: the first-visit welcome, interactive tours (Driver.js), help centre ─────
// The tours run on the real page: these checks click the real controls the popovers point at.
const TOUR = page => page.evaluate(() => {
  const p = document.querySelector(".driver-popover.cc-tour");
  if (!p || getComputedStyle(p).display === "none" || document.body.classList.contains("cc-tour-busy")) return null;
  const r = p.getBoundingClientRect(), a = document.querySelector(".driver-active-element"), ar = a && a.getBoundingClientRect();
  const q = s => { const e = p.querySelector(s); return e && getComputedStyle(e).display !== "none" ? e.textContent.trim() : ""; };
  return { title: q(".driver-popover-title"), text: q(".driver-popover-description"), progress: q(".driver-popover-progress-text"), next: q(".driver-popover-next-btn"),
    prev: q(".driver-popover-prev-btn"), skip: q(".cc-tour-skip"), more: q(".cc-tour-alt"), hash: location.hash,
    box: [r.left, r.top, r.right, r.bottom].map(Math.round),
    active: a && a.id !== "driver-dummy-element" ? { cls: a.className, tour: a.getAttribute("data-tour") || "", box: [ar.left, ar.top, ar.right, ar.bottom].map(Math.round), inert: a.classList.contains("driver-no-interaction") } : null };
});
// Waits for the next popover (optionally a given title, or any title but `not`), placed, settled and usable.
async function tourAt(page, title, { not, timeout = 12000 } = {}) {
  await page.waitForFunction(([t, n]) => {
    const p = document.querySelector(".driver-popover.cc-tour");
    if (!p || getComputedStyle(p).display === "none" || document.body.classList.contains("cc-tour-busy")) return false;
    const h = p.querySelector(".driver-popover-title"), s = h ? h.textContent.trim() : "";
    return (!t || s === t) && (!n || s !== n);
  }, [title || "", not || ""], { timeout });
  await page.waitForTimeout(320);                                   // Driver.js finishes moving the spotlight (260 ms)
  return TOUR(page);
}
const tourNext = page => page.click(".driver-popover.cc-tour .driver-popover-next-btn");
async function tourStepNext(page) { const s = await TOUR(page); await tourNext(page); return tourAt(page, null, { not: s.title }); }
async function tourNextTo(page, title) { let s = await TOUR(page); for (let i = 0; i < 12 && s.title !== title; i++) s = await tourStepNext(page); eq(s.title, title, "reached"); return s; }
const tourGone = page => page.waitForFunction(() => !document.querySelector(".driver-popover") && !document.body.classList.contains("driver-active"), null, { timeout: 5000 });
const onboarding = page => page.evaluate(() => ({ version: localStorage.getItem("chronicle-tour-version"), completed: JSON.parse(localStorage.getItem("chronicle-tour-completed") || "[]"), invite: localStorage.getItem("chronicle-tour-invite") }));
// The popover is on screen, does not cover the control it explains, and that control can still be
// tapped (the point at its centre belongs to it); the page never scrolls sideways. Measured once the
// highlight has finished moving (Driver.js animates the cut-out; map popups settle once more).
const FIT = ([w, h]) => {
  const p = document.querySelector(".driver-popover.cc-tour");
  if (!p || getComputedStyle(p).display === "none" || document.body.classList.contains("cc-tour-busy")) return { ok: false, why: "no popover" };
  const r = p.getBoundingClientRect(), title = p.querySelector(".driver-popover-title").textContent.trim();
  if (r.left < 0 || r.top < 0 || r.right > w || r.bottom > h) return { ok: false, why: `“${title}”: popover ${[r.left, r.top, r.right, r.bottom].map(Math.round)} outside ${w}×${h}` };
  if (document.documentElement.scrollWidth > w) return { ok: false, why: `horizontal scroll (${document.documentElement.scrollWidth}px)` };
  const a = document.querySelector(".driver-active-element");
  if (!a || a.id === "driver-dummy-element") return { ok: true };
  const q = a.getBoundingClientRect();
  const ix = Math.max(0, Math.min(r.right, q.right) - Math.max(r.left, q.left)), iy = Math.max(0, Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top));
  const cover = ix * iy / Math.max(1, q.width * q.height);
  if (cover >= 0.1) return { ok: false, why: `“${title}”: the popover covers ${Math.round(100 * cover)}% of its control` };
  if (q.bottom < 0 || q.top > h || q.right < 0 || q.left > w) return { ok: false, why: `“${title}”: its control is off screen` };
  if (!a.classList.contains("driver-no-interaction")) {
    const x = Math.round((Math.max(q.left, 0) + Math.min(q.right, w)) / 2), y = Math.round((Math.max(q.top, 0) + Math.min(q.bottom, h)) / 2), e = document.elementFromPoint(x, y);
    if (!(e && a.contains(e))) return { ok: false, why: `“${title}”: its control cannot be tapped at ${x},${y}` };
  }
  return { ok: true };
};
async function fits(page, w, h, label) {
  try { await page.waitForFunction(FIT, [w, h], { timeout: 2500 }); }
  catch (e) { const r = await page.evaluate(FIT, [w, h]); throw new Error(`${label}: ${r.why}`); }
  return TOUR(page);
}
// The first-visit welcome once its entrance has finished: where it is, what it says, whether it holds the focus.
const WELCOME = page => page.evaluate(async () => {
  const el = document.querySelector(".cc-welcome"); if (!el) return null;
  await Promise.all(el.getAnimations().map(a => a.finished.catch(() => {})));
  const r = el.getBoundingClientRect(), nav = document.querySelector(".cc-bottom");
  return { box: [r.left, r.top, r.right, r.bottom].map(Math.round), role: el.getAttribute("role"), modal: el.getAttribute("aria-modal"),
    name: document.getElementById(el.getAttribute("aria-labelledby")).textContent.trim(), text: [...el.querySelectorAll("p, h2, span")].map(x => x.textContent).join(" ").replace(/\s+/g, " "),
    focused: el === document.activeElement || el.contains(document.activeElement), navTop: nav && getComputedStyle(nav).display !== "none" ? Math.round(nav.getBoundingClientRect().top) : null,
    buttons: [...el.querySelectorAll("button")].map(b => b.textContent.trim()), backdrop: !!document.querySelector(".cc-overlay, .driver-overlay") };
});
const MAIN_TITLES = ["Las secciones", "La Crónica", "Sesiones", "Misiones", "El mapa", "", "Encontrá cualquier cosa", "¿Necesitás ayuda otra vez?"];

await check("onboarding · first visit: the welcome appears by itself once the chronicle loads — a card, not a modal; the page stays usable", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle", { keepGuide: true });
  await page.waitForSelector(".cc-welcome");
  const w = await WELCOME(page);
  eq([w.role, w.modal, w.name, w.backdrop], ["dialog", "false", "Crónica de Exandria", false], "a labelled, non-modal dialog without a backdrop");
  for (const s of ["Te damos la bienvenida", "Descubrí las aventuras de Bund Der Vier, explorá los lugares que visitaron y seguí las historias, personajes y misiones de la campaña.", "Te mostramos cómo funciona todo con un breve recorrido interactivo.", "8 pasos", "Ayuda (?)"])
    assert(w.text.includes(s), `says “${s}”`);
  eq(w.buttons, ["Comenzar recorrido", "Ahora no"], "two clear answers");
  eq(w.focused, true, "the focus lands in it (nothing else had it)");
  assert(w.box[2] <= 1280 && w.box[3] <= 820 && (w.box[2] - w.box[0]) * (w.box[3] - w.box[1]) < 1280 * 820 * 0.2, `a corner card, not a screen (${w.box})`);
  eq(await page.locator(".driver-popover, [data-dialog]").count(), 0, "no tour, no help opened by itself");
  // The page under it works: a card can be opened (the welcome waits on the home, so it steps aside).
  await page.locator(".cc-evlist [data-ev]").first().click();
  await page.waitForFunction(() => /^#\/chronicle\/event\//.test(location.hash));
  eq(await page.locator(".cc-welcome").count(), 0, "not over an open entry");
  await page.goBack();
  await page.waitForSelector(".cc-welcome");
  eq((await WELCOME(page)).focused, false, "back on the home it waits without taking the focus again");
  await page.screenshot({ path: path.join(OUT, "welcome-desktop.png") });
  await ctx.close();
});

await check("home · first visit on Ahora: the welcome is there, “Ahora no” leaves the focus on the help, and the tour starts from it", async () => {
  let { ctx, page } = await open(DESKTOP, "", { keepGuide: true });
  await page.waitForSelector(".cc-welcome");
  eq(await page.evaluate(() => document.activeElement.classList.contains("cc-welcome")), true, "it takes the focus");
  await page.click(".cc-welcome button:has-text('Ahora no')");
  await page.waitForFunction(() => !document.querySelector(".cc-welcome"));
  eq(await page.evaluate(() => document.activeElement.dataset.tour), "help", "the bar's help");
  await ctx.close();
  ({ ctx, page } = await open(PHONE, "", { keepGuide: true }));
  await page.waitForSelector(".cc-welcome");
  await page.screenshot({ path: path.join(OUT, "welcome-now-375.png") });
  await page.locator(".cc-welcome-go").tap();
  await tourAt(page, "Las secciones");
  await page.locator(".cc-tour-skip").tap();
  await tourGone(page);
  eq(await page.evaluate(() => !!document.querySelector(".cc-now")), true, "leaving it goes back to where it started");
  await ctx.close();
});

await check("tour · the main tour: eight steps by real clicks and “Siguiente”, “Paso N de 8”, consistent controls; remembered", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle", { keepGuide: true });
  await page.waitForSelector(".cc-welcome");
  const len0 = await page.evaluate(() => history.length);
  await page.click(".cc-welcome-go");
  let s = await tourAt(page, "Las secciones");
  eq([s.progress, s.next, s.prev, s.skip], ["Paso 1 de 8", "Siguiente", "", "Omitir tutorial"], "first step");
  assert(/cc-tabs/.test(s.active.cls), "the real section tabs");
  eq(await page.evaluate(() => document.activeElement.classList.contains("driver-popover-next-btn")), true, "focus on “Siguiente”");
  await page.screenshot({ path: path.join(OUT, "tour-desktop-sections.png") });
  s = await tourStepNext(page);
  eq([s.title, s.progress, s.prev], ["La Crónica", "Paso 2 de 8", "Anterior"], "the Chronicle");
  assert(/cc-group|cc-card|cc-line/.test(s.active.cls), "a real day of the story");
  s = await tourStepNext(page);
  eq([s.title, s.hash, s.progress], ["Sesiones", "#/sessions", "Paso 3 de 8"], "Sessions — always explained");
  assert(/^cc-cover/.test(s.active.cls), "a real session: the latest");
  assert(s.text.includes("La última está arriba, con su resumen"), "and where to catch up");
  s = await tourStepNext(page);
  eq([s.title, s.hash], ["Misiones", "#/quests"], "Quests");
  assert(/cc-qtabs/.test(s.active.cls) && !s.active.inert, "the tabs, usable");
  await page.locator(".driver-active-element [role=tab]").nth(2).click();                  // the visitor opens another tab
  await page.waitForTimeout(300);
  eq((await TOUR(page)).title, "Misiones", "using it keeps the step");
  s = await tourStepNext(page);
  eq([s.title, s.hash, s.progress], ["El mapa", "#/map", "Paso 5 de 8"], "the map");
  assert(/cc-marker/.test(s.active.cls), "a real marker");
  eq(await page.evaluate(() => { const a = document.querySelector(".driver-active-element").getBoundingClientRect(), v = document.querySelector(".cc-vp").getBoundingClientRect(); return a.left >= v.left && a.right <= v.right && a.top >= v.top && a.bottom <= v.bottom; }), true, "inside the visible map");
  await page.screenshot({ path: path.join(OUT, "tour-desktop-map.png") });
  await page.click(".driver-active-element");                                            // the visitor taps it
  s = await tourAt(page, null, { not: "El mapa" });
  assert(["Lo que pasó ahí", "Varios acontecimientos ahí"].includes(s.title), `the marker's card: ${s.title}`);
  eq(s.progress, "Paso 6 de 8", "the tap moved the tour on");
  eq(await page.locator(".driver-active-element[data-popup]").count(), 1, "the card is highlighted");
  assert(/¿Cómo funciona\?/.test(s.text), "and the map's own tour is pointed out");
  assert(await page.isVisible(".cc-maphelp"), "…which stays in view");
  s = await tourStepNext(page);
  eq([s.title, s.hash], ["Encontrá cualquier cosa", "#/chronicle"], "the search, back on the home");
  assert(/cc-searchbtn/.test(s.active.cls), "the real magnifier");
  s = await tourStepNext(page);
  eq([s.title, s.progress, s.next, s.skip, s.more], ["¿Necesitás ayuda otra vez?", "Paso 8 de 8", "Finalizar", "", "Ver más tutoriales"], "help, last");
  eq(s.active.tour, "help", "the real “?” button");
  assert(/botón de ayuda \(\?\)/.test(s.text) && /mapa y de la búsqueda/.test(s.text), "how to come back, and the other tutorials");
  await page.screenshot({ path: path.join(OUT, "tour-desktop-help.png") });
  // Anterior works across screens too.
  await page.click(".driver-popover-prev-btn");
  s = await tourAt(page, "Encontrá cualquier cosa");
  s = await tourStepNext(page);
  await tourNext(page);
  await tourGone(page);
  eq(await onboarding(page), { version: "3", completed: ["main"], invite: null }, "completion remembered");
  eq(await page.evaluate(() => [history.length, Object.keys(history.state), location.hash]), [len0 + 1, ["ccStep"], "#/chronicle"], "one ordinary history entry; it ends on the Chronicle");
  eq(await page.getAttribute(".cc-searchbtn", "aria-haspopup"), "dialog", "the app's own aria attributes are back");
  eq(await page.evaluate(() => document.activeElement.className), "cc-iconbtn", "focus on the bar's “?”");
  eq(await page.evaluate(() => document.activeElement.getAttribute("data-tour")), "help", "where the help is");
  eq(await page.locator(".cc-welcome").count(), 0, "the welcome does not come back");
  await page.reload();
  await page.waitForSelector(".cc-evlist [data-ev]");
  await page.waitForTimeout(400);
  eq(await page.locator(".cc-welcome, .driver-popover").count(), 0, "nor after a reload");
  await ctx.close();
});

await check("onboarding · “Ahora no”, Esc in the welcome and leaving the tour early: the welcome does not come back by itself", async () => {
  // "Ahora no": dismissed for good, said aloud, focus to "¿Cómo funciona?".
  let { ctx, page } = await open(DESKTOP, "#/chronicle", { keepGuide: true });
  await page.waitForSelector(".cc-welcome");
  await page.click(".cc-welcome .cc-btn.ghost");
  await page.waitForFunction(() => !document.querySelector(".cc-welcome"));
  eq(await onboarding(page), { version: "3", completed: [], invite: "dismissed" }, "dismissed, not completed");
  eq(await page.evaluate(() => document.activeElement.className), "cc-iconbtn", "the focus shows where the help is");
  eq(await page.evaluate(() => document.activeElement.getAttribute("data-tour")), "help", "the bar's “?”");
  eq((await page.textContent("div.cc-sr[aria-live]")).trim(), "Siempre a mano en Ayuda (?)", "said aloud where the tour stays");
  await page.reload();
  await page.waitForSelector(".cc-evlist [data-ev]");
  await page.waitForTimeout(400);
  eq(await page.locator(".cc-welcome").count(), 0, "not after a reload");
  await ctx.close();
  // Esc while in the welcome = "Ahora no".
  ({ ctx, page } = await open(DESKTOP, "#/chronicle", { keepGuide: true }));
  await page.waitForSelector(".cc-welcome");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector(".cc-welcome"));
  eq((await onboarding(page)).invite, "dismissed", "Esc dismissed it");
  await ctx.close();
  // Leaving the tour early: back where it started (route, list scroll, filters) and the welcome stays away.
  ({ ctx, page } = await open(DESKTOP, "#/chronicle", { keepGuide: true }));
  await page.waitForSelector(".cc-welcome");
  await page.click("button[aria-controls=cc-filters]");
  eq(await page.locator(".cc-welcome").count(), 0, "the welcome steps aside while the filters are open");
  await page.locator(".cc-pcchip", { hasText: "Mortis" }).click();
  await page.click(".cc-factions .cc-btn:not(.ghost)");
  await page.waitForSelector(".cc-welcome");
  await page.evaluate(() => { document.querySelector(".cc-main").scrollTop = 700; });
  await page.waitForTimeout(150);
  const state = () => page.evaluate(() => ({ hash: location.hash, top: Math.round(document.querySelector(".cc-main") ? document.querySelector(".cc-main").scrollTop : -1), filters: sessionStorage.getItem("chronicle-filters"), marker: history.state }));
  const before = await state();
  await page.click(".cc-welcome-go");
  await tourAt(page, "Las secciones"); await tourNext(page);
  await tourAt(page, "La Crónica"); await tourNext(page);
  await tourAt(page, "Sesiones");
  await page.keyboard.press("Escape");
  await tourGone(page);
  await page.waitForTimeout(200);
  const after = await state();
  eq({ ...after, top: Math.abs(after.top - before.top) <= 2 }, { ...before, top: true }, "Esc: route, scroll, filters and history entry as before");
  eq(await onboarding(page), { version: "3", completed: [], invite: "dismissed" }, "not completed, and the welcome stays away");
  eq(await page.locator(".cc-welcome").count(), 0, "no welcome right after");
  await ctx.close();
});

await check("onboarding · the help centre restarts the main tour from step 1; Back, “Omitir tutorial” and the map tutorial restore their start", async () => {
  const { ctx, page } = await open(DESKTOP, "#/sessions");
  await page.waitForSelector(".cc-list [data-se]");
  // Back (browser / Android gesture) during the main tour started from the help centre.
  await page.click(".cc-actions button[aria-haspopup=dialog]");
  await page.waitForSelector("[data-dialog=help]");
  await page.locator(".cc-tourrow").first().click();
  let s = await tourAt(page, "Las secciones");
  eq([s.progress, s.hash], ["Paso 1 de 8", "#/chronicle"], "from the first step, on the home");
  await tourNext(page);
  await tourAt(page, "La Crónica");
  await page.goBack();
  await tourGone(page);
  await page.waitForTimeout(150);
  eq(await page.evaluate(() => [location.hash, Object.keys(history.state), document.querySelectorAll("[data-dialog]").length]), ["#/sessions", ["ccStep"], 0], "Back: the tour ends where it started");
  // Again from the help centre: a fresh start at step 1 (not where it was left).
  await page.click(".cc-actions button[aria-haspopup=dialog]");
  await page.waitForSelector("[data-dialog=help]");
  await page.locator(".cc-tourrow").first().click();
  s = await tourAt(page, "Las secciones");
  eq(s.progress, "Paso 1 de 8", "restarts from the beginning");
  await page.click(".driver-popover .cc-tour-skip");                             // "Omitir tutorial"
  await tourGone(page);
  await page.waitForTimeout(150);
  eq(await page.evaluate(() => location.hash), "#/sessions", "“Omitir tutorial”: back where it started");
  // "Omitir tutorial" in the map tutorial after toggling a party member: filters and panel come back.
  const filters = await page.evaluate(() => sessionStorage.getItem("chronicle-filters"));
  await page.evaluate(() => { location.hash = "#/map"; });
  await page.waitForSelector(".cc-mapbar");
  await page.waitForTimeout(400);
  await page.click(".cc-maphelp");
  await tourAt(page, "Los marcadores");
  await tourNextTo(page, "Las líneas punteadas");
  await page.locator(".driver-active-element .cc-partyrow, .cc-partyrow.driver-active-element").first().click();
  assert((await page.evaluate(() => sessionStorage.getItem("chronicle-filters"))) !== filters, "the visitor changed a filter during the tour");
  await page.click(".driver-popover .cc-tour-skip");
  await tourGone(page);
  await page.waitForTimeout(150);
  eq(await page.evaluate(() => [location.hash, sessionStorage.getItem("chronicle-filters"), !!document.querySelector(".cc-mappanel"), !!document.querySelector("[data-popup]")]), ["#/map", filters, false, false], "filters, panel and popups as before");
  await ctx.close();
});

await check("onboarding · a direct link is never interrupted (phone and desktop): the welcome waits for the Chronicle's home", async () => {
  for (const opts of [PHONE, DESKTOP]) {
    // A fresh visitor (nothing stored) arriving straight on an entry, then on a section.
    const ctx = await browser.newContext(opts), page = await ctx.newPage();
    page.on("pageerror", e => errors.push(`deep link: ${e.message}`));
    await page.goto(BASE + "#/chronicle/event/s12_03");
    await page.waitForSelector(".cc-doc-h", { timeout: 15000 });
    await page.waitForTimeout(600);
    eq(await page.locator("[data-dialog], .driver-popover, .cc-welcome").count(), 0, "no dialog, no tour, no welcome over the entry");
    eq(await page.textContent(".cc-doc-h"), "Mortis muere para llegar a la Reina Cuervo", "the entry is there");
    await page.evaluate(() => { location.hash = "#/quests"; });
    await page.waitForSelector(".cc-qcol a");
    await page.waitForTimeout(300);
    eq(await page.locator(".cc-welcome").count(), 0, "not on another section either");
    await page.evaluate(() => { location.hash = "#/chronicle"; });
    await page.waitForSelector(".cc-welcome", { timeout: 5000 });
    eq((await onboarding(page)).invite, null, "still pending: shown once the visitor reaches the home");
    await ctx.close();
  }
});

await check("tour · phone 375: welcome above the bottom bar; the 8 steps; help shown as More → Ayuda; every popover on screen and off its control", async () => {
  const { ctx, page } = await open(PHONE, "#/chronicle", { keepGuide: true });
  const tap = sel => page.locator(sel).first().tap();
  await page.waitForSelector(".cc-welcome");
  const w = await WELCOME(page);
  assert(w.box[0] >= 8 && w.box[2] <= 367 && w.box[1] >= 0 && w.box[3] <= w.navTop, `inside the screen, above the bottom bar (${w.box}, bar at ${w.navTop})`);
  assert(w.text.includes("Más → Ayuda"), "says where the help lives on a phone");
  await page.screenshot({ path: path.join(OUT, "welcome-phone.png") });
  await tap(".cc-welcome-go");
  let s = await tourAt(page, "Las secciones"); await fits(page, 375, 812, "phone");
  assert(/cc-bottom/.test(s.active.cls) && /Sesiones[^.]*«Más»/.test(s.text), "the bottom bar, and what is under “Más”");
  await tap(".driver-popover-next-btn");
  await tourAt(page, "La Crónica"); await fits(page, 375, 812, "phone");
  await tap(".driver-popover-next-btn");
  s = await tourAt(page, "Sesiones"); await fits(page, 375, 812, "phone");
  assert(s.text.includes("«Más»"), "and where the section is on a phone");
  await tap(".driver-popover-next-btn");
  await tourAt(page, "Misiones"); await fits(page, 375, 812, "phone");
  await tap(".driver-popover-next-btn");
  s = await tourAt(page, "El mapa"); await fits(page, 375, 812, "phone");
  await page.screenshot({ path: path.join(OUT, "tour-phone-map.png") });
  await tap(".driver-active-element");                                                   // a real tap on the marker
  s = await tourAt(page, null, { not: "El mapa" }); await fits(page, 375, 812, "phone");
  eq(s.progress, "Paso 6 de 8", "the tap moved the tour on");
  await tap(".driver-popover-next-btn");
  s = await tourAt(page, "Encontrá cualquier cosa"); await fits(page, 375, 812, "phone");
  eq(await page.locator(".driver-active-element.cc-searchbtn").count(), 1, "the magnifier at the top right");
  await tap(".driver-popover-next-btn");
  s = await tourAt(page, "¿Necesitás ayuda otra vez?"); await fits(page, 375, 812, "phone");
  assert(await page.isVisible(".cc-sheet"), "the More sheet is open");
  eq([s.active.tour, s.active.inert], ["help", true], "its “Ayuda”, highlighted");
  assert(/cc-sheet-item/.test(s.active.cls), "the sheet's item, not the hidden “?”");
  assert(s.text.includes("«Más» → «Ayuda»"), "More → Help, in words");
  await page.screenshot({ path: path.join(OUT, "tour-phone-help.png") });
  await tap(".driver-popover-next-btn");
  await tourGone(page);
  eq(await page.locator(".cc-sheet").count(), 0, "the sheet closes with the tour");
  eq((await onboarding(page)).completed, ["main"], "completed on the phone");
  eq(await page.evaluate(() => document.documentElement.scrollWidth), 375, "no sideways scroll");
  await ctx.close();
});

// Next all the way (the tour does each action itself) at every width.
for (const [w, h] of [[320, 640], [360, 740], [390, 844], [430, 932], [768, 1024], [1280, 820]]) {
  await check(`tour · ${w}px: the welcome fits; every step fits, keeps its control visible and usable, and “Siguiente” carries on across screens`, async () => {
    const phone = w < 720;
    const { ctx, page } = await open({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone }, "#/chronicle", { keepGuide: true });
    await page.waitForSelector(".cc-welcome");
    const wc = await WELCOME(page);
    assert(wc.box[0] >= 0 && wc.box[2] <= w && wc.box[1] >= 0 && wc.box[3] <= (wc.navTop || h), `welcome inside the screen (${wc.box})`);
    assert((wc.box[3] - wc.box[1]) <= h * 0.6, `the welcome leaves most of the screen free (${wc.box[3] - wc.box[1]}px of ${h})`);
    eq(await page.evaluate(() => document.documentElement.scrollWidth), w, "no sideways scroll");
    if (w === 320) await page.screenshot({ path: path.join(OUT, "welcome-320.png") });
    await page.click(".cc-welcome-go");
    let s = await tourAt(page);
    const titles = [];
    for (let i = 0; i < 12; i++) {
      titles.push(s.title);
      await fits(page, w, h, `${w}px`);
      if (w === 320 || w === 1280) await page.screenshot({ path: path.join(OUT, `tour-${w}-${String(i + 1).padStart(2, "0")}.png`) });
      if (s.next === "Finalizar") break;
      s = await tourStepNext(page);
    }
    eq(titles.map((t, i) => MAIN_TITLES[i] === "" ? "" : t), MAIN_TITLES, "the steps, in order");
    await tourNext(page);
    await tourGone(page);
    eq((await onboarding(page)).completed, ["main"], "completed");
    await ctx.close();
  });
}

await check("tour · keyboard and screen readers: labelled dialog, focus in it, → ← Tab, Esc gives focus back; reduced motion", async () => {
  const { ctx, page } = await open({ ...DESKTOP, reducedMotion: "reduce" }, "#/chronicle");
  await page.focus(".cc-actions button[aria-haspopup=dialog]");
  await page.keyboard.press("Enter");
  await page.waitForSelector("[data-dialog=help]");
  await page.locator(".cc-tourrow").first().focus();
  await page.keyboard.press("Enter");
  await tourAt(page, "Las secciones");
  const a11y = await page.evaluate(() => { const p = document.querySelector(".driver-popover"), skip = p.querySelector(".cc-tour-skip"); return { role: p.getAttribute("role"), name: document.getElementById(p.getAttribute("aria-labelledby")).textContent, desc: !!document.getElementById(p.getAttribute("aria-describedby")), skip: [skip.textContent, skip.getAttribute("aria-label")], focus: document.activeElement.textContent.trim(), lang: p.getAttribute("lang"), progress: p.querySelector(".driver-popover-progress-text").textContent, bar: p.querySelector(".cc-tour-bar").getAttribute("aria-hidden"), motion: document.body.className }; });
  eq(a11y, { role: "dialog", name: "Las secciones", desc: true, skip: ["Omitir tutorial", null], focus: "Siguiente", lang: "es-AR", progress: "Paso 1 de 8", bar: "true", motion: a11y.motion }, "labelled dialog, focus on its main button, visible names");
  assert(/driver-simple/.test(a11y.motion) && !/driver-fade/.test(a11y.motion), "no animation with reduced motion");
  const ring = await page.evaluate(() => getComputedStyle(document.querySelector(".driver-active-element")).outlineStyle);
  eq(ring, "solid", "the highlighted control has a visible ring");
  await page.keyboard.press("ArrowRight");
  await tourAt(page, "La Crónica");
  await page.keyboard.press("ArrowLeft");
  await tourAt(page, "Las secciones");
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Tab");
    eq(await page.evaluate(() => !!document.activeElement.closest(".driver-popover")), true, `Tab ${i + 1} stays in the tour`);
  }
  await page.keyboard.press("Escape");
  await tourGone(page);
  await page.waitForTimeout(150);
  eq(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Ayuda: cómo funciona la Crónica", "focus back where the tour was started from");
  await ctx.close();
});

await check("tour · language: a first visit in English is welcomed and guided in English; switching language re-reads the step", async () => {
  const ctx = await browser.newContext(DESKTOP);
  await ctx.addInitScript(() => { try { localStorage.setItem("chronicle-lang", "en"); } catch (e) {} });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`tour lang: ${e.message}`));
  await page.goto(BASE + "#/chronicle");
  await page.waitForSelector(".cc-welcome");
  const w = await WELCOME(page);
  eq([w.name, w.buttons], ["Exandria Chronicle", ["Start the tour", "Not now"]], "English welcome");
  assert(w.text.includes("8 steps") && w.text.includes("Discover Bund Der Vier's adventures"), "English text");
  await page.click(".cc-welcome-go");
  let s = await tourAt(page, "The sections");
  eq([s.progress, s.next, s.skip], ["Step 1 of 8", "Next", "Skip tour"], "English controls");
  await tourNext(page);
  await tourAt(page, "The Chronicle");
  // The switch sits under the tour's dimmed layer; any language change re-reads the open step.
  await page.evaluate(() => document.querySelector(".cc-lang button[lang='es-AR']").click());
  s = await tourAt(page, "La Crónica");
  eq([s.progress, s.next, s.prev, s.skip], ["Paso 2 de 8", "Siguiente", "Anterior", "Omitir tutorial"], "the same step, now in Spanish — no mixed labels");
  await page.keyboard.press("Escape");
  await tourGone(page);
  await ctx.close();
});

await check("onboarding · a campaign without sessions or events: the tour still explains every section and points at nothing that is not there", async () => {
  const empty = await startServer({ rewrite: (rel, text) => (rel === "data/sessions.json" ? "{}" : rel === "data/events.json" ? "[]" : text) });
  const ctx = await browser.newContext(DESKTOP), page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`empty campaign: ${e.message}`));
  await page.goto(empty.base + "#/chronicle");
  await page.waitForSelector(".cc-welcome", { timeout: 15000 });
  assert((await WELCOME(page)).text.includes("7 pasos"), "no located event: seven steps, said up front");
  await page.click(".cc-welcome-go");
  let s = await tourAt(page, "Las secciones");
  const seen = [];
  for (let i = 0; i < 9; i++) {
    await fits(page, 1280, 820, "empty campaign");
    seen.push([s.title, s.progress, s.active ? s.active.cls.split(" ")[0] : "", s.text]);
    if (s.next === "Finalizar") break;
    s = await tourStepNext(page);
  }
  eq(seen.map(x => x[0]), ["Las secciones", "La Crónica", "Sesiones", "Misiones", "El mapa", "Encontrá cualquier cosa", "¿Necesitás ayuda otra vez?"], "every section, none skipped");
  eq(seen.map(x => x[1]), [1, 2, 3, 4, 5, 6, 7].map(n => `Paso ${n} de 7`), "an honest count");
  eq(seen[2][2], "cc-sechead", "Sessions: its heading, not an invented session");
  assert(seen[2][3].includes("Todavía no hay sesiones registradas"), "and says so");
  assert(seen[4][3].includes("Todavía no hay acontecimientos ubicados en el mapa"), "the map says it is empty");
  await tourNext(page);
  await tourGone(page);
  await ctx.close();
  await empty.close();
});

await check("tour · map tutorial from the map's “¿Cómo funciona?”: waits for the lazy map, real marker, party lines, zoom; the map works after", async () => {
  const { ctx, page } = await open(DESKTOP, "#/map");
  await page.waitForSelector(".cc-maphelp");
  await page.click(".cc-maphelp");
  let s = await tourAt(page, "Los marcadores");
  eq(s.progress, "Paso 1 de 7", "seven steps");
  assert(/cc-marker/.test(s.active.cls), "a real marker");
  const titles = [s.title];
  while (s.title !== "Ya sabés usar el mapa" && titles.length < 10) { s = await tourStepNext(page); titles.push(s.title); await fits(page, 1280, 820, "map tour"); }
  ["Marcadores agrupados", "Las líneas punteadas", "Moverse por el mapa", "Ya sabés usar el mapa"].forEach(t => assert(titles.includes(t), `${t} in ${titles}`));
  eq([s.next, s.progress], ["Finalizar", "Paso 7 de 7"], "finish label");
  await tourNext(page);
  await tourGone(page);
  assert((await onboarding(page)).completed.includes("map"), "remembered");
  const z0 = await page.textContent(".cc-zlabel");
  await page.mouse.move(640, 430); await page.mouse.wheel(0, -400);
  await page.waitForTimeout(200);
  assert((await page.textContent(".cc-zlabel")) !== z0, "wheel zoom still works");
  await page.click(".cc-zoom .cc-zbtn.solo");
  await page.waitForTimeout(150);
  eq(await markerTotal(page), 97, "every marker still there");
  assert(await page.isVisible(".cc-maphelp"), "the map's help is there");
  await ctx.close();
});

await check("tour · the marker a step points at stays on screen, and is the same one, when the phone is turned", async () => {
  const at = page => page.evaluate(() => { const e = document.querySelector(".cc-marker.driver-active-element"), r = e && e.getBoundingClientRect(); return e && { ev: e.dataset.ev.split(" "), seen: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
  for (const [from, to] of [[[390, 844], [844, 390]], [[844, 390], [390, 844]]]) {
    const { ctx, page } = await open({ ...PHONE, viewport: { width: from[0], height: from[1] } }, "#/map");
    await page.waitForSelector(".cc-marker"); await page.waitForTimeout(700);
    await page.click(".cc-maphelp");
    for (const title of ["Los marcadores", "Marcadores agrupados"]) {
      await tourNextTo(page, title);
      const a = await at(page); assert(a && a.seen, `${from.join("×")} «${title}»: a marker to start with`);
      for (const size of [to, from]) {
        await sizeTo(page, size); await page.waitForTimeout(500);
        const b = await at(page); assert(b && b.seen && b.ev.some(id => a.ev.includes(id)), `${size.join("×")} «${title}»: ${JSON.stringify(b)}, was ${a.ev}`);
      }
    }
    await ctx.close();
  }
});

await check("tour · search tutorial: open, try a real name, results, open one, its connections", async () => {
  const { ctx, page } = await open(DESKTOP, "#/quests");
  await page.click(".cc-actions button[aria-haspopup=dialog]");
  await page.locator(".cc-tourrow").nth(2).click();
  let s = await tourAt(page, "Encontrá cualquier cosa");
  eq(s.progress, "Paso 1 de 5", "five steps");
  await page.click(".cc-searchbtn");
  await tourAt(page, "Escribí lo que buscás");
  await page.click(".cc-tour-try");
  s = await tourAt(page, "Resultados al instante");
  const who = await page.inputValue(".cc-spanel input"), home = `#/quests/character/${who.toLowerCase()}`;
  assert(["Ayante", "Ereldra", "Mortis", "Sorfon"].includes(who), `a real party member: ${who}`);
  await page.locator(".driver-active-element .cc-hit").first().click();
  await page.waitForFunction(h => location.hash === h, home);
  s = await tourAt(page, "Todo está conectado");
  assert(/cc-actrow/.test(s.active.cls), "“Ver en la Crónica”");
  await tourNext(page);
  s = await tourAt(page, "Ya sabés buscar");
  eq(s.next, "Finalizar", "consistent finish label");
  await tourNext(page);
  await tourGone(page);
  eq(await page.evaluate(() => location.hash), home, "it ends where the visitor got to");
  assert((await onboarding(page)).completed.includes("search"), "remembered");
  await ctx.close();
});

await check("help · centre: three tours with “Hecho”, answers that fold, every section explained; glossary tab; phone 320 from More", async () => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-completed", "[\"main\"]"); } catch (e) {} });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`help: ${e.message}`));
  await page.goto(BASE + "#/chronicle");
  await page.waitForSelector(".cc-evlist [data-ev]");
  await page.waitForTimeout(300);
  eq(await page.locator(".cc-welcome").count(), 0, "no welcome after the main tour");
  await page.tap("[data-more=sheet]");
  await page.locator(".cc-sheet-item", { hasText: "Ayuda" }).tap();
  await page.waitForSelector("[data-dialog=help]");
  eq(await page.locator(".cc-tourrow").count(), 3, "three tours");
  eq(await page.locator(".cc-tourrow").first().locator(".cc-badge").textContent(), "Hecho", "the main tour is marked done");
  eq(await page.locator(".cc-faq-i").count(), 7, "sections + six answers");
  eq(await page.locator(".cc-faq-i[open]").count(), 0, "all folded");
  await page.locator(".cc-faq-i summary").first().tap();
  eq(await page.locator(".cc-sec").count(), 9, "every section in one line (Arcs, Battle Log and Now included)");
  await page.locator(".cc-faq-i summary", { hasText: "líneas punteadas" }).tap();
  assert(await page.isVisible(".cc-faq-a:has-text('viajes registrados')"), "a short answer");
  eq(await page.$eval(".cc-help", el => [el.scrollWidth <= el.clientWidth, document.documentElement.scrollWidth]), [true, 320], "no sideways scroll");
  await page.screenshot({ path: path.join(OUT, "help-320.png") });
  await page.locator(".cc-help-tabs button").last().tap();
  eq(await page.locator(".cc-gl-fams .cc-gl-row").count(), 13, "13 event types");
  eq(await page.$$eval(".cc-gl-facts:not(.is-controls,.is-frames) .cc-gl-row", rs => [rs.length, rs.every(r => r.querySelector("svg.cc-ico") && r.textContent.trim()), new Set(rs.map(r => r.querySelector("svg").innerHTML)).size]), [22, true, 22], "what each icon of the lists stands for: a drawing and its words");
  // A finger has no tooltip: any control of the lists that says no word on a phone is explained here, by the same drawing.
  eq(await page.$$eval(".cc-gl-facts.is-frames .cc-gl-row", rs => rs.map(r => !!r.querySelector(".cc-fig") && !!r.textContent.trim())), Array(5).fill(true), "and whose each frame is");
  const listed = await page.$$eval(".cc-gl-facts svg", ss => ss.map(s => s.innerHTML));
  eq(await page.$$eval(".cc-gl-facts.is-controls .cc-gl-row", rs => rs.map(r => r.textContent.trim().split(":")[0])), ["Galería", "Compacta · Lista", "Detallada", "Calendario", "Grafo", "Filtros", "Ordenar sesiones", "Ver en el mapa", "Buscar en toda la crónica", "Guardar en favoritos", "Restablecer vista"], "the buttons");
  const lists = await ctx.newPage(), mute = [];
  for (const hash of ["#/now", "#/chronicle", "#/chronicle/calendar", "#/sessions", "#/quests", "#/characters", "#/characters/graph", "#/places", "#/arcs", "#/battles", "#/quests/quest/ashardalon", "#/battles/battle/hunt-for-elias"]) {
    await lists.goto(BASE + hash); await lists.waitForSelector(":is(.cc-main,.cc-detail) h1", { state: "attached" }); await lists.waitForTimeout(150);
    mute.push(...await lists.evaluate(known => [...document.querySelectorAll("button,a[href]")].filter(e => { const svg = e.querySelector("svg.cc-ico"); if (!svg || !e.getClientRects().length || e.matches(".cc-twisty")) return false;      // a place's caret points at what it opens
      const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let words = "";
      while (w.nextNode()) { const g = document.createRange(); g.selectNodeContents(w.currentNode); const r = g.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && !w.currentNode.parentElement.closest(".cc-sr")) words += w.currentNode.textContent; }
      return !/[^\d\s]/.test(words) && !known.includes(svg.innerHTML); }).map(e => e.getAttribute("aria-label") || e.title || e.className), listed));
  }
  eq([...new Set(mute)], [], "controls without a word nor an explanation"); await lists.close();
  eq(await page.locator(".cc-gl-badges .cc-badge").count(), 4, "4 quest statuses");
  assert((await page.locator(".cc-gl-mrow").count()) >= 11, "map marks + other marks");
  const famColours = await page.$$eval(".cc-gl-famh", els => els.map(e => getComputedStyle(e).color));
  eq(new Set(famColours).size, famColours.length, "each family its own colour");
  await page.goBack();
  await page.waitForTimeout(200);
  eq(await page.locator("[data-dialog]").count(), 0, "Back closes the help");
  await page.tap("[data-more=sheet]");
  await page.locator(".cc-sheet-item", { hasText: "Íconos y colores" }).tap();
  await page.waitForSelector(".cc-gl-row");
  await ctx.close();
});

// ── Keyboard: where the focus goes ──────────────────────────────────────────
const focused = page => page.evaluate(() => { const a = document.activeElement; return a === document.body ? "body" : a.classList.contains("cc-doc-h") ? `heading: ${a.textContent.trim()}` : a.getAttribute("href") || a.className; });
await check("keyboard · 1366: Enter on an entry of a list goes to its heading beside it; Esc, ✕ and Back give the focus back to its row; the mouse moves nothing", async () => {
  const { ctx, page } = await open({ viewport: { width: 1366, height: 768 } }, "#/chronicle");
  for (const [section, row] of [["chronicle", ".cc-main a[href*='/event/']"], ["sessions", ".cc-main a[href*='/session/']"], ["quests", ".cc-qcol a"], ["characters", ".cc-main a[href*='/character/']"], ["places", ".cc-node-a"], ["battles", ".cc-main a[href*='/battle/']"], ["now", ".cc-main a[href*='/character/']"]]) {
    for (const close of ["Escape", "✕", "Back"]) {
      await page.evaluate(h => { location.hash = h; }, `#/${section}`);
      await page.waitForFunction(() => !document.querySelector(".cc-body.has-detail"));
      const link = page.locator(row).nth(1), href = await link.getAttribute("href");
      await link.focus();
      await page.keyboard.press("Enter");
      await page.waitForSelector(".cc-detail .cc-doc-h");
      eq(await focused(page), `heading: ${(await page.textContent(".cc-detail .cc-doc-h")).trim()}`, `${section}: the focus goes to the entry`);
      if (close === "Escape") await page.keyboard.press("Escape");
      else if (close === "Back") { await page.keyboard.press("Alt"); await page.goBack(); }          // Alt+← : the page sees the keys, headless Edge does not go back by itself
      else { await page.focus(".cc-docbar button[aria-label*='errar']"); await page.keyboard.press("Enter"); }
      await page.waitForFunction(() => !document.querySelector(".cc-body.has-detail"), null, { timeout: 4000 }).catch(() => { throw new Error(`${section}, ${close}: the entry stays open`); });
      eq(await focused(page), href, `${section}, ${close}: back on its row`);
      assert(await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(), m = document.querySelector(".cc-main").getBoundingClientRect(); return r.bottom > m.top && r.top < m.bottom; }), `${section}, ${close}: the row is in view`);
    }
  }
  // The mouse: the focus stays on what was clicked, and closing with ✕ moves nothing.
  await page.evaluate(() => { location.hash = "#/quests"; });
  await page.waitForSelector(".cc-qcol a");
  const card = page.locator(".cc-qcol a").first(), href = await card.getAttribute("href");
  await card.click();
  await page.waitForSelector(".cc-detail .cc-doc-h");
  eq(await focused(page), href, "a click keeps the focus on the card");
  await page.click(".cc-docbar button[aria-label*='errar']");
  await page.waitForFunction(() => !document.querySelector(".cc-body.has-detail"));
  eq(await focused(page), "body", "closing with the mouse sends the focus nowhere");
  await ctx.close();
});
await check("keyboard · a focused control is never hidden behind the sticky bar, in the lists and in an entry; focusing the bar's own field moves nothing", async () => {
  for (const [opts, hashes] of [[DESKTOP, ["#/quests", "#/characters", "#/quests/quest/ashardalon"]], [{ viewport: { width: 375, height: 700 } }, ["#/characters", "#/quests/quest/ashardalon"]]]) for (const hash of hashes) {
    const { ctx, page } = await open(opts, hash.split("/quest/")[0]);
    const box = /\/quest\//.test(hash) ? ".cc-detail" : ".cc-main", hidden = [];
    await page.evaluate(h => { location.hash = h; }, hash);
    await page.waitForSelector(`${box}:visible ${box === ".cc-detail" ? ".cc-doc-h" : ".cc-toolbar"}`);
    for (const top of [110, 230, 350]) {            // the scroll decides which controls start under the bar
      await page.evaluate(([box, top]) => { const el = document.querySelector(box); el.scrollTop = top; }, [box, top]);
      const start = await page.evaluateHandle(box => { const el = document.querySelector(box), y = el.getBoundingClientRect().top + 140;
        const f = [...el.querySelectorAll("a[href],button,summary")].filter(e => !e.closest(".cc-toolbar,.cc-docbar") && e.getBoundingClientRect().top > y); f[0].focus({ preventScroll: true }); return f[0]; }, box);
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press("Shift+Tab");
        hidden.push(...await page.evaluate(box => { const a = document.activeElement, bar = document.querySelector(box + " .cc-toolbar, " + box + " .cc-docbar"); if (!a.closest(box) || bar.contains(a)) return [];
          const r = a.getBoundingClientRect(), b = bar.getBoundingClientRect(); return r.top < b.bottom - 0.5 && r.bottom > b.top ? [`${a.textContent.trim().slice(0, 30)}: ${Math.round(r.top)} < ${Math.round(b.bottom)}`] : []; }, box));
      }
      await start.dispose();
    }
    eq(hidden, [], `${opts.viewport.width}px ${hash}: behind the bar`);
    if (box === ".cc-main") {
      if (hash === "#/characters") await page.click(".cc-cats [data-tab=person]");     // the category long enough to scroll
      await page.evaluate(() => { document.activeElement.blur(); document.querySelector(".cc-main").scrollTop = 300; });
      const was = await page.evaluate(() => Math.round(document.querySelector(".cc-main").scrollTop)); assert(was > 60, `${hash}: scrolled (${was})`);
      await page.focus(".cc-toolbar input");
      await page.keyboard.press("Shift");
      eq(await page.evaluate(() => Math.round(document.querySelector(".cc-main").scrollTop)), was, `${hash}: the field takes the focus where it is`);
    }
    await ctx.close();
  }
});

// ── Universal search ────────────────────────────────────────────────────────
await check("search · Ctrl+K from anywhere; grouped results (name first); keyboard to a result; Back has no dead step", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  await page.focus(".cc-searchbtn");
  await page.keyboard.press("Control+K");
  await page.waitForSelector("[data-dialog=search]");
  eq(await page.evaluate(() => document.activeElement.getAttribute("role")), "combobox", "the field takes the focus");
  await page.keyboard.type("Mortis");
  await page.waitForTimeout(100);
  const groups = await page.$$eval(".cc-sgh", els => els.map(e => e.textContent.replace(/\d+\s*$/, "").trim()));
  eq(groups.slice(0, 2), ["Personajes", "Acontecimientos"], "groups, best first");
  assert(groups.includes("Misiones") && groups.includes("Sesiones"), `linked quests and sessions: ${groups}`);
  eq((await page.textContent(".cc-hit.is-active .cc-hit-t")).trim(), "Mortis", "first result active");
  eq(await page.locator(".cc-hit.is-active mark").count(), 1, "the match is highlighted");
  await page.keyboard.press("ArrowDown");
  eq(await page.getAttribute(".cc-spanel input", "aria-activedescendant"), "cc-opt-1", "aria-activedescendant follows");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => location.hash === "#/chronicle/event/s12_03");
  eq(await page.locator("[data-dialog]").count(), 0, "search closed");
  eq(await page.evaluate(() => document.activeElement.className), "cc-doc-h", "focus on the opened entry");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/chronicle");
  eq(await page.locator("[data-dialog]").count(), 0, "one Back returns to the Chronicle");
  // Escape closes and gives the focus back.
  await page.focus(".cc-searchbtn");
  await page.keyboard.press("Control+K");
  eq(await page.inputValue(".cc-spanel input"), "Mortis", "the last search is kept");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  eq(await page.locator("[data-dialog]").count(), 0, "Esc closes");
  eq(await page.evaluate(() => document.activeElement.classList.contains("cc-searchbtn")), true, "focus returns to the button");
  eq(new URL(page.url()).hash, "#/chronicle", "closing never navigates");
  await ctx.close();
});

await check("search · bilingual, no accents needed, empty state, from Quests and the Map; Chronicle filter untouched", async () => {
  const { ctx, page } = await open(DESKTOP, "#/quests");
  const evCount = async q => { await page.fill(".cc-spanel input", q); await page.waitForTimeout(120); return page.$$eval(".cc-sgh", els => els.map(e => e.textContent.replace(/\s+/g, " ").trim())); };
  await page.click(".cc-searchbtn");
  const a = await evCount("revelacion"), b = await evCount("revelación");
  eq(a, b, "accents optional");
  assert(a.some(g => /Acontecimientos 23/.test(g)), `revelación finds the revelations: ${a}`);
  await evCount("raven queen");
  assert((await page.locator(".cc-hit-t", { hasText: "La Reina Cuervo" }).count()) > 0, "English query, Spanish entry");
  await evCount("zzqqxx");
  assert(await page.isVisible(".cc-snone"), "no-results message");
  eq((await page.textContent(".cc-snone .cc-strong")).trim(), "Nada en la crónica coincide con «zzqqxx».", "message text");
  await page.fill(".cc-spanel input", "");
  assert(await page.isVisible(".cc-sintro"), "empty state explains what to search");
  await evCount("Vasselheim");
  await page.click(".cc-hit:has-text('Vasselheim') >> nth=0");
  await page.waitForFunction(() => location.hash === "#/quests/place/vasselheim");
  eq(await page.textContent(".cc-doc-h"), "Vasselheim", "opened in the current section");
  await page.evaluate(() => { location.hash = "#/map"; });
  await page.waitForSelector(".cc-mapwrap");
  assert(await page.isVisible(".cc-searchbtn"), "available on the map");
  await page.click(".cc-searchbtn");
  await evCount("pelor");
  await page.click(".cc-hit-more:has-text('Ver los')");                        // "See all in the Chronicle"
  await page.waitForFunction(() => location.hash === "#/chronicle");
  eq(await page.inputValue(".cc-toolbar input[type=search]"), "pelor", "the Chronicle filter takes the search");
  assert(/de 97/.test(await page.textContent(".cc-results-t")), "Chronicle filtered");
  await ctx.close();
});

await check("search · phone: full screen, typing right away, readable 44px rows, tap a result, Back closes without leaving", async () => {
  const { ctx, page } = await open(PHONE, "#/sessions");
  await page.tap(".cc-top .cc-searchbtn");
  await page.waitForSelector("[data-dialog=search]");
  const box = await page.locator(".cc-spanel").boundingBox();
  eq([box.x, box.y, box.width, box.height], [0, 0, 375, 812], "the whole screen");
  eq(await page.evaluate(() => document.activeElement.getAttribute("role")), "combobox", "field focused");
  await page.keyboard.type("vass");
  await page.waitForTimeout(100);
  const rows = await page.$$eval(".cc-hit", els => els.map(e => { const r = e.getBoundingClientRect(); return [r.height, r.left, r.right, parseFloat(getComputedStyle(e.querySelector(".cc-hit-t")).fontSize)]; }));
  assert(rows.length > 5 && rows.every(([h, l, r, f]) => h >= 44 && l >= 0 && r <= 375 && f >= 16), `rows ${JSON.stringify(rows.slice(0, 3))}`);
  const first = await page.locator(".cc-hit").first().boundingBox();
  assert(first.y < 200, "results start right under the field (above a virtual keyboard)");
  await page.locator(".cc-hit").first().tap();
  await page.waitForFunction(() => location.hash === "#/sessions/place/vasselheim");
  await page.locator(".cc-back").first().tap();
  await page.waitForFunction(() => location.hash === "#/sessions");
  await page.tap(".cc-top .cc-searchbtn");
  await page.goBack();                                                        // Android's back gesture
  await page.waitForTimeout(300);
  eq(await page.locator("[data-dialog]").count(), 0, "Back closed the search");
  eq(new URL(page.url()).hash, "#/sessions", "and stayed on the page");
  await page.tap(".cc-top .cc-searchbtn");
  await page.locator(".cc-sback").tap();
  eq(await page.locator("[data-dialog]").count(), 0, "the back arrow closes it");
  await ctx.close();
});

// ── The structure of the redesign: what comes first on each page, whose a quest is, what is folded ──────────
await check("entries · opened by a direct link, the entry's card is in view in its list, in every section", async () => {
  for (const viewport of [{ width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
    const { ctx, page } = await open({ viewport }, "#/now");
    for (const hash of ["#/chronicle/event/s13_02", "#/sessions/session/17", "#/quests/quest/cassandra", "#/characters/character/torog", "#/places/place/vasselheim", "#/arcs/arc/sorfon-origin", "#/battles/battle/kraghammer-dragon"]) {
      await page.evaluate(h => { location.hash = h; }, "#/now"); await page.waitForTimeout(60);
      await page.evaluate(h => { location.hash = h; }, hash); await page.waitForSelector(".cc-doc-h"); await page.waitForTimeout(160);
      const at = await page.evaluate(h => { const m = document.querySelector(".cc-main").getBoundingClientRect(), a = [...document.querySelectorAll(".cc-main a[href]")].find(x => x.getAttribute("href") === h && x.getClientRects().length), r = a && a.getBoundingClientRect();
        return r && { top: Math.round(r.top - m.top), bottom: Math.round(m.bottom - r.bottom) }; }, hash);
      assert(at && at.top >= 0 && at.bottom >= 0, `${viewport.width} ${hash}: ${JSON.stringify(at)}`);
    }
    await ctx.close();
  }
});

await check("entries · what is current comes first, the long lists are folded with their counts, and nothing is missing", async () => {
  const { ctx, page } = await open({ viewport: { width: 1366, height: 768 } }, "#/characters/character/ereldra");
  const y = sel => page.evaluate(s => { const el = document.querySelector(s), d = document.querySelector(".cc-detail"); return el ? Math.round(el.getBoundingClientRect().top + d.scrollTop) : null; }, sel);
  for (const [id, n] of [["ereldra", 62], ["mortis", 63], ["ayante", 54], ["sorfon", 59]]) {
    await page.evaluate(h => { location.hash = h; }, `#/characters/character/${id}`); await page.waitForTimeout(120);
    const at = await page.evaluate(() => ({ now: document.querySelector(".cc-prof-s.is-now").getBoundingClientRect().top, mine: document.querySelector(".cc-prof-s.is-mine").getBoundingClientRect().top, end: document.querySelector(".cc-detail").getBoundingClientRect().bottom, late: document.querySelectorAll(".cc-detail .cc-evrow").length }));
    assert(at.now < at.mine && at.mine < at.end && !at.late, `${id}: where they are and what is theirs on the first screen, the long lists in their tabs: ${JSON.stringify(at)}`);
    await page.click(".cc-doctabs [data-tab=history]"); await page.waitForSelector("#cc-entry-p-history");
    const f = await page.$$eval(".cc-folds .cc-disc", ds => ds.map(d => [+d.querySelector("summary .n").textContent, d.querySelectorAll(".cc-evrow").length, d.open]));
    eq([f.reduce((s, x) => s + x[0], 0), f.reduce((s, x) => s + x[1], 0)], [n, n], `${id}: every appearance`);
    eq(f.map(x => x[2]), f.map((_, i) => i === 0), `${id}: the latest session open`);
  }
  // A quest: its state and what is owed, then what it is about, then its story from the latest session back.
  await page.evaluate(() => { location.hash = "#/quests/quest/ashardalon"; }); await page.waitForTimeout(150);
  assert(await y(".cc-doc .cc-xblocks") <= 900, "its commitments near the top");
  await page.click(".cc-doctabs [data-tab=story]"); await page.waitForSelector("#cc-entry-p-story");
  const steps = await page.$$eval(".cc-steps > .cc-disc", ds => ds.map(d => [+d.querySelector(".cc-no").textContent, d.open]));
  eq(steps.map(s => s[0]), steps.map(s => s[0]).sort((a, b) => b - a), "newest session first");
  eq(steps.map(s => s[1]), steps.map((_, i) => i === 0), "the latest one open");
  // A session: what happened first, and a tab with its count for each thing its log holds besides.
  await page.evaluate(() => { location.hash = "#/sessions/session/17"; }); await page.waitForTimeout(150);
  const idx = await page.$$eval(".cc-doctabs [role=tab]", ts => ts.map(x => `${x.querySelector(".cc-leaf-l").textContent} ${(x.querySelector(".cc-leaf-n") || {}).textContent}`));
  eq(idx, ["Qué pasó 17", "Hilos 7", "Misiones 6", "Arcos 3", "Efectos 8", "Elenco 23"], "what the log of session 17 holds; no tab for what it does not");
  for (const [id, sel, n] of [["threads", ".is-thread", 7], ["quests", ".cc-ptile", 6], ["effects", ".cc-bullets li", 8], ["cast", ":is(.cc-folk-p,.cc-cast-at .cc-chip)", 23]]) {
    await page.click(`.cc-doctabs [data-tab=${id}]`); await page.waitForSelector(`#cc-entry-p-${id}`);
    eq([await page.locator(`#cc-entry-p-${id} ${sel}`).count(), await page.evaluate(() => location.hash)], [n, `#/sessions/session/17/${id}`], `${id}: as many as it says, and in the address`);
  }
  // What the features draw of a session has its tab too, only where there is something.
  for (const [hash, tab] of [["#/sessions/session/16", "arcs"], ["#/sessions/session/15", "battles"], ["#/quests/quest/temple-sarenrae", "arcs"]]) {
    await page.evaluate(h => { location.hash = h; }, hash); await page.waitForSelector(`.cc-doctabs [data-tab=${tab}]`);
    const n = +(await page.textContent(`.cc-doctabs [data-tab=${tab}] .cc-leaf-n`)); await page.click(`.cc-doctabs [data-tab=${tab}]`); await page.waitForSelector(`#cc-entry-p-${tab} .cc-xblocks`);
    eq(await page.locator(`#cc-entry-p-${tab} .cc-xblocks a[href*="/${tab === "arcs" ? "arc" : "battle"}/"]`).count(), n, `${hash}: the tab counts what it shows`);
  }
  await ctx.close();
});

await check("quests · whose: the party's, personal, one member's; combined with the status and the words; nothing found says so", async () => {
  const { ctx, page } = await open({ ...DESKTOP, serviceWorkers: "block" }, "#/quests");
  const titles = () => page.locator(QUEST).count(), whose = name => page.click(`.cc-who-b[aria-label="${name}"]`).then(() => page.waitForTimeout(80)), pressed = () => page.$$eval(".cc-who-b[aria-pressed=true]", bs => bs.map(b => b.getAttribute("aria-label"))), tab = () => page.textContent(".cc-qtabs [aria-selected=true] .cc-leaf-l");
  eq([await titles(), await page.locator(".cc-who-b").count(), await pressed()], [14, 5, []], "every active quest; the party's seal and its four members");
  await whose("Del grupo"); eq([await titles(), await tab(), await pressed(), await page.locator("#cc-quests-status").count()], [7, "Del grupo", ["Del grupo"], 0], "the party's: the same as its tab, which counts them");
  await page.click(QTAB("De sus miembros")); eq([await titles(), await pressed()], [7, []], "its members'");
  await whose("De Mortis"); eq([await tab(), (await page.textContent("#cc-quests-status")).trim()], ["De sus miembros", `${await titles()} de 21 misiones · De Mortis`], "one member's, said and counted");
  assert(await titles() > 0 && (await page.$$eval(`${QUEST} .cc-sr`, os => os.map(o => o.textContent).filter(x => /^(Personal|Nombra)/.test(x)))).every(x => /Mortis/.test(x)), "their own, or that name them");
  await page.fill(questFind, "xyzxyz"); await page.waitForTimeout(150);
  eq(await titles(), 0, "no quest"); assert(await page.isVisible("text=No encontramos misiones"), "said");
  await page.click(".cc-empty button:has-text('Borrar la búsqueda')");
  await whose("De Mortis"); eq([await titles(), await tab()], [7, "De sus miembros"], "pressed again: any member's");
  await page.click(QTAB("En curso")); eq([await titles(), await pressed()], [14, []], "anyone's again");
  // What is owed with no known deadline is not shown as pressing (one of the campaign's, without its deadline here).
  await page.route("**/data/commitments.json", async r => { const response = await r.fetch(), json = await response.json(); json.find(c => c.id === "ashardalon-heart").deadline = { precision: "unknown" }; await r.fulfill({ response, json }); });
  await page.reload(); await page.waitForSelector(QUEST); await detailed(page); await page.waitForSelector(".cc-main .cc-due");
  eq(await page.$$eval(".cc-main .cc-due", els => els.map(e => [/Sin plazo conocido/.test(e.textContent), e.classList.contains("is-undated"), (e.textContent.match(/Plazo:/g) || []).length, e.querySelectorAll("b").length]).sort()), [[false, false, 1, 3], [true, true, 0, 1]], "a deadline three things share is said once, over the three; what has none known is shown quietly");
  await ctx.close();
});

await check("search · phones: the magnifier at the top right of every section and of every entry, 44 px, named; Esc gives it the focus back", async () => {
  for (const [width, lang, name] of [[320, "en", "Search the whole chronicle"], [390, "es-AR", "Buscar en toda la crónica"]]) {
    const { ctx, page } = await open({ viewport: { width, height: 700 }, hasTouch: true, isMobile: true, locale: lang }, "#/now");
    if (lang === "en") await switchLang(page, "EN");
    for (const hash of ["#/now", "#/chronicle", "#/quests", "#/characters", "#/places", "#/map", "#/chronicle/event/s11_04", "#/quests/quest/ashardalon", "#/characters/character/pike"]) {
      const entry = hash.split("/").length > 2, at = `${width} px, ${hash}`;
      await page.evaluate(h => { location.hash = h; }, hash);
      const lens = page.locator(entry ? ".cc-docsearch:visible" : ".cc-top .cc-searchbtn:visible"); await lens.waitFor();
      eq(await page.locator(":is(.cc-docsearch,.cc-searchbtn):visible").count(), 1, `${at}: one`);
      const b = await lens.boundingBox(), star = entry && await page.locator(".cc-docbar .cc-favbtn").boundingBox();
      assert(b.width >= 44 && b.height >= 44 && b.y < 70 && b.x + b.width > (entry ? star.x - 12 : width - 16), `${at}: ${JSON.stringify(b)}`);
      if (entry) assert(star.x >= b.x + b.width && star.x + star.width > width - 24, `${at}: beside the star`);
      eq([await lens.getAttribute("aria-label"), !!(await lens.getAttribute("title"))], [name, true], `${at}: its name and title`);
      await lens.tap(); await page.waitForSelector("[data-dialog=search]");
      await page.keyboard.press("Escape"); await page.waitForSelector("[data-dialog=search]", { state: "detached" });
      eq(await lens.evaluate(e => e === document.activeElement), true, `${at}: the focus back on it`);
    }
    await ctx.close();
  }
});

await check("quests · phones, upright and on their side: the tabs in sight, one member's in a sheet; Back closes it; what is chosen is named and can be cleared", async () => {
  for (const [width, height] of [[390, 844], [844, 390]]) {
    const { ctx, page } = await open({ viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: "block" }, "#/quests"), at = `${width} px`;
    const btn = page.locator(QFILTERS), state = async () => [await btn.getAttribute("aria-label"), await btn.getAttribute("aria-expanded"), await page.locator(".cc-sheet").count()];
    eq([await state(), await page.locator(".cc-page .cc-who").count(), await page.locator(".cc-qtabs [role=tab]").count()], [["Filtros", "false", 0], 0, 5], `${at}: the tabs and the button`);
    eq(await page.$$eval(".cc-qtabs [role=tab]", bs => bs.filter(b => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).length), 0, `${at}: 44 px to press`);
    await btn.tap(); await page.waitForSelector(".cc-sheet"); await page.$eval(".cc-sheet", e => Promise.all(e.getAnimations({ subtree: true }).map(a => a.finished)));     // measured once it stands still
    eq(await page.$eval(".cc-sheet", e => [e.getAttribute("aria-label"), !!e.querySelector("[role=group][aria-label] [aria-pressed=true]"), e.querySelectorAll("select").length]), ["De quién es la misión", true, 0], `${at}: whose they are`);
    // Whose: a button each, the members with their portrait, a finger's size — Filtros → Mortis → Ver, three taps.
    const whose = page.getByRole("group", { name: "De quién es la misión" }), who = () => whose.locator("button").evaluateAll(bs => bs.map(b => [b.textContent.trim(), b.getAttribute("aria-pressed")]));
    eq(await who(), [["De cualquiera", "true"], ["Del grupo", "false"], ["De sus miembros", "false"], ["Ayante", "false"], ["Ereldra", "false"], ["Mortis", "false"], ["Sorfon", "false"]], `${at}: whose`);
    eq(await whose.locator("button").evaluateAll(bs => bs.filter(b => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).length), 0, `${at}: 44 px to press`);
    eq(await whose.locator(".cc-pcchip .cc-seal").evaluateAll(ss => ss.filter(s => /url/.test(getComputedStyle(s).backgroundImage) && s.getAttribute("aria-hidden") === "true").length), 4, `${at}: the four portraits`);
    await whose.locator("button", { hasText: "Mortis" }).tap(); await page.locator(".cc-sheet-f .cc-btn:not(.ghost)").tap(); await page.waitForSelector(".cc-sheet", { state: "detached" });
    const n = await page.locator(QUEST).count();
    eq([(await page.textContent("#cc-quests-status")).trim(), n > 0 && n < 7], [`${n} de 21 misiones · De Mortis`, true], `${at}: his, and the ones that name him`);
    await btn.tap(); await page.waitForSelector(".cc-sheet"); eq((await who()).filter(b => b[1] === "true"), [["Mortis", "true"]], `${at}: one at a time`);
    eq((await page.textContent(".cc-sheet-f .cc-btn:not(.ghost)")).trim(), n === 1 ? "Ver 1 misión" : `Ver ${n} misiones`, `${at}: how many are left`);
    await page.goBack(); await page.waitForSelector(".cc-sheet", { state: "detached" });
    eq([await page.evaluate(() => location.hash), await state()], ["#/quests", ["Filtros (1 activo)", "false", 0]], `${at}: Back only closes it`);
    await page.locator(".cc-results button").tap();
    eq([await page.locator(QUEST).count(), await state(), await btn.evaluate(e => e === document.activeElement)], [14, ["Filtros", "false", 0], true], `${at}: cleared, the focus on the button`);
    // A tab chooses a status and whose they are at once: another one leaves nothing of the finer choice behind.
    await page.tap(QTAB("Completadas")); eq([await page.locator(QUEST).count(), (await state())[0]], [7, "Filtros"], `${at}: the completed ones`);
    await ctx.close();
  }
});

await check("filters · the keyboard's place is kept: Esc inside the Chronicle's panel, and clearing the Characters' filters from the line that names them", async () => {
  let { ctx, page } = await open(DESKTOP, "#/chronicle");
  const on = sel => page.locator(sel).evaluate(e => e === document.activeElement);
  await page.click("[aria-controls=cc-filters]"); await page.focus(".cc-filters select"); await page.keyboard.press("Escape");
  eq([await page.locator("#cc-filters").count(), await on("[aria-controls=cc-filters]")], [0, true], "the panel closed, the focus on its button");
  await ctx.close();
  ({ ctx, page } = await open(PHONE, "#/characters"));
  await page.tap("[aria-controls=cc-cast-filters]"); await page.selectOption(".cc-sheet select", { index: 1 }); await page.keyboard.press("Escape");
  await page.waitForSelector(".cc-sheet", { state: "detached" });
  await page.focus(".cc-results button"); await page.keyboard.press("Enter");
  eq([await page.locator(".cc-results button").count(), await on("[aria-controls=cc-cast-filters]")], [0, true], "cleared, the focus on the filters' button");
  await ctx.close();
});

await check("character · phone: the strip of tabs scrolls by itself, each whole and easy to touch, the chosen one in view; the current situation opens on the rest, word for word", async () => {
  for (const lang of ["es-AR", "en"]) {
    const { ctx, page } = await open({ ...PHONE, viewport: { width: 320, height: 640 } }, "#/characters/character/ereldra");
    if (lang === "en") { await page.tap(".cc-back"); await switchLang(page, "EN"); await page.evaluate(() => { location.hash = "#/characters/character/ereldra"; }); }
    await page.waitForSelector(".cc-doctabs");
    assert(await page.evaluate(() => matchMedia("(pointer:coarse)").matches), "a finger");
    for (const id of ["summary", "relations", "history", "commitments"]) {
      await page.evaluate(x => document.getElementById(`cc-entry-t-${x}`).click(), id); await page.waitForSelector(`#cc-entry-p-${id}`); await page.waitForTimeout(250);
      const x = await page.evaluate(() => { const s = document.querySelector(".cc-doctabs"), a = s.querySelector("[aria-selected=true]"), r = a.getBoundingClientRect(), d = document.querySelector(".cc-detail");
        return { on: a.dataset.tab, seen: r.left >= -1 && r.right <= innerWidth + 1, small: [...s.querySelectorAll(".cc-leaf")].filter(t => { const q = t.getBoundingClientRect(); return q.height < 44 || q.width < 44 || t.scrollWidth > t.clientWidth + 1; }).length, wide: d.scrollWidth > d.clientWidth, scrolls: s.scrollWidth > s.clientWidth }; });
      eq(x, { on: id, seen: true, small: 0, wide: false, scrolls: true }, `${lang}, ${id}`);
    }
    await page.evaluate(() => document.getElementById("cc-entry-t-summary").click()); await page.waitForSelector(".cc-say");
    const effects = json(lang === "en" ? "sessions" : "i18n/es-AR"), log = (lang === "en" ? effects : effects.sessions)["17"].effects.map(e => e.replace(/\u00a0/g, " ")).filter(e => /^Ereldra|Ereldra/.test(e));
    const lines = () => page.$$eval(".cc-say .cc-say-t", es => es.filter(e => e.checkVisibility()).map(e => e.textContent.replace(/\u00a0/g, " ").trim()));
    const first = await lines(); eq(first.length, 1, `${lang}: its first clause in view`);
    await page.tap(".cc-say summary"); await page.waitForTimeout(100);
    const all = await lines(); assert(all.length > 1 && all[0].startsWith(first[0].replace(/[…\.]+$/, "")) && all.every(x => log.includes(x)), `${lang}: every line of the log about her, as written: ${JSON.stringify([first, all])}`);
    await ctx.close();
  }
});

await check("touch · phone: whatever can be pressed in every section and every kind of entry answers on 44 px, folds open, but for the links inside a sentence", async () => {
  const { ctx, page } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" }, "#/now");
  for (const hash of ["#/chronicle", "#/chronicle/calendar", "#/sessions", "#/quests", "#/characters", "#/places", "#/arcs", "#/battles", "#/chronicle/event/s17_13", "#/sessions/session/17", "#/sessions/recap/17", "#/quests/quest/ashardalon", "#/quests/commitment/ashardalon-heart",
    "#/characters/character/ereldra", "#/characters/character/pike", "#/places/place/temple-of-sarenrae", "#/arcs/arc/torog", "#/battles/battle/hunt-for-elias"]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(400);
    await page.evaluate(() => { for (let n = 1; n;) { n = 0; document.querySelectorAll(".cc-page details:not([open]),.cc-doc details:not([open])").forEach(d => { d.open = true; n++; }); } });
    const height = await page.evaluate(() => { const d = document.querySelector(".cc-detail"), box = d.offsetWidth ? d : document.querySelector(".cc-main"); return Math.min(box.scrollHeight + 200, 15000); });
    await page.setViewportSize({ width: 390, height }); await page.waitForTimeout(350);
    const r = await page.evaluate(() => {
      const own = (e, x, y) => { const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
      const tall = e => { const b = [...e.getClientRects()].find(q => q.width > 2 && q.height > 2); if (!b) return 99; const y = (b.top + b.bottom) / 2, x = [.5, .25, .75, .1, .9].map(f => b.left + b.width * f).find(x => own(e, x, y)); if (x == null) return 0; let n = 1; for (const d of [-1, 1]) for (let i = 1; i < 60 && own(e, x, y + d * i); i++) n++; return n; };
      const inline = e => getComputedStyle(e).display === "inline" && [...e.parentNode.childNodes].some(n => n.nodeType === 3 && /\p{L}{2,}/u.test(n.data));
      const all = [...document.querySelectorAll("a[href],button,select,summary,input")].filter(e => e.checkVisibility({ visibilityProperty: true }) && !e.closest(".cc-skip,.cc-sr,.cc-bottom") && !inline(e));
      // Whole pixels: 44 px can answer at 43 of them. One the tall window leaves at its edge is measured again in the middle.
      return { n: all.length, bad: all.filter(e => tall(e) < 43).filter(e => { e.scrollIntoView({ block: "center" }); return tall(e) < 43; }).map(e => `${tall(e)} ${e.className} «${e.textContent.trim().slice(0, 30)}»`) };
    });
    assert(r.n > 5, `${hash}: ${r.n} controls`); eq(r.bad, [], `${hash}: under 44 px`);
  }
  await ctx.close();
});

await check("text · phone 320: the longest titles of the campaign, in both languages: nothing out of the page, nothing cut, no line over another, no squeezed control", async () => {
  const names = json("i18n/es-AR"), longest = (list, n) => list.sort((a, b) => b[1].length - a[1].length).slice(0, n).map(x => x[0]);
  for (const lang of ["es-AR", "en"]) {
    const named = (sec, o) => (lang !== "en" && names[sec] && names[sec][o.id] && (names[sec][o.id].title || names[sec][o.id].name)) || o.title || o.name;
    const of = (list, sec, route, n) => longest(list.map(o => [`${route}/${o.id}`, named(sec, o)]), n);
    const routes = ["#/now", "#/chronicle", "#/chronicle/calendar", "#/sessions", "#/quests", "#/characters", "#/places", "#/arcs", "#/battles", "#/saved", ...of(json("events"), "events", "#/chronicle/event", 2), ...of(json("quests"), "quests", "#/quests/quest", 2),
      ...of(json("locations"), "places", "#/places/place", 2), ...of([...json("characters"), ...json("npcs")], "people", "#/characters/character", 2), ...of(json("arcs"), "arcs", "#/arcs/arc", 4), ...of(json("battles"), "battles", "#/battles/battle", 1), ...of(json("commitments"), "commitments", "#/quests/commitment", 1), "#/sessions/session/12"];
    const { ctx, page } = await open({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" }, "#/now");
    if (lang === "en") await switchLang(page, "EN");
    await page.evaluate(() => document.fonts.ready);
    for (const hash of routes) {
      await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(220);
      const bad = await page.evaluate(() => {
        const out = [], d = document.querySelector(".cc-detail"), box = d.offsetWidth ? d : document.querySelector(".cc-main"), seen = e => e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }), lines = [];
        if (box.scrollWidth > box.clientWidth + 1) out.push(`wider than the page: ${box.scrollWidth}`);
        for (const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); w.nextNode();) {
          const n = w.currentNode, e = n.parentElement; if (!n.data.trim() || !seen(e) || e.closest(".cc-sr,select,option,svg,.cc-seal,.cc-fig") || getComputedStyle(e).clip !== "auto") continue;     // a name for the ear only
          const g = document.createRange(); g.selectNodeContents(n); const strip = e.closest(".cc-leaves,.cc-jump");     // it scrolls by itself: more on it than shows, each of its tabs whole
          const tab = e.closest(".cc-leaves>*"); if (tab && tab.scrollWidth > tab.clientWidth + 1) out.push(`cut in its tab: ${n.data.trim().slice(0, 30)}`);
          for (const r of g.getClientRects()) { if (r.width < 2 || (strip && strip.scrollWidth > strip.clientWidth)) continue; if (r.right > innerWidth + 0.5 || r.left < -0.5) out.push(`out: ${n.data.trim().slice(0, 30)}`); if (r.top < 420) lines.push([n, r]); }
          for (let c = e; c !== box; c = c.parentElement) { const s = getComputedStyle(c); if (c === strip || c.matches(".cc-beat-n,.cc-evrow-s")) break;     // an event's own words, whole on the page its row opens
            if (s.position === "absolute" || !/hidden|clip/.test(s.overflowX + s.overflowY)) continue; const cb = c.getBoundingClientRect(), held = c.matches(".cc-ehead") && [...g.getClientRects()].every(q => q.left >= cb.left - 1 && q.right <= cb.right + 1 && q.top >= cb.top - 1 && q.bottom <= cb.bottom + 1);     // its faint emblem hangs out, on purpose
            if (!held && (c.scrollWidth > c.clientWidth + 1 || c.scrollHeight > c.clientHeight + 2)) out.push(`cut: ${n.data.trim().slice(0, 30)}`); break; }
        }
        lines.forEach(([a, r], i) => lines.slice(i + 1).forEach(([b, q]) => { if (a !== b && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > Math.min(r.height, q.height) * 0.25 && !a.parentElement.closest(".cc-toolbar,.cc-docbar") && !b.parentElement.closest(".cc-toolbar,.cc-docbar")) out.push(`over another: ${a.data.trim().slice(0, 24)} × ${b.data.trim().slice(0, 24)}`); }));
        box.querySelectorAll(":is(.cc-sechead,.cc-docbar) :is(button,a.cc-latest)").forEach(e => { const r = e.getBoundingClientRect(); if (seen(e) && (r.width < 43 || r.height < 43)) out.push(`squeezed: ${e.className} ${Math.round(r.width)}×${Math.round(r.height)}`); });
        return [...new Set(out)];
      });
      eq(bad, [], `${lang}, ${hash}`);
    }
    await ctx.close();
  }
});

await check("lists · on a tablet and a phone on its side every section's search hint is whole, in both languages", async () => {
  for (const [opts, sizes] of [[DESKTOP, [[720, 900], [768, 1024], [820, 1180], [900, 700], [1023, 768], [1024, 768]]], [PHONE, [[844, 390], [667, 375]]]]) for (const lang of ["ES", "EN"]) {
    const { ctx, page } = await open(opts, "#/quests"); await switchLang(page, lang);
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      for (const s of ["chronicle", "sessions", "quests", "characters", "places", "arcs", "battles"]) {
        await page.evaluate(h => { location.hash = h; }, `#/${s}`); await page.waitForSelector(".cc-main .cc-toolbar input[type=search]"); await page.waitForTimeout(120);
        const [text, room] = await page.evaluate(() => { const i = [...document.querySelectorAll(".cc-main .cc-toolbar input[type=search]")].find(e => e.getClientRects().length), cs = getComputedStyle(i), c = document.createElement("canvas").getContext("2d"); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; return [i.placeholder, Math.round(i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - c.measureText(i.placeholder).width)]; });
        assert(room >= 0, `${lang} ${width}×${height} ${s}: “${text}” loses ${-room} px`);
      }
    }
    await ctx.close();
  }
});

await check("lists · beside an entry on a small screen: the hint is whole, and Shift+Tab never leaves anything behind the bar", async () => {
  for (const [w, lang] of [[1024, "es-AR"], [1160, "es-AR"], [1280, "es-AR"], [1024, "en"]]) for (const h of ["chronicle/event/s13_02", "arcs/arc/sorfon-origin", "battles/battle/kraghammer-dragon", "sessions/session/12", "places/place/whitestone", "characters/character/pike"]) {
    const { ctx, page } = await open({ viewport: { width: w, height: 768 } }, `#/${h}`);
    if (lang === "en") await page.click(".cc-lang button:has-text('EN')");
    const hint = await page.$eval(".cc-main .cc-toolbar input", i => { const cs = getComputedStyle(i), c = document.createElement("canvas").getContext("2d"); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; return [c.measureText(i.placeholder).width, i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), i.placeholder]; });     // the room the words have
    assert(hint[0] <= hint[1] + 1, `${lang} ${w} ${h}: “${hint[2]}” (${Math.round(hint[0])}px) in ${hint[1]}px`);
    if (/pike/.test(h)) eq(await page.evaluate(() => { const [i, b] = [".cc-search", "[aria-controls=cc-cast-filters]"].map(s => document.querySelector(`.cc-main .cc-toolbar ${s}`).getBoundingClientRect()); return Math.round(i.top - b.top); }), 0, `${lang} ${w} ${h}: a button alone stays beside the field`);
    if (w === 1024 && lang === "es-AR") {
      await page.evaluate(() => [...document.querySelectorAll(".cc-main a[href], .cc-main button")].filter(e => e.getClientRects().length).pop().focus());
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press("Shift+Tab");
        const r = await page.evaluate(() => { const e = document.activeElement, t = document.querySelector(".cc-main .cc-toolbar"); return !e.closest(".cc-main") || t.contains(e) ? null : [Math.round(t.getBoundingClientRect().bottom - e.getBoundingClientRect().top), e.textContent.trim().slice(0, 30)]; });
        if (!r) break;
        assert(r[0] <= 1, `${h}: “${r[1]}” is ${r[0]}px behind the bar`);
      }
    }
    await ctx.close();
  }
});

await check("pages · the event's place on the map is in its page, its picture asked for once and never by the lists; an unknown entry has a heading, a way back and the search", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now");
  const asked = []; page.on("request", r => { if (/exandria-map/.test(r.url())) asked.push(r.url()); });
  await page.evaluate(() => { location.hash = "#/chronicle"; }); await page.waitForSelector(".cc-group"); await page.waitForTimeout(300);
  eq(asked.length, 0, "not with the Chronicle");
  await page.evaluate(() => { location.hash = "#/chronicle/event/s17_13"; }); await page.waitForSelector(".cc-doc .cc-minimap");
  await page.locator(".cc-doc .cc-minimap").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => { const i = document.querySelector(".cc-doc .cc-minimap img"); return i && i.complete && i.naturalWidth > 0; });
  eq([asked.length, await page.getAttribute(".cc-doc .cc-minimap img", "loading")], [1, "lazy"], "once, as it comes near");
  await page.evaluate(() => { location.hash = "#/chronicle/event/nothing-here"; }); await page.waitForTimeout(150);
  eq(await page.textContent(".cc-detail h1"), "Página no encontrada", "a heading");
  eq(await page.getAttribute(".cc-notfound a.cc-btn", "href"), "#/chronicle", "back to the section");
  await page.click(".cc-notfound button"); assert(await page.isVisible("[data-dialog=search]"), "or the search");
  await ctx.close();
});

// ── Previously on… ──────────────────────────────────────────────────────────
await check("recap · from the Chronicle: the latest session (17, by number), real events only, link to the full log; EN", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  eq((await page.textContent("a.cc-latest .cc-latest-k")).trim(), "Anteriormente en…", "one link to the recap");
  assert((await page.textContent("a.cc-latest .cc-latest-t")).trim().startsWith("Sesión 17"), "of the latest session");
  await page.click("a.cc-latest");
  await page.waitForFunction(() => location.hash === "#/chronicle/recap/17");
  eq(await page.textContent(".cc-doc-h"), "Anteriormente en Bund Der Vier…", "heading");
  assert((await page.textContent(".cc-byline")).includes("Sesión 17"), "session 17");
  eq(await page.locator(".cc-doc .cc-evparts .cc-line").count(), 17, "session 17's seventeen recorded events");
  assert(await page.isVisible("text=Lo que quedó registrado"), "neutral heading (no editor-chosen highlights)");
  assert(await page.isVisible(".cc-doc .cc-left"), "where the party was left");
  eq(await page.locator(".cc-doc .is-thread").count(), 6, "the six threads still open");
  await page.click(".cc-lang button:has-text('EN')");
  eq(await page.textContent(".cc-doc-h"), "Previously on Bund Der Vier…", "English");
  await page.click(".cc-doc .cc-btn:has-text('Read the full session')");
  await page.waitForFunction(() => location.hash === "#/chronicle/session/17");
  await ctx.close();
});

await check("recap · Sessions keeps oldest first and offers the same recap; phone 320px reads it without sideways scroll", async () => {
  const { ctx, page } = await open({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true }, "#/sessions");
  const nos = await sessionNos(page);
  eq(nos, nos.slice().sort((a, b) => a - b), "Sessions oldest first");
  const recap = page.locator(".cc-cover .cc-btnrow a").first();
  eq([(await recap.textContent()).trim(), await recap.getAttribute("href")], ["Resumen", "#/sessions/recap/17"], "recap of session 17, on its cover");
  await recap.tap();
  await page.waitForSelector(".cc-doc .cc-left");
  eq(await page.evaluate(() => [document.documentElement.scrollWidth, document.querySelector(".cc-detail").scrollWidth]), [320, 320], "no horizontal scroll");
  await page.screenshot({ path: path.join(OUT, "recap-320.png"), fullPage: false });
  await ctx.close();
});

// ── Favourites + recently viewed ────────────────────────────────────────────
await check("saved · star an event and a character; listed newest first; history after a moment; kept after reload; remove; clear", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle/event/s12_03");
  await page.waitForSelector(".cc-favbtn");
  eq(await page.getAttribute(".cc-favbtn", "aria-pressed"), "false", "not a favourite yet");
  await page.click(".cc-favbtn");
  eq(await page.getAttribute(".cc-favbtn", "aria-pressed"), "true", "now a favourite");
  eq(await page.getAttribute(".cc-favbtn", "aria-label"), "Quitar de favoritos", "label says what a tap does");
  await page.waitForTimeout(1400);                                              // counts as viewed
  await page.evaluate(() => { location.hash = "#/chronicle/character/mortis"; });
  await page.waitForFunction(() => document.querySelector(".cc-doc-h").textContent === "Mortis");
  await page.click(".cc-favbtn");
  await page.waitForTimeout(1400);
  await page.click(".cc-actions a[href='#/saved']");
  await page.waitForFunction(() => location.hash === "#/saved");
  const favs = () => page.locator(".cc-page .cc-savedrow .cc-favbtn").count();
  const list = i => page.$$eval(".cc-page .cc-hits", (h, i) => [...h[i].querySelectorAll(".cc-hit-t")].map(e => e.textContent.trim()), i);
  eq(await list(0), ["Mortis", "Mortis muere para llegar a la Reina Cuervo"], "favourites, newest first");
  eq(await list(1), ["Mortis", "Mortis muere para llegar a la Reina Cuervo"], "recently viewed, newest first");
  await page.reload();
  await page.waitForSelector(".cc-savedrow");
  eq(await favs(), 2, "kept after reload");
  await page.locator(".cc-savedrow .cc-favbtn").first().click();
  eq(await favs(), 1, "removed from the list");
  await page.click(".cc-page .cc-ph .cc-linkbtn");                             // "Borrar historial"
  assert(await page.isVisible("text=Las fichas que abras van a aparecer acá."), "history cleared");
  await page.click(".cc-hit");
  await page.waitForFunction(() => location.hash === "#/saved/event/s12_03");
  eq(await page.textContent(".cc-doc-h"), "Mortis muere para llegar a la Reina Cuervo", "a favourite opens beside the list");
  // The search panel offers the history before anything is typed.
  await page.waitForTimeout(1400);
  await page.keyboard.press("Control+K");
  eq((await page.textContent(".cc-sgh")).replace(/\s+/g, " ").trim(), "Consultados recientemente", "history in the empty search");
  await ctx.close();
});

await check("saved · stale references are dropped; storage blocked → still works for the visit, with a note", async () => {
  const ctx = await browser.newContext(DESKTOP);
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed");
    localStorage.setItem("chronicle-favorites", JSON.stringify({ v: 1, items: [{ kind: "character", id: "baxcazhak", at: 1 }, { kind: "event", id: "s1_01", at: 2 }, { kind: "potion", id: "x" }] })); } } catch (e) {} });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`saved: ${e.message}`));
  await page.goto(BASE + "#/saved");
  await page.waitForSelector(".cc-savedrow");
  eq(await page.locator(".cc-savedrow").count(), 1, "only the entry that exists");
  eq(await page.evaluate(() => JSON.parse(localStorage.getItem("chronicle-favorites")).items.map(r => r.id)), ["s1_01"], "storage cleaned");
  await ctx.close();
  const blocked = await browser.newContext(DESKTOP);
  await blocked.addInitScript(() => { Object.defineProperty(window, "localStorage", { configurable: true, get() { throw new DOMException("blocked", "SecurityError"); } }); });
  const p2 = await blocked.newPage();
  p2.on("pageerror", e => errors.push(`blocked storage: ${e.message}`));
  await p2.goto(BASE + "#/chronicle/event/s12_03");
  await p2.waitForSelector(".cc-favbtn");
  await p2.click(".cc-favbtn");
  eq(await p2.getAttribute(".cc-favbtn", "aria-pressed"), "true", "the star still works");
  await p2.evaluate(() => { location.hash = "#/saved"; });
  await p2.waitForSelector(".cc-savedrow");
  assert(await p2.isVisible(".cc-page .cc-lore-warn"), "a note says nothing will be kept");
  await blocked.close();
});

await check("saved · a file that fails to load never costs the reader what they kept (error 500, broken JSON, no connection); only a real 404 or a loaded file does", async () => {
  const ctx = await browser.newContext({ ...DESKTOP, serviceWorkers: "block" });
  const refs = [{ kind: "arc", id: "torog" }, { kind: "battle", id: "hunt-for-elias" }, { kind: "commitment", id: json("commitments")[0].id }, { kind: "character", id: "pike" }, { kind: "place", id: "vasselheim" }, { kind: "event", id: "s1_01" }].map((r, i) => ({ ...r, at: 9 - i }));
  await ctx.addInitScript(items => { try { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed");
    for (const key of ["chronicle-favorites", "chronicle-recent"]) localStorage.setItem(key, JSON.stringify({ v: 1, items })); } } catch (e) {} }, refs);
  const page = await ctx.newPage();
  const kept = () => page.evaluate(() => ["chronicle-favorites", "chronicle-recent"].map(k => JSON.parse(localStorage.getItem(k)).items.map(r => r.kind)));
  const all = refs.map(r => r.kind);
  // Loads the page with some files failing; `shown` = the page opened (a broken required file says so instead).
  const load = async (files, answer) => {
    const url = u => files.some(f => u.pathname.endsWith(`/data/${f}.json`));
    await page.route(url, answer);
    await page.goto(BASE + "#/saved"); await page.reload();
    await page.waitForSelector(".cc-savedrow, .cc-banner", { timeout: 15000 });
    await page.unroute(url);
  };
  const optional = ["arcs", "battles", "commitments", "npcs", "locations"];
  for (const f of optional) { await load([f], r => r.fulfill({ status: 500, body: "error" })); eq(await kept(), [all, all], `${f}: a 500 touches nothing`); }
  for (const f of ["arcs", "battles", "commitments"]) {
    await load([f], r => r.fulfill({ status: 200, contentType: "application/json", body: "[{" })); eq(await kept(), [all, all], `${f}: broken JSON touches nothing`);
    await load([f], r => r.abort()); eq(await kept(), [all, all], `${f}: no answer touches nothing`);
  }
  await load([], r => r.continue());
  eq([await page.locator(".cc-page .cc-savedrow .cc-favbtn").count(), await kept()], [refs.length, [all, all]], "the next good load shows them all again");
  // A file that is really not there = that feature has no records: its references go.
  await load(["arcs"], r => r.fulfill({ status: 404, body: "not found" }));
  eq(await kept(), [all.filter(k => k !== "arc"), all.filter(k => k !== "arc")], "a 404 is an answer");
  await ctx.close();
});

// ── Installable + offline ───────────────────────────────────────────────────
await check("pwa · a server error is answered with the saved copy, and says so; the next good load is fresh again", async () => {
  let broken = false;
  const srv = await startServer({ status: rel => (broken && /^data\/(arcs|events)\.json$/.test(rel) ? 503 : 200) });
  const ctx = await browser.newContext(DESKTOP);
  await ctx.addInitScript(() => { try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed"); } catch (e) {} });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`pwa 503: ${e.message}`));
  await page.goto(srv.base + "#/arcs/arc/torog");
  await page.waitForSelector(".cc-favbtn");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
  await page.click(".cc-favbtn");
  const title = await page.textContent(".cc-doc-h");
  broken = true;
  await page.reload();
  await page.waitForSelector(".cc-doc-h", { timeout: 15000 });
  eq([await page.textContent(".cc-doc-h"), await page.getAttribute(".cc-favbtn", "aria-pressed"), await page.locator(".cc-offline").count()], [title, "true", 1], "the entry, its star and the saved-copy note");
  broken = false;
  await page.reload();
  await page.waitForSelector(".cc-doc-h");
  eq([await page.locator(".cc-offline").count(), await page.getAttribute(".cc-favbtn", "aria-pressed")], [0, "true"], "back to normal");
  await srv.close();
  await ctx.close();
});

await check("pwa · installable; after one visit it opens offline (favourites kept); new content shows when back online", async () => {
  const srv = await startServer();
  const ctx = await browser.newContext(DESKTOP);
  await ctx.addInitScript(() => { try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed"); localStorage.setItem("chronicle-lang", "en"); } catch (e) {} });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`pwa: ${e.message}`));
  await page.goto(srv.base + "#/chronicle/event/s12_03");
  await page.waitForSelector(".cc-favbtn");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
  const cdp = await ctx.newCDPSession(page);
  const inst = await cdp.send("Page.getInstallabilityErrors");
  // Test contexts are off-the-record profiles, which Chromium never offers to install ("in-incognito"); anything else is a real problem.
  eq(inst.installabilityErrors.map(e => e.errorId).filter(id => id !== "in-incognito"), [], "no installability errors");
  const manifest = await cdp.send("Page.getAppManifest");
  assert(!manifest.errors.length && /Crónica/.test(manifest.data), "manifest parsed");
  await page.click(".cc-favbtn");                                               // a favourite before going offline
  // Offline: the server is gone.
  await srv.close();
  await page.reload();
  await page.waitForSelector(".cc-doc-h", { timeout: 15000 });
  eq(await page.textContent(".cc-doc-h"), "Mortis Dies to Reach the Raven Queen", "the entry opens offline");
  assert(await page.isVisible(".cc-offline"), "an offline note");
  eq(await page.getAttribute(".cc-favbtn", "aria-pressed"), "true", "favourite kept");
  await page.evaluate(() => { location.hash = "#/sessions"; });
  await page.waitForSelector(".cc-list [data-se]");
  eq(await page.locator(".cc-page [data-se]").count(), 11, "every session offline");
  const stored = await page.evaluate(async () => { const out = []; for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) out.push(r.url); return out; });
  assert(!stored.some(u => /exandria-map\.jpeg$/.test(u)), "the full-resolution map is not stored");
  assert(stored.some(u => /data\/sessions\.json$/.test(u)) && stored.some(u => /react\.production\.min\.js$/.test(u)), "data and React are");
  // New content is published; back online it shows on the next load (and becomes the new offline copy).
  const title12 = "Freshly Published Title";
  const again = await startServer({ port: srv.port, rewrite: (rel, text) => (rel === "data/sessions.json" ? JSON.stringify({ ...JSON.parse(text), 12: { ...JSON.parse(text)[12], title: title12 } }) : text) });
  await page.reload();
  await page.waitForSelector(".cc-list [data-se]");
  assert((await page.textContent(".cc-page")).includes("Freshly Published Title"), "new session title online");
  eq(await page.locator(".cc-offline").count(), 0, "no offline note when online");
  await again.close();
  await page.reload();
  await page.waitForSelector(".cc-list [data-se]", { timeout: 15000 });
  assert((await page.textContent(".cc-page")).includes("Freshly Published Title"), "the offline copy was refreshed");
  eq(await page.evaluate(() => JSON.parse(localStorage.getItem("chronicle-favorites")).items.length), 1, "favourites untouched by updates");
  await page.screenshot({ path: path.join(OUT, "offline-sessions.png") });
  await ctx.close();
});

// The tour helpers (TOUR, tourAt, tourGone…) are defined with the onboarding checks above.
await check("find · the main tour shows the real Sessions list and gives the Sessions and Quests searches back", async () => {
  const { ctx, page } = await open(DESKTOP, "#/sessions");
  await typeIn(page, sessionFind, "zzqq");                                          // a search that hides every session
  await page.evaluate(() => { location.hash = "#/quests"; });
  await typeIn(page, questFind, "Cassandra");
  await page.click(".cc-actions button[aria-haspopup=dialog]");
  await page.waitForSelector("[data-dialog=help]");
  await page.locator(".cc-tourrow").first().click();
  await tourAt(page, "Las secciones");
  const s = await tourNextTo(page, "Sesiones");
  assert(/^cc-cover/.test(s.active.cls), `a real session, not the empty heading: ${s.active.cls}`);
  await page.click(".driver-popover .cc-tour-skip");
  await tourGone(page);
  await page.waitForTimeout(150);
  eq(await page.evaluate(() => location.hash), "#/quests", "back where it started");
  eq(await page.inputValue(questFind), "Cassandra", "the Quests search is back");
  await page.evaluate(() => { location.hash = "#/sessions"; });
  await page.waitForSelector(sessionFind);
  eq(await page.inputValue(sessionFind), "zzqq", "the Sessions search is back");
  await ctx.close();
});

await check("back · «Volver» steps back one entry at a time, also after a link to the entry just left; Forward and a reload keep the count", async () => {
  for (const opts of [DESKTOP, PHONE]) {
    const { ctx, page } = await open(opts, "#/quests/event/s17_13");
    const at = () => page.evaluate(() => location.hash), to = async hash => { await page.waitForFunction(h => location.hash === h, hash, { timeout: 4000 }).catch(async () => { throw new Error(`expected ${hash}, at ${await at()}`); }); await page.waitForTimeout(60); };
    const follow = async part => { const a = page.locator(`.cc-detail a[href*="${part}"]`).first(); const href = await a.getAttribute("href"); await a.click(); await to(href); return href; };
    const back = () => page.click(".cc-docbar .cc-back");
    const plain = await follow("/quest/soul-forge"), quest = `${plain}/story`;
    await page.click(".cc-doctabs [data-tab=story]"); await to(quest);             // a tab is not a step: Back leaves the quest
    const event = await follow("/event/s17_13");
    await back(); await to(quest);                                              // it used to go to the list, skipping the quest
    await page.goForward(); await to(event);
    await back(); await to(quest);
    await page.reload(); await page.waitForSelector(".cc-doc-h"); await to(quest);
    await page.goBack(); await to("#/quests/event/s17_13");
    await back(); await to("#/quests");                                         // nothing of the visit before it: the section's list
    await ctx.close();
  }
});

await check("scroll · each view of a section keeps its own: Chronicle ↔ calendar, Characters ↔ graph, by the switch and by Back", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  const top = () => page.evaluate(() => Math.round(document.querySelector(".cc-main").scrollTop));
  const scroll = async y => { await page.evaluate(y => { document.querySelector(".cc-main").scrollTop = y; }, y); await page.waitForTimeout(120); return top(); };
  for (const [list, mode, deep, at] of [["#/chronicle", "calendar", 3000, 2], ["#/characters", "graph", 900, 3]]) {
    await page.evaluate(h => { location.hash = h; }, list);
    await page.waitForFunction(h => location.hash === h && !!document.querySelector(".cc-modes"), list); await page.waitForTimeout(80);
    if (list === "#/characters") await page.click(".cc-cats [data-tab=person]");
    const y = await scroll(deep); assert(y > 400, `${list} is scrolled (${y})`);
    // Pressed where it is (Playwright's own click would scroll up to it first).
    await page.evaluate(at => document.querySelectorAll(".cc-modes button")[at].click(), at);
    await page.waitForFunction(m => location.hash.includes("/" + m), mode); await page.waitForTimeout(150);
    await scroll(200);
    await page.goBack(); await page.waitForFunction(h => location.hash === h, list); await page.waitForTimeout(150);
    eq(await top(), y, `${list}: Back from ${mode}`);
    await page.goForward(); await page.waitForFunction(m => location.hash.includes("/" + m), mode); await page.waitForTimeout(150);
    await page.evaluate(() => document.querySelector(".cc-modes button").click());
    await page.waitForFunction(h => location.hash === h, list); await page.waitForTimeout(150);
    eq(await top(), y, `${list}: the switch back from ${mode}`);
  }
  await ctx.close();
});

await check("a11y · the tab's title says where the reader is; one main heading in every section; «Saltar al contenido» is the first stop", async () => {
  for (const opts of [DESKTOP, PHONE]) {
    const { ctx, page } = await open(opts, "#/now");
    eq(await page.title(), "Crónica de Exandria", "the home");
    const go = async hash => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(120); };
    for (const [hash, title] of [["#/quests", "Misiones"], ["#/map", "Mapa"], ["#/chronicle/calendar", "Calendario"], ["#/characters/character/ereldra", "Ereldra"], ["#/sessions/session/17", "Sesión 17 · "], ["#/battles/battle/hunt-for-elias", json("i18n/es-AR").battles["hunt-for-elias"].title]]) {
      await go(hash); const seen = await page.title();
      assert(seen.startsWith(title) && seen.endsWith(" — Crónica de Exandria"), `${hash}: «${seen}»`);
    }
    for (const s of ["now", "chronicle", "sessions", "quests", "characters", "places", "arcs", "battles", "map", "saved"]) {
      await go(`#/${s}`); eq(await page.evaluate(() => [...document.querySelectorAll("h1")].filter(h => h.getClientRects().length && getComputedStyle(h).visibility !== "hidden").length), 1, `#/${s}: one h1`);
    }
    await go("#/quests"); await page.reload(); await page.waitForSelector(".cc-qcol a");
    await page.keyboard.press("Tab");
    eq(await page.evaluate(() => document.activeElement.textContent.trim()), "Saltar al contenido", "the first stop");
    const box = await page.locator(".cc-skip").boundingBox(); assert(box.width > 100 && box.height >= 40 && box.y >= 0, "in view while it has the focus");
    await page.keyboard.press("Enter");
    eq(await page.evaluate(() => [document.activeElement.tagName, location.hash]), ["MAIN", "#/quests"], "the focus is in the section; the address stays");
    await page.keyboard.press("Tab");
    eq(await page.evaluate(() => { const m = document.querySelector(".cc-main"), a = document.activeElement; return [a !== m && m.contains(a), m.hasAttribute("tabindex")]; }), [true, false], "Tab goes on inside it");
    await ctx.close();
  }
});

await check("a11y · keyboard on the phone's map and «Más»: a marker's card takes the focus and gives it back; the help gives it back to «Más»", async () => {
  const { ctx, page } = await open(PHONE, "#/map");
  await page.waitForSelector(".cc-marker");
  await page.waitForTimeout(700);                                               // the map centres itself first
  const marker = kind => page.locator(`.cc-marker[data-kind=${kind}]`).first();
  for (const kind of ["cluster", "pin"]) {
    if (!(await marker(kind).count())) continue;
    const ids = await marker(kind).getAttribute("data-ev");
    eq(await marker(kind).getAttribute("aria-expanded"), "false", `${kind}: closed`);
    await marker(kind).focus(); await page.keyboard.press("Enter");
    await page.waitForSelector("[data-popup]");
    eq(await page.evaluate(() => document.activeElement.matches("[data-popup][role=dialog]")), true, `${kind}: the card has the focus`);
    eq(await page.locator(`.cc-marker[data-ev="${ids}"]`).getAttribute("aria-expanded"), "true", `${kind}: open`);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("[data-popup]"), null, { timeout: 3000 });
    await page.waitForFunction(v => (document.activeElement.getAttribute("data-ev") || "") === v, ids, { timeout: 3000 }).catch(() => { throw new Error(`${kind}: Esc gives the focus back to its marker`); });
  }
  await page.evaluate(() => { location.hash = "#/chronicle"; });
  const more = page.locator(".cc-bottom [data-more]");
  await more.focus(); await page.keyboard.press("Enter");
  await page.locator(".cc-sheet [data-tour=help]").focus(); await page.keyboard.press("Enter");
  await page.waitForSelector("[data-dialog=help]");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("[data-dialog=help]"));
  await page.waitForFunction(() => document.activeElement.hasAttribute("data-more"), null, { timeout: 3000 }).catch(() => { throw new Error("the focus is lost after closing the help"); });
  await ctx.close();
});

await check("a11y · what a control shows is part of its accessible name, in every section, both languages (voice control)", async () => {
  for (const opts of [DESKTOP, PHONE]) {
    const { ctx, page } = await open(opts, "#/now");
    for (const lang of ["ES", "EN"]) {
      await switchLang(page, lang);
      const off = new Set();
      for (const hash of ["#/now", "#/chronicle", "#/chronicle/calendar", "#/sessions", "#/quests", "#/characters", "#/characters/graph/ereldra", "#/places", "#/arcs", "#/battles", "#/map", "#/saved", "#/chronicle/event/s17_13", "#/battles/battle/hunt-for-elias"]) {
        await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(120);
        (await page.evaluate(() => {
          const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
          const shown = el => { let out = ""; const walk = n => { if (n.nodeType === 3) out += n.data; else if (n.nodeType === 1 && n.getAttribute("aria-hidden") !== "true" && !n.classList.contains("cc-sr") && getComputedStyle(n).display !== "none") { n.childNodes.forEach(walk); out += " "; } }; walk(el); return norm(out); };
          return [...document.querySelectorAll("a[aria-label],button[aria-label],[role=button][aria-label]")].filter(el => el.getClientRects().length).map(el => [shown(el), norm(el.getAttribute("aria-label")), el.className, el])
            .filter(([text, name, cls, el]) => /\p{L}{2}/u.test(text) && !(typeof cls === "string" && cls.includes("cc-brand")) && !el.closest("svg") && !text.split(" ").every(w => (" " + name + " ").includes(" " + w + " "))).map(([text, name]) => `«${text}» is named «${name}»`);
        })).forEach(x => off.add(`${lang} ${hash}: ${x}`));
      }
      eq([...off], [], "names without their visible words");
    }
    await ctx.close();
  }
});

await check("start · a required file that fails says so, and «Reintentar» loads the chronicle", async () => {
  const ctx = await browser.newContext({ ...PHONE, serviceWorkers: "block" });
  const page = await ctx.newPage();
  const url = u => u.pathname.endsWith("/data/events.json");
  await page.route(url, r => r.fulfill({ status: 500, body: "error" }));
  await page.goto(BASE + "#/quests");
  await page.waitForSelector(".cc-banner[role=alert]");
  assert(/No se pudo cargar la crónica.*events\.json.*Revisá la conexión/s.test(await page.textContent(".cc-banner")), "what happened and what to do");
  await page.unroute(url);
  await page.click(".cc-banner button:has-text('Reintentar')");
  await page.waitForSelector(".cc-qcol a");
  eq(await page.evaluate(() => location.hash), "#/quests", "where it was");
  await ctx.close();
});

await check("characters · «Registrado como» gives the log's name in the page's language, and only when it differs", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/character/marco/history");
  const said = () => page.$$eval(".cc-detail .cc-note", ns => ns.map(n => n.textContent).filter(x => /Registrado como|Recorded as/.test(x)).map(x => x.match(/(Registrado|Recorded) as? ?.*$|Registrado como.*$/)[0].trim()));
  eq(await said(), ["Registrado como «El custodio de la capilla de Pelor»"], "Spanish");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => /Recorded as/.test(document.querySelector(".cc-detail").textContent));
  assert((await said())[0].includes("The custodian of Pelor's chapel"), "English");
  await ctx.close();
});

// ── What is read and touched, whatever the window ───────────────────────────
await check("map · the zoom's hint never lies over an open card, beside an entry or alone, in both languages", async () => {
  for (const [width, height] of [[1024, 768], [1280, 800], [1366, 768]]) for (const lang of ["es-AR", "en"]) {
    const { ctx, page } = await open({ viewport: { width, height } }, "#/saved"), at = `${width} px, ${lang}`;
    await page.evaluate(l => localStorage.setItem("chronicle-lang", l), lang); await page.reload();
    await page.evaluate(() => { location.hash = "#/map"; }); await page.waitForSelector(".cc-marker"); await page.waitForTimeout(400);
    eq(await page.isVisible(".cc-zlabel"), true, `${at}: with no card the hint is there`);
    for (const hash of ["#/map/at/s11_04", "#/map/event/s11_04"]) {
      await page.evaluate(h => { location.hash = h; }, hash); await page.waitForSelector("[data-popup]"); await page.waitForTimeout(900);
      const over = await page.evaluate(() => { const l = document.querySelector(".cc-zlabel"); if (!l || !l.checkVisibility()) return 0; const a = l.getBoundingClientRect(); return [...document.querySelectorAll("[data-popup]")].filter(p => { const b = p.getBoundingClientRect(); return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }).length; });
      eq(over, 0, `${at}, ${hash}: the hint over the card`);
    }
    await ctx.close();
  }
});
await check("offline · on a first visit the note's button can be pressed beside the welcome, and the note covers nothing of the page", async () => {
  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [844, 390]]) {
    const { ctx, page } = await open({ viewport: { width, height }, hasTouch: true, isMobile: width !== 768 }, "#/now", { keepGuide: true }), at = `${width}×${height}`;
    await page.waitForSelector(".cc-welcome");
    await page.evaluate(() => { Object.defineProperty(navigator, "onLine", { configurable: true, get: () => false }); dispatchEvent(new Event("offline")); }); await page.waitForSelector(".cc-offline"); await page.waitForTimeout(400);
    const covered = await page.$$eval(".cc-offline button,.cc-welcome button,.cc-bottom a,.cc-bottom button", els => els.filter(e => e.checkVisibility()).map(e => { const r = e.getBoundingClientRect(); return [[.5, .5], [.1, .2], [.9, .8]].every(([x, y]) => { const t = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return t && (t === e || e.contains(t)); }) ? "" : e.textContent.trim(); }).filter(Boolean));
    eq(covered, [], `${at}: covered`);
    eq(await page.evaluate(() => document.querySelector(".cc-body").getBoundingClientRect().bottom <= document.querySelector(".cc-offline").getBoundingClientRect().top + 1), true, `${at}: the page ends where the note begins`);
    await page.locator(".cc-offline button").click(); await page.waitForSelector(".cc-offline", { state: "detached" });
    await ctx.close();
  }
});
await check("entries · every line under a title is as far from the next as the others, with a link in it or not", async () => {
  for (const size of [{ width: 390, height: 844 }, { width: 1366, height: 768 }]) for (const lang of ["es-AR", "en"]) {
    const { ctx, page } = await open(size.width < 720 ? { ...PHONE, viewport: size } : { viewport: size }, "#/saved");
    await page.evaluate(l => localStorage.setItem("chronicle-lang", l), lang); await page.reload();
    let wrapped = 0;
    for (const hash of ["#/quests/quest/cassandra", "#/arcs/arc/mortis-past", "#/arcs/arc/ereldra-ashardalon", "#/sessions/recap/12", "#/sessions/session/12"]) {
      await page.evaluate(h => { location.hash = h; }, hash); await page.waitForSelector(".cc-doc .cc-byline"); await page.waitForTimeout(350);
      const steps = await page.evaluate(() => { const e = [...document.querySelectorAll(".cc-doc .cc-arc-strip, .cc-doc .cc-byline")].find(x => x.checkVisibility()), ys = new Set(), w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode()) { if (w.currentNode.parentElement.closest(".cc-sr")) continue; const g = document.createRange(); g.selectNodeContents(w.currentNode); for (const r of g.getClientRects()) if (r.width > 2) ys.add(Math.round(r.top + r.height / 2)); } const y = [...ys].sort((a, b) => a - b); return y.slice(1).map((v, i) => v - y[i]).filter(v => v > 3); });
      wrapped += steps.length;
      assert(steps.every(s => s <= 24), `${size.width} px, ${lang}, ${hash}: 24 px at most from line to line: ${steps}`);
    }
    assert(wrapped, `${size.width} px, ${lang}: some of them take two lines`);
    await ctx.close();
  }
});
await check("text · notes and help lines stop at 80 characters on wide screens", async () => {
  const NOTES = ".cc-graph-hint,.cc-lore-foot,.cc-cal-kinds,.cc-hint,.cc-bt-card .cc-cmeta,.cc-plot-npcs li,.cc-mini-cap>span,.cc-relrow-b .cc-row-sub", seen = new Set();
  for (const [width, height] of [[1366, 768], [1920, 1080]]) for (const lang of ["es-AR", "en"]) {
    const { ctx, page } = await open({ viewport: { width, height } }, "#/saved");
    await page.evaluate(l => { localStorage.setItem("chronicle-lang", l); localStorage.setItem("chronicle-prefs", JSON.stringify({ view: "detailed" })); }, lang); await page.reload();     // the cards, which hold the longest lines
    for (const hash of ["#/saved", "#/characters/graph", "#/chronicle/calendar", "#/battles", "#/places/place/whitestone", "#/places/place/vasselheim", "#/chronicle/event/s1_02", "#/sessions/session/12", "#/sessions/recap/12"]) {
      await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(700);
      await page.evaluate(() => document.querySelectorAll(".cc-app details:not([open])").forEach(d => { d.open = true; })); await page.waitForTimeout(150);
      const r = await page.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.checkVisibility() && e.textContent.trim()).map(e => {
        const lines = {}, w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), g = document.createRange();
        while (w.nextNode()) { const t = w.currentNode; if (t.parentElement.closest(".cc-sr")) continue; for (let i = 0; i < t.length; i++) { g.setStart(t, i); g.setEnd(t, i + 1); const b = g.getClientRects()[0]; if (!b || !b.width) continue; const y = Math.round((b.top + b.height / 2) / 9), k = y in lines ? y : y - 1 in lines ? y - 1 : y; lines[k] = (lines[k] || 0) + 1; } }
        return [e.className || "li", Math.max(...Object.values(lines))]; }), NOTES);
      r.forEach(([c]) => seen.add(c.split(" ")[0]));
      eq(r.filter(([, n]) => n > 80), [], `${width} px, ${lang}, ${hash}: longer than 80 characters`);
    }
    await ctx.close();
  }
  assert(seen.size >= 7, `every kind of note was found: ${[...seen]}`);
});
await check("touch · names in a session's notes, in the graph's list and in a battle's rewards: 44 px, 8 px apart, on a tablet and a phone on its side", async () => {
  for (const [width, height] of [[768, 1024], [1024, 768], [844, 390]]) for (const [hash, box] of [["#/sessions/session/12/threads", ".cc-plot-npcs"], ["#/characters/graph", ".cc-galt"], ["#/battles/battle/hunt-for-elias", ".cc-bt-rewards"]]) {
    const { ctx, page } = await open({ viewport: { width, height }, hasTouch: true, isMobile: width === 844 }, hash), at = `${width} px, ${hash}`;
    await page.waitForSelector(box, { state: "attached" });
    if (box === ".cc-bt-rewards") await page.click(".cc-bt-tabs [data-tab=consequences]");     // the part of the page they are in
    await page.evaluate(() => document.querySelectorAll(".cc-app details:not([open])").forEach(d => { d.open = true; }));
    await page.setViewportSize({ width, height: 7000 }); await page.waitForTimeout(600);
    // The area that answers for each control, sampled every 3 px. A row that is all one link may touch the next
    // one, and may hold a second link in an area of its own (a reward: its scene, and who has it).
    const r = await page.evaluate(sel => { const S = 3, area = new Map(), cell = new Map(), name = e => e.textContent.trim().slice(0, 24);
      for (const box of document.querySelectorAll(sel)) { if (!box.checkVisibility()) continue; const b = box.getBoundingClientRect(); for (let y = Math.ceil((b.top - 15) / S) * S; y < b.bottom + 12; y += S) for (let x = Math.ceil(b.left / S) * S; x < b.right; x += S) { const t = document.elementFromPoint(x, y), c = t && t.closest("a[href],button"); if (!c || !box.contains(c)) continue; cell.set(`${x},${y}`, c); const a = area.get(c) || [x, y, x, y]; area.set(c, [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]); } }
      const H = c => area.get(c)[3] - area.get(c)[1] + S, W = c => area.get(c)[2] - area.get(c)[0] + S, row = c => H(c) >= 41 && W(c) > 190, near = new Set();
      for (const [k, a] of cell) { const [x, y] = k.split(",").map(Number); for (const [dx, dy] of [[3, 0], [6, 0], [0, 3], [0, 6]]) { const c = cell.get(`${x + dx},${y + dy}`); if (c && c !== a && !(row(a) && row(c)) && !(sel === ".cc-bt-rewards" && a.closest("li") === c.closest("li"))) near.add(`${name(a)} ~ ${name(c)}`); } }
      return { n: area.size, small: [...area.keys()].filter(c => H(c) < 41 || W(c) < 41).map(c => `${name(c)} ${W(c)}×${H(c)}`), near: [...near] }; }, box);
    assert(r.n > 1, `${at}: links found`);
    eq([r.small, r.near], [[], []], `${at}: [under 44 px, too close]`);
    await ctx.close();
  }
});
await check("a11y · with the system's own colours (forced-colors) what is chosen takes its colours for a selection", async () => {
  for (const [hash, size] of [["#/chronicle/calendar/d0040", [1366, 768]], ["#/quests", [1366, 768]], ["#/characters/graph", [1366, 768]], ["#/quests", [390, 844]]]) {
    const { ctx, page } = await open({ viewport: { width: size[0], height: size[1] }, forcedColors: "active", colorScheme: "dark" }, hash);
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => { const i = document.createElement("i"); i.style.cssText = "forced-color-adjust:none;background:Highlight;color:HighlightText"; document.body.append(i); const s = getComputedStyle(i), want = [s.backgroundColor, s.color];
      const els = [...document.querySelectorAll(".cc-app :is(button[aria-pressed=true]:not(.cc-partyrow),.cc-bn.is-on,.cc-btn.is-on,.cc-cal-cell.is-sel)")].filter(e => e.checkVisibility());
      return { n: els.length, bad: els.filter(e => getComputedStyle(e).backgroundColor !== want[0] || getComputedStyle(e).color !== want[1]).map(e => `${e.className}: ${e.textContent.trim().slice(0, 20)}`) }; });
    assert(r.n >= 2, `${hash}: chosen controls found (${r.n})`);
    eq(r.bad, [], `${size[0]} px, ${hash}: not in the system's selection colours`);
    await ctx.close();
  }
});

// ── The phone as Safari shows it: its bars always there (390×699 upright, 844×280 on its side), the notch at the sides, the keyboard over the page ──
const SAFARI = { ...PHONE, viewport: { width: 390, height: 699 } }, SIDEWAYS = { ...PHONE, viewport: { width: 844, height: 280 } };
const notch = async (ctx, page, { left = 47, right = 47, bottom = 20 } = {}) => (await ctx.newCDPSession(page)).send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 0, left, right, bottom, topMax: 0, leftMax: left, rightMax: right, bottomMax: bottom } });
await check("search · phone: with the keyboard over the page the last result can still be brought above it; a phone on its side gets the whole screen too", async () => {
  for (const [opts, keys] of [[SAFARI, 259], [SIDEWAYS, 0]]) {
    const { ctx, page } = await open(opts, "#/now"), low = opts === SIDEWAYS, { width, height } = opts.viewport;
    if (low) await notch(ctx, page);
    await page.locator("[aria-keyshortcuts*='K'], .cc-searchbtn").first().click(); await page.waitForSelector("[data-dialog=search]");
    await page.keyboard.type("dragon"); await page.waitForTimeout(300);
    // Safari's keyboard: the visual viewport shrinks, the page does not.
    await page.evaluate(h => { Object.defineProperty(visualViewport, "height", { configurable: true, get: () => h }); visualViewport.dispatchEvent(new Event("resize")); }, height - keys);
    const r = await page.evaluate(() => { const at = s => { const q = document.querySelector(s).getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); }, b = document.querySelector(".cc-sbody"); b.scrollTop = 1e6;
      return { panel: at(".cc-spanel"), body: b.clientHeight, back: at(".cc-sback"), field: at(".cc-spanel input"), last: Math.round([...b.querySelectorAll("[role=option]")].at(-1).getBoundingClientRect().bottom) }; });
    eq(r.panel, [0, 0, width, height], `${width}×${height}: the whole screen`);
    assert(r.last <= height - keys, `${width}×${height}: the last result ends at ${r.last}, over ${height - keys}`);
    assert(r.back[2] - r.back[0] >= 44 && r.back[3] - r.back[1] >= 44, `${width}×${height}: the way back ${r.back}`);
    if (low) assert(r.body >= 200 && r.back[0] >= 47 && r.field[2] <= width - 47, `on its side: ${JSON.stringify(r)}`);
    await page.evaluate(h => { Object.defineProperty(visualViewport, "height", { configurable: true, get: () => h }); visualViewport.dispatchEvent(new Event("resize")); }, height);
    eq(await page.evaluate(() => document.documentElement.style.getPropertyValue("--kb")), "0px", "the keyboard gone, so is its room");
    await ctx.close();
  }
});
await check("edges · phone on its side: every section and every kind of entry keeps clear of the notch, with no sideways scroll; upright neither", async () => {
  for (const opts of [SIDEWAYS, SAFARI]) {
    const { ctx, page } = await open(opts, "#/now"), low = opts === SIDEWAYS, bad = [];
    if (low) await notch(ctx, page);
    for (const hash of ["#/now", "#/chronicle", "#/chronicle/calendar", "#/sessions", "#/quests", "#/characters", "#/places", "#/arcs", "#/battles", "#/saved", "#/chronicle/event/s11_04", "#/sessions/session/17", "#/quests/quest/cassandra", "#/characters/character/sorfon", "#/places/place/vasselheim", "#/arcs/arc/sorfon-origin", "#/battles/battle/kraghammer-dragon"]) {
      await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(220);
      const r = await page.evaluate(() => { const box = [...document.querySelectorAll(".cc-doc,.cc-page")].find(e => e.getClientRects().length), q = box.getBoundingClientRect(), s = getComputedStyle(box), m = box.closest(".cc-scroll") || document.documentElement;
        return { in: [Math.round(q.left + parseFloat(s.paddingLeft)), Math.round(innerWidth - q.right + parseFloat(s.paddingRight))], over: m.scrollWidth - m.clientWidth }; });
      if (r.over > 0 || (low && Math.min(...r.in) < 47)) bad.push(`${hash} ${JSON.stringify(r)}`);
    }
    eq(bad, [], `${opts.viewport.width}×${opts.viewport.height}`);
    await ctx.close();
  }
});
await check("entries · a phone on its side: the head and every tab whole on the first screen; Back, the search and the star stay in sight, 44 px, as it is read; on a wide low window the site's bar stays", async () => {
  const { ctx, page } = await open(SIDEWAYS, "#/now"); await notch(ctx, page);
  for (const hash of ["#/characters/character/sorfon", "#/characters/character/elias", "#/sessions/session/17", "#/quests/quest/cassandra", "#/places/place/vasselheim", "#/arcs/arc/sorfon-origin", "#/battles/battle/kraghammer-dragon"]) {
    await page.evaluate(h => { location.hash = h; }, hash); await page.waitForFunction(h => location.hash === h && document.querySelector(".cc-doctabs"), hash); await page.waitForTimeout(260);
    const r = await page.evaluate(() => { const t = document.querySelector(".cc-doctabs").getBoundingClientRect(); return { top: !!document.querySelector(".cc-top").getClientRects().length, bottom: Math.round(t.bottom), tab: Math.round(document.querySelector(".cc-doctabs .cc-leaf").getBoundingClientRect().height) }; });
    assert(!r.top && r.bottom <= 280 && r.tab >= 44, `${hash}: ${JSON.stringify(r)}`);
  }
  await page.evaluate(() => { document.querySelector(".cc-detail").scrollTop = 400; }); await page.waitForTimeout(120);
  eq(await page.evaluate(() => [".cc-back", ".cc-docsearch", ".cc-docbar [aria-pressed]"].map(s => { const e = document.querySelector(".cc-docbar " + s.replace(".cc-docbar ", "")), q = e.getBoundingClientRect(), hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return q.height >= 44 && q.width >= 44 && q.top >= 0 && q.left >= 47 && e.contains(hit); })), [true, true, true], "[Back, the search, the star] in sight after reading on");
  await page.locator(".cc-docsearch").tap(); await page.waitForSelector("[data-dialog=search]"); await page.locator(".cc-sback").tap(); await page.waitForSelector("[data-dialog=search]", { state: "detached" });
  assert(await page.evaluate(() => document.activeElement.matches(".cc-docsearch")), "the search gives the focus back to its button");
  await page.locator(".cc-docbar .cc-back").tap(); await page.waitForFunction(() => !/battle\//.test(location.hash));
  await ctx.close();
  const wide = await open({ viewport: { width: 1180, height: 460 } }, "#/characters/character/sorfon"); await wide.page.waitForSelector(".cc-doctabs");
  eq(await wide.page.evaluate(() => [".cc-top", ".cc-docsearch"].map(s => !!(document.querySelector(s) || document.body.appendChild(new Image())).getClientRects().length)), [true, false], "wide and low: [the site's bar, a second search]");
  await wide.ctx.close();
});
await check("bar · the section on screen pressed again goes back to its top, without a step of its own; another section, and coming back, keep their place", async () => {
  const { ctx, page } = await open(SAFARI, "#/chronicle"), y = () => page.evaluate(() => Math.round(document.querySelector(".cc-main").scrollTop)), down = () => page.evaluate(() => { document.querySelector(".cc-main").scrollTop = 900; });
  await down(); await page.waitForTimeout(120);
  await page.locator(".cc-bottom a[href='#/quests']").tap(); await page.waitForTimeout(250); await page.locator(".cc-bottom a[href='#/chronicle']").tap(); await page.waitForTimeout(300);
  eq(await y(), 900, "come back to");
  const steps = await page.evaluate(() => history.length);
  await page.locator(".cc-bottom a[href='#/chronicle']").tap(); await page.waitForFunction(() => document.querySelector(".cc-main").scrollTop === 0, null, { timeout: 3000 });
  eq([await page.evaluate(() => history.length), await page.evaluate(() => location.hash)], [steps, "#/chronicle"], "pressed again: [steps, address]");
  // The name of the site, pressed at home, too.
  await page.locator(".cc-bottom a[href='#/now']").tap(); await page.waitForSelector(".cc-now"); await page.evaluate(() => { document.querySelector(".cc-main").scrollTop = 300; }); await page.waitForTimeout(120);
  await page.locator(".cc-brand").tap(); await page.waitForFunction(() => document.querySelector(".cc-main").scrollTop === 0, null, { timeout: 3000 });
  await ctx.close();
});
await check("scroll · desktop: closing an entry gives the list back at the place it was left, whichever card was opened", async () => {
  for (const [width, height, to] of [[1024, 768, 0], [1280, 800, 0], [1280, 800, 300]]) {
    const { ctx, page } = await open({ viewport: { width, height } }, "#/now"), moved = [];
    const sight = (v, h) => page.evaluate(([v, h]) => { const M = document.querySelector(".cc-main"); if (v != null) M.scrollTop = v; const m = M.getBoundingClientRect(), as = [...M.querySelectorAll("a[href]")].filter(a => { const q = a.getBoundingClientRect(); return q.height && q.top >= m.top && q.bottom <= m.bottom && /^#\/now\/[a-z]+\//.test(a.getAttribute("href")); });
      if (h) as.find(a => a.getAttribute("href") === h).click(); return [...new Set(as.map(a => a.getAttribute("href")))]; }, [v, h]);
    await sight(to); const at = await page.evaluate(() => Math.round(document.querySelector(".cc-main").scrollTop)); assert(to ? at > 200 : !at, `${width}×${height} scrolls to ${at}`);     // no further than the page is long
    const cards = (await sight(at)).filter((x, i, all) => i % Math.ceil(all.length / 7) === 0); assert(cards.length > 3, `${cards.length} cards`);
    for (const hash of cards) {
      await sight(at); await page.waitForTimeout(60); await sight(null, hash); await page.waitForSelector(".cc-doc-h"); await page.waitForTimeout(200);
      if (hash === cards[0]) await page.locator(".cc-docbar .cc-wide-only").click(); else await page.goBack();
      await page.waitForFunction(() => location.hash === "#/now"); await page.waitForTimeout(200);
      const y = await page.evaluate(() => Math.round(document.querySelector(".cc-main").scrollTop)); if (y !== at) moved.push(`${hash}: ${at} → ${y}`);
    }
    eq(moved, [], `${width}×${height}`);
    await ctx.close();
  }
});
await check("motion · what is opened can be read from its first frame, and no fade lies under another; the chosen tab's line slides within 200 ms; reduced motion moves nothing", async () => {
  const { ctx, page } = await open(SAFARI, "#/now");
  // The lowest strength (its own and its ancestors') `sel` has on screen in the 14 frames after `act`.
  const faint = (act, sel) => page.evaluate(async ([act, sel]) => { const was = document.querySelector(sel); act.startsWith("#") ? (location.hash = act) : document.querySelector(act).click(); let low = 9;
    for (let i = 0; i < 14; i++) { await new Promise(r => requestAnimationFrame(r)); const e = [...document.querySelectorAll(sel)].find(x => x.getClientRects().length); if (!e || (i < 3 && e === was)) continue; let o = 1; for (let n = e; n; n = n.parentElement) o *= +getComputedStyle(n).opacity; low = Math.min(low, o); } return +low.toFixed(2); }, [act, sel]);
  for (const [act, sel, what] of [["#/chronicle", ".cc-page .cc-group", "a section"], ["#/quests/quest/cassandra", ".cc-doc-h", "an entry"], ["#/quests/quest/ashardalon", ".cc-detail .cc-leafp", "an entry from another"], [".cc-doctabs .cc-leaf:nth-child(2)", ".cc-detail .cc-leafp", "a tab"], ["#/places/place/vasselheim/notes", ".cc-detail .cc-leafp details[open]>:not(summary), .cc-detail .cc-leafp", "a tab with a fold"], ["#/quests", ".cc-page .cc-qt", "back in the list"], ["#/characters/character/sorfon/relations", ".cc-mm-sky", "the small map of ties"], [".cc-mm-k", ".cc-mm-sky", "everyone on it"], ["#/characters", ".cc-page .cc-pl", "the directory"]]) {
    const low = await faint(act, sel); assert(low >= (/^#\/\w+$/.test(act) ? 1 : .5) && low <= 1, `${what}: down to ${low}`); await page.waitForTimeout(260);      // a section is there at once
  }
  const slide = () => page.evaluate(async () => { [...document.querySelectorAll(".cc-doctabs .cc-leaf:not(.is-on)")].pop().click(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return document.getAnimations().filter(a => a.effect.pseudoElement === "::after" && a.effect.target.matches(".cc-leaf.is-on")).map(a => a.effect.getTiming().duration); });
  await page.evaluate(() => { location.hash = "#/characters/character/sorfon"; }); await page.waitForSelector(".cc-doctabs"); await page.waitForTimeout(300);
  eq(await slide(), [200], "the line under the chosen tab");
  await page.waitForTimeout(300); await page.emulateMedia({ reducedMotion: "reduce" });
  eq(await slide(), [], "reduced motion");
  await ctx.close();
});

await check("no console errors or page errors", async () => { eq(errors, [], "errors"); }, { always: true });

await browser.close();
server.close();
const failed = results.filter(r => r[0] === "FAIL");
console.log(`\n${results.length - failed.length}/${results.length} browser checks passed · screenshots in test-results/`);
process.exit(failed.length ? 1 : 0);
