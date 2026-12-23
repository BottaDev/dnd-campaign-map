// Browser tests of the campaign calendar (the Chronicle's calendar mode and the commitment pages) — run by
// tests/browser/features.mjs (npm run test:browser / test:features). Real page, real campaign data; commitments come
// from fixtures served through page.route (data/ is never written). Desktop 1280 px and phone 375 px, keyboard path,
// deep links, Back, language switch, a missing/empty commitments file. Screenshots → test-results/calendar-*.png.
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

// What the page should show, from the data itself (it grows with every session).
const events = JSON.parse(fs.readFileSync(path.join(ROOT, "data/events.json"), "utf8"));
const onDay = d => events.filter(e => e.campaignDay === d);
const CUR = 40;
const sessionsOn40 = [...new Set(onDay(CUR).map(e => e.session))];
const ev = id => { const e = events.find(x => x.id === id); if (!e) throw new Error(`fixture event ${id} is gone`); return e; };
// Commitments fixture on real events (content decision D2 is still open: nothing of this is in data/).
const SET = ev("s15_10");
ev("s8_01"); ev("s13_04");
const COMMITMENTS = [
  { id: "fx-terms", title: "Fixture: answer within a day", status: "pending", responsibleIds: ["ereldra"], setBy: { eventId: SET.id, personId: "ashardalon" },
    deadline: { after: { amount: 24, unit: "hour" }, precision: "exact", text: "within 24 hours" }, npcIds: ["pike"] },
  { id: "fx-limbo", title: "Fixture: before the soul moves on", status: "fulfilled", setBy: { eventId: "s8_01" },
    deadline: { after: { amount: 10, unit: "day" }, precision: "approximate" }, resolution: { eventId: "s13_04" }, characterIds: ["mortis"] },
  { id: "fx-lost", title: "Fixture: nobody knows how it ended", status: "unknown", deadline: { precision: "unknown" }, characterIds: ["sorfon"] },
];

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge", headless: true });
const results = [], errors = [];
async function check(name, fn) {
  try { await fn(); results.push(["ok", name]); console.log(`ok   ${name}`); }
  catch (e) { results.push(["FAIL", name, e.message]); console.log(`FAIL ${name}\n     ${e.message.split("\n")[0]}`); }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => assert(JSON.stringify(a) === JSON.stringify(b), `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

// commitments: an array (the fixture), "404", or "empty".
async function open(viewport, hash, { commitments = COMMITMENTS, lang = "es-AR", filters = null } = {}) {
  const ctx = await browser.newContext({ viewport, serviceWorkers: "block", ...(viewport.width < 720 ? { hasTouch: true, isMobile: true } : {}) });
  await ctx.addInitScript(([lg, f]) => {
    try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed");
      if (!localStorage.getItem("chronicle-lang")) localStorage.setItem("chronicle-lang", lg);
      if (f) sessionStorage.setItem("chronicle-filters", JSON.stringify(f)); } catch (e) {}
  }, [lang, filters]);
  await ctx.route("**/data/commitments.json", route => commitments === "404" ? route.fulfill({ status: 404, body: "not found" })
    : route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(commitments === "empty" ? [] : commitments) }));
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`${hash}: ${e.message}`));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(`${hash}: ${m.text()}`); });
  page.on("response", r => { if (r.status() >= 400 && !/favicon.ico$|commitments\.json$/.test(r.url())) errors.push(`${hash}: ${r.status()} ${r.url()}`); });
  await page.goto(BASE + (hash || ""));
  await page.waitForSelector(".cc-page, .cc-doc", { timeout: 15000 });
  return { ctx, page };
}
const hash = page => page.evaluate(() => location.hash);
const histLen = page => page.evaluate(() => history.length);
// Visible text with the page's non-breaking spaces (metaLine) read as plain ones.
const text = async (page, sel) => (await page.textContent(sel)).replace(/\u00a0/g, " ");
const cards = (page, scope) => page.locator(`${scope || ".cc-cal-day"} .cc-card`).count();
const shot = (page, name) => page.screenshot({ path: path.join(OUT, `calendar-${name}.png`), fullPage: false });
const goto = async (page, h) => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForFunction(x => location.hash === x, h); };

const DESK = { width: 1280, height: 900 }, PHONE = { width: 375, height: 812 };

await check("desktop · the mode switch opens the calendar: agenda by default, the current date selected", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle");
  await page.click(".cc-modes button:has-text('Calendario')");
  await page.waitForSelector(".cc-cal");
  eq(await hash(page), "#/chronicle/calendar", "route");
  eq(await page.getAttribute(".cc-modes button:has-text('Calendario')", "aria-pressed"), "true", "switch pressed");
  eq(await page.getAttribute(".cc-cal", "data-cal-view"), "agenda", "agenda is the default while D1 is open");
  assert((await page.textContent(".cc-cal-now")).includes(`Día ${CUR}`), "current date line");
  eq(await page.locator(".cc-cal-row.is-sel .cc-cal-dn").textContent(), `Día ${CUR}`, "current day selected");
  eq(await cards(page), onDay(CUR).length, "the day's events, every one");
  eq(await page.locator(".cc-cal-day details.cc-cal-sess").count(), sessionsOn40.length, "one group per session told that day");
  const folds = await page.$$eval(".cc-cal-day details.cc-cal-sess", ds => ds.map(d => d.open));
  eq(folds[folds.length - 1], true, "the latest session's group is open");
  assert((await text(page, ".cc-cal-day details.cc-cal-sess summary")).includes("jugada el"), "real date said as played");
  const gaps = await page.$$eval(".cc-cal-gap", g => g.map(x => x.textContent));
  assert(gaps.includes("Días 30–31: sin registro") && gaps.includes("Días 36–37: sin registro"), `gaps: ${gaps}`);
  eq(await page.locator(".cc-results-t").count() > 0, true, "the Chronicle's toolbar stays");
  await shot(page, "desktop-agenda");
  await ctx.close();
});

await check("desktop · selecting a day replaces the URL; an event opens beside the calendar; Back returns to that day", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/calendar");
  const before = await histLen(page);
  await page.click(".cc-cal-row a:has-text('Día 26')");
  await page.waitForFunction(() => location.hash === "#/chronicle/calendar/d0026");
  eq(await histLen(page), before, "replace, not push");
  eq(await cards(page), onDay(26).length, "only day 26's events");
  const first = onDay(26)[0].id;
  await page.click(`.cc-cal-day .cc-card[data-ev="${first}"]`);
  await page.waitForFunction(id => location.hash === `#/chronicle/event/${id}`, first);
  await page.waitForSelector(".cc-detail .cc-doc-h");
  assert(await page.isVisible(".cc-cal"), "the calendar stays on the left page beside the entry");
  eq(await page.locator(".cc-cal-row.is-sel .cc-cal-dn").textContent(), "Día 26", "still day 26");
  const link = page.locator(".cc-detail .cc-actrow a.cc-act:has-text('Ver en el calendario')");
  eq(await link.getAttribute("href"), "#/chronicle/calendar/d0026", "the event's action links its day");
  await shot(page, "desktop-beside");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/chronicle/calendar/d0026");
  assert(await page.isVisible(".cc-cal-day"), "back on the day");
  await ctx.close();
});

await check("desktop · month grid: provisional note, keyboard path (arrows, Home/End, PgUp/PgDn, Enter), current date", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/calendar/d0026");
  await page.click(".cc-cal-views button:has-text('Mes')");
  await page.waitForSelector(".cc-cal-grid[role=grid]");
  assert(await page.isVisible(".cc-cal-note.is-provisional"), "the definition is not confirmed: said so");
  eq(await page.textContent(".cc-cal-mh"), "Horisal 867", "day 26's month");
  eq(await page.getAttribute('.cc-cal-cell[data-day="26"]', "tabindex"), "0", "roving tabindex on the selected day");
  eq(await page.locator('.cc-cal-cell[tabindex="0"]').count(), 1, "one tab stop");
  eq(await page.locator('.cc-cal-cell[data-day="26"] .cc-cal-cn').textContent(), String(onDay(26).length), "count badge");
  assert(/acontecimiento/.test(await page.getAttribute('.cc-cal-cell[data-day="26"]', "aria-label")), "the count is in the label");
  await page.focus('.cc-cal-cell[data-day="26"]');
  const active = () => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-day"));
  await page.keyboard.press("ArrowRight"); eq(await active(), "27", "→");
  await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowUp"); eq(await active(), "19", "↑ a week");
  await page.keyboard.press("End"); eq(await active(), "29", "End");
  await page.keyboard.press("Home"); eq(await active(), "1", "Home");
  await page.keyboard.press("End"); await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => document.querySelector(".cc-cal-mh").textContent === "Misuthar 867");
  eq(await active(), "30", "→ past the month's end goes to the next month");
  await page.keyboard.press("PageUp"); eq(await page.textContent(".cc-cal-mh"), "Horisal 867", "PgUp"); eq(await active(), "1", "same date");
  await page.keyboard.press("Shift+PageDown"); eq(await page.textContent(".cc-cal-mh"), "Horisal 868", "Shift+PgDn = a year");
  await page.keyboard.press("Shift+PageUp"); await page.keyboard.press("PageDown");
  eq(await page.textContent(".cc-cal-mh"), "Misuthar 867", "back"); eq(await active(), "30", "1 Misuthar");
  for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowRight");
  eq(await active(), String(CUR), "day 40 = 11 Misuthar in the canon definition");
  const before = await histLen(page);
  await page.keyboard.press("Enter");
  await page.waitForFunction(n => location.hash === `#/chronicle/calendar/d00${n}`, CUR);
  eq(await histLen(page), before, "Enter selects (replace)");
  eq(await page.getAttribute(`.cc-cal-cell[data-day="${CUR}"]`, "aria-current"), "date", "current date marked");
  eq(await cards(page, ".cc-cal-month .cc-cal-day"), onDay(CUR).length, "its panel under the grid");
  await shot(page, "desktop-month");
  await page.click(".cc-cal-mhead button[aria-label='Mes anterior']");
  eq(await page.textContent(".cc-cal-mh"), "Horisal 867", "‹");
  await page.click(".cc-cal-today");
  eq(await page.textContent(".cc-cal-mh"), "Misuthar 867", "Current date brings the month back");
  await page.click(".cc-cal-mhead button[aria-label='Año siguiente']");
  assert(await page.isVisible(".cc-cal-month .cc-empty"), "an empty month says so");
  await page.click(".cc-cal-month .cc-empty .cc-linkbtn");
  eq(await page.textContent(".cc-cal-mh"), "Misuthar 867", "…and leads to the nearest month with records");
  await ctx.close();
});

await check("desktop · deep links: a day, a month, an invalid key; back to the timeline keeps Day/Session", async () => {
  let { ctx, page } = await open(DESK, "#/chronicle/calendar/d0039");
  eq(await page.locator(".cc-cal-row.is-sel .cc-cal-dn").textContent(), "Día 39", "d0039");
  eq(await cards(page), onDay(39).length, "day 39");
  await ctx.close();
  ({ ctx, page } = await open(DESK, "#/chronicle/calendar/m0867-01"));
  eq(await page.getAttribute(".cc-cal", "data-cal-view"), "month", "a month link opens the month");
  eq(await page.textContent(".cc-cal-mh"), "Horisal 867", "m0867-01");
  assert(await page.isVisible(".cc-cal-pick"), "no day selected yet");
  await page.click(".cc-cal-views button:has-text('Agenda')");
  await page.waitForFunction(() => location.hash === "#/chronicle/calendar");
  await ctx.close();
  ({ ctx, page } = await open(DESK, "#/chronicle/calendar/zzz"));
  await page.waitForFunction(() => location.hash === "#/chronicle/calendar");
  assert(await page.isVisible(".cc-cal"), "an unknown key falls back to the calendar");
  await page.click(".cc-modes button:has-text('Cronología')");
  await page.waitForFunction(() => location.hash === "#/chronicle");
  await page.waitForSelector(".cc-group");
  await page.click(".cc-results button:has-text('Sesión')"); await page.waitForSelector(".cc-group");
  await page.click(".cc-results button:has-text('Día')"); await page.waitForSelector(".cc-group");
  eq(await page.locator(".cc-cal").count(), 0, "the timeline is back, untouched");
  await ctx.close();
});

await check("desktop · filters apply to the calendar; a day they empty says so", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/calendar", { filters: { session: "8" } });
  assert((await page.textContent(".cc-cal-day")).includes("Los filtros ocultan"), "day 40 hidden by the session filter");
  await page.click(".cc-cal-row a:has-text('Día 32')");
  await page.waitForFunction(() => location.hash === "#/chronicle/calendar/d0032");
  eq(await cards(page), onDay(32).filter(e => e.session === 8).length, "only session 8's events");
  await ctx.close();
});

await check("desktop · language switch keeps the day; English texts; month names stay", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/calendar/d0026");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  eq(await hash(page), "#/chronicle/calendar/d0026", "route kept");
  assert((await page.textContent(".cc-cal-now")).includes("Campaign's current date: Day 40"), "English");
  eq(await page.locator(".cc-modes button[aria-pressed=true]").textContent(), "Calendar", "mode label");
  assert((await page.textContent(".cc-cal-day")).includes("26 Horisal 867"), "recorded date verbatim");
  await ctx.close();
});

await check("desktop · commitments (fixture): page, state, favourite and history, blocks on event/person/session, search", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/commitment/fx-terms");
  await page.waitForSelector(".cc-detail .cc-doc-h");
  eq(await page.textContent(".cc-detail .cc-doc-h"), COMMITMENTS[0].title, "title");
  assert((await page.textContent(".cc-detail .cc-badge")).includes("Pendiente"), "status badge");
  const facts = await page.textContent(".cc-detail .cc-facts");
  assert(facts.includes("Según la fuente: «within 24 hours»"), "the source's wording");
  assert(facts.includes("Plazo≈ Día 41") && facts.includes("Vence al día siguiente; la hora no está registrada"), `no hours counted down: ${facts}`);
  eq(await page.$$eval(".cc-detail .cc-fact", fs => fs.slice(0, 2).map(f => [f.querySelector("dt").textContent, f.querySelector("dd a").getAttribute("href").split("/").pop()])),
    [["Responsable", "ereldra"], ["Lo exige", "ashardalon"]], "who must keep it, who imposes it");
  eq(await page.$$eval(".cc-detail .cc-commit .cc-chips a", as => as.map(a => a.getAttribute("href").split("/").pop())), ["pike"], "the chips are only who else is involved");
  await shot(page, "desktop-commitment");
  // Favourites and recently viewed keep commitment entries.
  await page.click(".cc-detail .cc-favbtn");
  await page.waitForFunction(() => /commitment/.test(localStorage.getItem("chronicle-favorites") || ""));
  await page.waitForFunction(() => /fx-terms/.test(localStorage.getItem("chronicle-recent") || ""), null, { timeout: 5000 });
  await goto(page, "#/saved");
  await page.waitForSelector(".cc-page a[href*='commitment/fx-terms']");
  await goto(page, `#/chronicle/event/${SET.id}`);
  await page.waitForSelector(".cc-detail .cc-xblocks");
  assert((await page.textContent(".cc-detail .cc-xblocks")).includes(COMMITMENTS[0].title), "the event lists its commitment");
  await goto(page, "#/characters/character/mortis");
  await page.waitForSelector(".cc-detail .cc-xblocks");
  assert((await page.textContent(".cc-detail .cc-xblocks")).includes("Cumplido"), "the person lists theirs with state");
  await goto(page, "#/characters/character/ereldra");
  await page.waitForSelector(".cc-detail .cc-xblocks .cc-cal-block");
  assert((await page.textContent(".cc-detail .cc-cal-block")).includes(COMMITMENTS[0].title), "whoever is responsible lists it too");
  await goto(page, "#/chronicle/commitment/fx-lost");
  await page.waitForFunction(() => /nobody knows/.test((document.querySelector(".cc-detail .cc-doc-h") || {}).textContent || ""));
  assert((await page.textContent(".cc-detail .cc-badge")).includes("Estado desconocido"), "an unknown status says so");
  assert((await page.textContent(".cc-detail .cc-facts")).includes("Sin plazo conocido"), "an unknown deadline too");
  await goto(page, "#/sessions/session/8");
  await page.waitForSelector(".cc-detail .cc-xblocks");
  assert((await text(page, ".cc-detail .cc-xblocks")).includes("Días 32–35 · 4 días"), "a session's time in the story");
  await goto(page, "#/chronicle");
  await page.waitForSelector(".cc-page");
  await page.keyboard.press("Control+k");
  await page.fill("[data-dialog=search] input", "Fixture answer");
  await page.waitForSelector("[data-dialog=search] a[href*='commitment/fx-terms']");
  await ctx.close();
});

await check("desktop · a missing (404) or empty commitments file: the calendar works, no commitment anywhere", async () => {
  for (const c of ["404", "empty"]) {
    const { ctx, page } = await open(DESK, `#/chronicle/event/${SET.id}`, { commitments: c });
    await page.waitForSelector(".cc-detail .cc-doc-h");
    eq(await page.locator(".cc-detail .cc-cal-block").count(), 0, `${c}: no commitments block`);
    await goto(page, "#/chronicle/calendar");
    await page.waitForSelector(".cc-cal-day");
    eq(await cards(page), onDay(CUR).length, `${c}: day ${CUR}`);
    await goto(page, "#/chronicle/commitment/fx-terms");
    await page.waitForSelector(".cc-detail .cc-notfound");
    await ctx.close();
  }
});

await check("phone 375 · agenda, 44 px targets, no sideways scroll; an event full screen and Back to the day", async () => {
  const { ctx, page } = await open(PHONE, "#/chronicle/calendar");
  await page.waitForSelector(".cc-cal-day");
  eq(await page.getAttribute(".cc-cal", "data-cal-view"), "agenda", "agenda on phones");
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  assert(sw <= 375, `no sideways scroll (${sw}px)`);
  const small = await page.$$eval(".cc-cal-dayl, .cc-cal-views button, .cc-cal-today", els => els.map(e => e.getBoundingClientRect().height).filter(x => x < 44));
  eq(small, [], "touch targets ≥ 44 px");
  await shot(page, "phone-agenda");
  await page.tap(".cc-cal-row a:has-text('Día 29')");
  await page.waitForFunction(() => location.hash === "#/chronicle/calendar/d0029");
  const id = onDay(29)[0].id;
  await page.tap(`.cc-cal-day .cc-card[data-ev="${id}"]`);
  await page.waitForFunction(x => location.hash === `#/chronicle/event/${x}`, id);
  await page.waitForSelector(".cc-doc-h");
  assert(!(await page.isVisible(".cc-cal")), "the entry replaces the list on phones");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/chronicle/calendar/d0029");
  await page.waitForSelector(".cc-cal-row.is-sel");
  eq(await page.locator(".cc-cal-row.is-sel .cc-cal-dn").textContent(), "Día 29", "back on day 29");
  await page.tap(".cc-cal-views button:has-text('Mes')");
  await page.waitForSelector(".cc-cal-grid");
  const cells = await page.$$eval(".cc-cal-cell", els => els.map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  assert(cells.every(([w, h]) => w >= 40 && h >= 44), `grid cells fit: ${JSON.stringify(cells.slice(0, 2))}`);
  const sw2 = await page.evaluate(() => document.documentElement.scrollWidth);
  assert(sw2 <= 375, `month: no sideways scroll (${sw2}px)`);
  assert(!(await page.isVisible(".cc-cal-keys")), "no keyboard hint on a phone");
  await shot(page, "phone-month");
  await ctx.close();
});

await check("no page errors", async () => { eq(errors, [], "errors"); });

await browser.close();
server.close();
const failed = results.filter(r => r[0] !== "ok");
console.log(`\n${results.length - failed.length}/${results.length} calendar checks passed`);
process.exit(failed.length ? 1 : 0);
