// Browser tests of the dashboard «Now» (run by tests/browser/features.mjs, or on their own from PowerShell/cmd:
// node tests/browser/now.mjs). The real campaign's latest state; arcs, commitments, battles and a log's partyAt from
// fixtures served with page.route (data/ is never written): the blocks and their order, the party's state, the commitments
// that go together, the cards, what folds and what opens in place, the size of the page, links keeping the section, Back,
// the keyboard, the language switch, a phone, beside an open entry.
// Screenshots → test-results/now-*.png.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { ROOT, siteFile, dataJson, myTurn } from "./site.mjs";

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

const json = dataJson;
const es = json("data/i18n/es-AR.json"), drop = (x, key) => { const { [key]: _, ...rest } = x; return rest; };
// The real campaign without what only the DM can add (arcs, commitments, whose quest it is, where the log leaves each
// one, what became of a fighter): what the dashboard says from the chronicle alone. `data: "real"` = as recorded.
const sessions = Object.fromEntries(Object.entries(json("data/sessions.json")).map(([no, s]) => [no, drop(s, "partyAt")]));
const PLAIN = { sessions, arcs: [], commitments: [], quests: json("data/quests.json").map(q => drop(q, "protagonistIds")),
  battles: json("data/battles.json").map(b => ({ ...b, sides: b.sides.map(s => ({ ...s, participants: s.participants.map(p => drop(p, "later")) })) })) };
const LAST = Math.max(...Object.keys(sessions).map(Number));
const closing = { en: sessions[LAST].endedHere, "es-AR": (es.sessions && es.sessions[LAST] && es.sessions[LAST].endedHere) || sessions[LAST].endedHere };

// Test-only records over real events (their titles say they are fixtures; nothing here is campaign content).
const arc = (id, title, protagonistIds, beats, more) => ({ id, title, summary: "Fixture summary.", status: "active", scope: "individual", protagonistIds, beats, ...more });
const ARCS = [arc("fx-now-arc", "Fixture open story", ["sorfon"], [{ eventId: "s1_02" }, { eventId: "s16_07", role: "turning" }]),
  arc("fx-now-mortis", "Fixture story of Mortis", ["mortis"], [{ eventId: "s2_04" }, { eventId: "s16_04" }]),
  arc("fx-now-ereldra", "Fixture story of Ereldra", ["ereldra"], [{ eventId: "s15_10" }, { eventId: "s17_13", role: "turning" }]),
  arc("fx-now-world", "Fixture world story", [], [{ eventId: "s16_04" }, { eventId: "s17_13", role: "turning" }], { scope: "world" })];
const due = (id, title, deadline, who, more) => ({ id, title, status: "pending", deadline, responsibleIds: who, ...more });
const COMMITMENTS = [due("fx-exact", "Fixture: exact", { day: 42, precision: "exact" }, ["sorfon"]),
  due("fx-hours", "Fixture: hours", { after: { amount: 24, unit: "hour" }, precision: "approximate" }, ["ereldra"], { setBy: { eventId: "s15_10" } }),
  due("fx-today", "Fixture: due today", { day: 40, precision: "exact" }, ["ayante"]), due("fx-late", "Fixture: overdue", { day: 38, precision: "exact" }, ["mortis"]),
  due("fx-undated", "Fixture: no date", { precision: "unknown", text: "soon" }, []),
  due("fx-done", "Fixture: settled", { day: 41, precision: "exact" }, [], { status: "fulfilled", resolution: { eventId: "s17_13" } }),
  due("fx-old", "Fixture: settled long ago", { day: 30, precision: "exact" }, [], { status: "fulfilled", resolution: { eventId: "s15_10" } })];
const LATER = "Fixture: still held in the tower, as the raven told them.";
const BATTLES = [...PLAIN.battles, { id: "fx-now-siege", title: "Fixture: a siege under way", status: "ongoing",
  sides: [{ id: "party", participants: [{ id: "mortis", outcome: "captured", later: { eventId: "s16_04", text: LATER } }] }, { id: "dragon", participants: [{ id: "ashardalon", outcome: "escaped" }] }],
  moments: [{ eventId: "s13_07", role: "start" }] }];
const FULL = { arcs: ARCS, commitments: COMMITMENTS, battles: BATTLES };
// The session log's own word on where everyone is (sessions.json partyAt).
const withPartyAt = partyAt => ({ sessions: { ...sessions, [LAST]: { ...sessions[LAST], partyAt } } });

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge", headless: true });
const results = [], errors = [];
async function check(name, fn, { always } = {}) {
  if (!always && !myTurn()) return;
  try { await fn(); results.push(["ok", name]); console.log(`ok   ${name}`); }
  catch (e) { results.push(["FAIL", name, e.message]); console.log(`FAIL ${name}\n     ${e.message}`); }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => assert(JSON.stringify(a) === JSON.stringify(b), `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const nb = s => (s || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
const DESKTOP = { viewport: { width: 1280, height: 820 } };
const PHONE = { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

async function open(ctxOpts, hash, { data, lang } = {}) {
  const ctx = await browser.newContext({ ...ctxOpts, serviceWorkers: "block" });
  await ctx.addInitScript(l => { try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed"); if (l) localStorage.setItem("chronicle-lang", l); } catch (e) {} }, lang || null);
  for (const [name, body] of Object.entries(data === "real" ? {} : { ...PLAIN, ...data })) await ctx.route(`**/data/${name}.json`, r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }));
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`${hash}: ${e.message}`));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(`${hash}: ${m.text()}`); });
  page.on("response", r => { if (r.status() >= 400 && !/favicon.ico$/.test(r.url())) errors.push(`${hash}: ${r.status()} ${r.url()}`); });
  await page.goto(BASE + (hash || ""));
  await page.waitForSelector(".cc-page, .cc-doc", { timeout: 15000 });
  return { ctx, page };
}
const hashOf = page => new URL(page.url()).hash;
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const blocks = page => page.$$eval(".cc-now-b", els => els.map(e => e.className.match(/is-(\w+)/)[1]));
const text = async (page, sel) => nb(await page.textContent(sel));
// The fonts come from the network: measured before they arrive, the same page is some 40 px longer.
const height = async page => {
  await page.waitForFunction(() => document.fonts.status === "loaded" && [...document.fonts].some(f => f.status === "loaded"), null, { timeout: 10000 }).catch(() => {});
  return page.evaluate(() => document.querySelector(".cc-main").scrollHeight);
};
const isOpenAt = (page, sel) => page.$eval(sel, e => e.open);
const cards = page => page.$$eval(".cc-now-pc", els => els.map(e => e.innerText.replace(/[\u00a0\s]+/g, " ").trim()));
// Who is where, a line for each place; and the state above them.
const placed = async page => (await page.$$eval(".cc-now-at>li", ls => ls.map(l => l.textContent))).map(nb);
const party = page => text(page, ".is-where .cc-fact:nth-child(2) dd");
// What a finger can really press of each link, button and summary: the height of the area that answers for it (nothing
// over it, nothing of a neighbour's), when it is less than 44 px.
const small = page => page.evaluate(() => [...document.querySelectorAll(".cc-now a[href],.cc-now button,.cc-now summary")].filter(e => e.checkVisibility()).flatMap(e => {
  e.scrollIntoView({ block: "center" });
  const r = e.getClientRects()[0], x = r.left + Math.min(r.width / 2, 40), y = r.top + r.height / 2;
  const own = py => { const at = document.elementFromPoint(x, py); return !!at && (at === e || e.contains(at)); };
  let up = 0, down = 0;
  while (up < 60 && own(y - up - 1)) up++;
  while (down < 60 && own(y + down + 1)) down++;
  return own(y) && up + down + 1 >= 43 ? [] : [`${own(y) ? up + down + 1 : "covered"} ${e.textContent.trim().slice(0, 30)}`];     // whole pixels: 44 px can answer at 43 of them
}));
const openAll = async page => { for (let i = 0; i < 30; i++) { const shut = page.locator(".cc-now-disc:not([open])>summary, .cc-now-more[aria-expanded=false]"); if (!await shut.count()) return; await shut.first().click(); } };
// Everything drawn inside the dashboard stays inside its page.
const outside = page => page.evaluate(() => { const box = document.querySelector(".cc-now").getBoundingClientRect();
  return [...document.querySelectorAll(".cc-now *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && !e.closest(".cc-sr") && (r.left < box.left - 0.5 || r.right > box.right + 0.5); }).map(e => e.className || e.tagName); });

await check("now · desktop: where things stand on the first screen, one card per member, the party's quests, a short page", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now");
  await page.waitForSelector(".cc-now .cc-now-pc");
  eq(await text(page, ".cc-now .cc-sec-h"), "Ahora", "title");
  assert(await page.isVisible(".cc-tab[href='#/now']"), "a tab");
  eq(await text(page, ".cc-now .cc-sec-sub"), `Al día hasta la sesión ${LAST}`, "up to date through the latest session");
  eq(await blocks(page), ["where", "last", "party", "remember", "quests"], "only the blocks with something recorded, in order");
  assert(/^Día 40\b/.test(await text(page, ".is-where .cc-fact:first-child dd")), "the day number first");
  eq(await page.getAttribute(".is-where .cc-fact:first-child a", "href"), "#/chronicle/calendar/d0040", "leading to that day of the calendar");
  assert((await text(page, "#cc-now-last")).startsWith(`Última sesión${LAST} · `), "the last session, by its title");
  const group = await party(page);
  assert(/^Separados, en 3 lugares/.test(group), `how they stand: ${group}`);
  eq(await placed(page), ["Templo de Sarenrae: Ereldra y Mortis", "La montaña sobre Vasselheim: Ayante", "La forja de Tyr: Sorfon"], "who is where, Ereldra and Mortis in one scene");
  assert(/últimas escenas, sesión 17/.test(group), "as last seen, not as a fact");
  eq(await text(page, ".cc-now-sit"), `Cómo terminó ${nb(closing["es-AR"])}`, "the log's closing line, as written");
  assert(await page.$eval(".cc-now-sit", e => e.getBoundingClientRect().height < 90), "cut to three lines: not a second recap");
  const list = await cards(page);
  eq(list.length, 4, "four party members");
  list.forEach(c => { assert(/Último lugar/.test(c) && /Última escena/.test(c), `'last', never 'is at': ${c}`); eq((c.match(/Objetivos? personal/g) || []).length, 1, "one line of goals of their own"); });
  assert(/Situación actual \(3\)/.test(list[1]), "three lines of the log are Ereldra's: the first shown, the count said");
  eq(list.map(c => (c.match(/Compartido con \S+/g) || []).join()), ["Compartido con Sorfon", "Compartido con Mortis,Compartido con Mortis", "Compartido con Ereldra,Compartido con Ereldra", "Compartido con Ayante"], "shared goals named as such, each with whom");
  assert(list.every(c => c.lastIndexOf("Última escena") > c.lastIndexOf("Objetivo")), "what already happened comes last");
  eq(await page.$$eval(".cc-now-pc a[href*='/quest/']", as => as.length), 10, "4 own goals and 3 shared ones, each on its two cards — not a dozen each");
  eq([await text(page, "#cc-now-quests .n"), await page.$$eval(".is-quests .cc-relrow", as => as.length)], ["7", 7], "the party's quests: as many as the heading says");
  eq([await page.getAttribute(".is-quests .cc-act", "href"), await text(page, ".is-quests .cc-act")], ["#/quests", "Ver las 14 misiones en curso"], "every active quest one click away");
  eq(await page.$$eval(".cc-now-links a", as => as.map(a => a.getAttribute("href"))), [`#/now/session/${LAST}`, `#/now/recap/${LAST}`], "and where to read on, one click away");
  const first = await page.$eval(".cc-now-pc", e => e.getBoundingClientRect().top);
  assert(first < 620, `the first card starts on the first screen: ${first}`);
  const h = await height(page); assert(h <= 1700, `at most 1700 px: ${h}`);
  eq(await outside(page), [], "nothing sticks out");
  await page.screenshot({ path: path.join(OUT, "now-desktop.png"), fullPage: true });
  await ctx.close();
});

await check("now · as recorded: every block the campaign fills, on a computer and on a phone, in both languages", async () => {
  for (const [view, lang, max] of [[DESKTOP, "es-AR", 1900], [PHONE, "es-AR", 2150], [PHONE, "en", 2150]]) {
    const { ctx, page } = await open(view, "#/now", { data: "real", lang }), at = `${view.viewport.width} px, ${lang}`;
    await page.waitForSelector(".cc-now .cc-now-pc");
    eq(await blocks(page), ["where", "deadlines", "last", "party", "remember", "quests", "arcs", "battles"], `${at}: the most urgent first`);
    const group = await party(page), en = lang === "en";
    assert(/^(Separados, en 3 lugares|Split up, in 3 places)/.test(group) && !/últimas escenas|latest scenes/.test(group), `${at}: as the log leaves them, not as last seen: ${group}`);
    eq((await placed(page))[0], en ? "Temple of Sarenrae: Ereldra · Mortis, separately" : "Templo de Sarenrae: Ereldra · Mortis, por separado", `${at}: two in one place, and that the log leaves them as two groups`);
    eq((await placed(page)).map(x => x.replace(/^.*: /, "")).slice(1), ["Ayante", "Sorfon"], `${at}: the others, each at their place`);
    const due = await text(page, ".is-deadlines .is-group>summary"), owed = (await page.$$eval(".is-deadlines .cc-now-g-l>span", els => els.map(e => e.textContent)));
    assert(/^(Lo que exige Ashardalon 4 compromisos|What Ashardalon demands 4 commitments)/.test(due) && (due.match(/Ereldra · .*?≈ (Día|Day) 41/g) || []).length === 1, `${at}: Ashardalon's demands together, who owes them and when said once: ${due}`);
    assert(owed.length === 4 && new Set(owed).size === 4 && await page.isVisible(".is-deadlines .cc-now-g-l>span:last-child"), `${at}: and the four can be read without opening it: ${owed.join(" | ")}`);
    const list = await cards(page), words = await text(page, ".cc-now");
    eq(list.map(c => /\b(Arco|Arc)\b/.test(c)), [false, true, true, true], `${at}: an arc on its protagonist's card`);
    assert(!/undefined|null|\[object/.test(words), `${at}: nothing broken in the words`);
    // The date, the party, the log's closing line and the first deadline without scrolling.
    const seen = await page.evaluate(() => { const bar = document.querySelector(".cc-bottom"), r = bar && bar.getBoundingClientRect(), fold = r && r.height ? r.top : innerHeight; return [".is-deadlines .is-group", ".cc-now-sit"].map(q => document.querySelector(q).getBoundingClientRect().bottom <= fold); });
    eq(seen, [true, true], `${at}: what is owed and how the last session ended, on the first screen`);
    eq(await page.$$eval(".cc-now-folds .cc-now-disc", ds => ds.map(d => d.open)), Array(3).fill(view === DESKTOP), `${at}: the long lists, folded on a phone`);
    eq((await page.$$eval(".cc-now-folds .cc-h2", hs => hs.map(x => x.textContent))).map(x => nb(x).replace(/^\D+/, "")), ["7", "1", en ? "2 were captured, 1 escaped" : "2 cayeron en cautiverio, 1 escapó"], `${at}: each heading says how many it holds, or what came of them`);
    const h = await height(page); assert(h <= max, `${at}: at most ${max} px: ${h}`);
    eq(await outside(page), [], `${at}: nothing sticks out`);
    await page.screenshot({ path: path.join(OUT, `now-recorded-${view.viewport.width}-${lang}.png`), fullPage: true });
    await ctx.close();
  }
});

await check("now · links open their entry beside the dashboard, which still fits; Back returns; the keyboard does it too", async () => {
  const { ctx, page } = await open({ viewport: { width: 1024, height: 800 } }, "#/now");
  await page.waitForSelector(".cc-now-lines .is-scene a");
  const href = await page.getAttribute(".cc-now-lines .is-scene a", "href");
  assert(/^#\/now\/event\//.test(href), `an event link keeps the section: ${href}`);
  await page.click(".cc-now-lines .is-scene a");
  await page.waitForSelector(".cc-detail .cc-doc-h");
  assert(await page.isVisible(".cc-now .cc-sec-h"), "the dashboard stays beside the entry");
  eq(await outside(page), [], "and fits in half the screen");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/now");
  // A card by keyboard: the member, the place, the goals and, last, the latest scene — in reading order, each with a visible focus.
  await page.focus(".cc-now-pc .cc-chip");
  const seen = [];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab");
    seen.push(await page.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return [e.getAttribute("href").split("/")[2], s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0]; }));
  }
  eq(seen, [["place", true], ["quest", true], ["quest", true], ["event", true]], "reading order, focus shown");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => /^#\/now\/quest\//.test(location.hash));
  await page.waitForSelector(".cc-detail .cc-doc-h");
  await ctx.close();
});

await check("now · deadlines, arcs and battles: overdue first, each on its member's card, only what is still open, nothing twice", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now", { data: FULL });
  await page.waitForSelector(".cc-now .is-arcs");
  eq(await blocks(page), ["where", "deadlines", "last", "party", "remember", "quests", "arcs", "battles"], "every block with records, the most urgent first");
  eq(await text(page, ".is-where .cc-fact:first-child dd"), "Día 40 · 11 Misuthar 867registrado como «40 Horisal 867»", "the date shown, and what the log recorded when it differs");
  const rows = (await page.$$eval(".is-deadlines .cc-relrow", els => els.map(e => e.textContent))).map(nb);
  eq(rows.map(r => r.match(/Fixture: (overdue|due today|hours|exact|no date)/)[1]), ["overdue", "due today", "hours", "exact", "no date"], "overdue, then the nearest, no date last");
  eq(rows.map(r => /Vencido/.test(r)), [true, false, false, false, false], "a badge only where the state is news");
  assert(/^Fixture: hours\s*Ereldra · Plazo: .*Día.* · \S/.test(rows[2]), `whose it is, and the calendar's words: ${rows[2]}`);
  eq(rows[4].replace(/^Fixture: no date\s*/, ""), "No consta quién responde · Sin plazo conocido", "what nobody recorded is said to be unknown: who answers for it, and when");
  assert(!/undefined|null/.test(rows.join()) && rows.slice(0, 4).every(r => !/No consta/.test(r)), `and only there: ${rows.join(" | ")}`);
  const settled = await text(page, ".is-deadlines .cc-now-src");
  assert(/^Resuelto en la sesión 17: Fixture: settled/.test(settled) && !/long ago/.test(settled), `settled in the latest session only: ${settled}`);
  const list = await cards(page);
  eq(list.map(c => /Arco/.test(c)), [false, true, true, true], "an arc only on its protagonist's card");
  eq(list.map(c => (c.match(/Compromiso (Fixture: (?:due today|hours|overdue|exact))/) || [])[1]), ["Fixture: due today", "Fixture: hours", "Fixture: overdue", "Fixture: exact"], "each one's own commitment");
  eq(list.map(c => /Fixture: [a-z ]+ · Vencido/.test(c)), [false, false, true, false], "an overdue one says so on the card too");
  eq(await page.$$eval(".is-arcs .cc-relrow", as => as.map(a => a.getAttribute("href"))), ["#/now/arc/fx-now-world"], "below, the arc that is nobody's own");
  assert(/Punto de inflexión: /.test(await text(page, ".is-arcs")), "its latest turning point");
  eq(await text(page, ".is-arcs .cc-act"), "Ver los 4 arcos activos", "the whole list");
  eq(await page.$$eval(".is-battles .cc-relrow", as => as.map(a => a.getAttribute("href"))), ["#/now/battle/fx-now-siege", "#/now/event/s16_04"], "under way, and the event behind where the captured one stands now");
  const fights = await text(page, ".is-battles");
  assert(fights.includes(LATER) && /Mortis · Cayó en cautiverio/.test(fights), `its words: ${fights}`);
  assert(!/Ashardalon|Haftif/.test(fights), "an escape with nothing recorded since is history, not the present");
  eq(await text(page, "#cc-now-battles .n"), "1 en curso, 1 cayó en cautiverio", "the heading says it, in the battle log's words");
  const h = await height(page); assert(h <= 2050, `a short page even with everything recorded: ${h}`);
  eq(await outside(page), [], "nothing sticks out");
  await page.screenshot({ path: path.join(OUT, "now-full.png"), fullPage: true });
  await ctx.close();
});

await check("now · commitments that go together: read folded, each with its page, state, deadline and source when open; all of them on the card", async () => {
  const ids = ["ashardalon-heart", "ashardalon-white-stone", "ashardalon-page-666", "ashardalon-dis-castle"], sel = ".is-deadlines .is-group", card = ".cc-now-pc:nth-child(2)";
  let { ctx, page } = await open(PHONE, "#/now", { data: "real" });
  await page.waitForSelector(sel);
  eq(await isOpenAt(page, sel), false, "folded");
  await page.focus(`${sel}>summary`);
  await page.keyboard.press("Enter");
  await page.waitForSelector(`${sel}[open] .cc-relrow`);
  eq(await page.$$eval(`${sel} .cc-relrow`, as => as.map(a => a.getAttribute("href").split("/").pop())), ids, "each leads to its own page");
  assert((await page.$$eval(`${sel} .cc-relrow`, as => as.map(a => a.textContent))).every(x => /Pendiente$/.test(nb(x))), "each with its own state; what they share is not repeated");
  eq(await page.$$eval(`${sel} .cc-now-lines a`, as => as.map(a => a.getAttribute("href"))), ["#/now/character/ashardalon", "#/now/event/s15_10"], "who demands them, and the event that set them");
  eq(await page.locator(`${sel} .cc-now-g-l`).count(), 0, "open, the titles are not there twice");
  eq(await page.evaluate(() => document.activeElement.tagName), "SUMMARY", "the focus stays");
  // The card: the group by its name and count; its line opens it, wherever it is touched, and its label closes it.
  assert(/Compromisos Lo que exige Ashardalon \(4\)/.test((await cards(page))[1]), `all of them on her card: ${(await cards(page))[1]}`);
  const line = await page.$eval(`${card} .is-due`, e => e.getBoundingClientRect().height);
  assert(line >= 44, `a 44 px target: ${line}`);
  eq(await page.$eval(`${card} .is-due`, e => { e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [[4, 4], [r.width - 4, 4], [r.width / 2, r.height / 2], [4, r.height - 4]].map(([x, y]) => document.elementFromPoint(r.left + x, r.top + y).tagName); }), Array(4).fill("BUTTON"), "all of it the button");
  await page.locator(`${card} .is-due`).tap();
  eq(await page.$$eval(`${card} .is-due a`, as => as.map(a => a.getAttribute("href").split("/").pop())), ids, "the same four");
  // An entry and Back: what was open stays open, for the visit.
  await page.locator(`${sel} .cc-relrow`).first().tap();
  await page.waitForSelector(".cc-doc-h");
  await page.goBack();
  await page.waitForSelector(`${sel}[open]`);
  eq(await page.getAttribute(`${card} .is-due button`, "aria-expanded"), "true", "the card too");
  await page.locator(`${card} .is-due button`).tap();
  eq(await page.getAttribute(`${card} .is-due button`, "aria-expanded"), "false", "closed by its label");
  await ctx.close();
  // Two of one person's demands, one late and with its own source; the folded group hides none of it.
  const some = json("data/commitments.json").filter(c => ids.includes(c.id)).slice(0, 2);
  some[0] = { ...some[0], deadline: { day: 39, precision: "exact" }, setBy: { eventId: "s16_02", personId: "ashardalon" } };
  ({ ctx, page } = await open(PHONE, "#/now", { data: { commitments: some }, lang: "en" }));
  await page.waitForSelector(sel);
  const shut = await text(page, `${sel}>summary`);
  assert(/2 commitments\s*Ereldra\s*Overdue\s*Deliver a sample of the white stone \(Deadline: Day 39 · Overdue\)\s*Deliver page 666 of Baba Yaga's book \(Deadline: ≈ Day 41\)$/.test(shut), `each says its own: ${shut}`);
  assert(/What Ashardalon demands \(2\)\s*·\s*Deliver a sample of the white stone · Overdue/.test((await cards(page))[1]), `the late one is named on the card: ${(await cards(page))[1]}`);
  await page.locator(`${sel}>summary`).tap();
  const open2 = (await page.$$eval(`${sel} .cc-relrow`, as => as.map(a => a.textContent))).map(nb);
  assert(/Session 16.*Overdue$/.test(open2[0]) && /Pending · Deadline: ≈ Day 41 · .* · What Ashardalon Wants · Session 15$/.test(open2[1]), `its state, deadline and source: ${open2.join(" | ")}`);
  eq(await outside(page), [], "nothing sticks out");
  await ctx.close();
});

await check("now · a cut text opens in place, all of it: the closing line, and every line of the log about a member", async () => {
  for (const [view, press] of [[PHONE, l => l.tap()], [DESKTOP, l => l.press("Enter")]]) {
    const { ctx, page } = await open(view, "#/now", { data: "real" }), at = `${view.viewport.width} px`, effects = es.sessions[LAST].effects.filter(x => /^(Ereldra se|Ereldra lleva|Haftif)/.test(x));
    await page.waitForSelector(".cc-now-pc");
    const cut = sel => page.$eval(sel, e => e.scrollHeight > e.clientHeight + 2);
    eq(await cut(".cc-now-sit .is-closing"), true, `${at}: the closing line is cut`);
    await press(page.locator(".cc-now-sit button"));
    eq([await cut(".cc-now-sit .is-closing"), await page.getAttribute(".cc-now-sit button", "aria-expanded")], [false, "true"], `${at}: opened, whole`);
    const card = page.locator(".cc-now-pc").nth(1);
    eq([effects.length, await card.locator(".is-state li").count()], [3, 0], `${at}: the first of three`);
    await press(card.locator(".is-state button"));
    eq((await card.locator(".is-state li").allTextContents()).map(nb), effects.map(nb), `${at}: every line of the log about her, as written`);
    eq(await card.locator(".is-state dd>a").getAttribute("href"), `#/now/session/${LAST}`, `${at}: and its source`);
    eq(await page.$$eval(".cc-now-pc:first-child .is-state button", bs => bs.length), 0, `${at}: a short one is whole, with nothing to open`);
    eq(await outside(page), [], `${at}: nothing sticks out`);
    await ctx.close();
  }
});

await check("now · the log's own word on where everyone is: confirmed, and still not 'together' for two groups in one place", async () => {
  const all = ["ayante", "ereldra", "mortis", "sorfon"], fact = party;
  let { ctx, page } = await open(DESKTOP, "#/now", { data: withPartyAt([{ characterIds: all, locationId: "temple-of-sarenrae" }]) });
  await page.waitForSelector(".cc-now .cc-now-pc");
  eq(await fact(page), "Reunidos en Templo de Sarenrae" + "Como los deja el registro de la sesión 17.", "together, by the log");
  (await cards(page)).forEach(c => assert(/Al cierre/.test(c) && !/Último lugar/.test(c), "confirmed, not 'last'"));
  await ctx.close();
  ({ ctx, page } = await open(DESKTOP, "#/now", { lang: "en", data: withPartyAt([{ characterIds: ["ereldra"], locationId: "temple-of-sarenrae" }, { characterIds: ["mortis", "ayante", "sorfon"], locationId: "temple-of-sarenrae" }]) }));
  await page.waitForSelector(".cc-now .cc-now-pc");
  assert(/^Same place \(.+\), separate groups: Ayante, Mortis,? and Sorfon · Ereldra/.test(await fact(page)), `one place, two groups: ${await fact(page)}`);
  eq(await placed(page), [], "whose name is already there");
  await ctx.close();
  // On the narrowest phone, in both languages: everybody somewhere else; groups of two and of one in one place; somebody
  // the log leaves nowhere, who is not placed by us.
  const at = (locationId, ...characterIds) => ({ characterIds, locationId }), NARROW = { ...PHONE, viewport: { width: 320, height: 640 } };
  for (const [lang, log, state, lines, missing] of [
    ["es-AR", [at("emon", "ayante"), at("temple-of-sarenrae", "ereldra"), at("tyrs-forge", "mortis"), at("vasselheim-mountain", "sorfon")], /^Separados, en 4 lugares/, [": Ereldra", ": Mortis", ": Sorfon", ": Ayante"]],
    ["en", [at("temple-of-sarenrae", "ereldra", "sorfon"), at("temple-of-sarenrae", "mortis"), at("tyrs-forge", "ayante")], /^Partly separated/, [": Ereldra and Sorfon · Mortis, separately", ": Ayante"]],
    ["es-AR", [at("temple-of-sarenrae", "ereldra"), at("temple-of-sarenrae", "mortis"), at("tyrs-forge", "ayante")], /^Separados/, [": Ereldra · Mortis, por separado", ": Ayante"], "Sorfon"],
    ["es-AR", [at("temple-of-sarenrae", "ereldra"), at("temple-of-sarenrae", "mortis")], /^No consta dónde están todos/, [": Ereldra · Mortis, por separado"], "Ayante y Sorfon"]]) {
    const next = LAST + 1;       // a session without events yet: whoever its log does not place is nowhere
    ({ ctx, page } = await open(NARROW, "#/now", { lang, data: { sessions: { ...sessions, [next]: { title: "Fixture session", playedOn: "2027-01-02", endedHere: "Fixture: dawn.", effects: [], partyAt: log } } } }));
    await page.waitForSelector(".cc-now .cc-now-pc");
    const said = await fact(page), rows = await placed(page);
    assert(state.test(said), `${lang}: ${said}`);
    eq(rows.map(x => x.replace(/^[^:]+/, "")).sort(), [...lines].sort(), `${lang}: who is where`);
    assert(rows.every(x => x.indexOf(":") > 3), `each place by its name: ${rows.join(" | ")}`);
    eq((said.match(/(?:Sin lugar registrado en la sesión|No place recorded in session) 18: ([^.]+)\./) || [])[1], missing, "and whoever has no place, by name");
    eq([await fits(page), await outside(page)], [true, []], "nothing sticks out at 320 px");
    await ctx.close();
  }
});

await check("now · a session logged before its events, then with one member: unknown said as unknown, the cards as of their own session", async () => {
  const next = LAST + 1, log = { title: "Fixture session", playedOn: "2027-01-02", endedHere: "Fixture: dawn.", effects: [] };
  const lone = { id: `s${next}_01`, session: next, campaignDay: 41, title: "Fixture scene", summary: "Fixture.", type: "decision", locationId: "emon", characterIds: ["ayante"] };
  for (const events of [[], [lone]]) {
    const { ctx, page } = await open(DESKTOP, "#/now", { data: { sessions: { ...sessions, [next]: log }, events: [...json("data/events.json"), ...events] } });
    await page.waitForSelector(".cc-now .cc-now-pc");
    const fact = await party(page), list = await cards(page);
    if (!events.length) eq(fact, "No consta dónde está el grupo", "nobody placed in the new session");
    else assert(/^No consta dónde están todos.*Emon: Ayante\s*Sin lugar registrado en la sesión 18: Ereldra, Mortis y Sorfon\.$/.test(fact), `one member at Emon is not the party at Emon: ${fact}`);
    eq(list.map(c => /Último lugar \(Sesión 17\)/.test(c)), [!events.length, true, true, true], "the others as of their own latest session");
    assert(!/Situación actual/.test(list[1]), "no situation carried over from an older log");
    await ctx.close();
  }
});

await check("now · a commitment past its deadline stays in view, on Ahora and in the calendar, recorded as overdue or only computed", async () => {
  const seen = [];
  for (const status of ["pending", "overdue"]) {
    const { ctx, page } = await open(DESKTOP, "#/now", { data: { commitments: COMMITMENTS.map(c => (c.id === "fx-late" ? { ...c, status } : c)) } });
    await page.waitForSelector(".cc-now .cc-now-pc");
    const late = await page.$$eval(".cc-now a[href$='/commitment/fx-late']", as => as.length);
    await page.evaluate(() => { location.hash = "#/chronicle/calendar"; });
    await page.waitForSelector(".cc-cal-open");
    seen.push([late, nb(await page.textContent(".cc-cal-open>summary")), await page.locator(".cc-cal-open a[href$='/commitment/fx-late']").count()]);
    await ctx.close();
  }
  assert(seen[0][0] > 0 && seen[0][2] > 0, `shown while pending: ${JSON.stringify(seen)}`);
  eq(seen[1], seen[0], "the same once recorded as overdue");
});

await check("now · the language switch keeps the route and translates the dashboard", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now");
  await page.waitForSelector(".cc-now .cc-sec-h");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.querySelector(".cc-now .cc-sec-h").textContent.trim() === "Now");
  eq(hashOf(page), "#/now", "route kept");
  eq(await text(page, ".cc-now-sit"), `How it ended ${nb(closing.en)}`, "the English log");
  assert(/^Split up, in 3 places/.test(await party(page)), "the party in English");
  eq((await placed(page))[0], "Temple of Sarenrae: Ereldra and Mortis", "and who is where");
  (await cards(page)).forEach(c => assert(/Last place/.test(c) && /Latest scene/.test(c) && /Personal goal/.test(c), `English labels: ${c}`));
  await ctx.close();
});

await check("now · phone 375: Ahora in the bottom bar, everything fits, 44 px targets, a short page, an entry full screen, Back", async () => {
  let { ctx, page } = await open(PHONE, "#/chronicle");
  await page.locator(".cc-bn", { hasText: "Ahora" }).tap();
  await page.waitForSelector(".cc-now .cc-now-pc");
  eq(hashOf(page), "#/now", "route");
  eq(await fits(page), true, "no sideways scroll");
  eq(await outside(page), [], "every block inside the screen");
  // The lists are folded, and open with a tap. Whatever can be pressed is a full target, and none covers its neighbour.
  eq([await isOpenAt(page, ".is-quests .cc-now-disc"), await text(page, ".is-quests summary")], [false, "Misiones del grupo7"], "a folded list says what it holds and how many");
  const shutH = await height(page);
  await page.locator(".is-quests summary").tap();
  await page.waitForSelector(".is-quests .cc-relrow");
  eq(await small(page), [], "44 px targets");
  const first = await page.$eval(".cc-now-pc", e => e.getBoundingClientRect().top + document.querySelector(".cc-main").scrollTop);
  assert(shutH <= 1800, `at most 1800 px: ${shutH}`); assert(first < 600, `the first card on the first screen: ${first}`);
  await page.screenshot({ path: path.join(OUT, "now-phone.png"), fullPage: true });
  await page.locator(".cc-now-lines .is-scene a").first().tap();
  await page.waitForSelector(".cc-doc-h");
  eq(await fits(page), true, "the entry fits");
  await page.locator(".cc-docbar .cc-back").first().tap();
  await page.waitForFunction(() => location.hash === "#/now");
  await ctx.close();
  ({ ctx, page } = await open(PHONE, "#/now", { data: FULL }));
  await page.waitForSelector(".cc-now .is-arcs");
  eq(await outside(page), [], "with every block too");
  const full = await height(page); assert(full <= 2380, `a short page even with everything recorded: ${full}`);
  await page.screenshot({ path: path.join(OUT, "now-phone-full.png"), fullPage: true });
  eq(await small(page), [], "44 px targets, with what was settled too");
  await ctx.close();
  // As recorded, as it opens and with everything open, on two phones.
  for (const [width, lang] of [[375, "es-AR"], [320, "en"]]) {
    ({ ctx, page } = await open({ ...PHONE, viewport: { width, height: 812 } }, "#/now", { data: "real", lang }));
    await page.waitForSelector(".cc-now .is-battles");
    eq(await small(page), [], `${width} px: 44 px targets`);
    await openAll(page);
    assert(await page.locator(".cc-now .cc-relrow").count() > 12, "everything open");
    eq([await small(page), await outside(page)], [[], []], `${width} px, everything open: 44 px targets, nothing sticks out`);
    await ctx.close();
  }
});

await check("now · no errors in the console or the network", async () => { eq(errors, [], "errors"); }, { always: true });

await browser.close();
server.close();
const failed = results.filter(r => r[0] !== "ok");
console.log(`\n${results.length - failed.length}/${results.length} now checks passed`);
process.exit(failed.length ? 1 : 0);
