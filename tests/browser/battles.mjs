// Browser checks of the battle log (run by tests/browser/features.mjs, or alone: node tests/browser/battles.mjs) — the real
// page in Edge through playwright-core. data/battles.json is never written: every case serves its own file through
// page.route — a 404, the shipped [] and a fixture whose records point at real events (their titles say "Fixture", so they
// never read as campaign content). Desktop 1280 px and phone 375 px, both
// languages, the keyboard path, deep links, Back, Ctrl+K, favourites and history. Only the page's length is checked on the
// real hunt (`real`): it is the longest there is. Screenshots → test-results/.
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

// ── Fixture: the reference case's shape on real events ──────────────────────
const P = (id, extra) => ({ id, ...(extra || {}) });
const FIXTURE = [
  { id: "fx-clearing", title: "Fixture: the clearing", status: "finished", summary: "Fixture summary of a fight across two sessions.", context: "Fixture context line.",
    sides: [
      { id: "party", label: "Fixture party", participants: [P("sorfon"), P("ayante"), P("mortis"), P("ereldra", { outcome: "survived" }),
        P("locus", { joinedAt: "s15_01" }), P("fungrim", { involvement: "unknown", joinedAt: "s15_01", note: "Fixture participant note." }), P("aldis", { leftAt: "s14_08" })] },
      { id: "foes", participants: [P("elias", { outcome: "captured" }), P("hungar", { joinedAt: "s15_02", outcome: "dead", evidence: "s15_07" }),
        P("eskliga", { joinedAt: "s15_03", outcome: "captured", evidence: "s15_07", later: { eventId: "s16_01", text: "Fixture later situation." } })] },
      { id: "watcher", neutral: true, participants: [P("ashardalon", { involvement: "indirect" })] },
    ],
    moments: [{ eventId: "s14_08", role: "start" }, { eventId: "s15_01", role: "join" }, { eventId: "s15_02", role: "join" }, { eventId: "s15_03", role: "join" },
      { eventId: "s15_04", role: "action", note: "Fixture moment note." }, { eventId: "s15_05", role: "turn" }, { eventId: "s15_06", role: "action" },
      { eventId: "s15_07", role: "outcome" }, { eventId: "s15_08", role: "aftermath" }],
    outcomes: [{ side: "party", result: "victory", evidence: "s15_07" }],
    rewards: [{ text: "Fixture reward.", eventId: "s15_08", personIds: ["ereldra"] }] },
  { id: "fx-siege", title: "Fixture: the siege", status: "ongoing", sides: [{ id: "dragon", participants: [P("ashardalon")] }], moments: [{ eventId: "s13_07", role: "start" }] },
  { id: "fx-incomplete", title: "Fixture: an incomplete battle", status: "unknown" },
];
// Served only to the cases that ask for them (data: "more"): a fight nobody recorded, known from its aftermath, and a
// change of side.
const MORE = [
  { id: "fx-undated", title: "Fixture: an unrecorded fight", status: "finished", locationIds: ["kraghammer"],
    sides: [{ id: "beast", participants: [P("haftifaflmorhen", { outcome: "escaped", evidence: "s8_01" })] }],
    moments: [{ eventId: "s8_01", role: "aftermath" }], outcomes: [{ side: "beast", result: "retreat", evidence: "s8_01" }] },
  { id: "fx-turncoat", title: "Fixture: the turncoat", status: "finished",
    sides: [{ id: "a", label: "Fixture side A", participants: [P("ereldra", { outcome: "survived" }), P("fungrim", { leftAt: "s15_05" })] },
      { id: "b", label: "Fixture side B", participants: [P("fungrim", { joinedAt: "s15_06", outcome: "defeated", evidence: "s15_07" })] }],
    moments: [{ eventId: "s15_05", role: "turn" }, { eventId: "s15_06", role: "join" }, { eventId: "s15_07", role: "outcome" }, { eventId: "s15_08", role: "aftermath" }] },
];
// data: "minor" (the fixture and this): a skirmish, against somebody the chronicle has no page for.
const MINOR = [{ id: "fx-scuffle", title: "Fixture: the scuffle", status: "finished", scale: "minor", summary: "Fixture summary of a lesser fight.",
  sides: [{ id: "party", label: "Fixture party", participants: [P("sorfon", { outcome: "survived" }), P("ayante", { outcome: "survived" })] },
    { id: "imp", label: "Fixture imp", note: "Fixture side note.", participants: [] }],
  moments: [{ eventId: "s10_04", role: "outcome" }], outcomes: [{ side: "party", result: "victory", evidence: "s10_04" }],
  consequences: [{ text: "Fixture consequence.", eventId: "s13_10" }] }];
const ARCS = [{ id: "fx-arc", title: "Fixture: an arc", summary: "Fixture arc.", status: "active", scope: "group", beats: [{ eventId: "s15_04" }] }];
const ES_FIXTURE = { "fx-clearing": { title: "Fixture: el claro", summary: "Resumen de prueba de una pelea en dos sesiones.", sides: [{ label: "Grupo de prueba" }, {}, {}] } };
const esContent = dataJson("i18n/es-AR.json");

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge", headless: true });
const results = [];
async function check(name, fn, { always } = {}) {
  if (!always && !myTurn()) return;
  try { await fn(); results.push(["ok", name]); console.log(`ok   ${name}`); }
  catch (e) { results.push(["FAIL", name, e.message]); console.log(`FAIL ${name}\n     ${e.message}`); }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => assert(JSON.stringify(a) === JSON.stringify(b), `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const DESKTOP = { viewport: { width: 1280, height: 820 } };
const PHONE = { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

// data: "fixture" | "more" (the fixture and MORE) | "minor" (the fixture and MINOR) | "empty" ([]) | "404" | "real" (the repo's own files). arcs: records served as
// data/arcs.json. Console errors and failed requests (other than the 404 asked for)
// are collected per page and checked by every case.
// calendar: false serves an empty js/chronicle-calendar.js, to check the battle log without the calendar (a soft dependency).

async function open(ctxOpts, hash, { data = "fixture", lang, calendar = true, arcs } = {}) {
  const ctx = await browser.newContext({ ...ctxOpts, serviceWorkers: "block" });
  if (!calendar) await ctx.route("**/js/chronicle-calendar.js*", route => route.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  await ctx.addInitScript(l => { try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed"); if (l) localStorage.setItem("chronicle-lang", l); } catch (e) {} }, lang || null);
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on("response", r => { if (r.status() >= 400 && !/favicon.ico$/.test(r.url()) && !(data === "404" && /battles\.json/.test(r.url()))) errors.push(`${r.status()} ${r.url()}`); });
  const records = Array.isArray(data) ? data : data === "more" ? [...FIXTURE, ...MORE] : data === "minor" ? [...FIXTURE, ...MINOR] : data === "fixture" ? FIXTURE : [];
  if (arcs) await page.route("**/data/arcs.json*", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(arcs) }));
  if (data !== "real") await page.route("**/data/battles.json*", route => data === "404" ? route.fulfill({ status: 404, body: "not found" })
    : route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(records) }));
  if (data !== "real") await page.route("**/data/i18n/es-AR.json*", route => route.fulfill({ status: 200, contentType: "application/json",
    body: JSON.stringify(records.length ? { ...esContent, battles: ES_FIXTURE } : esContent) }));
  await page.goto(BASE + (hash || ""));
  await page.waitForSelector(".cc-page:visible, .cc-mapwrap:visible, .cc-doc:visible", { timeout: 15000 });
  page.errors = errors;
  return { ctx, page };
}
const nb = s => String(s).replace(/\u00a0/g, " ");   // metaLine joins with no-break spaces
const hashOf = page => new URL(page.url()).hash;
const go = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(200); };
// The sections offered: the bar's tabs, then those under «Más».
const tabs = async page => {
  await page.click("[data-more=tab]");
  const all = await page.$$eval(".cc-tabs-in .cc-tab-label, .cc-menu-i", ls => ls.map(l => l.textContent.trim()));
  await page.keyboard.press("Escape");
  return all;
};
/** The titles in the list, in either density: a card's, or a line's (without the word it adds for a screen reader). */
const cards = page => page.$$eval(".cc-bt-card .cc-ctitle, .cc-bt-card .cc-line-t > span:first-child", ts => ts.map(t => t.textContent.trim()));
const density = (page, n) => page.click(`.cc-bt-page .cc-density button:nth-child(${n === "detailed" ? 2 : 1})`);
/** What the eye reads in each (a screen reader's own words left out), and what a screen reader hears (what is drawn only for the eye left out). */
const texts = (page, sel, drop) => page.$$eval(sel, (els, d) => els.map(e => { const c = e.cloneNode(true); c.querySelectorAll(d).forEach(x => x.remove()); return c.textContent.replace(/\s+/g, " ").trim(); }), drop);
const seen = (page, sel) => texts(page, sel, ".cc-sr"), heard = (page, sel) => texts(page, sel, "[aria-hidden=true]");
/** A line's or a row's facts, as they read: ["Grupo de prueba: victoria", "Día 40", …]. */
const factsOf = (page, sel) => page.$$eval(`${sel} .cc-fact`, fs => fs.map(f => f.querySelector(".cc-fact-v").textContent.replace(/\s+/g, " ").trim()));
/** A battle's page tells one part at a time: the tab that opens each. */
const PARTS = ["outcome", "sides", "development", "consequences"];
const tab = async (page, id) => { await page.click(`.cc-bt-tabs [data-tab=${id}]`); await page.waitForSelector(`.cc-bt-${id}:visible`); };
const noErrors = page => eq(page.errors, [], "console errors / failed requests");
const noOverflow = async page => { const w = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll(".cc-main,.cc-detail")].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => `${e.className || "page"} ${e.scrollWidth} > ${e.clientWidth}`)); eq(w, [], `nothing wider than its page at ${page.viewportSize().width} px, ${hashOf(page)}`); };

// ── Empty states ────────────────────────────────────────────────────────────
await check("empty · 404 and [] → no tab, #/battles says nothing is recorded, no errors", async () => {
  for (const data of ["404", "empty"]) {
    const { ctx, page } = await open(DESKTOP, "#/chronicle", { data });
    assert(!(await tabs(page)).includes("Combates"), `${data}: no tab without battles`);
    await go(page, "#/battles");
    await page.waitForSelector(".cc-bt-page .cc-empty");
    eq((await page.textContent(".cc-bt-page .cc-empty")).trim(), "Todavía no hay enfrentamientos registrados.", `${data}: empty state`);
    eq((await page.textContent(".cc-sec-h")).trim(), "Combates", "section title");
    await go(page, "#/battles/battle/fx-clearing");
    await page.waitForSelector(".cc-notfound");
    await go(page, "#/characters/character/ereldra");
    await page.waitForSelector(".cc-doc-h");
    eq(await page.$$eval(".cc-bt-block", b => b.length), 0, `${data}: no block without battles`);
    noErrors(page);
    await ctx.close();
  }
});

// ── The page's width ────────────────────────────────────────────────────────
await check("page · at every width each part takes the whole column, one under the other, its tab in sight whole; the sides face each other when they fit", async () => {
  const { ctx, page } = await open(DESKTOP, "#/battles/battle/hunt-for-elias", { data: "real" });
  for (const [width, height, sideBySide] of [[375, 812, false], [768, 1024, true], [1366, 768, true], [1920, 1080, true]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(150);
    for (const id of PARTS) {
      await tab(page, id);
      const parts = await page.$$eval(".cc-bt-part", ps => ps.filter(p => p.checkVisibility()).map(p => {
        const box = p.getBoundingClientRect(), rest = [...p.children].map(e => e.getBoundingClientRect()).filter(r => r.height);
        return { name: p.className, ok: rest.every((r, i) => Math.abs(r.left - box.left) < 8 && (!i || r.top >= rest[i - 1].bottom - 1)), widest: Math.round(box.width - Math.max(...rest.map(r => r.width))) };
      }));
      assert(parts.length >= 2 && parts.some(p => p.name.includes(`cc-bt-${id}`)), `${width}px: the part ${id} is on screen, with the links under it`);
      eq(parts.filter(p => !p.ok || p.widest > 8), [], `${width}px, ${id}: parts that leave part of the column empty`);
      eq(await page.$$eval(".cc-bt-tabs", ts => ts.map(t => t.scrollWidth - t.clientWidth)), [0], `${width}px: the four tabs fit`);
    }
    await tab(page, "sides");
    const tops = await page.$$eval(".cc-bt-side", ss => ss.map(s => Math.round(s.getBoundingClientRect().top)));
    eq(tops[0] === tops[1], sideBySide, `${width}px: the first two sides side by side`);
  }
  noErrors(page);
  await ctx.close();
});

// ── The section ─────────────────────────────────────────────────────────────
await check("section · desktop: the tab, the cards in story order with their verdicts, order both ways", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  assert((await tabs(page)).includes("Combates"), "the tab shows with battles");
  await page.click("[data-more=tab]");
  await page.click(".cc-menu a[href='#/battles']");
  await page.waitForSelector(".cc-bt-card");
  eq(await cards(page), ["Fixture: the siege", "Fixture: el claro", "Fixture: an incomplete battle"], "story order, event-less last");
  const verdicts = ["En curso", "Grupo de prueba: victoria", "Resultado no registrado"];
  eq(await page.$$eval(".cc-bt-card .cc-bt-line1", ls => ls.map(l => l.querySelector(".cc-fact .cc-fact-v").textContent.trim())), verdicts, "verdicts with their perspective, first on each line");
  await density(page, "detailed");
  await page.waitForSelector(".cc-bt-card.is-full");
  eq([await cards(page), await page.$$eval(".cc-bt-card .cc-bt-res", bs => bs.map(b => b.textContent.trim()))], [["Fixture: the siege", "Fixture: el claro", "Fixture: an incomplete battle"], verdicts], "the same in detail, with their summaries");
  eq((await factsOf(page, ".cc-bt-card[data-battle='fx-clearing'] .cc-cmeta")).slice(0, 2), ["Día 40", "Sesiones 14, 15"], "meta line");
  await density(page, "compact");
  await page.click(".cc-seg button:has-text('Recientes primero')");
  eq(await cards(page), ["Fixture: el claro", "Fixture: the siege", "Fixture: an incomplete battle"], "latest first, event-less still last");
  eq(await page.getAttribute(".cc-seg.cc-lt button.is-on", "aria-pressed"), "true", "pressed state");
  await page.screenshot({ path: path.join(OUT, "battles-desktop-list.png") });
  noErrors(page);
  await ctx.close();
});

await check("section · search by participant, words of either language, a session number; the count and the reason", async () => {
  const { ctx, page } = await open(DESKTOP, "#/battles");
  const find = async q => { await page.fill(".cc-bt-page input[type=search]", q); await page.waitForTimeout(150); return cards(page); };
  eq(await find("Hungar"), ["Fixture: el claro"], "a participant");
  eq((await page.textContent("#cc-battles-status")).trim(), "1 de 3 enfrentamientos", "count");
  eq(await find("the clearing"), ["Fixture: el claro"], "the English title while reading Spanish");
  eq(await find("fixture moment note"), ["Fixture: el claro"], "a moment's note");
  assert(/Momento/.test(await page.textContent(".cc-bt-card .cc-why-k")), "the reason says where");
  eq(await find("13"), ["Fixture: the siege"], "session 13");
  eq(await find("nada parecido"), [], "nothing");
  assert(await page.isVisible(".cc-bt-page .cc-empty:has-text('Ningún enfrentamiento coincide.')"), "says so");
  await page.keyboard.press("Escape");
  eq(await page.inputValue(".cc-bt-page input[type=search]"), "", "Esc clears");
  eq((await cards(page)).length, 3, "all back");
  noErrors(page);
  await ctx.close();
});

await check("section · filters (session, character, result, place) AND together; clear filters", async () => {
  const { ctx, page } = await open(DESKTOP, "#/battles");
  await page.click("button[aria-controls=cc-bt-filters]");
  await page.waitForSelector("#cc-bt-filters");
  const sel = async (name, value) => { await page.selectOption(`select[name=battles-${name}]`, value); await page.waitForTimeout(120); return cards(page); };
  eq(await sel("session", "15"), ["Fixture: el claro"], "session");
  eq(await sel("session", ""), ["Fixture: the siege", "Fixture: el claro", "Fixture: an incomplete battle"], "any session");
  eq(await sel("person", "ashardalon"), ["Fixture: the siege", "Fixture: el claro"], "character");
  eq(await sel("result", "ongoing"), ["Fixture: the siege"], "character AND result");
  eq(await sel("result", "victory"), ["Fixture: el claro"], "victory");
  eq((await page.textContent(".cc-btn[aria-controls=cc-bt-filters] .cc-count")).trim(), "2", "active filter count");
  eq(nb(await page.getAttribute("button[aria-controls=cc-bt-filters]", "aria-label")), "Filtros de los enfrentamientos · 2 activos", "the button's name holds its visible word and the count");
  eq(nb(await page.textContent("#cc-battles-status")).trim(), "1 de 3 enfrentamientos · Ashardalon · Victoria", "the count says what the list is narrowed to");
  await page.click("#cc-bt-filters .cc-linkbtn");
  await page.waitForTimeout(120);
  eq((await cards(page)).length, 3, "cleared");
  eq(await page.evaluate(() => document.activeElement.getAttribute("aria-controls")), "cc-bt-filters", "the focus stays by the filters");
  eq(await page.$$eval("select[name=battles-scale]", s => s.length), 0, "one scale: no filter for it");
  // Folded, the panel leaves what it narrows in sight, and the way out of it.
  await sel("person", "ashardalon");
  await page.click("button[aria-controls=cc-bt-filters]");
  eq(nb(await page.textContent("#cc-battles-status")).trim(), "2 de 3 enfrentamientos · Ashardalon", "folded: still said");
  await page.click(".cc-bt-found .cc-linkbtn");
  await page.waitForTimeout(120);
  eq([(await cards(page)).length, await page.$$eval(".cc-bt-found", s => s.length)], [3, 0], "cleared from there");
  await page.click("button[aria-controls=cc-bt-filters]");
  eq(await sel("place", "vasselheim-mountain"), ["Fixture: el claro"], "a place includes what lies inside it");
  eq(await sel("result", "none"), [], "no match");
  assert(await page.isVisible(".cc-bt-page .cc-empty:has-text('Los filtros dejan afuera')"), "filtered-out state");
  noErrors(page);
  await ctx.close();
});

// ── The battle's page ───────────────────────────────────────────────────────
await check("detail · beside the list at 1280: sides, moments grouped by session, outcome, links to people, events and places", async () => {
  const { ctx, page } = await open(DESKTOP, "#/battles");
  await page.click(".cc-bt-card[data-battle='fx-clearing']");
  await page.waitForSelector(".cc-bt .cc-doc-h");
  eq(hashOf(page), "#/battles/battle/fx-clearing", "route");
  assert(await page.isVisible(".cc-bt-card.is-sel"), "the list stays beside the page, the card marked");
  eq((await page.textContent(".cc-doc-h")).trim(), "Fixture: el claro", "title");
  assert((await page.textContent(".cc-doc .cc-kick")).trim().startsWith("Enfrentamiento"), "kind, over the title");
  // The result before the story — its emblem, its words, whose it is, the event that tells it —, then when, at which sessions and where.
  eq(await page.$$eval(".cc-bt > *", d => d.map(x => x.className.split(" ").slice(0, 2).join(" ")).slice(0, 3)), ["cc-ehead tone-victory", "cc-byline is-marked", "cc-leaves cc-doctabs"], "the result; when, at which sessions and where; the parts");
  eq([(await page.textContent(".cc-bt-banner .cc-bt-outs .cc-bt-res")).trim(), await page.locator(".cc-bt-banner .cc-sig .cc-em").count(), await page.getAttribute(".cc-bt-banner .cc-bt-ev a", "href")], ["Grupo de prueba: victoria", 1, "#/battles/event/s15_07"], "outcome");
  eq(await page.$$eval(".cc-bt-tabs [role=tab]", ts => ts.map(t => [t.dataset.tab, t.getAttribute("aria-selected")])), [["outcome", "true"], ["sides", "false"], ["development", "false"], ["consequences", "false"]], "how everyone came out of it first");
  eq(await page.$$eval(".cc-bt-tabs [role=tab]", ts => ts.map(t => document.getElementById(t.getAttribute("aria-controls")).checkVisibility())), [true, false, false, false], "one part at a time, all of them on the page");
  // By outcome: its emblem and how many, who — whose side they were on when it befell several — and the event that tells it; nobody's outcome inferred.
  eq((await page.textContent(".cc-bt-ended h2")).trim(), "Al terminar el combate", "said so");
  eq((await page.textContent(".cc-bt-known")).trim(), "11 participantes conocidos", "known participants");
  const ends = await page.$$eval(".cc-bt-ends > li", l => l.map(x => [x.querySelector(".cc-bt-fate").textContent, !!x.querySelector(".cc-bt-fate svg"),
    ...[...x.querySelectorAll(".cc-bt-endl > li")].map(i => [(i.querySelector(".cc-bt-from") || { textContent: "" }).textContent.trim(), [...i.querySelectorAll(".cc-tok-n")].map(a => a.textContent).join(", "), i.querySelector(".cc-bt-ev a") ? "told" : ""].filter(Boolean).join(" "))]));
  eq(ends, [["1 murió", true, "Hungar (?) told"], ["2 cayeron en cautiverio", true, ...ends[1].slice(2)], ["1 se retiró antes del final", true, "Aldis (?) told"], ["1 sobrevivió", true, "Ereldra"],
    ["6 sin desenlace registrado", true, "Grupo de prueba: Sorfon, Ayante, Mortis, Locus, Fungrim (?)", "Ashardalon"]], "how everyone came out of it, nobody left out");
  assert(ends[1].slice(2).join(" ").startsWith("Elías") && /Eskeliga told$/.test(ends[1].slice(2).join(" ")), `the prisoners: ${ends[1]}`);
  eq(await page.$$eval(".cc-bt-end", l => l.map(x => x.querySelectorAll(".cc-tok .cc-fig").length === x.querySelectorAll(".cc-tok").length && x.querySelectorAll(".cc-fig-m").length)), [1, 2, 1, 0, 0], "a figure each; the mark on whoever did not simply survive it");
  // What happened later is told apart from how the battle ended: the recorded situation, or only where they are named.
  const after = who => page.textContent(`.cc-bt-later:has(a[href$='/character/${who}'])`), late = await after("eskliga"), elias = await after("elias");
  assert(/Fixture later situation\.Sesión 16/.test(late) && !/cautiverio/.test(late), `later: ${late}`);
  assert(await page.isVisible(".cc-bt-later a[href$='/event/s16_01']"), "with its event");
  assert(/Última mención: sesión 1[67]/.test(late), "a newer event names her");
  assert(/Última mención: sesión \d+/.test(elias) && !/situation/.test(elias), `only a mention: ${elias}`);
  assert(await page.evaluate(() => !!(document.querySelector(".cc-bt-ends").compareDocumentPosition(document.querySelector(".cc-bt-laters")) & 4)), "after the outcomes, under a heading of its own");
  assert(await page.isVisible(".cc-bt-outcome .cc-lead"), "what it was about");
  // The sides: who fought beside whom and who joined or withdrew when; a side without a recorded result says so and no more.
  await tab(page, "sides");
  eq(await page.$$eval(".cc-bt-side-h > span:first-child", h => h.map(x => x.textContent)), ["Grupo de prueba", "Elías, Hungar (?), Eskeliga", "Ashardalon"], "sides");
  eq(await page.$$eval(".cc-bt-side", s => s.map(x => [...x.querySelectorAll(".cc-bt-side-r")].map(r => r.textContent).join())), ["Victoria", "Resultado no registrado", ""], "each its own result: no defeat drawn from the other's victory, nothing for who is neutral");
  assert(await page.isVisible(".cc-bt-side.is-neutral .cc-badge:has-text('Neutral')"), "neutral side marked");
  const fungrim = await page.textContent(".cc-bt-p.is-uncertain");
  assert(/Desenlace no registrado/.test(fungrim) && /Participación desconocida/.test(fungrim), `participant: ${fungrim}`);
  assert(/Fungrim \(\?\) se sumó en «/.test(await page.textContent(".cc-bt-moves")) && /Aldis \(\?\) se retiró en «El claro»/.test(await page.textContent(".cc-bt-moves")), "who joined and who withdrew, and when");
  assert(await page.isVisible(".cc-bt-told:has-text('Fixture participant note.')"), "what is told of them");
  // The party's own, then whoever fought beside them.
  eq(await page.$$eval(".cc-bt-sidegrid > .cc-bt-side:first-child .cc-bt-ppl", l => l.map(u => u.querySelectorAll(".cc-bt-p").length)), [4, 3], "party and company");
  assert(await page.isVisible(".cc-bt-side:first-child .cc-plot-k:has-text('Junto al grupo en este combate')"), "said so");
  await tab(page, "consequences");
  assert(/Fixture reward\./.test(await page.textContent(".cc-bt-rewards")) && await page.isVisible(".cc-bt-rewards a[href$='/event/s15_08']:has-text('para Ereldra')"), "reward, whose, and its event");
  await tab(page, "development");
  assert(/Fixture context line\./.test(await page.textContent(".cc-bt-context")), "its context");
  eq(await page.$$eval(".cc-bt-development > .cc-beats > .cc-beats-s > .cc-beats-h", h => h.map(x => x.textContent)), ["Sesión 14", "Sesión 15"], "moments by session");
  eq(await page.$$eval(".cc-bt-development > .cc-beats .cc-beat", l => l.map(x => x.querySelectorAll(".cc-beat-m svg").length)), Array(8).fill(1), "each with the emblem of what it was");
  assert(/Fixture moment note\./.test(await page.textContent(".cc-bt-development")), "a moment's note");
  assert(await page.isVisible(".cc-bt-development details summary:has-text('Después del combate')"), "aftermath folded");
  eq(await page.$$eval(".cc-bt-fold", f => f.map(x => x.open)), [false], "a short fight stays open; what came after is folded");
  await page.screenshot({ path: path.join(OUT, "battles-desktop-detail.png") });
  await tab(page, "sides");
  await page.click(".cc-bt-side a[href$='/character/hungar']");
  await page.waitForSelector(".cc-doc-h:has-text('Hungar')");
  eq(hashOf(page), "#/battles/character/hungar", "links keep the section");
  await page.click(".cc-doctabs [data-tab=battles]");
  assert(await page.isVisible(".cc-bt-block a[href$='/battle/fx-clearing']"), "and back: the character's battles, in their tab");
  await page.goBack();
  await page.waitForSelector(".cc-bt .cc-doc-h");
  eq(hashOf(page), "#/battles/battle/fx-clearing/sides", "Back returns to the battle");
  assert(await page.isVisible(".cc-bt-sides"), "to the part that was open");
  await tab(page, "development");
  await page.click(".cc-bt-development a[href$='/event/s15_04']");
  await page.waitForSelector(".cc-doc-h");
  eq(hashOf(page), "#/battles/event/s15_04", "a moment opens its event");
  noErrors(page);
  await ctx.close();
});

await check("detail · deep links to an incomplete and an ongoing battle; an unknown id is not found", async () => {
  const { ctx, page } = await open(DESKTOP, "#/battles/battle/fx-incomplete");
  await page.waitForSelector(".cc-bt .cc-doc-h");
  assert(await page.isVisible(".cc-bt-development .cc-muted:has-text('este enfrentamiento está incompleto')"), "no moments yet");
  eq(await page.locator(".cc-bt [role=tab], .cc-bt [role=tabpanel]").count(), 0, "one part: no tabs");
  eq(nb(await page.textContent(".cc-bt .cc-byline")), "Fecha desconocida·Sin lugar registrado", "unknown date and place");
  eq(await page.$$eval(".cc-bt .cc-byline a", a => a.length), 0, "no calendar: no link");
  await go(page, "#/chronicle/battle/fx-siege");
  await page.waitForSelector(".cc-bt .cc-doc-h:has-text('Fixture: the siege')");
  assert(await page.isVisible(".cc-bt-outs .cc-bt-res:has-text('En curso')"), "ongoing");
  eq(await page.$$eval(".cc-bt-ended", e => e.length), 0, "it has ended for nobody yet");
  await go(page, "#/battles/battle/nope");
  await page.waitForSelector(".cc-notfound");
  noErrors(page);
  await ctx.close();
});

await check("calendar · with the calendar the date is its span, with its date and a link to its day; without it, the recorded days", async () => {
  const bare = await open(DESKTOP, "#/battles/battle/fx-clearing", { calendar: false });
  await bare.page.waitForSelector(".cc-bt .cc-doc-h");
  eq(await bare.page.$$eval(".cc-bt .cc-byline a[title='Ver en el calendario']", a => a.length), 0, "no calendar: no link");
  assert(/Día 40/.test(nb(await bare.page.textContent(".cc-bt .cc-byline"))), "no calendar: the recorded day");
  noErrors(bare.page);
  await bare.ctx.close();
  const { ctx, page } = await open(DESKTOP, "#/battles/battle/fx-clearing");
  await page.waitForSelector(".cc-bt .cc-doc-h");
  const link = await page.$(".cc-bt .cc-byline a[title='Ver en el calendario']");
  assert(link, "a link to the calendar");
  eq(await link.getAttribute("href"), "#/chronicle/calendar/d0040", "the day's calendar route");
  const label = nb(await link.textContent());
  assert(/^Día 40\b/.test(label), `the calendar's day and date: ${label}`);
  noErrors(page);
  await ctx.close();
});

await check("blocks · a character, an event, a session and a place (with what lies inside it) list their battles", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/character/ereldra/battles");
  const block = async (hash, title) => { await go(page, hash); await page.waitForSelector(".cc-doc-h");
    const h = await page.$$eval(".cc-bt-block :is(.cc-h2,.cc-ph-t)", hs => hs.map(x => x.textContent.trim()));
    const rows = await page.$$eval(".cc-bt-block :is(.cc-relrow,.cc-ptile)", rs => rs.map(r => r.textContent.trim().replace(/\u00a0/g, " ")));
    assert(h.length === 1 && h[0].startsWith(title), `${hash}: block "${title}", got ${JSON.stringify(h)}`); return rows; };
  const ereldra = await block("#/characters/character/ereldra/battles", "Combates");
  assert(/bando: Grupo de prueba, En el combate: sobrevivió/.test(ereldra[0]) && !/mención/.test(ereldra[0]), `side and fate: ${ereldra[0]}`);
  const aldis = await block("#/characters/character/aldis/battles", "Combates");
  assert(/En el combate: se retiró antes del final/.test(aldis[0]), `a withdrawal is not an unknown fate: ${aldis[0]}`);
  const locus = await block("#/characters/character/locus/battles", "Combates");
  assert(!/En el combate/.test(locus[0]), "an outcome nobody recorded is left out of the row");
  const eskeliga = await block("#/characters/character/eskliga/battles", "Combates");
  assert(/En el combate: cayó en cautiverio/.test(eskeliga[0]) && /Después: Fixture later situation\. \(Sesión 16\)/.test(eskeliga[0]), `then and later, apart: ${eskeliga[0]}`);
  const ev = await block("#/chronicle/event/s15_04", "Parte de un enfrentamiento");
  assert(/Acción/.test(ev[0]), `role: ${ev[0]}`);
  const aft = await block("#/chronicle/event/s15_08", "Parte de un enfrentamiento");
  assert(/Después/.test(aft[0]), "an aftermath event knows its battle");
  await block("#/sessions/session/15/battles", "Enfrentamientos de la sesión");
  const place = await block("#/places/place/vasselheim-mountain/battles", "Enfrentamientos acá");
  assert(/en The clearing on the mountain|en El claro/i.test(place[0]), `inside: ${place[0]}`);
  await go(page, "#/sessions/session/16");
  await page.waitForSelector(".cc-doc-h");
  eq(await page.$$eval(".cc-bt-block", b => b.length), 0, "no block where there is no battle");
  noErrors(page);
  await ctx.close();
});

await check("blocks · a quest and an arc list the battles their events belong to", async () => {
  const { ctx, page } = await open(DESKTOP, "#/quests/quest/the-fourteen/battles", { arcs: ARCS });
  await page.waitForSelector(".cc-doc-h");
  assert(await page.isVisible(".cc-bt-block:has(.cc-h2:has-text('Enfrentamientos de esta misión')) a[href$='/battle/fx-clearing']"), "the quest's battle");
  await go(page, "#/arcs/arc/fx-arc");
  await page.waitForSelector(".cc-doc-h:has-text('Fixture: an arc')");
  assert(await page.isVisible(".cc-bt-block:has(.cc-h2:has-text('Enfrentamientos de este arco')) a[href$='/battle/fx-clearing']"), "the arc's battle");
  await page.click(".cc-bt-block a[href$='/battle/fx-clearing']");
  await page.waitForSelector(".cc-bt .cc-doc-h");
  assert(await page.isVisible(".cc-bt-arcs a[href$='/arc/fx-arc']"), "and back");
  noErrors(page);
  await ctx.close();
});

// ── Skirmishes, and the way from a character to their battles ───────────────
await check("scale · a skirmish says so on its card, page, rows and search result, and has its own filter", async () => {
  const { ctx, page } = await open(DESKTOP, "#/battles", { data: "minor" });
  eq(await cards(page), ["Fixture: the scuffle", "Fixture: the siege", "Fixture: el claro", "Fixture: an incomplete battle"], "in its place in the story");
  eq((await factsOf(page, ".cc-bt-card[data-battle='fx-scuffle'] .cc-bt-line1"))[1], "Escaramuza", "its line, after how it ended");
  await density(page, "detailed");
  eq((await factsOf(page, ".cc-bt-card[data-battle='fx-scuffle'] .cc-cmeta")).slice(0, 3), ["Escaramuza", "Día 38", "Sesión 10"], "its card");
  await density(page, "compact");
  assert(!/Escaramuza|Enfrentamiento mayor/.test(await page.textContent(".cc-bt-card[data-battle='fx-clearing']")), "a battle needs no word");
  await page.click("button[aria-controls=cc-bt-filters]");
  await page.waitForSelector("select[name=battles-scale]");
  eq(await page.$$eval("select[name=battles-scale] option", o => o.map(x => x.textContent)), ["Cualquier magnitud", "Enfrentamiento mayor", "Escaramuza"], "its options");
  await page.selectOption("select[name=battles-scale]", "minor");
  await page.waitForTimeout(120);
  eq(await cards(page), ["Fixture: the scuffle"], "the filter");
  eq(nb(await page.textContent("#cc-battles-status")).trim(), "1 de 4 enfrentamientos · Escaramuza", "said");
  await page.click(".cc-bt-card[data-battle='fx-scuffle']");
  await page.waitForSelector(".cc-bt .cc-doc-h:has-text('scuffle')");
  assert(/^Escaramuza/.test((await page.textContent(".cc-bt .cc-kick")).trim()), "its page's kicker");
  await tab(page, "sides");
  const imp = await page.textContent(".cc-bt-others .cc-bt-side");
  assert(/Fixture imp/.test(imp) && /Fixture side note\./.test(imp), `an opponent without a page: ${imp}`);
  await go(page, "#/chronicle/event/s10_04");
  await page.waitForSelector(".cc-bt-block");
  eq((await factsOf(page, ".cc-bt-block .cc-relrow")).slice(0, 2), ["Escaramuza", "Desenlace"], "the event's row");
  await page.keyboard.press("Control+K");
  await page.waitForSelector("[role=combobox]");
  await page.fill("[role=combobox]", "escaramuza");
  await page.waitForTimeout(200);
  assert((await page.$$eval("#cc-sresults .cc-hit-t", ts => ts.map(t => t.textContent.trim()))).includes("Fixture: the scuffle"), "the universal search");
  noErrors(page);
  await ctx.close();
});

await check("character · one battle opens at once, several open the list filtered by them, whatever it was filtered by", async () => {
  const { ctx, page } = await open(PHONE, "#/battles", { data: "minor" });
  await page.fill(".cc-bt-page input[type=search]", "siege");
  await go(page, "#/characters/character/hungar");
  await page.waitForSelector(".cc-doc-h");
  await page.click(".cc-actrow .cc-act:has-text('Ver su combate')");
  await page.waitForSelector(".cc-bt .cc-doc-h:has-text('el claro')");
  await go(page, "#/characters/character/ayante");
  await page.waitForSelector(".cc-doc-h");
  const act = page.locator(".cc-actrow .cc-act:has-text('Ver sus 2 combates')");
  assert((await act.boundingBox()).height >= 44, "easy to tap");
  await act.click();
  await page.waitForSelector(".cc-bt-card");
  eq([hashOf(page), await page.inputValue(".cc-bt-page input[type=search]")], ["#/battles", ""], "the section, without the old search");
  eq(await cards(page), ["Fixture: the scuffle", "Fixture: el claro"], "their battles");
  eq(nb(await page.textContent("#cc-battles-status")).trim(), "2 de 4 enfrentamientos · Ayante", "and the list says whose");
  await noOverflow(page);
  await page.goBack();
  await page.waitForSelector(".cc-doc-h:has-text('Ayante')");
  await go(page, "#/characters/character/bahamut");
  await page.waitForSelector(".cc-doc-h");
  eq(await page.$$eval(".cc-act:has-text('combate')", a => a.length), 0, "none: nothing offered");
  noErrors(page);
  await ctx.close();
});

// ── Battles without a date, changes of side ─────────────────────────────────
await check("undated · placed by what bounds it in both orders, found by its place and its session, worded as unknown", async () => {
  const { ctx, page } = await open(DESKTOP, "#/battles", { data: "more" });
  const others = ["Fixture: the siege", "Fixture: el claro", "Fixture: the turncoat"];
  eq(await cards(page), ["Fixture: an unrecorded fight", ...others, "Fixture: an incomplete battle"], "before its aftermath");
  await page.click(".cc-seg button:has-text('Recientes primero')");
  const desc = await cards(page);
  eq([desc[3], desc[4]], ["Fixture: an unrecorded fight", "Fixture: an incomplete battle"], "last of those with a place in the story, latest first");
  const undated = ".cc-bt-card[data-battle='fx-undated']";
  assert((await factsOf(page, `${undated} .cc-bt-line1`)).includes("a más tardar el Día 32"), "its line: what bounds it, whole");
  assert(/Fecha desconocida · a más tardar el Día 32/.test((await heard(page, `${undated} .cc-bt-line1`))[0]) && await page.locator(`${undated} [title*='Fecha desconocida']`).count() === 1, "and that its date is unknown, for a screen reader and the mouse");
  await density(page, "detailed");
  eq(await factsOf(page, `${undated} .cc-cmeta`), ["a más tardar el Día 32", "Conocido por la sesión 8", "Kraghammer"], "its card");
  await density(page, "compact");
  await page.click("button[aria-controls=cc-bt-filters]");
  await page.waitForSelector("#cc-bt-filters");
  for (const [k, v] of [["place", "kraghammer"], ["session", "8"]]) {
    await page.selectOption(`select[name=battles-${k}]`, v);
    await page.waitForTimeout(120);
    eq(await cards(page), ["Fixture: an unrecorded fight"], `the ${k} filter`);
    await page.selectOption(`select[name=battles-${k}]`, "");
  }
  await page.click(".cc-bt-card[data-battle='fx-undated']");
  await page.waitForSelector(".cc-bt .cc-doc-h:has-text('unrecorded')");
  eq(nb(await page.textContent(".cc-bt .cc-byline")), "Fecha desconocida · a más tardar el Día 32·Conocido por la sesión 8·Kraghammer", "its byline");
  eq(await page.$$eval(".cc-bt .cc-byline a", a => a.map(x => x.getAttribute("href").split("/").slice(-2).join("/"))), ["event/s8_01", "session/8", "place/kraghammer"], "what bounds it, not a day of the calendar");
  await tab(page, "development");
  assert(await page.isVisible(".cc-bt-development .cc-muted:has-text('no hay momentos registrados')"), "says that the fight itself is not recorded");
  assert(await page.isVisible(".cc-bt-fold[open] a[href$='/event/s8_01']"), "what is known stays open");
  for (const [hash, title] of [["#/places/place/kraghammer/battles", "Enfrentamientos acá"], ["#/sessions/session/8/battles", "Enfrentamientos de la sesión"], ["#/quests/quest/cassandra/battles", "Enfrentamientos de esta misión"]]) {
    await go(page, hash);
    await page.waitForSelector(".cc-doc-h");
    const row = (await heard(page, `.cc-bt-block:has(.cc-h2:has-text('${title}')) a[href$='/battle/fx-undated']`))[0];
    assert(/Fecha desconocida · a más tardar el Día 32, Conocido por la sesión 8/.test(row), `${hash}: ${row}`);
  }
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  assert(/Date unknown · Day 32 at the latest, Known from session 8/.test((await heard(page, ".cc-bt-block .cc-relrow"))[0]), "in English");
  assert(/Day 32 at the latest/.test((await seen(page, ".cc-bt-block .cc-relrow"))[0]), "and on screen");
  noErrors(page);
  await ctx.close();
});

await check("sides · a change of side is told as one, counted once; a fold opened on a battle is closed on the next", async () => {
  const { ctx, page } = await open(DESKTOP, "#/battles/battle/fx-turncoat", { data: "more" });
  await page.waitForSelector(".cc-bt .cc-doc-h");
  eq((await page.textContent(".cc-bt-known")).trim(), "2 participantes conocidos", "one person, once");
  eq(await page.$$eval(".cc-bt-ends > li", l => l.map(x => [x.querySelector(".cc-bt-fate").textContent, [...x.querySelectorAll(".cc-tok-n")].map(a => a.textContent).join(", ")])), [["1 perdió", "Fungrim (?)"], ["1 cambió de bando", "Fungrim (?)"], ["1 sobrevivió", "Ereldra"]], "how each came out of it, the change of side besides");
  await tab(page, "sides");
  const both = await page.$$eval(".cc-bt-p:has(a[href$='/character/fungrim'])", l => l.map(x => x.textContent));
  const moves = await page.$$eval(".cc-bt-side", l => l.map(x => (x.querySelector(".cc-bt-moves") || x).textContent));
  assert(/pasó a Fixture side B en «/.test(moves[0]) && /cambió de bando/.test(both[0]) && !/Desenlace/.test(both[0]), `the side left: ${both[0]} ${moves[0]}`);
  assert(/Perdió/.test(both[1]) && /se sumó en «/.test(moves[1]), `the side joined: ${both[1]} ${moves[1]}`);
  eq(await page.$$eval(".cc-bt-ppl + .cc-plot-k", p => p.length), 1, "company only beside the party");
  await tab(page, "development");
  await page.click(".cc-bt-fold > summary");
  eq(await page.$$eval(".cc-bt-fold", f => f.map(x => x.open)), [true], "opened");
  await page.click(".cc-bt-card[data-battle='fx-clearing']");
  await page.waitForSelector(".cc-bt .cc-doc-h:has-text('el claro')");
  eq(await page.$$eval(".cc-bt-fold", f => f.map(x => x.open)), [false], "closed on another battle");
  assert(await page.isVisible(".cc-bt-outcome"), "which starts with its outcome");
  noErrors(page);
  await ctx.close();
});

// ── The real hunt: the longest page there is ────────────────────────────────
const HUNT = dataJson("battles.json").find(b => b.id === "hunt-for-elias");
await check("length · the hunt at 375 and 1280 px, both languages: its result and the first of its people on the first screen, sessions folded, every moment there", async () => {
  for (const [view, lang] of [[PHONE, "es-AR"], [PHONE, "en"], [DESKTOP, "es-AR"]]) {
    const { ctx, page } = await open(view, "#/battles/battle/hunt-for-elias", { data: "real", lang });
    await page.waitForSelector(".cc-bt .cc-doc-h");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    const at = `${view.viewport.width} px, ${lang}`;
    const m = await page.evaluate(() => { const bar = document.querySelector(".cc-bottom"), r = bar && bar.getBoundingClientRect();
      return { height: Math.round(document.querySelector(".cc-bt").getBoundingClientRect().height), banner: Math.round(document.querySelector(".cc-bt-banner").getBoundingClientRect().bottom),
        first: Math.round(document.querySelector(".cc-bt-ends .cc-tok-n").getBoundingClientRect().bottom), fold: Math.round(r && r.height ? r.top : innerHeight) }; });
    assert(m.banner < m.first && m.first <= m.fold, `${at}: the result ends at ${m.banner}, the first name at ${m.first}, the first screen at ${m.fold}`);
    if (view === PHONE) assert(m.height <= 2600, `${at}: ${m.height} px long`);
    await noOverflow(page);
    await page.screenshot({ path: path.join(OUT, `battles-hunt-${view.viewport.width}-${lang}.png`) });
    await tab(page, "development");
    const folds = await page.$$eval(".cc-bt-fold", f => f.map(x => [x.open, Math.round(x.querySelector("summary").getBoundingClientRect().height)]));
    assert(folds.length === 5 && folds.every(([open, h]) => !open && h >= 44), `${at}: before, three sessions, after — closed, easy to tap: ${JSON.stringify(folds)}`);
    assert(/«El claro»|“The Clearing”/.test(await page.textContent(".cc-bt-development")), "a session's fold names what turned it");
    eq(await page.$$eval(".cc-bt-development .cc-beat-a", a => a.length), HUNT.moments.length, `${at}: every moment links to its event`);
    noErrors(page);
    await ctx.close();
  }
});

await check("people · beside the list at 1024 px how each one came out of it has the page's width: no name broken nor squeezed into a column", async () => {
  for (const lang of ["es-AR", "en"]) for (const id of ["kraghammer-dragon", "hunt-for-elias"]) {
    const { ctx, page } = await open({ viewport: { width: 1024, height: 800 } }, `#/battles/battle/${id}`, { data: "real", lang });
    await page.waitForSelector(".cc-detail .cc-bt-end"); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(100);
    const m = await page.evaluate(() => { const box = document.querySelector(".cc-detail .cc-bt-ends").getBoundingClientRect(), names = [...document.querySelectorAll(".cc-detail .cc-bt-endl .cc-tok-n")];
      const words = n => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()]; };     // a name of one word in one line; none out of its tray
      return { n: names.length, broken: names.filter(a => words(a).length > a.textContent.trim().split(/ (?!\()/).length).map(a => a.textContent), out: names.filter(a => words(a).some(r => r.right > a.closest(".cc-bt-end").getBoundingClientRect().right - 4)).map(a => a.textContent),
        filled: [...new Set([...document.querySelectorAll(".cc-detail .cc-bt-end")].map(e => Math.round(e.getBoundingClientRect().top)))].every(top => { const row = [...document.querySelectorAll(".cc-detail .cc-bt-end")].map(e => e.getBoundingClientRect()).filter(r => Math.round(r.top) === top); return Math.abs(Math.max(...row.map(r => r.right)) - box.right) < 2; }) }; });
    assert(m.n > 2 && m.filled, `${id}, ${lang}: ${JSON.stringify(m)}`); eq([m.broken, m.out], [[], []], `${id}, ${lang}: names`);
    noErrors(page); await ctx.close();
  }
});

await check("keyboard · the folds open with Enter and Space, and their moments are reached with Tab", async () => {
  const { ctx, page } = await open(DESKTOP, "#/battles/battle/hunt-for-elias", { data: "real" });
  await page.waitForSelector(".cc-bt .cc-doc-h");
  // The parts first: ←/→ move and choose, the focus stays on the strip.
  await page.focus(".cc-bt-tabs [aria-selected=true]");
  await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(60);
  eq([await page.evaluate(() => document.activeElement.dataset.tab), await page.isVisible(".cc-bt-development")], ["development", true], "the arrows reach the story");
  eq(await page.evaluate(() => location.hash), "#/battles/battle/hunt-for-elias/development", "and the address says which part it is");
  const second = ".cc-bt-fold:nth-of-type(3)";
  await page.focus(`${second} > summary`);
  await page.keyboard.press("Enter");
  assert(await page.$eval(second, d => d.open), "Enter opens a session");
  await page.keyboard.press("Tab");
  assert(await page.evaluate(s => !!document.activeElement.closest(s) && document.activeElement.matches(".cc-beat-a"), second), "then its first moment");
  eq(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== "none"), true, "a visible focus");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Space");
  assert(!(await page.$eval(second, d => d.open)), "Space closes it");
  await page.keyboard.press("Tab");
  assert(await page.evaluate(() => document.activeElement.matches(".cc-bt-fold > summary")), "closed, Tab goes to the next session");
  noErrors(page);
  await ctx.close();
});

// ── Language, universal search, favourites, history ─────────────────────────
await check("i18n · ES → EN keeps the open battle; labels and content change language; no Spanish left", async () => {
  const { ctx, page } = await open(DESKTOP, "#/battles/battle/fx-clearing");
  await page.waitForSelector(".cc-bt .cc-doc-h");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  eq(hashOf(page), "#/battles/battle/fx-clearing", "route kept");
  eq((await page.textContent(".cc-doc-h")).trim(), "Fixture: the clearing", "English title");
  assert((await page.textContent(".cc-doc .cc-kick")).trim().startsWith("Battle"), "kind, over the title");
  assert(await page.isVisible(".cc-tabs .cc-tab-label:has-text('Battle Log')"), "tab");
  const text = await page.evaluate(() => document.querySelector(".cc-app").innerText);
  for (const w of ["Bandos", "Desarrollo", "Resultado", "Enfrentamiento", "Victoria", "Sesión"]) assert(!text.includes(w), `Spanish left: ${w}`);
  assert(/Fixture party: victory/.test(text) && /2 were captured/.test(text), "outcome in English");
  const taken = (await page.$$eval(".cc-bt-end", ls => ls.map(l => { const c = l.cloneNode(true); c.querySelectorAll("[aria-hidden=true]").forEach(x => x.remove()); return c.textContent; }))).find(s => /were captured/.test(s));
  assert(/2 were captured: .*Elías.*Eskeliga/.test(taken), `who: ${taken}`);
  await page.screenshot({ path: path.join(OUT, "battles-desktop-detail-en.png") });
  await page.click(".cc-lang button:has-text('ES')");
  await page.waitForFunction(() => document.documentElement.lang === "es-AR");
  eq((await page.textContent(".cc-doc-h")).trim(), "Fixture: el claro", "back to Spanish");
  noErrors(page);
  await ctx.close();
});

await check("search · Ctrl+K finds a battle by a fighter and by session; Enter opens it; history and favourites keep it", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  await page.keyboard.press("Control+K");
  await page.waitForSelector("#cc-sresults, [role=combobox]");
  await page.keyboard.type("eskeliga");
  await page.waitForTimeout(200);
  const groups = await page.$$eval("#cc-sresults .cc-hit-t", ts => ts.map(t => t.textContent.trim()));
  assert(groups.includes("Fixture: el claro"), `a battle among the results: ${JSON.stringify(groups)}`);
  await page.fill("[role=combobox]", "fixture: el claro");
  await page.waitForTimeout(200);
  eq((await page.textContent("#cc-sresults [aria-selected=true] .cc-hit-t")).trim(), "Fixture: el claro", "the best match is active");
  assert(/Grupo de prueba: victoria/.test(nb(await page.textContent("#cc-sresults [aria-selected=true] .cc-hit-s"))), "its row says the verdict");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".cc-bt .cc-doc-h");
  assert(/\/battle\/fx-clearing$/.test(hashOf(page)), "opened");
  await page.click(".cc-favbtn");
  await page.waitForSelector(".cc-favbtn.is-on");
  await page.waitForTimeout(1500);                      // RECENT_DWELL: counts as viewed
  const saved = await page.evaluate(() => [JSON.parse(localStorage.getItem("chronicle-favorites")).items, JSON.parse(localStorage.getItem("chronicle-recent")).items]);
  assert(saved[0].some(r => r.kind === "battle" && r.id === "fx-clearing"), "favourite stored");
  assert(saved[1].some(r => r.kind === "battle" && r.id === "fx-clearing"), "history stored");
  await go(page, "#/saved");
  await page.waitForSelector(".cc-page");
  assert(/Fixture: el claro/.test(await page.evaluate(() => document.querySelector(".cc-app").innerText)), "Saved lists the battle");
  await page.keyboard.press("Control+K");
  await page.waitForSelector("#cc-sresults");
  assert((await page.$$eval("#cc-sresults .cc-hit-t", ts => ts.map(t => t.textContent.trim()))).includes("Fixture: el claro"), "recently viewed in the empty search");
  noErrors(page);
  await ctx.close();
});

await check("keyboard · Tab from the search field reaches the filters and the cards; Enter opens a battle; Tab reaches its links", async () => {
  const { ctx, page } = await open(DESKTOP, "#/battles");
  await page.focus(".cc-bt-page input[type=search]");
  await page.keyboard.type("siege");
  await page.waitForTimeout(150);
  const tabTo = async test => { for (let i = 0; i < 20; i++) { await page.keyboard.press("Tab"); if (await page.evaluate(test)) return true; } return false; };
  assert(await tabTo(() => document.activeElement.getAttribute("aria-controls") === "cc-bt-filters"), "the filters button");
  await page.keyboard.press("Enter");
  await page.waitForSelector("#cc-bt-filters");
  assert(await tabTo(() => document.activeElement.name === "battles-session"), "the first filter");
  assert(await tabTo(() => !!document.activeElement.closest(".cc-bt-card")), "a card is reachable by Tab");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".cc-bt .cc-doc-h");
  eq(hashOf(page), "#/battles/battle/fx-siege", "opened by keyboard");
  assert(await tabTo(() => document.activeElement.dataset.tab === "sides"), "the parts are reachable");
  assert(await tabTo(() => /\/character\/ashardalon$/.test(document.activeElement.getAttribute("href") || "")), "the page's links are reachable");
  noErrors(page);
  await ctx.close();
});

await check("list · a screen reader hears a card's title and how it ended as its name, the rest as its description, both languages", async () => {
  for (const lang of ["es-AR", "en"]) {
    const { ctx, page } = await open(DESKTOP, "#/battles", { data: "real", lang });
    await page.waitForSelector(".cc-bt-card");
    // Compact: named by its title and the word its icon stands for; its facts, in full, describe it.
    const named = await page.$$eval("a.cc-line.cc-bt-card", as => as.map(a => (a.getAttribute("aria-labelledby") || "").split(" ").map(id => document.getElementById(id).textContent.trim()).join(" ").trim()));
    const facts = await heard(page, "a.cc-line.cc-bt-card .cc-line-e");
    eq([named.length, facts.length], [2, 2], "lines to read");
    for (const [i, name] of named.entries()) {
      eq(await page.getByRole("link", { name, exact: true }).count(), 1, `${lang}: a link called «${name}»`);
      assert((lang === "en" ? /day \d+/i : /día \d+/i).test(facts[i]), `${lang} «${name}»: when, in its description: ${facts[i]}`);
    }
    await density(page, "detailed");
    await page.waitForSelector(".cc-bt-card.is-full");
    const all = await page.$$eval("a.cc-bt-card", as => as.map(a => { const x = s => { const e = a.querySelector(s); return e ? e.textContent.trim().replace(/\s+/g, " ") : ""; };
      return { name: `${x(".cc-ctitle")} ${x(".cc-bt-res")}`, text: x(".cc-ctext"), meta: x(".cc-cmeta"), said: (a.getAttribute("aria-describedby") || "").split(" ").map(id => { const e = document.getElementById(id); return e ? e.textContent.trim().replace(/\s+/g, " ") : ""; }).join(" | ") }; }));
    assert(all.length > 1, "cards to read");
    for (const c of all) {
      eq(await page.getByRole("link", { name: c.name, exact: true }).count(), 1, `${lang}: a link called «${c.name}»`);
      assert(c.text && c.said.includes(c.text) && c.said.includes(c.meta), `${lang} «${c.name}»: described by its text and its line: ${c.said}`);
    }
    await ctx.close();
  }
});

// ── Phone ───────────────────────────────────────────────────────────────────
await check("page · under its figure no name is broken inside a word, on the board of outcomes nor in the sides, at every width", async () => {
  for (const [opts, widths] of [[DESKTOP, [768, 1024, 1280, 1440]], [PHONE, [320, 375, 390]]]) { const { ctx, page } = await open(opts, "#/battles", { data: "real" });
    for (const width of widths) for (const id of ["hunt-for-elias", "kraghammer-dragon"]) {
      await page.setViewportSize({ width, height: 800 }); await go(page, `#/battles/battle/${id}`); await page.evaluate(() => document.fonts.ready);
      for (const part of ["outcome", "sides"]) { await tab(page, part);
        eq(await page.$$eval(".cc-tok-n", ns => ns.filter(n => n.checkVisibility()).flatMap(n => [...n.textContent.matchAll(/\S+/g)].filter(m => { const r = document.createRange(); r.setStart(n.firstChild, m.index); r.setEnd(n.firstChild, m.index + m[0].length); return r.getClientRects().length > 1; }).map(m => m[0]))), [], `${width}, ${id}, ${part}`); }
    }
    await ctx.close(); }
});

await check("page · a long text starts short and opens whole in its place; a word longer than its line wraps, in every part, at every width", async () => {
  const W = "Donaudampfschifffahrtselektrizitätenhauptbetrieb", rest = "Then it went on for a while, with more to say than anybody would read at once, and still a little more after that, until it was over and everybody left.";
  const long = JSON.parse(fs.readFileSync(siteFile("data/battles.json"), "utf8")).filter(b => b.id === "hunt-for-elias").map(b => ({ ...b, id: "fx-long", title: `Fixture ${W}`, summary: `Fixture: ${W} was there with everybody else. ${rest}`, context: W, consequences: [{ text: W }], rewards: [{ text: W }],
    sides: b.sides.map(s => ({ ...s, label: W, note: W, participants: s.participants.map(p => ({ ...p, note: W })) })), moments: b.moments.map(m => ({ ...m, note: W })) }));
  const { ctx, page } = await open(DESKTOP, "#/battles", { data: long });
  for (const [width, height] of [[320, 700], [768, 1024], [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => { location.hash = "#/battles"; }); await page.waitForSelector(".cc-bt-card");
    for (const view of ["detailed", "compact"]) { await density(page, view); await noOverflow(page); }
    await page.evaluate(() => { location.hash = "#/battles/battle/fx-long"; }); await page.waitForSelector(".cc-bt-tabs");
    for (const id of PARTS) { await tab(page, id); await page.$$eval(".cc-bt details", ds => ds.forEach(d => { d.open = true; })); await noOverflow(page); }
  }
  await tab(page, "outcome"); await page.reload(); await page.waitForSelector(".cc-more");
  const shown = () => page.$eval(".cc-bt-story", e => e.innerText.replace(/\s+/g, " ").trim());
  const short = await shown(); assert(!short.includes("until it was over") && /… Seguir leyendo$/.test(short), `short: ${short}`);
  await page.focus(".cc-more > summary"); await page.keyboard.press("Enter");
  eq(await shown(), `Mostrar menos ${long[0].summary}`, "whole, once; the way back is drawn under it");
  assert(await page.evaluate(() => document.querySelector(".cc-more > summary").getBoundingClientRect().top > document.querySelector(".cc-more > p").getBoundingClientRect().top + 20), "under it");
  await ctx.close();
});

await check("phone · 320 px: the list, the filters and the longest page fit; the field's hint and the order are whole", async () => {
  for (const lang of ["es-AR", "en"]) {
    const { ctx, page } = await open({ ...PHONE, viewport: { width: 320, height: 640 } }, "#/battles", { data: "real", lang });
    await page.waitForSelector(".cc-bt-card");
    await noOverflow(page);
    await page.evaluate(() => document.fonts.ready);
    const cut = await page.evaluate(() => { const i = document.querySelector(".cc-bt-page input[type=search]"), s = getComputedStyle(i), c = document.createElement("canvas").getContext("2d");
      c.font = `${s.fontSize} ${s.fontFamily}`;
      return { hint: Math.round(i.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - c.measureText(i.placeholder).width), order: [...document.querySelectorAll(".cc-seg button")].map(b => b.scrollWidth - b.clientWidth) }; });
    assert(cut.hint >= 0, `${lang}: the hint is cut by ${-cut.hint} px`);
    eq(cut.order, [0, 0, 0, 0], `${lang}: the density's and the order's labels`);
    await page.click("button[aria-controls=cc-bt-filters]");
    await page.waitForSelector("#cc-bt-filters");
    await noOverflow(page);
    await go(page, "#/battles/battle/hunt-for-elias");
    await page.waitForSelector(".cc-bt .cc-doc-h");
    await noOverflow(page);
    noErrors(page);
    await ctx.close();
  }
});

await check("phone · touch: every link and button of a battle's page gives 44 px, none covers another's words; the list keeps its distance from the order", async () => {
  // What the finger really gets: from each target's first line, how far the same target answers up, down and sideways.
  const small = page => page.evaluate(async () => {
    document.querySelectorAll(".cc-bt details").forEach(d => { d.open = true; });
    await Promise.all(document.getAnimations().filter(a => a.effect.getComputedTiming().iterations < 9).map(a => a.finished.catch(() => {})));     // what opens comes in: measured once it is there
    const out = [];
    for (const e of document.querySelectorAll(".cc-bt a[href], .cc-bt summary, .cc-bt button")) {
      if (!e.checkVisibility()) continue;
      e.scrollIntoView({ block: "center" });
      const own = (x, y) => { const at = document.elementFromPoint(x, y); return !!at && e.contains(at); };
      const words = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), lines = [];     // the words on screen, not a screen reader's own
      while (words.nextNode()) if (!words.currentNode.parentElement.closest(".cc-sr")) { const text = document.createRange(); text.selectNodeContents(words.currentNode); lines.push(...text.getClientRects()); }
      const rects = lines.filter(r => r.width > 3 && r.height > 3), name = e.textContent.trim().slice(0, 40);
      if (!rects.every(r => own(r.left + r.width / 2, r.top + r.height / 2))) { out.push(`covered: ${name}`); continue; }
      const x = rects[0].left + rects[0].width / 2, y = rects[0].top + rects[0].height / 2, reach = (dx, dy) => { let n = 0; while (n < 60 && own(x + dx * (n + 1), y + dy * (n + 1))) n++; return n; };
      const high = reach(0, -1) + reach(0, 1) + 1, wide = reach(-1, 0) + reach(1, 0) + 1;
      if (high < 44 || wide < 44) out.push(`${wide}×${high}: ${name}`);
    }
    return out;
  });
  for (const [width, data, ids] of [[375, "real", ["hunt-for-elias", "kraghammer-dragon"]], [320, "real", ["hunt-for-elias"]], [390, "more", ["fx-clearing", "fx-turncoat", "fx-undated"]]]) {
    const { ctx, page } = await open({ ...PHONE, viewport: { width, height: 812 } }, "#/battles", { data });
    await page.waitForSelector(".cc-bt-card");
    const gap = () => page.evaluate(() => Math.round(document.querySelector(".cc-bt-list").getBoundingClientRect().top - document.querySelector(".cc-bt-page .cc-lt").getBoundingClientRect().bottom));
    assert(await gap() >= 12, `${width} px: the first card is ${await gap()} px from the order buttons`);
    for (const id of ids) {
      await go(page, `#/battles/battle/${id}`);
      await page.waitForSelector(".cc-bt .cc-doc-h");
      await page.evaluate(() => document.fonts.ready);
      for (const part of await page.$$eval(".cc-bt-tabs [role=tab]", ts => ts.map(t => t.dataset.tab))) { await tab(page, part); eq(await small(page), [], `${width} px, ${id}, ${part}`); await noOverflow(page); }
    }
    noErrors(page);
    await ctx.close();
  }
});

await check("phone · 375 px: the section under More, the list and the page full width, sides stacked, filters fit", async () => {
  const { ctx, page } = await open(PHONE, "#/chronicle");
  await page.tap("[data-more=sheet]");
  await page.waitForSelector(".cc-sheet a[href='#/battles']");
  await page.tap(".cc-sheet a[href='#/battles']");
  await page.waitForSelector(".cc-bt-card");
  await noOverflow(page);
  await page.click("button[aria-controls=cc-bt-filters]");
  await page.waitForSelector("#cc-bt-filters");
  await noOverflow(page);
  await page.screenshot({ path: path.join(OUT, "battles-phone-list.png") });
  await page.click(".cc-sheet-f .cc-btn:last-child");                         // the filters are a sheet on phones; its last button shows what is left
  await page.waitForSelector(".cc-sheet", { state: "detached" });
  await page.tap(".cc-bt-card[data-battle='fx-clearing']");
  await page.waitForSelector(".cc-bt .cc-doc-h");
  await noOverflow(page);
  await tab(page, "sides");
  const xs = await page.$$eval(".cc-bt-side", s => s.map(x => Math.round(x.getBoundingClientRect().left)));
  assert(xs.length === 3 && xs.every(x => x === xs[0]), `sides stacked: ${xs}`);
  await page.screenshot({ path: path.join(OUT, "battles-phone-detail.png"), fullPage: true });
  await page.goBack();
  await page.waitForSelector(".cc-bt-card");
  eq(hashOf(page), "#/battles", "Back to the list");
  noErrors(page);
  await ctx.close();
});

await check("list · compact: a line per battle, each result with its icon and its word, nothing cut, at every width and in both languages; the party's portraits at the end", async () => {
  for (const lang of ["es-AR", "en"]) for (const width of [320, 375, 390, 768, 1024, 1440]) {
    const { ctx, page } = await open(width < 720 ? { ...PHONE, viewport: { width, height: 812 } } : { viewport: { width, height: 820 } }, "#/battles", { lang, data: "minor" });
    await page.waitForSelector(".cc-line.cc-bt-card");
    const r = await page.evaluate(() => { const all = [...document.querySelectorAll(".cc-line.cc-bt-card")];
      const cut = all.flatMap(a => [...a.querySelectorAll("*")].filter(e => { const s = getComputedStyle(e); return !e.closest(".cc-sr") && (s.textOverflow === "ellipsis" || s.webkitLineClamp !== "none" || (s.overflow === "hidden" && e.scrollWidth > e.clientWidth + 1 && !e.matches(".cc-fig-p"))); }).map(e => e.className));
      return { n: all.length, cut, low: all.filter(a => a.getBoundingClientRect().height < 44).length,
        out: all.flatMap(a => { const b = a.getBoundingClientRect(); return [...a.querySelectorAll(".cc-fact,.cc-figs,.cc-pip,.cc-line-t")].filter(e => { const x = e.getBoundingClientRect(); return x.width && (x.right > b.right + 1 || x.left < b.left - 1); }).map(e => e.textContent); }),
        bare: all.flatMap(a => [...a.querySelectorAll(".cc-fact")]).filter(f => !f.querySelector("svg") || !f.querySelector(".cc-fact-v").textContent.trim()).length,
        seals: document.querySelectorAll(".cc-bt-card[data-battle=fx-clearing] .cc-bt-who .cc-fig").length,
        ends: [...document.querySelectorAll(".cc-bt-card[data-battle=fx-clearing] .cc-pip")].map(p => p.querySelector("svg") && p.title === p.querySelector(".cc-sr").textContent.replace(/^, /, "") && p.querySelector("[aria-hidden=true]:not(svg)").textContent) }; });
    eq([r.n, r.cut, r.low, r.out, r.bare, r.seals, r.ends], [4, [], 0, [], 0, 4, ["1", "2", "1", "1", "6"]], `${lang} ${width}`);
    await noOverflow(page);
    noErrors(page);
    await ctx.close();
  }
});

await check("summary · by outcome, each person a link and each outcome the event that tells it, on a phone and in both languages", async () => {
  for (const lang of ["es-AR", "en"]) {
    const { ctx, page } = await open(PHONE, "#/battles/battle/hunt-for-elias", { data: "real", lang });
    await page.waitForSelector(".cc-bt-ends");
    const people = HUNT.sides.flatMap(s => s.participants.map(p => p.id));
    eq((await page.$$eval(".cc-bt-ends .cc-tok", as => as.map(a => a.getAttribute("href").split("/").pop()))).sort(), [...people].sort(), `${lang}: everyone once`);
    const told = await page.$$eval(".cc-bt-ends .cc-bt-ev a", as => as.map(a => a.getAttribute("href").split("/").pop()));
    HUNT.sides.flatMap(s => s.participants).filter(p => p.evidence && !["survived", "unknown"].includes(p.outcome)).forEach(p => assert(told.includes(p.evidence), `${lang}: ${p.id}'s outcome leads to ${p.evidence}`));
    eq(await page.$$eval(".cc-bt-ends > li", ls => ls.filter(l => !l.querySelector(".cc-bt-fate svg") || !/^\d+ \S/.test(l.querySelector(".cc-bt-fate").textContent.trim())).length), 0, `${lang}: each outcome its icon, its count and its word`);
    assert(await page.isVisible(".cc-bt-outs .cc-bt-ev a"), `${lang}: the result leads to its event too`);
    noErrors(page);
    await ctx.close();
  }
});

await browser.close();
server.close();
const failed = results.filter(r => r[0] === "FAIL");
console.log(`\n${results.length - failed.length}/${results.length} battle log checks passed`);
process.exit(failed.length ? 1 : 0);
