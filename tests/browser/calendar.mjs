// Browser tests of the campaign calendar (the Chronicle's calendar mode and the commitment pages) — run by
// tests/browser/features.mjs (npm run test:browser / test:features). Real page, real campaign data; commitments come
// from fixtures served through page.route (data/ is never written). Desktop 1280 px and phone 375 px, keyboard path,
// deep links, Back, language switch, a missing/empty commitments file. The calendar definition is the shipped one unless
// a check asks for the other state (`confirmed`). Screenshots → test-results/calendar-*.png.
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

// What the page should show, from the data itself (it grows with every session).
const events = dataJson("events.json");
const onDay = d => events.filter(e => e.campaignDay === d);
const CUR = 40;
const sessionsOn40 = [...new Set(onDay(CUR).map(e => e.session))];
const ev = id => { const e = events.find(x => x.id === id); if (!e) throw new Error(`fixture event ${id} is gone`); return e; };
// Commitments fixture on real events: the states the real commitments do not have (nothing of this is in data/).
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
async function check(name, fn, { always } = {}) {
  if (!always && !myTurn()) return;
  try { await fn(); results.push(["ok", name]); console.log(`ok   ${name}`); }
  catch (e) { results.push(["FAIL", name, e.message]); console.log(`FAIL ${name}\n     ${e.message.split("\n")[0]}`); }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => assert(JSON.stringify(a) === JSON.stringify(b), `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

// commitments: an array (the fixture), "404", or "empty". events: a changed copy of the campaign's. confirmed: the
// calendar definition's state, when the check needs the one that is not shipped.
async function open(viewport, hash, { commitments = COMMITMENTS, lang = "es-AR", filters = null, events: evs = null, confirmed = null, touch = viewport.width < 720 } = {}) {
  const ctx = await browser.newContext({ viewport, serviceWorkers: "block", ...(touch ? { hasTouch: true, isMobile: true } : {}) });
  await ctx.addInitScript(([lg, f]) => {
    try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed");
      if (!localStorage.getItem("chronicle-lang")) localStorage.setItem("chronicle-lang", lg);
      if (f) sessionStorage.setItem("chronicle-filters", JSON.stringify(f)); } catch (e) {}
  }, [lang, filters]);
  await ctx.route("**/data/commitments.json", route => commitments === "404" ? route.fulfill({ status: 404, body: "not found" })
    : route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(commitments === "empty" ? [] : commitments) }));
  if (evs) await ctx.route("**/data/events.json", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(evs) }));
  if (confirmed != null) await ctx.route("**/js/chronicle-calendar.js", route => {
    const src = fs.readFileSync(path.join(ROOT, "js/chronicle-calendar.js"), "utf8"), out = src.replace(/confirmed: (true|false),/, `confirmed: ${confirmed},`);
    if (!/confirmed: (true|false),/.test(src)) throw new Error("the definition's confirmed flag is gone");
    return route.fulfill({ status: 200, contentType: TYPES[".js"], body: out });
  });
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
// The same without what only the eye gets (aria-hidden): a shortened fact as a screen reader says it, whole.
const aloud = (page, sel) => page.$eval(sel, e => { const c = e.cloneNode(true); c.querySelectorAll("[aria-hidden=true]").forEach(x => x.remove()); return c.textContent.replace(/\s+/g, " ").trim(); });
// A day's events, listed as cards or — a day with many — one line each.
const cards = (page, scope) => page.locator(`${scope || ".cc-cal-day"} [data-ev]`).count();
const folds = page => page.$$eval(".cc-cal-day details.cc-cal-sess", ds => ds.map(d => [d.open, +(d.querySelector(".cc-cal-sl").textContent.match(/\d+/) || [])[0]]));
const shot = (page, name) => page.screenshot({ path: path.join(OUT, `calendar-${name}.png`), fullPage: false });
// Whether the chosen day (the page's one [data-reveal]) is on screen, clear of the sticky bar.
const chosenInView = page => page.waitForFunction(() => {
  const all = document.querySelectorAll(".cc-cal [data-reveal]"); if (all.length !== 1) return false;
  const r = all[0].getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return r.top >= 0 && r.bottom <= innerHeight && !!hit && (all[0].contains(hit) || hit.contains(all[0]));
}, null, { timeout: 3000 }).then(() => true, () => false);
const scroller = page => page.evaluateHandle(() => { let e = document.querySelector(".cc-cal"); while (e && !(e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; return e || document.scrollingElement; });
// The agenda, whichever view the calendar opened with.
const agenda = async page => {
  await page.waitForSelector(".cc-cal");
  if (await page.getAttribute(".cc-cal", "data-cal-view") !== "agenda") await page.click(".cc-cal-views button:has-text('Agenda')");
  await page.waitForSelector(".cc-cal-agenda");
};
const goto = async (page, h) => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForFunction(x => location.hash === x, h); };

const DESK = { width: 1280, height: 900 }, PHONE = { width: 375, height: 812 };

await check("desktop · the mode switch opens the calendar on the current date: the month, and the agenda beside it", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle");
  await page.click(".cc-modes button:has-text('Calendario')");
  await page.waitForSelector(".cc-cal");
  eq(await hash(page), "#/chronicle/calendar", "route");
  eq(await page.getAttribute(".cc-modes button:has-text('Calendario')", "aria-pressed"), "true", "switch pressed");
  eq(await page.getAttribute(".cc-cal", "data-cal-view"), "month", "a confirmed calendar opens on the month where there is room");
  assert((await text(page, ".cc-cal-now")).includes(`Día ${CUR} · 11 Misuthar 867`), "current date line, with its real date");
  eq(await page.locator(".cc-cal-cell.is-sel").getAttribute("data-day"), String(CUR), "current day selected");
  await agenda(page);
  eq(await page.locator(".cc-cal-row.is-sel .cc-cal-dn").textContent(), `Día ${CUR}`, "current day selected");
  eq(await cards(page), onDay(CUR).length, "the day's events, every one");
  eq(await page.locator(".cc-cal-day details.cc-cal-sess").count(), sessionsOn40.length, "one group per session told that day");
  eq((await folds(page)).map(f => f[1]), [...sessionsOn40].sort((a, b) => b - a), "the latest session first");
  const days = await page.$$eval(".cc-cal-row .cc-cal-dn", ds => ds.map(d => +d.textContent.match(/\d+/)[0]));
  eq(days, [...days].sort((a, b) => b - a), "newest day first");
  assert(/Jugada el 10 dic 2026, 17 acontecimientos/.test(await aloud(page, ".cc-cal-day details.cc-cal-sess summary")), "real date said as played");
  eq(await page.$eval(".cc-cal-day details.cc-cal-sess summary", s => [...s.querySelectorAll(".cc-fact-v")].map(f => f.textContent)), ["10 dic 2026", "17"], "and shown with its icon, in few characters");
  eq(await page.$$eval(".cc-cal-gap", g => g.map(x => x.textContent.replace(/\u00a0/g, " "))),
    ["Días 36–37: sin registro · Sesión 9 sin crónica", "Días 30–31: sin registro · Sesiones 3–7 sin crónica", "Días 27–28: sin registro · entre las sesiones 1 y 2"], "gaps, with what the session numbers tell");
  eq(await page.locator(".cc-results-t").count() > 0, true, "the Chronicle's toolbar stays");
  await shot(page, "desktop-agenda");
  await ctx.close();
});

// Day 40 holds 66 events of six sessions: an index first, then one line per event under its scene.
await check("a day with many events opens as an index: sessions folded with their places, then scenes of one-line events; a light one as cards", async () => {
  for (const size of [DESK, PHONE]) {
    const { ctx, page } = await open(size, "#/chronicle/calendar"), last = Math.max(...sessionsOn40), its = onDay(CUR).filter(e => e.session === last);
    await agenda(page);
    eq((await folds(page)).filter(f => f[0]), [], "every session folded");
    const first = page.locator(".cc-cal-day details.cc-cal-sess").first();
    assert((await text(page, ".cc-cal-day details.cc-cal-sess .cc-cal-where")).includes("Templo de Sarenrae"), "folded, it says where it took place");
    eq(await page.locator(".cc-cal-day").evaluate(e => e.offsetHeight < 1000), true, "the whole day in about a screen");
    await first.locator("summary").click(); await page.waitForSelector(".cc-cal-day details.cc-cal-sess[open]");
    eq(await first.locator("[data-ev]").evaluateAll(as => as.map(a => a.dataset.ev)), its.map(e => e.id), "its events in the order recorded");
    eq([await first.locator(".cc-card").count(), await first.locator(".cc-cal-where").isVisible()], [0, false], "lines, not cards; the places now stand over their scenes");
    const scenes = await first.locator(".cc-cal-scene").evaluateAll(ss => ss.map(s => [s.querySelector("h3").textContent.replace(/\u00a0/g, " "), s.querySelectorAll("[data-ev]").length]));
    eq(scenes.reduce((n, s) => n + s[1], 0), its.length, "each event in one scene");
    eq(scenes[0], ["Templo de Sarenrae · Ereldra, Mortis", 1], "the place and who was there");
    assert(scenes.some(s => s[0].endsWith(" · Ayante, Sorfon")), "the other half of the party in its own");
    assert(/Encuentro/.test(await first.locator("[data-ev]").first().textContent()), "the kind of event in words, for a screen reader too");
    const low = await first.locator("[data-ev], summary").evaluateAll(as => as.map(a => a.offsetHeight).filter(x => x < 44)); eq(low, [], "44 px each");
    await shot(page, `${size === DESK ? "desktop" : "phone"}-dense`);
    await page.evaluate(() => { location.hash = "#/chronicle/calendar/d0026"; }); await page.waitForSelector('.cc-cal-day[data-day="26"] .cc-card');
    eq(await cards(page, ".cc-cal-day details[open]"), onDay(26).length, "a light day: open, as cards");
    await ctx.close();
  }
});

await check("desktop · selecting a day replaces the URL; an event opens beside the calendar; Back returns to that day", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/calendar");
  await agenda(page);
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

await check("desktop · agenda: a day inside a gap opens there; a day not reached and one before the record say so", async () => {
  const at = async (key, says, row) => {
    const { ctx, page } = await open(DESK, `#/chronicle/calendar/${key}`);
    await agenda(page);
    eq(await page.locator(".cc-cal-row.is-sel").count(), 1, `${key}: one row chosen`);
    eq(await page.textContent(".cc-cal-row.is-sel .cc-cal-day > .cc-muted"), says, key);
    assert((await text(page, ".cc-cal-row.is-sel")).startsWith(row), `${key}: opened in its place`);
    assert(await chosenInView(page), `${key}: in view`);
    await ctx.close();
  };
  await at("d0036", "La crónica no registra acontecimientos este día.", "Días 36–37: sin registro");
  await at("d0041", "La historia todavía no llegó a este día.", "Día 41");
  await at("d0099", "La historia todavía no llegó a este día.", "Día 99");
  await at("d0003", "Antes del primer registro de la crónica.", "Día 3");
});

await check("desktop · an event over several days and one without a date (fixture)", async () => {
  const long = onDay(29).slice(-1)[0], evs = events.map(e => e.id === long.id ? { ...e, campaignDayEnd: 30 } : e).concat({ id: "fx-undated", session: 5, title: "Fixture: when was it?", summary: "No day known." });
  const { ctx, page } = await open(DESK, "#/chronicle/calendar/d0030", { events: evs });
  await agenda(page);
  eq(await page.textContent(".cc-cal-row.is-sel .cc-cal-n"), "1 acontecimiento en curso", "never “0 events” while one goes on");
  eq(await page.$$eval(".cc-cal-day .cc-cal-under .cc-card", cs => cs.map(c => c.dataset.ev)), [long.id], "listed as under way");
  eq(await page.locator(".cc-cal-day > .cc-muted").count(), 0, "a day with something under way is not “no record”");
  assert((await text(page, ".cc-cal-under .cc-card")).includes("Días 29–30"), "with its days");
  assert((await page.textContent(".cc-cal-undated summary")).includes("1 acontecimiento sin fecha conocida"), "the undated ones apart");
  await page.click(".cc-cal-undated summary");
  assert(await page.isVisible('.cc-cal-undated .cc-card[data-ev="fx-undated"]'), "and within reach");
  await ctx.close();
});

await check("desktop · the agenda and the month grid agree on every day: events, deadlines, settled commitments", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/calendar");
  await agenda(page);
  const list = await page.$$eval(".cc-cal-dayl", rows => rows.map(r => ({ day: +r.querySelector(".cc-cal-dn").textContent.match(/\d+/)[0],
    n: +((r.querySelector(".cc-cal-n:not(.is-zero) .cc-cal-short") || {}).textContent || "0"), marks: [...r.querySelectorAll(".cc-cal-mark .cc-sr")].map(k => k.textContent) })));
  eq(list.filter(x => x.n).map(x => [x.day, x.n]).reverse(), [...new Set(events.map(e => e.campaignDay))].sort((a, b) => a - b).map(d => [d, onDay(d).length]), "the agenda counts the campaign's events");
  eq(list.filter(x => x.marks.length).map(x => [x.day, x.marks]), [[41, ["1 plazo"]], [40, ["1 compromiso cerrado"]]], "the open deadline on its day; the settled one on the day it was settled, not on day 42");
  const cells = [];
  for (const key of ["m0867-01", "m0867-02"]) {
    await goto(page, `#/chronicle/calendar/${key}`); await page.waitForSelector(`#cc-cal-m${key}`);
    cells.push(...await page.$$eval(".cc-cal-cell", cs => cs.map(c => ({ day: +c.dataset.day, n: +((c.querySelector(".cc-cal-cn") || {}).textContent || 0),
      marks: (c.getAttribute("aria-label").match(/\d+ (plazos?|compromisos? cerrados?)/g) || []), icons: c.querySelectorAll(".cc-cal-marks .cc-cal-mark").length }))));
  }
  list.forEach(a => { const c = cells.find(x => x.day === a.day); assert(c, `day ${a.day} is in the grid`); eq([c.n, c.marks, c.icons], [a.n, a.marks, a.marks.length], `day ${a.day}`); });
  eq(cells.filter(c => (c.n || c.marks.length) && !list.some(a => a.day === c.day)), [], "nothing in the grid that the agenda lacks");
  await ctx.close();
});

await check("desktop · open commitments above the calendar, with or without a known day; nothing when there are none", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/calendar", { commitments: [...COMMITMENTS, { id: "fx-some", title: "Fixture: some day", status: "pending", deadline: { precision: "unknown" }, characterIds: ["ayante"] }] });
  eq(await page.textContent(".cc-cal-open summary"), "Compromisos abiertos (2)", "pending ones only: not the settled nor the unknown");
  await page.focus(".cc-cal-open summary"); await page.keyboard.press("Enter");
  await page.waitForSelector(".cc-cal-open[open] .cc-cal-crow");
  eq(await page.$$eval(".cc-cal-open .cc-cal-crow", as => as.map(a => a.getAttribute("href").split("/").pop())), ["fx-terms", "fx-some"], "the nearest deadline first");
  const said = await aloud(page, ".cc-cal-open");
  assert(said.includes("Plazo: ≈ Día 41 · Vence al día siguiente; la hora no está registrada") && said.includes("Sin plazo conocido"), `their words: ${said}`);
  eq(await page.$$eval(".cc-cal-open .cc-cal-crow .cc-fact-v", fs => fs.map(f => f.textContent)), ["≈ Día 41 · hora no registrada", "Sin plazo"], "short on screen, with every doubt");
  await shot(page, "desktop-open");
  await ctx.close();
  const none = await open(DESK, "#/chronicle/calendar", { commitments: "empty" });
  eq(await none.page.locator(".cc-cal-open").count(), 0, "no commitments: no empty box");
  await none.ctx.close();
});

await check("desktop · month grid while the definition is not confirmed: campaign days, never canon dates as facts", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/calendar/d0040", { confirmed: false });
  eq(await page.getAttribute(".cc-cal", "data-cal-view"), "agenda", "the agenda stays the default");
  await page.click(".cc-cal-views button:has-text('Mes')");
  await page.waitForSelector(".cc-cal-grid[role=grid]");
  eq(await page.textContent(".cc-cal-mh"), "Días 30–59", "the heading names campaign days");
  eq(await page.textContent(".cc-cal-note.is-provisional"), "Misuthar 867 según el calendario canónico de Exandria, todavía sin confirmar para esta mesa.", "the canon reading, once, as unconfirmed");
  eq(await page.$$eval(".cc-cal-cell .cc-cal-date", ds => ds.map(d => +d.textContent)), Array.from({ length: 30 }, (x, i) => 30 + i), "cells numbered by campaign day");
  eq(await page.$$eval(".cc-cal-cell", cs => cs.filter(c => /Misuthar/.test(c.getAttribute("aria-label"))).length), 0, "no cell is called by a canon date");
  assert((await page.textContent(".cc-cal-day .cc-cal-dayh")).includes("40 Horisal 867"), "the day shows what the logs wrote");
  await ctx.close();
});

await check("desktop · month grid: keyboard path (arrows, Home/End, PgUp/PgDn, Enter), its limits, current date", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/calendar/d0026");
  await page.waitForSelector(".cc-cal-grid[role=grid]");
  eq(await page.locator(".cc-cal-note.is-provisional").count(), 0, "a confirmed calendar has no provisional note");
  eq(await page.getAttribute('.cc-cal-cell[data-day="26"]', "aria-label"), `26 Horisal 867, Día 26, ${onDay(26).length} acontecimientos`, "a cell's name: its date, its day, what it holds");
  eq(await page.getAttribute('.cc-cal-cell[data-day="28"]', "aria-label"), "28 Horisal 867, Día 28, sin registro", "a day without a record says so");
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
  await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowUp"); await page.keyboard.press("PageUp"); await page.keyboard.press("Shift+PageUp");
  eq(await active(), "1", "nothing before day 1");
  for (const label of ["Mes anterior", "Año anterior"]) assert(await page.isDisabled(`.cc-cal-mhead button[aria-label='${label}']`), `${label}: disabled`);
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
  eq(await text(page, ".cc-cal-dayh"), `Día ${CUR} · 11 Misuthar 867`, "the panel gives the real date");
  eq(await page.$$eval(".cc-cal-day > .cc-cal-wrote > summary", ps => ps.map(p => p.textContent)), ["registrado como «40 Horisal 867» ¿Por qué?"], "and, once, what the logs wrote");
  assert(!(await page.isVisible(".cc-cal-wrote > p")), "the reason only for who asks");
  await page.focus(".cc-cal-wrote summary"); await page.keyboard.press("Enter"); await page.waitForSelector(".cc-cal-wrote[open] > p");
  assert(/Horisal tiene 29 días.*decisión del DM/.test(await page.textContent(".cc-cal-wrote > p")), "why they differ, and that it was decided, not proved");
  eq(await cards(page, ".cc-cal-month .cc-cal-day"), onDay(CUR).length, "its panel under the grid");
  const future = page.locator('.cc-cal-cell[data-day="42"]');
  assert(/is-future/.test(await future.getAttribute("class")) && (await future.getAttribute("aria-label")).includes("la historia todavía no llegó"), "a day not reached yet is told apart, in words too");
  eq(await future.evaluate(e => getComputedStyle(e).borderTopStyle), "dashed", "and not by colour alone");
  eq(await page.locator(".cc-cal-cell.is-future").count(), 59 - CUR, "only the days after the current date");
  await shot(page, "desktop-month");
  await page.click(".cc-cal-mhead button[aria-label='Mes anterior']");
  eq(await page.textContent(".cc-cal-mh"), "Horisal 867", "‹");
  eq(await page.locator(".cc-cal-month .cc-cal-day").count(), 0, "day 40 is not in this month: its panel is not under it");
  assert(await page.isVisible(".cc-cal-pick"), "…the hint is");
  await page.click(".cc-cal-today");
  eq(await page.textContent(".cc-cal-mh"), "Misuthar 867", "Current date brings the month back");
  await page.click(".cc-cal-mhead button[aria-label='Año siguiente']");
  assert(await page.isVisible(".cc-cal-month .cc-empty"), "an empty month says so");
  await page.click(".cc-cal-month .cc-empty .cc-linkbtn");
  eq(await page.textContent(".cc-cal-mh"), "Misuthar 867", "…and leads to the nearest month with records");
  await ctx.close();
});

await check("desktop · a link to a day shows its whole month; choosing a cell moves nothing; the agenda opens on the same day", async () => {
  const { ctx, page } = await open({ width: 1280, height: 720 }, "#/chronicle/calendar/d0029");
  assert(await chosenInView(page), "the month asked for is on screen");
  const seen = sel => page.$eval(sel, e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); });
  assert(await seen(".cc-cal-mh") && await seen(".cc-cal-cell.is-sel"), "its heading and the day");
  const sc = await scroller(page), top = () => sc.evaluate(e => Math.round(e.scrollTop)), was = await top();
  await page.click('.cc-cal-cell[data-day="26"]'); await page.waitForFunction(() => location.hash === "#/chronicle/calendar/d0026"); await page.waitForTimeout(200);
  eq(await top(), was, "a chosen cell stays where it was clicked");
  await sc.evaluate(e => { e.scrollTop = 0; });
  await agenda(page);
  assert(await chosenInView(page), "the oldest day's row, from the month");
  await ctx.close();
});

await check("desktop · deep links: a day, a month, an invalid key; back to the timeline keeps Day/Session", async () => {
  let { ctx, page } = await open(DESK, "#/chronicle/calendar/d0039");
  await agenda(page);
  eq(await page.locator(".cc-cal-row.is-sel .cc-cal-dn").textContent(), "Día 39", "d0039");
  eq(await cards(page), onDay(39).length, "day 39");
  await ctx.close();
  ({ ctx, page } = await open(DESK, "#/chronicle/calendar/m0867-01"));
  eq(await page.getAttribute(".cc-cal", "data-cal-view"), "month", "a month link opens the month");
  eq(await page.getAttribute(".cc-cal-mh", "id"), "cc-cal-mm0867-01", "m0867-01");
  assert(await page.isVisible(".cc-cal-pick"), "no day selected yet");
  await page.click(".cc-cal-views button:has-text('Agenda')");
  await page.waitForFunction(() => location.hash === "#/chronicle/calendar");
  await ctx.close();
  // A key that names nothing (a month before day 1 too) asks for nothing: the current date. Drawing never navigates.
  for (const key of ["m0866-01", "zzz"]) {
    ({ ctx, page } = await open(DESK, `#/chronicle/calendar/${key}`)); await page.waitForSelector(".cc-cal-day");
    eq([await hash(page), await histLen(page), await text(page, ".cc-cal-dayh")], [`#/chronicle/calendar/${key}`, 2, `Día ${CUR} · 11 Misuthar 867`], key);
    if (key === "m0866-01") await ctx.close();
  }
  await page.click('.cc-cal-cell[data-day="35"]'); await page.waitForFunction(() => location.hash === "#/chronicle/calendar/d0035");
  await page.click(".cc-modes button:has-text('Compacta')");
  await page.waitForFunction(() => location.hash === "#/chronicle");
  await page.waitForSelector(".cc-group");
  await page.click(".cc-lt button:has-text('Sesión')"); await page.waitForSelector(".cc-group");
  await page.click(".cc-lt button:has-text('Día')"); await page.waitForSelector(".cc-group");
  eq(await page.locator(".cc-cal").count(), 0, "the timeline is back, untouched");
  await ctx.close();
});

await check("desktop · filters apply to the calendar; a day they empty says so", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/calendar", { filters: { session: "8" } });
  await agenda(page);
  assert((await page.textContent(".cc-cal-day")).includes("Los filtros ocultan"), "day 40 hidden by the session filter");
  assert(!/ninguno de sus acontecimientos/.test(await page.textContent(".cc-cal-day")), "a session whose events are only filtered out is not said to have none here");
  await page.click(".cc-cal-row a:has-text('Día 32')");
  await page.waitForFunction(() => location.hash === "#/chronicle/calendar/d0032");
  eq(await cards(page), onDay(32).filter(e => e.session === 8).length, "only session 8's events");
  await ctx.close();
});

// The party's chips are the Chronicle's own filter: one state, the counts say what it leaves out, deadlines stay.
await check("the party's chips filter the calendar: counted day by day, shared with the timeline, cleared in place; deadlines stay", async () => {
  for (const size of [DESK, PHONE, { width: 320, height: 640 }]) {
    const { ctx, page } = await open(size, "#/chronicle/calendar"), mine = d => onDay(d).filter(e => (e.characterIds || []).includes("ayante")).length;
    await agenda(page);
    const chip = page.locator(".cc-cal-party button:has-text('Ayante')");
    eq([await page.locator(".cc-cal-party button").count(), await page.locator(".cc-cal-party button[aria-pressed=true]").count(), await page.locator(".cc-cal-filtered").count()], [4, 0, 0], "everyone, nothing filtered");
    await (await scroller(page)).evaluate(e => { e.scrollTop = 0; });
    const at = await chip.boundingBox(); assert(at.height >= 44, "44 px");
    await chip.click(); await page.waitForSelector(".cc-cal-party button[aria-pressed=true]");
    eq((await chip.boundingBox()).y, at.y, "the chips do not move under the finger");
    eq(await aloud(page, ".cc-cal-row.is-sel .cc-cal-n"), `${mine(CUR)} de ${onDay(CUR).length} acontecimientos`, "how many of the day's are shown");
    eq(await page.textContent(".cc-cal-row.is-sel .cc-cal-n .cc-cal-short"), `${mine(CUR)}/${onDay(CUR).length}`, "in few characters on screen");
    eq(await aloud(page, '.cc-cal-row:has-text("Día 32") .cc-cal-n'), `${mine(32)} de ${onDay(32).length} acontecimientos`, "every day says so");
    assert(/\d+ de \d+ acontecimientos/.test(await aloud(page, ".cc-cal-day details.cc-cal-sess summary")), "every session too");
    eq([await page.textContent(".cc-cal-open summary"), await aloud(page, '.cc-cal-row:has-text("Día 41") .cc-cal-mark')], ["Compromisos abiertos (1)", "1 plazo"], "what is owed is never filtered");
    assert((await page.textContent(".cc-cal-filtered")).startsWith("Los plazos y los compromisos no se filtran."), "and that is said");
    eq(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "nothing sideways");
    await shot(page, `filtered-${size.width}`);
    await page.click(".cc-cal-views button:has-text('Mes')"); await page.waitForSelector(".cc-cal-grid");
    eq(await page.textContent(`.cc-cal-cell[data-day="${CUR}"] .cc-cal-cn`), String(mine(CUR)), "the month counts the same");
    assert((await page.getAttribute(`.cc-cal-cell[data-day="${CUR}"]`, "aria-label")).includes(`${mine(CUR)} de ${onDay(CUR).length} acontecimientos`), "in words");
    assert((await page.textContent(".cc-cal-day")).includes(`Los filtros ocultan otros ${onDay(CUR).length - mine(CUR)} acontecimientos de este día.`), "and its day says what is missing");
    assert((await page.textContent(".cc-cal-legend")).startsWith("Los números cuentan lo que muestran los filtros"), "the legend too");
    // The same filter as the timeline's.
    await page.click(".cc-modes button:has-text('Compacta')"); await page.waitForSelector(".cc-group");
    eq(await page.locator(".cc-actives .cc-active").allTextContents(), ["Ayante✕"], "the timeline has it");
    await page.click(".cc-modes button:has-text('Calendario')"); await page.waitForSelector(".cc-cal-party button[aria-pressed=true]");
    await page.click(".cc-cal-filtered button"); await page.waitForSelector(".cc-cal-filtered", { state: "detached" });
    eq(await page.textContent(`.cc-cal-cell[data-day="${CUR}"] .cc-cal-cn`), String(onDay(CUR).length), "cleared: all of them");
    eq(await page.evaluate(() => !!document.activeElement.closest(".cc-cal-party")), true, "the focus stays with the chips, not lost with the button");
    await ctx.close();
  }
});

await check("desktop · a month whose days the filters empty still shows they have a record; the search box filters too", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/calendar/d0026", { filters: { session: "8" } });
  eq(await page.textContent('.cc-cal-cell[data-day="26"] .cc-cal-cn'), "0", "0, not an empty day");
  assert((await page.getAttribute('.cc-cal-cell[data-day="26"]', "aria-label")).includes(`0 de ${onDay(26).length} acontecimientos`), "in words");
  assert(await page.isVisible(".cc-cal-day .cc-muted:has-text('Los filtros ocultan los')"), "its day says why it is empty");
  await page.click(".cc-cal-filtered button");
  await page.fill(".cc-toolbar input", "Ubu"); await page.waitForSelector(".cc-cal-filtered");
  assert(/ de 97 /.test(await text(page, ".cc-results-t")), "a search is a filter as well");
  await ctx.close();
});

await check("commitments that belong together stand under one heading that says once what they share", async () => {
  const demand = (id, more) => ({ ...COMMITMENTS[0], id, title: `Fixture: ${id}`, ...more });
  for (const size of [DESK, PHONE, { width: 320, height: 640 }]) {
    const { ctx, page } = await open(size, "#/chronicle/calendar/d0041", { commitments: [demand("fx-a"), demand("fx-b"), { id: "fx-own", title: "Fixture: a promise", status: "pending", responsibleIds: ["mortis"], deadline: { precision: "unknown" } },
      { id: "fx-whose", title: "Fixture: whose, not recorded", status: "pending", characterIds: ["sorfon", "ayante", "mortis", "ereldra"], deadline: { precision: "unknown" } }] });
    await agenda(page); await page.click(".cc-cal-open summary");
    const g = page.locator(".cc-cal-open .cc-cal-cgroup");
    eq([await g.count(), await g.getAttribute("aria-label"), await g.locator(".cc-cal-cgh .cc-fact").count(), await g.locator("a").count()], [1, "Lo que exige Ashardalon", 1, 2], "one heading, one deadline, two links");
    eq(await aloud(page, ".cc-cal-open .cc-cal-cgroup .cc-cal-cgh"), "Lo que exige AshardalonPlazo: ≈ Día 41 · Vence al día siguiente; la hora no está registradaPendiente. Responsable: Ereldra", "by when, how it stands and whose");
    eq(await g.locator("a .cc-cal-crow-e").count(), 0, "a row repeats none of it");
    assert(/Sin plazo conocidoPendiente\. Responsable: Mortis$/.test(await aloud(page, ".cc-cal-open .cc-cal-commits > a")), "one on its own says all of it");
    eq(await aloud(page, ".cc-cal-open .cc-cal-commits > a:has-text('whose') .cc-cal-crow-e"), "Sin plazo conocidoPendiente. Responsable: No consta quién responde", "those it only names are not said to owe it: nobody is recorded, and that is said");
    eq(await page.locator(".cc-cal-day .cc-cal-cgroup a").count(), 2, "the same group on its day");
    eq(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "nothing sideways");
    eq(await page.$$eval(".cc-cal a, .cc-cal summary, .cc-cal button", es => es.filter(e => e.offsetHeight && e.offsetHeight < 44).length), 0, "44 px targets");
    await shot(page, `group-${size.width}`);
    await ctx.close();
  }
});

// Day 40 with a deadline and a settled commitment besides its 66 events: the fullest a cell gets.
await check("a month's cell: number, count and marks never touch, the count reads at 4.5:1 chosen or not, and the whole cell is the finger's", async () => {
  const both = [...COMMITMENTS, { ...COMMITMENTS[0], id: "fx-today", title: "Fixture: today", deadline: { day: CUR, precision: "exact" } }];
  for (const width of [320, 360, 375, 390, 768, 1280]) {
    const { ctx, page } = await open({ width, height: 800 }, "#/chronicle/calendar/m0867-02", { commitments: both });
    await page.click(`.cc-cal-cell[data-day="${CUR}"]`); await page.waitForSelector(`.cc-cal-cell.is-sel[data-day="${CUR}"]`);
    eq(await page.locator(`.cc-cal-cell[data-day="${CUR}"] .cc-cal-marks .cc-ico`).count(), 2, `${width}: two marks`);
    eq(await page.$$eval(".cc-cal-cell", cs => cs.flatMap(c => { const bs = [...c.querySelectorAll(".cc-cal-date,.cc-cal-cn,.cc-cal-marks .cc-ico")].map(e => e.getBoundingClientRect());
      return bs.flatMap((a, i) => bs.slice(i + 1).filter(b => Math.min(a.right, b.right) - Math.max(a.left, b.left) > .2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > .2).map(() => c.dataset.day)); })), [], `${width}: nothing overlaps`);
    const contrast = () => page.$$eval(".cc-cal-cn", ns => { const x = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
      const lum = d => [0, 1, 2].reduce((s, i) => { const v = d[i] / 255; return s + [.2126, .7152, .0722][i] * (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); }, 0);
      return Math.min(...ns.map(n => { const cols = []; for (let e = n; e; e = e.parentElement) cols.unshift(getComputedStyle(e).backgroundColor); x.fillStyle = "#000"; x.fillRect(0, 0, 1, 1);
        const paint = c => { x.fillStyle = c; x.fillRect(0, 0, 1, 1); return lum(x.getImageData(0, 0, 1, 1).data); }; let bg = 0; cols.forEach(c => { bg = paint(c); }); const fg = paint(getComputedStyle(n).color);
        return (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05); })); });
    let c = await contrast(); assert(c >= 4.5, `${width}: the counts, one of them chosen (${c.toFixed(2)}:1)`);
    await page.hover('.cc-cal-cell[data-day="38"]'); await page.waitForTimeout(250); c = await contrast(); assert(c >= 4.5, `${width}: one under the pointer (${c.toFixed(2)}:1)`);
    if (width < 720) { const step = await page.$$eval(".cc-cal-week:nth-child(2) .cc-cal-cell", cs => cs[1].getBoundingClientRect().left - cs[0].getBoundingClientRect().left);
      eq(await page.$$eval(".cc-cal-week:nth-child(2) .cc-cal-cell", (cs, step) => cs.slice(0, 6).filter(c => { const r = c.getBoundingClientRect(), y = r.top + 20, mid = r.left + step - (step - r.width) / 2;
        return document.elementFromPoint(mid - 1, y) !== c || document.elementFromPoint(mid + 1, y) === c; }).length, step), 0, `${width}: no dead gap, no shared one`); }
    await shot(page, `month-${width}`); await ctx.close();
  }
});

await check("touch · a commitment's page and its block on every entry: each link that stands alone has 44 px of its own, on phones and tablets", async () => {
  for (const [width, height] of [[375, 812], [390, 812], [768, 1024], [844, 390]]) {
    const { ctx, page } = await open({ width, height }, "#/chronicle/calendar", { touch: true });
    for (const [hash, scope] of [["#/chronicle/commitment/fx-terms", ".cc-commit"], ["#/chronicle/commitment/fx-limbo", ".cc-commit"], [`#/chronicle/event/${SET.id}`, ".cc-cal-block"], ["#/characters/character/ereldra/commitments", ".cc-cal-block"]]) {
      await goto(page, hash); await page.waitForSelector(`${scope} a`); await page.waitForTimeout(100);
      eq(await page.$$eval(`${scope} a, ${scope} button`, as => as.filter(a => { a.scrollIntoView({ block: "center" }); const r = a.getClientRects()[0], x = r.left + Math.min(r.width / 2, 20), y = r.top + r.height / 2;
        const own = d => { const t = document.elementFromPoint(x, y + d); return !!t && a.contains(t); }; let up = 0, down = 0; while (up < 40 && own(-up - 1)) up++; while (down < 40 && own(down + 1)) down++; return !own(0) || up + down + 1 < 44; }).map(a => a.textContent)), [], `${width} ${hash}`);
    }
    await ctx.close();
  }
});

// Ashardalon's demands, given out of order in the file: one order in every list, Now's too.
await check("commitments keep one order in every list: open ones, a day's deadlines, a person's and a quest's block, Now", async () => {
  const of = (id, title, more) => ({ ...COMMITMENTS[0], id, title: `Fixture: ${title}`, questIds: ["ashardalon"], ...more });
  const { ctx, page } = await open(DESK, "#/chronicle/calendar/d0041", { commitments: [{ ...COMMITMENTS[1], id: "fx-done", responsibleIds: ["ereldra"], questIds: ["ashardalon"] }, of("fx-w", "white stone"), of("fx-p", "page"), of("fx-h", "heart"), of("fx-c", "castle")] });
  const ids = scope => page.$$eval(`${scope} a[href*="/commitment/"]`, as => as.map(a => a.getAttribute("href").split("/").pop())), want = ["fx-c", "fx-h", "fx-p", "fx-w"];
  await page.click(".cc-cal-open summary");
  eq([await ids(".cc-cal-open"), await ids(".cc-cal-day")], [want, want], "the open ones and the day's deadlines");
  for (const h of ["#/characters/character/ereldra/commitments", "#/quests/quest/ashardalon"]) { await goto(page, h); await page.waitForSelector(".cc-detail .cc-cal-commits a"); eq(await ids(".cc-detail .cc-cal-commits"), [...want, "fx-done"], `${h}: what is settled last`); }
  await goto(page, "#/now"); await page.waitForSelector(".cc-now-dated .cc-now-g"); await page.waitForSelector(".cc-now-dated a[href*='/commitment/']");
  eq(await ids(".cc-now-dated"), want, "Now");
  await ctx.close();
});

await check("no line starts with the dot between two parts, at any width; the session behind the current date is its own fact", async () => {
  for (const width of [320, 375, 768, 1280, 1920]) {
    const { ctx, page } = await open({ width, height: 900 }, "#/chronicle/calendar");
    const starts = () => page.$$eval(".cc-cal, .cc-commit", bs => bs.flatMap(b => { const tw = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), out = []; let last = null, n;
      while ((n = tw.nextNode())) { if (!n.parentElement.checkVisibility()) continue;
        for (let i = 0; i < n.data.length; i++) { if (/\s/.test(n.data[i])) continue; const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const r = g.getClientRects()[0]; if (!r || !r.width) continue;
          if (n.data[i] === "·" && (!last || r.top >= last.bottom - 2)) out.push(n.data.slice(Math.max(0, i - 20), i + 20)); last = r; } } return out; }));
    eq(await aloud(page, ".cc-cal-now"), `Fecha actual: Día ${CUR} · 11 Misuthar 867al cierre de la sesión ${Math.max(...sessionsOn40)}`, "no dot between the two");
    for (const h of ["#/chronicle/calendar", "#/chronicle/calendar/d0041", "#/chronicle/calendar/m0867-02", "#/chronicle/commitment/fx-terms"]) {
      await goto(page, h); await page.waitForTimeout(120); eq(await starts(), [], `${width} ${h}`);
      await page.$$eval(".cc-cal details", ds => ds.forEach(d => { d.open = true; })); await page.waitForTimeout(120); eq(await starts(), [], `${width} ${h}, unfolded`); }
    await ctx.close();
  }
});

await check("desktop · language switch keeps the day; English texts; month names stay", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/calendar/d0026");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  eq(await hash(page), "#/chronicle/calendar/d0026", "route kept");
  assert((await text(page, ".cc-cal-now")).includes("Current date: Day 40"), "English");
  eq(await page.locator(".cc-modes button[aria-pressed=true]").textContent(), "Calendar", "mode label");
  assert((await text(page, ".cc-cal-now")).includes("Day 40 · 11 Misuthar 867"), "the same date in English");
  eq(await text(page, ".cc-cal-dayh"), "Day 26 · 26 Horisal 867", "within Horisal the calendar and the logs agree");
  eq(await page.locator(".cc-cal-wrote").count(), 0, "so nothing else is said");
  await goto(page, "#/chronicle/calendar/d0032"); await page.waitForSelector(".cc-cal-wrote");
  eq([await text(page, ".cc-cal-dayh"), await page.textContent(".cc-cal-wrote summary")], ["Day 32 · 3 Misuthar 867", "recorded as “32 Horisal 867” Why?"], "past it, both");
  await ctx.close();
});

await check("desktop · commitments (fixture): page, state, favourite and history, blocks on event/person/session, search", async () => {
  const { ctx, page } = await open(DESK, "#/chronicle/commitment/fx-terms");
  await page.waitForSelector(".cc-detail .cc-doc-h");
  eq(await page.textContent(".cc-detail .cc-doc-h"), COMMITMENTS[0].title, "title");
  assert((await page.textContent(".cc-detail .cc-badge")).includes("Pendiente"), "status badge");
  const facts = await page.textContent(".cc-detail .cc-defs");
  assert(facts.includes("Según la fuente: «within 24 hours»"), "the source's wording");
  assert(facts.includes("Plazo≈ Día 41") && facts.includes("Vence al día siguiente; la hora no está registrada"), `no hours counted down: ${facts}`);
  assert(facts.includes("12 Misuthar 867") && facts.includes("Día 40 · 11 Misuthar 867"), `real dates: ${facts}`);
  eq(facts.split("registrado como «40 Horisal 867»").length - 1, 1, "what the logs wrote for day 40, once");
  // In the head how it stands and by when; right under it who imposes it and who must keep it, each a figure.
  eq(await page.$$eval(".cc-detail .cc-cal-parties>a", as => as.map(a => [a.querySelector(".cc-flabel").textContent, a.querySelector(".cc-fact-v").textContent, a.getAttribute("href").split("/").pop(), !!a.querySelector(".cc-fig")])),
    [["Lo exige", "Ashardalon", "ashardalon", true], ["Responsable", "Ereldra", "ereldra", true]], "who imposes it, who must keep it");
  const tint = sel => page.$eval(sel, e => getComputedStyle(e).getPropertyValue("--tint").trim()), ember = await page.$eval(".cc-app", e => getComputedStyle(e).getPropertyValue("--ember").trim());
  eq([await page.locator(".cc-detail .cc-ehead .cc-cal-status").count(), await page.locator(".cc-detail .cc-ehead>.cc-sig .cc-em").count(), await tint(".cc-detail .cc-ehead")], [1, 1, ember], "in its head, with its emblem, in ember while a deadline runs");
  eq([await text(page, ".cc-detail .cc-cal-status .cc-fact .cc-fact-v"), await aloud(page, ".cc-detail .cc-cal-status .cc-fact")], ["≈ Día 41 · hora no registrada", "Plazo: ≈ Día 41 · Vence al día siguiente; la hora no está registrada"], "the deadline in few words, whole for a screen reader");
  eq(await page.$eval(".cc-detail .cc-commit", e => [".cc-doc-h", ".cc-cal-status", ".cc-cal-parties", ".cc-defs"].map(q => e.querySelector(q)).every((x, i, all) => !i || !!(all[i - 1].compareDocumentPosition(x) & 4))), true, "the facts right under the name, their sources after");
  eq(await page.$$eval(".cc-detail .cc-commit .cc-toks a", as => as.map(a => a.getAttribute("href").split("/").pop())), ["pike"], "the board is only who else is involved");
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
  await goto(page, "#/characters/character/mortis/commitments");
  await page.waitForSelector(".cc-detail .cc-xblocks");
  assert((await page.textContent(".cc-detail .cc-xblocks")).includes("Cumplido"), "the person lists theirs with state");
  await goto(page, "#/characters/character/ereldra/commitments");
  await page.waitForSelector(".cc-detail .cc-xblocks .cc-cal-block");
  assert((await page.textContent(".cc-detail .cc-cal-block")).includes(COMMITMENTS[0].title), "whoever is responsible lists it too");
  await goto(page, "#/chronicle/commitment/fx-lost");
  await page.waitForFunction(() => /nobody knows/.test((document.querySelector(".cc-detail .cc-doc-h") || {}).textContent || ""));
  assert((await page.textContent(".cc-detail .cc-badge")).includes("Estado desconocido"), "an unknown status says so");
  assert((await page.textContent(".cc-detail .cc-defs")).includes("Sin plazo conocido"), "an unknown deadline too");
  eq(await page.$eval(".cc-detail .cc-cal-status .cc-fact.tone-unknown:last-child", f => [f.querySelector(".cc-fact-v").textContent, f.querySelector(".cc-sr").textContent]), ["No consta quién responde", "Responsable: No consta quién responde"], "and that nobody is recorded as answering for it, in the list's words");
  await goto(page, "#/chronicle/commitment/fx-limbo"); await page.waitForFunction(() => /soul moves on/.test((document.querySelector(".cc-detail .cc-doc-h") || {}).textContent || ""));
  assert(!(await page.textContent(".cc-detail .cc-commit")).includes("No consta"), "settled, it no longer matters");
  assert(await tint(".cc-detail .cc-ehead") !== ember, "nor does its deadline burn any more");
  await goto(page, "#/sessions/session/8");
  await page.waitForSelector(".cc-detail .cc-xblocks .cc-cal-span");     // its own block, wherever the page puts it
  eq(await text(page, ".cc-detail .cc-xblocks .cc-cal-span"), "Días 32–35 · 4 días", "a session's time in the story");
  eq(await page.$$eval(".cc-detail .cc-cal-block .cc-cal-wrote", ps => ps.map(p => p.textContent)), ["3 Misuthar 867 – 6 Misuthar 867", "registrado como «32 Horisal 867 – 35 Horisal 867»"], "its dates, and what the log wrote");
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

await check("phone 375 · the chosen day is in view: on opening, from its button, from an event; Back keeps the scroll", async () => {
  const { ctx, page } = await open(PHONE, "#/chronicle/calendar");
  await page.waitForSelector(".cc-cal-row.is-sel");
  assert(await chosenInView(page), "the current day, on opening");
  const sc = await scroller(page), top = () => sc.evaluate(e => Math.round(e.scrollTop));
  // Scroll away, then the button: the same argument, asked for on purpose.
  await page.tap(".cc-cal-today"); await page.waitForFunction(() => location.hash === "#/chronicle/calendar/d0040");
  await sc.evaluate(e => { e.scrollTop = e.scrollHeight; });
  await page.evaluate(() => document.querySelector(".cc-cal-today").click());
  assert(await chosenInView(page), "after “Fecha actual”");
  // A day at the end of the list, by link.
  await goto(page, "#/chronicle/calendar/d0026");
  assert(await chosenInView(page), "a deep link to the oldest day");
  // Into an entry far down and Back: where the reader was.
  await goto(page, "#/chronicle/calendar/d0040"); assert(await chosenInView(page), "day 40 again");
  const no = Math.max(...sessionsOn40), id = onDay(CUR).filter(e => e.session === no)[8].id;
  await page.tap(".cc-cal-day details.cc-cal-sess summary");
  await page.locator(`.cc-cal-day [data-ev="${id}"]`).scrollIntoViewIfNeeded();
  const was = await top(); assert(was > 200, `scrolled (${was})`);
  await page.tap(`.cc-cal-day [data-ev="${id}"]`);
  await page.waitForFunction(x => location.hash === `#/chronicle/event/${x}`, id); await page.waitForSelector(".cc-doc-h");
  await page.goBack(); await page.waitForSelector(".cc-cal-row.is-sel"); await page.waitForTimeout(250);
  const sc2 = await scroller(page); eq(await sc2.evaluate(e => Math.round(e.scrollTop)), was, "Back keeps the scroll");
  eq((await folds(page)).filter(f => f[0]), [[true, no]], "and the session the reader had opened");
  // From another day's event: its day.
  await goto(page, `#/chronicle/event/${onDay(26)[0].id}`); await page.waitForSelector(".cc-actrow a.cc-act:has-text('Ver en el calendario')");
  await page.tap(".cc-actrow a.cc-act:has-text('Ver en el calendario')");
  await page.waitForFunction(() => location.hash === "#/chronicle/calendar/d0026");
  assert(await chosenInView(page), "from an event to its day");
  await ctx.close();
});

await check("phone 375 · a month link keeps the month when a day is chosen; open commitments fit", async () => {
  const { ctx, page } = await open(PHONE, "#/chronicle/calendar/m0867-01");
  await page.waitForSelector(".cc-cal-grid");
  const wide = await page.evaluate(() => { const g = document.querySelector(".cc-cal-grid").getBoundingClientRect(); return [...document.querySelectorAll(".cc-cal-mhead > *")].filter(e => { const r = e.getBoundingClientRect(); return r.left < g.left - 1 || r.right > g.right + 1; }).length; });
  eq(wide, 0, "the month's heading is no wider than its grid");
  assert((await page.locator(".cc-cal-open summary").evaluate(e => e.getBoundingClientRect().height)) >= 44, "the open commitments' line is a full target");
  await page.tap('.cc-cal-cell[data-day="29"]');
  await page.waitForFunction(() => location.hash === "#/chronicle/calendar/d0029");
  eq(await page.getAttribute(".cc-cal", "data-cal-view"), "month", "still the month");
  assert(await chosenInView(page), "with the day in view");
  await page.tap(".cc-cal-open summary"); await page.waitForSelector(".cc-cal-open[open]");
  const sw = await page.evaluate(() => document.documentElement.scrollWidth); assert(sw <= 375, `no sideways scroll (${sw}px)`);
  const cut = await page.$$eval(".cc-cal-open .cc-linkrow-t, .cc-cal-open .cc-fact, .cc-cal-open .cc-cal-sub", els => els.filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > 375 - 8).map(e => e.textContent));
  eq(cut, [], "every word and badge of a commitment's row is on screen");
  await shot(page, "phone-open");
  await ctx.close();
});

await check("no page errors", async () => { eq(errors, [], "errors"); }, { always: true });

await browser.close();
server.close();
const failed = results.filter(r => r[0] !== "ok");
console.log(`\n${results.length - failed.length}/${results.length} calendar checks passed`);
process.exit(failed.length ? 1 : 0);
