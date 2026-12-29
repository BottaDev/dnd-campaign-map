// Browser tests of the dashboard «Now» (run by tests/browser/features.mjs, or on their own from PowerShell/cmd:
// node tests/browser/now.mjs). The real campaign's latest state; arcs, commitments, battles and a log's partyAt from
// fixtures served with page.route (data/ is never written): the blocks and their order, the party's state, the commitments
// that go together, the camps and their members, the tabs, what opens in place, the size of the page, every width, few records and many,
// a feature not loaded, links keeping the section, Back, the keyboard, the language switch, a phone, beside an open entry.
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

// `off`: a feature whose files never arrive (its strings stay: they belong to the page's languages).
async function open(ctxOpts, hash, { data, lang, off } = {}) {
  const ctx = await browser.newContext({ ...ctxOpts, serviceWorkers: "block" });
  await ctx.addInitScript(l => { try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed"); if (l) localStorage.setItem("chronicle-lang", l); } catch (e) {} }, lang || null);
  for (const [name, body] of Object.entries(data === "real" ? {} : { ...PLAIN, ...data })) await ctx.route(`**/data/${name}.json`, r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }));
  if (off) await ctx.route(new RegExp(`/js/chronicle-${off}(-view)?\\.js`), r => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`${hash}: ${e.message}`));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(`${hash}: ${m.text()}`); });
  page.on("response", r => { if (r.status() >= 400 && !/favicon.ico$/.test(r.url())) errors.push(`${hash}: ${r.status()} ${r.url()}`); });
  await page.goto(BASE + (hash || ""));
  await page.waitForSelector(".cc-page, .cc-doc", { timeout: 15000 });
  return { ctx, page };
}
const hashOf = page => new URL(page.url()).hash;
// The app clips sideways at its own boxes (the document never grows): what is wider than the page it is on is lost there.
const fits = page => page.evaluate(() => [document.documentElement, ...document.querySelectorAll(".cc-app,.cc-main,.cc-detail")].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => `${e.className} ${e.scrollWidth} > ${e.clientWidth}`));
// The blocks, in reading order: on a phone the party comes before the last session, which on a wide page stands beside the
// deadlines. The longer lists are tabs of the last one.
const BLOCKS = { wide: ["deadlines", "last", "ongoing", "party", "remember", "open"], phone: ["deadlines", "ongoing", "party", "last", "remember", "open"] };
const without = (view, ...x) => BLOCKS[view.viewport.width < 720 ? "phone" : "wide"].filter(b => !x.includes(b));
const tabs = page => page.$$eval(".cc-now [role=tab]", ts => ts.map(t => `${t.dataset.tab} ${t.querySelector(".cc-leaf-n").textContent}`));
const pick = async (page, tab) => { await page.click(`#cc-now-tab-t-${tab}`); await page.waitForSelector(`#cc-now-tab-p-${tab}:not([hidden])`); };
// The frozen campaign's open commitments all have a deadline: two of these have none, one of them nobody's.
const REST = [{ id: "fx-forge", title: "Fixture: take somebody to a forge", status: "pending", deadline: { precision: "unknown" }, responsibleIds: ["ereldra"] },
  { id: "fx-axe", title: "Fixture: give back what was lent", icon: "sword", status: "pending", deadline: { precision: "unknown" } }];
const blocks = page => page.$$eval(".cc-now-b", els => els.map(e => e.className.match(/is-(\w+)/)[1]));
const text = async (page, sel) => nb(await page.textContent(sel));
const texts = async (page, sel) => (await page.$$eval(sel, els => els.map(e => e.textContent))).map(nb);
const hrefs = (page, sel) => page.$$eval(sel, as => as.map(a => a.getAttribute("href")));
// The fonts come from the network: measured before they arrive, the same page is some 40 px longer.
const height = async page => {
  await page.waitForFunction(() => document.fonts.status === "loaded" && [...document.fonts].some(f => f.status === "loaded"), null, { timeout: 10000 }).catch(() => {});
  return page.evaluate(() => document.querySelector(".cc-main").scrollHeight);
};
// The page's length, in screens (AC-25 of docs/qa/UI_UX_AUDIT.md: two on a computer, 2.3 on a phone).
const short = async (page, screens, at) => { const h = await height(page), max = Math.round(screens * page.viewportSize().height); assert(h <= max, `${at}: at most ${screens} screens, ${max} px: ${h}`); };
// A member in their camp: shut, who they are and how much is theirs; the button of those numbers opens the rest under them.
const card = (page, id) => page.locator(`.cc-now-pc[data-pc=${id}]`), sheet = (page, id) => page.locator(`#cc-now-pc-${id}`);
const openCards = async page => { for (const b of await page.locator(".cc-now-pc .cc-now-more[aria-expanded=false]").elementHandles()) await b.click(); };
const cards = async page => Object.fromEntries((await page.$$eval(".cc-now-pc", els => els.map(e => [e.querySelector("h4").textContent, `${e.innerText} ${document.getElementById(`cc-now-pc-${e.dataset.pc}`).innerText}`]))).map(([k, v]) => [nb(k), nb(v)]));
const PARTY = ["Ayante", "Ereldra", "Mortis", "Sorfon"], each = f => Object.fromEntries(PARTY.map(k => [k, f(k)]));
// The camps, in order: each place and its groups, "+" within one and "|" where the page parts them (and its words); then
// what a member's own line adds. And the party's state, with where it comes from.
const camps = async page => (await page.$$eval(".cc-now-camp", cs => cs.map(c => { const small = c.querySelector(".cc-now-camp-h small");
  return `${small ? `(${small.textContent}) ` : ""}${[...c.querySelectorAll(".cc-now-camp-h>span:not(.cc-now-wm)")].map(e => [...e.childNodes].filter(x => x.nodeType === 3).map(x => x.data).join("")).join("")}: ${[...c.querySelector(".cc-now-in").children].map(g => (g.matches(".cc-now-apart") ? `| ${g.textContent} |` : [...g.querySelectorAll(".cc-now-pc")].map(e => { const at = e.querySelector(".cc-now-at"); return e.querySelector("h4").textContent + (at ? ` (${at.textContent})` : ""); }).join(" + "))).join(" ")}`; }))).map(nb);
const party = async page => { const src = page.locator(".is-party .cc-ph>:is(.cc-sr,.cc-now-src)"); return `${await text(page, ".is-party .cc-ph-n")} · ${await src.count() ? nb(await src.textContent()) : ""}`; };
// What a number of the head or of a member says to the eye, and to a screen reader.
const counts = page => page.$$eval(".cc-now-stats li>*", els => els.map(e => [e.querySelector(".cc-sr").textContent, e.getAttribute("href") || e.tagName]));
const holds = async page => Object.fromEntries((await page.$$eval(".cc-now-pc", els => els.map(e => [e.querySelector("h4").textContent, [...e.querySelectorAll(".cc-now-more .cc-pip")].map(f => f.querySelector("[aria-hidden=true]:not(svg)").textContent + "=" + f.querySelector(".cc-sr").textContent.replace(/\. $/, "")).join(", ")]))).map(([k, v]) => [nb(k), nb(v)]));
// What a finger can really press of each link, button and summary: the height of the area that answers for it (nothing
// over it, nothing of a neighbour's), when it is less than 44 px. A link inside a sentence is as tall as its line.
const small = page => page.evaluate(() => [...document.querySelectorAll(".cc-now a[href],.cc-now button,.cc-now summary")].filter(e => e.checkVisibility()).flatMap(e => {
  e.scrollIntoView({ block: "center" });
  const r = e.getClientRects()[0], x = r.left + (e.matches(".cc-now-more") ? r.width - 30 : Math.min(r.width / 2, 20)), y = r.top + r.height / 2;
  const own = py => { const at = document.elementFromPoint(x, py); return !!at && (at === e || e.contains(at)); };
  let up = 0, down = 0;
  while (up < 60 && own(y - up - 1)) up++;
  while (down < 60 && own(y + down + 1)) down++;
  return own(y) && up + down + 1 >= 43 ? [] : [`${own(y) ? up + down + 1 : "covered"} ${e.textContent.trim().slice(0, 30)}`];     // whole pixels: 44 px can answer at 43 of them
}));
const openAll = async page => { for (let i = 0; i < 40; i++) { const shut = page.locator(".cc-now .cc-disc:not([open])>summary, .cc-now-more[aria-expanded=false]"); if (!await shut.count()) return; await shut.first().click(); } };
const foldAll = async page => { for (let i = 0; i < 40; i++) { const open = page.locator(".cc-now .cc-disc[open]>summary, .cc-now-more[aria-expanded=true]"); if (!await open.count()) return; await open.first().click(); } };
// Everything drawn inside the dashboard stays inside its page.
const settled = page => page.evaluate(() => new Promise(done => { const m = document.querySelector(".cc-main"); let at = m.scrollTop, same = 0; const look = () => { same = m.scrollTop === at ? same + 1 : 0; at = m.scrollTop; if (same > 8) done(at); else requestAnimationFrame(look); }; requestAnimationFrame(look); }));      // a smooth scroll is over
const outside = page => page.evaluate(() => { const box = document.querySelector(".cc-now").getBoundingClientRect();
  return [...document.querySelectorAll(".cc-now *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && !e.closest(".cc-sr,.cc-now-wm,.cc-now-wmark") && (r.left < box.left - 0.5 || r.right > box.right + 0.5); }).map(e => e.className.baseVal || e.className || e.tagName); });      // the faint emblems behind a band are cut by it on purpose
// Which of these end on the first screen, over the phones' bottom bar.
const inSight = (page, sels) => page.evaluate(sels => { const bar = document.querySelector(".cc-bottom"), r = bar && bar.getBoundingClientRect(), fold = r && r.height ? r.top : innerHeight; return sels.map(q => { const els = [...document.querySelectorAll(q)]; return els.length > 0 && els.every(e => e.getBoundingClientRect().bottom <= fold); }); }, sels);

await check("now · desktop: the date on its month, the four members at their places, the party's quests, a short page", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now");
  await page.waitForSelector(".cc-now .cc-now-pc");
  eq(await text(page, ".cc-now h1"), "Ahora", "title");
  assert(await page.isVisible(".cc-tab[href='#/now']"), "a tab");
  eq(await text(page, ".cc-now-through"), `Al día hasta la sesión ${LAST}`, "up to date through the latest session");
  eq(await blocks(page), ["last", "party", "remember", "open"], "only the blocks with something recorded, in order");
  eq([await text(page, ".cc-now-date"), await hrefs(page, ".cc-now-head a")], ["Día 40, 11 Misuthar 867", ["#/chronicle/calendar/d0040"]], "the day and its date, leading to that day of the calendar");
  // The wheel: a tick for each day of the month by the calendar's own definition, today lit; only drawn.
  eq(await page.$eval(".cc-now-wheel", w => { const ps = [...w.querySelectorAll("path")], Cal = window.ChronicleCalendar, n = Cal.CALENDARS.exandria.months.find(x => x.name === "Misuthar").days; return [ps.length === n, ps.findIndex(p => p.classList.contains("is-now")) + 1, w.querySelectorAll(".is-past").length, w.querySelectorAll(".is-due").length, w.getAttribute("aria-hidden"), w.textContent]; }), [true, 11, 10, 0, "true", "Día40"], "the month's days, those gone, today; no deadline, no mark");
  eq([await hrefs(page, ".is-last a"), await text(page, ".cc-now-no"), await text(page, ".cc-now-vol-f")], [[`#/now/session/${LAST}`, `#/now/recap/${LAST}`], String(LAST), `10 dic 2026Jugada el 10 dic 2026${json("data/events.json").filter(e => e.session === LAST).length} acontecimientos`], "the last session: its number, when it was played, how much it holds, the way to its log and what came before");
  eq(await counts(page), [["14 misiones en curso", "#/quests"], ["3 últimos lugares conocidos del grupo", "BUTTON"]], "how much there is of what is recorded, and nothing about what is not");
  const group = await party(page);
  assert(/^Últimos lugaresSeparados, en 3 lugares/.test(group), `how they stand, short on screen and whole for a screen reader: ${group}`);
  eq(await camps(page), ["(Último lugar) Templo de Sarenrae: Ereldra + Mortis", "(Último lugar) La montaña sobre Vasselheim: Ayante", "(Último lugar) La forja de Tyr: Sorfon"], "who is where, Ereldra and Mortis in one scene; 'last', never 'is at'");
  assert(/últimas escenas, sesión 17/.test(group) && await page.isVisible(".is-party .cc-now-src"), "as last seen, not as a fact");
  eq(await inSight(page, [".cc-now-head", ".cc-now-stats", ".is-last", ".cc-now-camp-h", ".cc-now-pc .cc-fig"]), Array(5).fill(true), "the date, the last session and everybody's place without scrolling");
  const shut = await cards(page);
  eq(Object.keys(shut).sort(), PARTY, "four party members");
  eq(await holds(page), { Ereldra: "3=3 misiones", Mortis: "3=3 misiones", Ayante: "2=2 misiones", Sorfon: "2=2 misiones" }, "shut, each one says how much is theirs");
  eq(each(k => (shut[k].match(/Bruja|Mago \/ Clérigo|Guerrero|Paladín/) || [])[0]), { Ayante: "Guerrero", Ereldra: "Bruja", Mortis: "Mago / Clérigo", Sorfon: "Paladín" }, "and what each one is");
  assert(PARTY.every(k => !/Situación/.test(shut[k])), "the log's sentences wait to be opened");
  await openCards(page);
  const list = await cards(page);
  PARTY.forEach(k => { assert(/Última escena/.test(list[k]), `their latest scene: ${list[k]}`); assert(/Objetivo personal/.test(list[k]), `a goal of their own: ${list[k]}`); assert(list[k].lastIndexOf("Última escena") > list[k].lastIndexOf("Objetivo"), `what already happened comes last: ${list[k]}`); });
  assert(/Último lugar Templo de Sarenrae, con Mortis/.test(list.Ereldra) && /Último lugar La forja de Tyr Última/.test(list.Sorfon), `the place in words, and with whom: ${list.Ereldra}`);
  eq(await sheet(page, "ereldra").locator(".is-state li").count(), 3, "three lines of the log are Ereldra's");
  eq(each(k => [...new Set(list[k].match(/Compartido con \S+/g) || [])].join()), { Ayante: "Compartido con Sorfon", Ereldra: "Compartido con Mortis", Mortis: "Compartido con Ereldra", Sorfon: "Compartido con Ayante" }, "shared goals named as such, each with whom");
  eq(await page.$$eval(".cc-now-pc-d a[href*='/quest/']", as => as.length), 10, "4 own goals and 3 shared ones, each with its two — not a dozen each");
  eq([await tabs(page), await page.$$eval("#cc-now-tab-p-quests .cc-now-item", as => as.length)], [["quests 7"], 7], "the party's quests, the only list with something in it: as many as its tab says");
  eq([await page.getAttribute(".is-open .cc-act", "href"), await text(page, ".is-open .cc-act")], ["#/quests", "Ver las 14 misiones en curso"], "every active quest one click away");
  await foldAll(page);
  await short(page, 1.7, "as it opens");
  eq([await outside(page), await fits(page)], [[], []], "nothing sticks out");
  await page.screenshot({ path: path.join(OUT, "now-desktop.png"), fullPage: true });
  await ctx.close();
});

await check("now · as recorded: every block the campaign fills, on a computer and on a phone, in both languages", async () => {
  for (const [view, lang, screens] of [[DESKTOP, "es-AR", 1.7], [DESKTOP, "en", 1.7], [PHONE, "es-AR", 2.3], [PHONE, "en", 2.3]]) {
    const { ctx, page } = await open(view, "#/now", { data: "real", lang }), at = `${view.viewport.width} px, ${lang}`, en = lang === "en", desk = view === DESKTOP;
    await page.waitForSelector(".cc-now .cc-now-pc");
    eq(await blocks(page), without(view, "ongoing"), `${at}: the most urgent first`);
    const group = await party(page);
    assert(/^(En 3 lugaresSeparados, en 3 lugares · Como los deja|In 3 placesSplit up, in 3 places · As the session)/.test(group), `${at}: as the log leaves them, not as last seen: ${group}`);
    eq(await camps(page), en ? ["Temple of Sarenrae: Ereldra | separately | Mortis", "The mountain above Vasselheim: Ayante", "Tyr's forge: Sorfon"]
      : ["Templo de Sarenrae: Ereldra | por separado | Mortis", "La montaña sobre Vasselheim: Ayante", "La forja de Tyr: Sorfon"], `${at}: two in one place, that the log leaves as two groups; the others, each at their place`);
    if (desk) eq(await page.$$eval(".cc-now-camp-h>span:not(.cc-now-wm)", es => new Set(es.map(e => Math.round(e.getBoundingClientRect().top))).size), 1, `${at}: the places' names in one line`);
    // How much there is: each number, what its way leads to shows.
    eq(await counts(page), en ? [["4 open commitments", "BUTTON"], ["14 quests in progress", "#/quests"], ["4 active arcs", "#/arcs"], ["The party is in 3 places", "BUTTON"]]
      : [["4 compromisos abiertos", "BUTTON"], ["14 misiones en curso", "#/quests"], ["4 arcos activos", "#/arcs"], ["El grupo está en 3 lugares", "BUTTON"]], `${at}: the numbers`);
    eq(await page.$eval(".cc-now-wheel", w => { const at = c => [...w.querySelectorAll("path")].findIndex(p => p.classList.contains(c)) + 1; return [at("is-now"), at("is-due")]; }), [11, 12], `${at}: today and the day of the next deadline, on the month's wheel`);
    // The deadline first: with its icon, at 15 px or more (AC-22); in few words, in the calendar's own for a screen reader.
    const group1 = ".cc-now-dated>.cc-now-g", said = await page.evaluate(() => { const e = document.querySelector(".cc-now-dated .cc-fact"), s = getComputedStyle(e); return { size: parseFloat(s.fontSize), icon: !!e.querySelector("svg"), first: e.closest(".cc-now-g").textContent.startsWith(e.textContent), short: e.querySelector(".cc-fact-v").textContent, full: e.querySelector(".cc-sr").textContent }; });
    assert(said.size >= 15 && said.icon && said.first, `${at}: the deadline, with its icon, before anything else: ${JSON.stringify(said)}`);
    eq([nb(said.short), nb(said.full)], en ? ["≈ Day 41 · hour not recorded", "Deadline: ≈ Day 41 · Due around the next day; the hour is not recorded"] : ["≈ Día 41 · hora no registrada", "Plazo: ≈ Día 41 · Vence alrededor del día siguiente; la hora no está registrada"], `${at}: with every qualification the calendar gives it`);
    eq([await text(page, `${group1} h3`), await text(page, `${group1} .cc-now-who`), await page.locator(`${group1} .cc-now-who .cc-fig-p`).count(), await page.locator(`${group1} .cc-fact`).count()], [en ? "What Ashardalon demands" : "Lo que exige Ashardalon", en ? "Responsible: Ereldra" : "Responsable: Ereldra", 1, 1], `${at}: Ashardalon's demands together, who owes them and when said once`);
    eq([(await hrefs(page, `${group1} .cc-now-demand`)).map(h => h.split("/").pop()), await page.locator(`${group1} .cc-now-demand>.cc-em`).count(), await page.locator(".cc-now-dated details").count()], [["ashardalon-heart", "ashardalon-white-stone", "ashardalon-page-666", "ashardalon-dis-castle"], 4, 0], `${at}: and the four in view, each with its emblem; what has a date never folds`);
    const shut = await holds(page), words = await text(page, ".cc-now");
    eq(each(k => /\b1 (arco|arc)$/.test(shut[k])), { Ayante: false, Ereldra: true, Mortis: true, Sorfon: true }, `${at}: an arc with its protagonist`);
    assert(!/undefined|null|\[object/.test(words), `${at}: nothing broken in the words`);
    // The date, what is owed and where everybody is without scrolling; on a computer, the numbers and the last session too (AC-21).
    eq(await inSight(page, [".cc-now-head", ".is-deadlines", ".cc-now-camp-h", ".cc-now-pc .cc-fig", ".cc-now-pc-n", ...(desk ? [".cc-now-stats", ".is-last"] : [])]), Array(desk ? 7 : 5).fill(true), `${at}: on the first screen`);
    // How battles left whoever is not free or got away, the first tab: a figure with its mark, the outcome in words, its session.
    eq([await tabs(page), await page.getAttribute(".cc-now [role=tab][aria-selected=true]", "data-tab")], [["fates 3", "arcs 1", "quests 7"], "fates"], `${at}: each list says how many it holds`);
    eq((await page.$$eval(".cc-now-fate", as => as.map(a => [!!a.querySelector(".cc-fig-m .cc-em"), a.querySelector(".cc-now-out").firstChild.textContent, a.getAttribute("href").split("/")[2]]))).map(x => x.join()).sort(), (en ? ["true,Escaped,event", "true,Was captured,event", "true,Was captured,event"] : ["true,Cayó en cautiverio,event", "true,Cayó en cautiverio,event", "true,Escapó,event"]), `${at}: what became of each, never "still"`);
    // Few words: what is on the page as it opens (305 on a phone before the dashboard's first redesign, 235 before this one).
    const read = await page.evaluate(() => { const w = document.createTreeWalker(document.querySelector(".cc-now"), NodeFilter.SHOW_TEXT); let n, k = 0; while ((n = w.nextNode())) if (!n.parentElement.closest(".cc-sr") && n.parentElement.checkVisibility() && n.parentElement.getBoundingClientRect().width > 1) k += (n.data.match(/\S+/g) || []).length; return k; });
    assert(read <= (desk ? 260 : 215), `${at}: few words on the page: ${read}`);
    await short(page, screens, at);
    eq([await outside(page), await fits(page)], [[], []], `${at}: nothing sticks out`);
    await page.screenshot({ path: path.join(OUT, `now-recorded-${view.viewport.width}-${lang}.png`), fullPage: true });
    await ctx.close();
  }
});

await check("now · nothing said twice, nothing lost: folded, each dated commitment and each place once; open, a link to all it is made of", async () => {
  const real = f => json(`data/${f}.json`), open1 = real("commitments").filter(c => /pending|overdue/.test(c.status)).map(c => c.id), log = real("sessions")[LAST], pcs = real("characters").map(c => c.id);
  const want = ["#/chronicle/calendar/d0040", `#/now/session/${LAST}`, `#/now/recap/${LAST}`, "#/quests", "#/arcs", "#/map", "#/now/character/ashardalon", ...open1.map(id => `#/now/commitment/${id}`), ...pcs.map(id => `#/now/character/${id}`),
    ...log.partyAt.map(x => `#/now/place/${x.locationId}`), ...real("quests").filter(q => q.status === "active").map(q => `#/now/quest/${q.id}`), ...real("arcs").filter(a => a.status === "active").map(a => `#/now/arc/${a.id}`)];
  for (const [view, lang] of [[DESKTOP, "es-AR"], [PHONE, "en"]]) {
    const { ctx, page } = await open(view, "#/now", { data: "real", lang }), at = `${view.viewport.width} px, ${lang}`, name = (id, kind, raw) => (lang === "en" ? raw : (es[kind][id] || {}).title || (es[kind][id] || {}).name || raw);
    await page.waitForSelector(".cc-now .cc-now-pc");
    // Outside the log's own sentences, which name what they please.
    const words = nb(await page.$$eval(".cc-now h2,.cc-now-g,.cc-now-camp,.cc-now-undated summary", els => els.filter(e => e.checkVisibility()).map(e => e.innerText).join(" | "))), times = s => words.split(s).length - 1;
    eq(real("commitments").filter(c => open1.includes(c.id)).map(c => times(name(c.id, "commitments", c.title))), open1.map(() => 1), `${at}: every commitment, once`);
    const at1 = [...new Set(log.partyAt.map(x => x.locationId))]; eq(at1.map(id => times(name(id, "places", real("locations").find(l => l.id === id).name))), at1.map(() => 1), `${at}: a place once, over whoever is there`);
    await openAll(page);
    const have = new Set(await hrefs(page, ".cc-now a[href]"));
    for (const x of ["arcs", "quests"]) { await pick(page, x); (await hrefs(page, ".cc-now a[href]")).forEach(l => have.add(l)); }
    eq(want.filter(h => !have.has(h)), [], `${at}: every link, open`);
    await ctx.close();
  }
});

await check("now · every width, both languages: the camps in a row where they fit, level portraits, nothing sticks out, open or shut", async () => {
  for (const [width, h] of [[320, 568], [390, 844], [430, 932], [768, 1024], [1024, 768], [1366, 768], [1920, 1080], [844, 390], [844, 280]]) for (const lang of ["es-AR", "en"]) {
    const phone = width < 720, { ctx, page } = await open({ viewport: { width, height: h }, isMobile: phone, hasTouch: width < 1100 }, "#/now", { data: "real", lang }), at = `${width} px, ${lang}`;
    await page.waitForSelector(".cc-now .cc-now-pc"); await height(page);
    if (width < 1100) assert(await page.evaluate(() => matchMedia("(pointer:coarse)").matches), `${at}: a finger`);
    const look = await page.evaluate(() => {
      const box = e => e.getBoundingClientRect(), tops = q => [...document.querySelectorAll(q)].map(e => Math.round(box(e).top)), rows = q => new Set(tops(q)).size, high = q => Math.round(box(document.querySelector(q)).height);
      const camps = [...document.querySelectorAll(".cc-now-camp")].map(box), level = [...new Set(camps.map(r => Math.round(r.top)))].every(t => { const inRow = [...document.querySelectorAll(".cc-now-camp")].filter(c => Math.round(box(c).top) === t); return new Set(inRow.map(c => Math.round(box(c).height))).size === 1 && new Set(inRow.flatMap(c => [...c.querySelectorAll(".cc-now-pc>.cc-fig")]).map(e => Math.round(box(e).top))).size === 1; });
      return { rows: rows(".cc-now-camp"), level, demands: rows(".cc-now-demand"), beside: Math.abs(box(document.querySelector(".is-deadlines")).top - box(document.querySelector(".is-last")).top) < 2, party: high(".is-party"), head: high(".cc-now-head"), strip: high(".cc-now-stats"), numbers: rows(".cc-now-stats li"),
        cut: [...document.querySelectorAll(".cc-now *")].filter(e => { const s = getComputedStyle(e); return e.checkVisibility() && !e.closest(".cc-sr") && (s.webkitLineClamp !== "none" || s.textOverflow === "ellipsis") && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2); }).length,
        over: [...document.querySelectorAll(".cc-now-rem .cc-figs,.cc-now-rem .cc-seal")].filter(e => box(e).right > box(e.parentElement.querySelector("p")).left).length };
    });
    eq([look.rows, look.level], [width === 320 ? 2 : 1, true], `${at}: the camps' rows, their portraits level`);
    eq([look.cut, look.over, look.numbers], [0, 0, width === 320 || width === 768 ? 2 : 1], `${at}: no text cut, no portrait over the words; the four numbers in a row, two and two where they do not fit`);
    assert(look.strip <= (phone ? 112 : 200) && look.head <= (width === 320 ? 130 : phone ? 125 : 200), `${at}: the numbers and the head: ${look.strip}, ${look.head}`);
    eq(look.beside, width >= 1024, `${at}: the last session beside what has a deadline`);
    if (width >= 1024) assert(look.party <= 350, `${at}: the party in at most 350 px: ${look.party}`);
    if (width === 390) assert(look.party <= 470, `${at}: and 470 on a phone (600 before): ${look.party}`);
    eq([await outside(page), await fits(page)], [[], []], `${at}: nothing sticks out`);
    if (h < 480) { eq(await inSight(page, [".cc-now-head", ".is-deadlines"]), [true, true], `${at}: on its side, the date and all that is owed on the first screen`); assert(look.party <= h - 48, `${at}: and the party whole on the next one: ${look.party}`); }
    await openAll(page);
    for (const x of ["quests", "arcs", "fates"]) { await pick(page, x);
      eq([await outside(page), await fits(page)], [[], []], `${at}, everything open, ${x}: nothing sticks out`);
      if (width < 1100) eq(await small(page), [], `${at}, everything open, ${x}: 44 px targets for a finger`); }
    await ctx.close();
  }
});

await check("now · links open their entry beside the dashboard, which still fits; Back returns; the keyboard does it too", async () => {
  const { ctx, page } = await open({ viewport: { width: 1024, height: 800 } }, "#/now");
  await page.waitForSelector(".cc-now-pc");
  await openCards(page);
  const scene = ".cc-now-pc-d .is-rest a[href*='/event/']", href = await page.getAttribute(scene, "href");
  assert(/^#\/now\/event\//.test(href), `an event link keeps the section: ${href}`);
  await page.click(scene);
  await page.waitForSelector(".cc-detail .cc-doc-h");
  eq([await page.isVisible(".cc-now h1"), await page.isVisible(".cc-now a.cc-now-date")], [true, true], "the dashboard stays beside the entry, with its date");
  eq([await outside(page), await fits(page)], [[], []], "and fits in half the screen");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/now");
  eq(await page.locator(".cc-now-more[aria-expanded=true]").count(), 4, "what was open stays open, for the visit");
  // A card by keyboard: the member, its button, and what it opens — the goals, the place, the latest scene and, last, the log's own lines in their fold.
  await foldAll(page);
  await card(page, "ayante").locator("h4 a").focus();
  await page.keyboard.press("Tab");
  const drawn = () => page.evaluate(() => { const e = document.activeElement, on = s => s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0; return on(getComputedStyle(e)) || on(getComputedStyle(e, "::after")); });
  eq([await page.evaluate(() => document.activeElement.getAttribute("aria-expanded")), await drawn()], ["false", true], "the button, focus shown");
  await page.keyboard.press("Enter");
  eq(await page.evaluate(() => { const e = document.activeElement; return [e.getAttribute("aria-expanded"), document.getElementById(e.getAttribute("aria-controls")).checkVisibility()]; }), ["true", true], "it opens in place and the focus stays");
  const seen = [];
  for (let i = 0; i < 5; i++) { await page.keyboard.press("Tab"); seen.push([await page.evaluate(() => (document.activeElement.getAttribute("href") || "//fold").split("/")[2]), await drawn()]); }
  eq(seen, [["quest", true], ["quest", true], ["place", true], ["event", true], ["fold", true]], "reading order, focus shown");
  for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => /^#\/now\/quest\//.test(location.hash));
  await page.waitForSelector(".cc-detail .cc-doc-h");
  await ctx.close();
});

await check("now · deadlines, arcs and battles: overdue first, each with its member, only what is still open, nothing twice", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now", { data: FULL });
  await page.waitForSelector(".cc-now .is-ongoing");
  eq(await blocks(page), BLOCKS.wide, "every block with records, the most urgent first");
  eq([await text(page, ".cc-now-date"), await text(page, ".cc-now-wrote")], ["Día 40, 11 Misuthar 867", "registrado como «40 Horisal 867»"], "the date shown, and what the log recorded when it differs");
  eq(await page.$eval(".cc-now-wheel", w => [...w.querySelectorAll("path")].map((p, i) => (p.classList.contains("is-due") ? i + 1 : 0)).filter(Boolean)), [11], "the next deadline on the wheel: due today, never the one that has passed");
  const dated = await texts(page, ".cc-now-dated>*"), undated = await texts(page, ".cc-now-mini"), shown = await texts(page, ".cc-now-dated .cc-fact-v");
  eq(dated.map(r => r.match(/Fixture: (overdue|due today|hours|exact)/)[1]), ["overdue", "due today", "hours", "exact"], "overdue, then the nearest");
  eq(await page.$$eval(".cc-now-dated>*", es => es.map(e => e.textContent.startsWith(e.querySelector(".cc-fact").textContent))), Array(4).fill(true), `the deadline before anything else: ${dated.join(" | ")}`);
  eq([shown.map(r => /[Vv]encido/.test(r)), await page.$$eval(".cc-now-dated>*", ds => ds.map(d => [d.classList.contains("is-late"), d.querySelector(".cc-fact").className.match(/tone-(\w+)/)[1]]))], [[true, false, false, false], [[true, "danger"], [false, "urgent"], [false, "urgent"], [false, "urgent"]]], "what is late says so, and is drawn so");
  assert(/Plazo: .*Día.* · \S.*Fixture: hours.*Ereldra$/.test(dated[2]), `the calendar's words, and whose it is: ${dated[2]}`);
  eq([await text(page, ".cc-now-undated>.cc-now-l"), undated, await page.locator(".cc-now-undated details,details.cc-now-undated").count()], ["Sin plazoSin plazo conocido", ["Fixture: no dateResponsable: No consta quién responde"], 0], "what has no known deadline, apart, in view; who answers for it is said to be unknown");
  assert(!/undefined|null/.test(dated.join()) && dated.every(r => !/No consta/.test(r)), `and only there: ${dated.join(" | ")}`);
  const settled = await text(page, ".is-deadlines>.cc-now-src");
  assert(/^Resuelto en la sesión 17: Fixture: settled/.test(settled) && !/long ago/.test(settled), `settled in the latest session only: ${settled}`);
  eq([await hrefs(page, ".is-ongoing a"), await page.locator(".is-ongoing details,.is-ongoing [role=tab]").count()], [["#/now/battle/fx-now-siege"], 0], "a battle under way, in view: behind no tab and no fold");
  const shut = await cards(page);
  eq(each(k => /Fixture: [a-z ]+ · Vencido/.test(shut[k])), { Ayante: false, Ereldra: false, Mortis: true, Sorfon: false }, "an overdue one says so with its member, shut");
  await openCards(page);
  const list = await cards(page);
  eq(each(k => /Arco Fixture/.test(list[k])), { Ayante: false, Ereldra: true, Mortis: true, Sorfon: true }, "an arc only with its protagonist");
  eq(each(k => (list[k].match(/Compromiso (Fixture: (?:due today|hours|overdue|exact))/) || [])[1]), { Ayante: "Fixture: due today", Ereldra: "Fixture: hours", Mortis: "Fixture: overdue", Sorfon: "Fixture: exact" }, "each one's own commitment");
  eq(await tabs(page), ["fates 1", "arcs 1", "quests 7"], "the lists");
  const fights = await text(page, "#cc-now-tab-p-fates");
  assert(fights.includes(LATER) && /MortisCayó en cautiverio/.test(fights) && (await hrefs(page, ".cc-now-fate")).join() === "#/now/event/s16_04", `its words, and the event behind where the captured one stands since: ${fights}`);
  assert(!/Ashardalon|Haftif/.test(fights), "an escape with nothing recorded since is history, not the present");
  await pick(page, "arcs");
  eq([await hrefs(page, "#cc-now-tab-p-arcs .cc-now-item"), await text(page, "#cc-now-tab-p-arcs .cc-act")], [["#/now/arc/fx-now-world"], "Ver los 4 arcos activos"], "the arc that is nobody's own, and the whole list");
  await page.evaluate(() => document.querySelectorAll(".cc-now-more[aria-expanded=true]").forEach(b => b.click()));
  await short(page, 2, "everything recorded, as it opens");
  eq([await outside(page), await fits(page)], [[], []], "nothing sticks out");
  await page.screenshot({ path: path.join(OUT, "now-full.png"), fullPage: true });
  await ctx.close();
});

await check("now · a number opens exactly what it counts: whatever search and filters were left there are cleared, and none changes the number", async () => {
  const events = json("data/events.json"), arcs = json("data/arcs.json").map((a, i) => (i ? a : { ...a, status: "suspended" })), all = json("data/commitments.json");
  const asRecorded = { sessions: json("data/sessions.json"), quests: json("data/quests.json"), battles: json("data/battles.json"), commitments: all, arcs };
  for (const size of [DESKTOP, PHONE]) {
    const { ctx, page } = await open(size, "#/quests", { data: asRecorded }), at = `${size.viewport.width} px`, phone = size === PHONE;
    const go = h => page.evaluate(x => { location.hash = x; }, h), leave = async (sel, words) => { await page.fill(sel, words); await page.waitForTimeout(60); };
    const press = i => page.locator(".cc-now-stats li>*").nth(i)[phone ? "tap" : "click"]();
    if (phone) for (const width of [360, 390]) { await page.setViewportSize({ width, height: 699 }); await go("#/now"); await page.waitForSelector(".cc-now-stats"); eq(await page.$$eval(".cc-now-stats li>*", es => es.filter(e => e.getBoundingClientRect().height < 44).length), 0, `${width} px: to press`); }
    if (phone) { await page.setViewportSize(size.viewport); await go("#/quests"); await page.waitForSelector(".cc-main .cc-search input, .cc-main input[type=search]"); }
    const now = async () => { await go("#/now"); await page.waitForSelector(".cc-now-stats"); return counts(page); };
    const listed = kind => page.evaluate(k => new Set([...document.querySelectorAll(`.cc-main a[href*='/${k}/']`)].map(a => a.getAttribute("href"))).size, kind);
    // Left on in Quests: words that match nothing, a status and whose. In Arcs: words, a status. In the Chronicle, whose
    // filters the map shares: somebody together with a type of event that leaves nothing.
    await leave(".cc-main .cc-search input", "zzzz"); eq(await listed("quest"), 0, `${at}: nothing left in Quests`);
    const said = await now();
    eq(said.map(([x]) => +/\d+/.exec(x)[0]), [4, 14, arcs.length - 1, 3], `${at}: the numbers`);
    // The two that stay here: what is owed and where they are, on top with the focus, as many as the number says.
    for (const [i, id, sel, n] of [[0, "cc-now-deadlines", ".is-deadlines a[href*='/commitment/']", 4], [3, "cc-now-party", ".cc-now-camp", 3]]) {
      await press(i); await settled(page);
      eq([await page.evaluate(() => { const e = document.activeElement, m = document.querySelector(".cc-main").getBoundingClientRect(), r = e.getBoundingClientRect(); return [e.id, (r.top >= m.top && r.top < m.top + 24) || (r.top >= m.top && r.bottom <= m.bottom)]; }), await page.locator(sel).count()], [[id, true], n], `${at}: ${id}`);
    }
    await press(1); await page.waitForSelector(".cc-main a[href*='/quest/']");
    eq([await page.inputValue(".cc-main .cc-search input"), await listed("quest"), hashOf(page)], ["", 14, "#/quests"], `${at}: the 14 in progress, no words left`);
    await page.locator(".cc-qtabs [role=tab]", { hasText: "Completadas" })[phone ? "tap" : "click"](); await page.waitForTimeout(60);
    assert(await listed("quest") !== 14, `${at}: another status chosen`);
    if (!phone) await page.locator(".cc-who-b").first().click();
    eq(await now(), said, `${at}: the same numbers with a status and whose left on`);
    await press(1); await page.waitForTimeout(100);
    eq(await listed("quest"), 14, `${at}: and the 14 again`);
    await go("#/arcs"); await page.waitForSelector(".cc-arcs .cc-search input"); await leave(".cc-arcs .cc-search input", "zzzz");
    eq(await now(), said, `${at}: nor with words left in Arcs`);
    await press(2); await page.waitForSelector(".cc-main a[href*='/arc/']");
    eq([await page.inputValue(".cc-arcs .cc-search input"), await listed("arc")], ["", arcs.length - 1], `${at}: the active arcs alone`);
    await page.evaluate(() => sessionStorage.setItem("chronicle-filters", JSON.stringify({ pcs: ["ayante"], text: "zzzz" })));
    await page.reload(); await page.waitForSelector(".cc-page");
    await go("#/chronicle"); await page.waitForTimeout(100); eq(await page.locator(".cc-main [data-ev]").count(), 0, `${at}: the Chronicle's filters leave nothing`);
    eq(await now(), said, `${at}: nor with those`);
    await page.locator(".is-party .cc-ph a")[phone ? "tap" : "click"](); await page.waitForSelector(".cc-marker");
    const ids = await page.$$eval(".cc-marker", bs => bs.flatMap(b => b.dataset.ev.split(" "))), by = new Map(events.map(e => [e.id, e]));
    eq([new Set(ids.map(i => `${by.get(i).xp},${by.get(i).yp}`)).size, hashOf(page)], [16, "#/map"], `${at}: the way to the map opens all of it`);
    eq(JSON.parse(await page.evaluate(() => sessionStorage.getItem("chronicle-filters"))).pcs, [], `${at}: cleared for good, not only drawn so`);
    await ctx.close();
  }
  // The links under the quests and the arcs keep the same promise; opened in another tab, nothing changes here.
  const { ctx, page } = await open(DESKTOP, "#/quests", { data: asRecorded }), find = ".cc-main .cc-search input";
  await page.fill(find, "zzzz"); await page.evaluate(() => { location.hash = "#/now"; }); await pick(page, "quests");
  await page.evaluate(() => { const a = document.querySelector("#cc-now-tab-p-quests .cc-act"); a.addEventListener("click", e => e.preventDefault(), { once: true }); a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true, metaKey: true })); });
  await page.evaluate(() => { location.hash = "#/quests"; }); await page.waitForSelector(find);
  eq(await page.inputValue(find), "zzzz", "with a modifier, this tab stays as it was left");
  await page.evaluate(() => { location.hash = "#/now"; }); await page.waitForSelector("#cc-now-tab-p-quests:not([hidden])"); await page.click("#cc-now-tab-p-quests .cc-act"); await page.waitForSelector(".cc-main a[href*='/quest/']");
  eq(await page.inputValue(find), "", "«Ver las 14 misiones en curso» opens the 14");
  await ctx.close();
});

await check("now · a word longer than its line wraps: on Ahora, a commitment, the cards of Characters and a member's page nothing pushes the page", async () => {
  const W = "Donaudampfschifffahrtselektrizitätenhauptbetrieb", long = (list, ...keys) => list.map(x => ({ ...x, ...Object.fromEntries(keys.map(k => [k, `${W} ${x[k] || ""}`])) }));
  const data = { commitments: long([...json("data/commitments.json"), ...REST], "title", "summary"), quests: long(json("data/quests.json"), "title"), arcs: long(json("data/arcs.json"), "title"),
    characters: long(json("data/characters.json"), "name", "role"), npcs: long(json("data/npcs.json"), "name", "race"), locations: json("data/locations.json").map(l => ({ ...l, name: W })), events: long(json("data/events.json"), "title"),
    sessions: { ...sessions, [LAST]: { ...sessions[LAST], title: W, endedHere: `${W} ${W}`, effects: [`${W}: ${W}`] } }, "i18n/es-AR": {} };
  for (const w of [320, 390, 768, 1024, 1440]) {
    const { ctx, page } = await open({ viewport: { width: w, height: 800 }, hasTouch: w < 1024, isMobile: w < 720 }, "#/now", { data });
    await page.waitForSelector(".cc-now .cc-now-pc");
    for (const hash of ["#/now", "#/characters", "#/characters/character/ereldra", "#/characters/character/elias", "#/chronicle/commitment/fx-forge", "#/chronicle/commitment/ashardalon-heart"]) {
      await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(120); await openAll(page);
      eq([await fits(page), await page.evaluate(() => document.body.textContent.includes("Donaudampf"))], [[], true], `${w} px, ${hash}`);
    }
    await ctx.close();
  }
});

await check("now · few records or many: a block with nothing is left out, with nothing said about it; many deadlines stay in order and in place", async () => {
  const many = Array.from({ length: 14 }, (_, i) => due(`fx-many-${i}`, `Fixture ${String.fromCharCode(97 + i)}: a promise made to somebody, with a fairly long title`, { day: 37 + i, precision: i % 3 ? "exact" : "approximate" }, [["ayante", "ereldra", "mortis", "sorfon"][i % 4]], i % 2 ? { setBy: { eventId: "s15_10", personId: "ashardalon" } } : {}));
  const real = f => json(`data/${f}.json`), asRecorded = { sessions: real("sessions"), quests: real("quests"), arcs: real("arcs"), commitments: [...real("commitments"), ...REST], battles: real("battles") };
  for (const [name, data, gone, lists] of [["no commitments", { commitments: [] }, ["deadlines"], ["fates", "arcs", "quests"]], ["no arcs", { arcs: [] }, [], ["fates", "quests"]], ["no battles", { battles: [] }, [], ["arcs", "quests"]], ["none of the three", { commitments: [], arcs: [], battles: [] }, ["deadlines"], ["quests"]], ["nothing at all", { commitments: [], arcs: [], battles: [], quests: [] }, ["deadlines", "open"], []],
    ["many deadlines", { commitments: many }, [], ["fates", "arcs", "quests"]], ["nothing dated", { commitments: REST }, [], ["fates", "arcs", "quests"]]]) for (const view of [DESKTOP, PHONE]) {
    const { ctx, page } = await open(view, "#/now", { data: { ...asRecorded, ...data } }), at = `${name}, ${view.viewport.width} px`;
    await page.waitForSelector(".cc-now .cc-now-pc");
    eq([await blocks(page), (await tabs(page)).map(x => x.split(" ")[0])], [without(view, "ongoing", ...gone), lists], at);
    const words = await text(page, ".cc-now");
    assert(!/undefined|null|NaN|\[object|\bnow\.[a-z]/.test(words), `${at}: nothing broken in the words`);
    if (data.commitments && !data.commitments.length) assert(!/compromiso/i.test(words), `${at}: it never says that there are none`);
    if (data.commitments === many) {
      eq(await text(page, ".is-deadlines .cc-ph-n"), "14", `${at}: how many`);
      eq((await page.$$eval(".cc-now-dated>*", els => els.map(e => +(/D[ií]a (\d+)/.exec(e.textContent) || [])[1])))[0], 37, `${at}: the most overdue first`);
      eq(new Set(await hrefs(page, ".cc-now-dated a[href*='/commitment/']")).size, 14, `${at}: all of them, a group's one under the other`);
    }
    if (name === "nothing dated") eq([await text(page, ".is-deadlines .cc-ph"), await page.isVisible("#cc-now-deadlines-h"), await page.locator(".is-deadlines .cc-now-mini").count(), await page.locator(".is-deadlines details,.is-ember,.cc-now-wheel .is-due").count()], ["Compromisos abiertos2", true, 2, 0], `${at}: what is owed stands in its place, unfolded, and nothing burns`);
    // Every counter is there only when there is something to count, and says how many.
    eq((await counts(page)).map(([x]) => x.replace(/^\d+ /, "").split(" ")[0]), [...(data.commitments && !data.commitments.length ? [] : ["compromisos"]), ...(data.quests ? [] : ["misiones"]), ...(data.arcs ? [] : ["arcos"]), "El"], `${at}: the numbers`);
    await openAll(page);
    eq([await outside(page), await fits(page)], [[], []], `${at}, everything open: nothing sticks out`);
    if (view === PHONE) eq(await small(page), [], `${at}: 44 px targets`);
    await ctx.close();
  }
});

await check("now · with a feature not loaded, its block is not there and the rest is", async () => {
  for (const [file, gone, lists] of [["calendar", ["deadlines"], ["fates 3", "arcs 1", "quests 7"]], ["arcs", [], ["fates 3", "quests 7"]], ["battles", [], ["arcs 1", "quests 7"]]]) {
    const { ctx, page } = await open(DESKTOP, "#/now", { data: "real", off: file });
    await page.waitForSelector(".cc-now .cc-now-pc");
    eq([await blocks(page), (await counts(page)).length, await tabs(page), await page.locator(".cc-now-wheel").count()], [without(DESKTOP, "ongoing", ...gone), file === "battles" ? 4 : 3, lists, file === "calendar" ? 0 : 1], `without ${file}`);
    assert(/^Día 40\b/.test(await text(page, ".cc-now-date")), `without ${file}: the day is still said`);
    assert(!/undefined|null|\[object|\b(calendar|arcs|battles|now)\.[a-z]/.test(await text(page, ".cc-now")), `without ${file}: nothing broken in the words`);
    await ctx.close();
  }
});

await check("now · the block a number leads to lights up once, moved or not; none of it with reduced motion", async () => {
  const data = Object.fromEntries(["sessions", "quests", "arcs", "battles", "commitments"].map(f => [f, json(`data/${f}.json`)]));
  for (const [view, reducedMotion] of [[DESKTOP, "no-preference"], [PHONE, "no-preference"], [PHONE, "reduce"]]) {
    const { ctx, page } = await open({ ...view, reducedMotion }, "#/now", { data }), at = `${view.viewport.width} px, ${reducedMotion}`, still = reducedMotion === "reduce";
    await page.waitForSelector(".cc-now-pc"); await height(page);
    for (const id of ["deadlines", "party"]) {
      // Pressed from the keyboard's own click, so that nothing scrolls first; what is lit at once, and where the page is by then.
      const lit = await page.evaluate(i => { const m = document.querySelector(".cc-main"), b = document.querySelectorAll(".cc-now-stats button")[i]; m.scrollTop = m.scrollHeight; const from = m.scrollTop; b.click();
        return { moved: m.scrollTop !== from, lights: document.querySelector(".cc-now").getAnimations({ subtree: true }).filter(a => a.effect.pseudoElement === "::after" && a.effect.getKeyframes()[0].opacity === "0").map(a => [a.effect.target.id, a.effect.getTiming().duration <= 900, a.effect.getKeyframes().every(k => Object.keys(k).filter(x => !/offset|easing|composite/i.test(x)).join() === "opacity")]) }; }, id === "party" ? 1 : 0);
      eq([lit.lights, lit.moved], [still ? [] : [[`cc-now-${id}`, true, true]], still], `${at}, ${id}: its light, alone, and a scroll that ${still ? "is over at once" : "takes its time"}`);
      const end = await settled(page); eq(await page.evaluate(() => document.activeElement.id), `cc-now-${id}`, `${at}: the focus on it`);
      assert(await page.evaluate(x => { const m = document.querySelector(".cc-main").getBoundingClientRect(), r = document.getElementById(x).getBoundingClientRect(); return r.top >= m.top - 1 && r.top < m.bottom - 100; }, `cc-now-${id}`), `${at}, ${id}: in view (${end})`);
    }
    await page.waitForFunction(() => !document.querySelector(".cc-now").getAnimations({ subtree: true }).length, null, { timeout: 3000 });
    eq(await page.evaluate(() => ["deadlines", "party"].map(x => getComputedStyle(document.getElementById(`cc-now-${x}`), "::after").opacity)), ["0", "0"], `${at}: and nothing left of it`);
    await ctx.close();
  }
});

await check("now · commitments that go together: one block that says once what they share, each item its own icon and page; all of them on the card", async () => {
  const ids = ["ashardalon-heart", "ashardalon-white-stone", "ashardalon-page-666", "ashardalon-dis-castle"], sel = ".is-deadlines .cc-now-g", ICONS = { "ashardalon-heart": "heart", "ashardalon-white-stone": "gem", "ashardalon-page-666": "page", "ashardalon-dis-castle": "castle" };
  const real = json("data/commitments.json"), drawn = (page, at) => page.$$eval(`${at} .cc-em`, es => es.map(e => e.dataset.emblem));
  const asRecorded = Object.fromEntries(["sessions", "quests", "arcs", "battles"].map(f => [f, json(`data/${f}.json`)]));
  let { ctx, page } = await open(PHONE, "#/now", { data: { ...asRecorded, commitments: [...real.map(c => (ICONS[c.id] ? { ...c, icon: ICONS[c.id] } : c)), ...REST] } });
  await page.waitForSelector(sel);
  const more = () => card(page, "ereldra").locator(".cc-now-more");
  eq([await drawn(page, `${sel} .cc-now-demand`), await drawn(page, ".cc-now-minis")], [Object.values(ICONS), ["commitment", "commitment"]], "each what it is about; the hourglass without an icon, or with one that is not on the list");
  eq((await hrefs(page, `${sel} .cc-now-demand`)).map(h => h.split("/").pop()), ids, "each leads to its own page");
  eq((await texts(page, `${sel} .cc-now-demand`)).filter(x => /Pendiente|Plazo|Ereldra/.test(x)), [], "what they share is not repeated");
  eq([await hrefs(page, `${sel} h3 a`), await page.locator(".cc-now input, .cc-now [role=checkbox]").count()], [["#/now/character/ashardalon"], 0], "who demands them; nothing to tick off");
  // The number leads to them, with the focus; the ones with no known deadline are the next line, once, to unfold there.
  await page.locator(".cc-now-stats button").first().tap(); await settled(page);
  eq(await page.evaluate(() => [document.activeElement.id, Math.round(document.activeElement.getBoundingClientRect().top - document.querySelector(".cc-main").getBoundingClientRect().top) <= 16]), ["cc-now-deadlines", true], "the block on top, with the focus");
  eq(await text(page, ".is-deadlines .cc-now-undated summary"), "Sin plazoSin plazo conocido2", "right under the ones with a deadline, folded on a phone: how many there are");
  await page.locator(".cc-now-undated summary").tap();
  await page.waitForSelector(".cc-now-mini", { state: "visible" });
  eq(await page.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return [a.tagName, !!a.closest(".cc-now-undated"), a.parentElement.open, r.top >= 0 && r.bottom <= innerHeight]; }), ["SUMMARY", true, true, true], "and the rest, open and in view");
  await page.evaluate(() => { document.querySelector(".cc-main").scrollTop = 0; });
  // The member: how many, whoever's name each carries; all of it the way to their page, but for the button of those numbers.
  eq((await holds(page)).Ereldra, "5=5 compromisos, 3=3 misiones, 1=1 arco", "all of them with who answers for them");
  eq(await card(page, "ereldra").evaluate(e => { e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), at = (x, y) => { const p = document.elementFromPoint(r.left + x, r.top + y), b = p.closest(".cc-now-more"), a = p.closest("a"); return b ? "more" : a && a.getAttribute("href"); }; return [at(8, 40), at(r.width / 2, 30), at(r.width - 8, 60), at(r.width / 2, r.height - 20)]; }), [...Array(3).fill("#/now/character/ereldra"), "more"], "the portrait, the name and what is around them: the character; the numbers: the button");
  await more().tap();
  eq((await sheet(page, "ereldra").locator(".is-due a").evaluateAll(as => as.map(a => a.getAttribute("href")))).map(h => h.split("/").pop()), [...ids, "fx-forge"], "the same ones");
  eq(await drawn(page, "#cc-now-pc-ereldra .is-due"), [...Object.values(ICONS), "commitment"], "with the same icons");
  // An entry and Back: what was open stays open, for the visit.
  await page.locator(`${sel} .cc-now-demand`).first().tap();
  await page.waitForSelector(".cc-doc-h");
  await page.goBack();
  await page.waitForSelector("details.cc-now-undated[open]");
  eq(await more().getAttribute("aria-expanded"), "true", "the member too");
  await more().tap();
  eq(await more().getAttribute("aria-expanded"), "false", "closed by the same button");
  await ctx.close();
  // Two of one person's demands, one late: each says its own deadline, and the group is drawn as late.
  const some = real.filter(c => ids.includes(c.id)).slice(0, 2);
  some[0] = { ...some[0], deadline: { day: 39, precision: "exact" }, setBy: { eventId: "s16_02", personId: "ashardalon" } };
  ({ ctx, page } = await open(PHONE, "#/now", { data: { commitments: some }, lang: "en" }));
  await page.waitForSelector(sel);
  eq([await text(page, `${sel} h3`), await page.locator(`${sel} .cc-now-gh .cc-fact`).count(), await page.locator(`${sel}.is-late`).count()], ["What Ashardalon demands", 0, 1], "the group says nothing they do not share");
  eq(await page.$$eval(`${sel} .cc-now-demand`, as => as.map(a => [a.querySelector(".cc-now-name").textContent, a.querySelector(".cc-fact-v").textContent, a.querySelector(".cc-fact").className.includes("tone-danger")])), [["Deliver a sample of the white stone", "Day 39 · overdue", true], ["Deliver page 666 of Baba Yaga's book", "≈ Day 41 · hour not recorded", false]], "each says its own");
  assert(/Deliver a sample of the white stone · Overdue/.test((await cards(page)).Ereldra), `the late one is named with its member: ${(await cards(page)).Ereldra}`);
  eq([await outside(page), await fits(page)], [[], []], "nothing sticks out");
  await ctx.close();
});

await check("now · the log's own sentences open in place, all of them: the closing line, every line about a member, and what to remember", async () => {
  for (const [view, press] of [[PHONE, l => l.tap()], [DESKTOP, l => l.press("Enter")]]) {
    const { ctx, page } = await open(view, "#/now", { data: "real" }), at = `${view.viewport.width} px`, effects = es.sessions[LAST].effects.filter(x => /^(Ereldra se|Ereldra lleva|Haftif)/.test(x));
    await page.waitForSelector(".cc-now-pc");
    const end = page.locator(".is-last .cc-now-more");
    eq([await page.isVisible("#cc-now-closing"), await end.getAttribute("aria-expanded"), await end.getAttribute("aria-controls")], [false, "false", "cc-now-closing"], `${at}: where the last session ended, a tap away`);
    await press(end);
    eq([await page.isVisible("#cc-now-closing"), await end.getAttribute("aria-expanded"), await text(page, "#cc-now-closing")], [true, "true", nb(closing["es-AR"])], `${at}: whole, as written`);
    const hers = card(page, "ereldra").locator(".cc-now-more"), open1 = sheet(page, "ereldra");
    eq([effects.length, await open1.isVisible(), await hers.getAttribute("aria-controls"), /^Ereldra: /.test(await hers.textContent())], [3, false, "cc-now-pc-ereldra", true], `${at}: three lines of the log, a tap away, by her name`);
    await press(hers);
    eq((await open1.locator(".is-state li").allTextContents()).map(nb), effects.map(nb), `${at}: every line of the log about her, as written`);
    eq(await open1.locator(".is-state>a").getAttribute("href"), `#/now/session/${LAST}`, `${at}: and its source`);
    // Under her camp's row, with nobody else's place taken; the button closes it again.
    eq(await page.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(); return [r("#cc-now-pc-ereldra").top >= r(".cc-now-pc[data-pc=ereldra]").bottom, Math.abs(r("#cc-now-pc-ereldra").width - r(".cc-now-camps").width) < 1]; }), [true, true], `${at}: right under her`);
    // To remember: whole, each with the portraits of those it names, or the party's seal; the last long rest in the
    // effect that tells it, with its day by the calendar, and the log's own wording for a screen reader and the mouse.
    const mine = await page.$$eval(".cc-now-rem>.cc-well", ls => ls.map(l => [l.querySelector("p").firstChild.textContent, l.querySelectorAll(".cc-fig-p").length, l.querySelectorAll(".cc-seal.is-party").length]));
    assert(mine.length && mine.every(([x]) => es.sessions[LAST].effects.map(nb).includes(nb(x)) && !effects.includes(x)), `${at}: what is nobody's alone, as written: ${mine.join(" | ")}`);
    eq(mine.map(([x, figs, seal]) => [figs, seal].join()), mine.map(([x]) => { const k = ["Ayante", "Ereldra", "Mortis", "Sorfon"].filter(p => x.includes(p)).length; return k ? `${k},0` : "0,1"; }), `${at}: who each one names`);
    const rest = nb(es.sessions[LAST].ig.rest);
    const full = `Último descanso largo: ${rest.replace(/^39 Horisal 867/, "Día 39")} (registrado como «${rest}»)`;
    eq([await page.locator(".cc-now-rest").count(), await page.$$eval(".cc-now-rem p:has(.cc-fact)", ps => ps.map(p => [p.firstChild.textContent, p.querySelector(".cc-fact-v").textContent, p.querySelector(".cc-sr").textContent, p.querySelector(".cc-fact").title].map(x => x.replace(/\u00a0/g, " "))))], [0, [[nb(es.sessions[LAST].effects.find(x => /^Sigue sin descanso largo/.test(x))), "Día 39", full, full]]], `${at}: the last long rest, once`);
    eq([await outside(page), await fits(page)], [[], []], `${at}: nothing sticks out`);
    await ctx.close();
  }
});

await check("now · the log's own word on where everyone is: confirmed, and still not 'together' for two groups in one place", async () => {
  const all = ["ayante", "ereldra", "mortis", "sorfon"];
  let { ctx, page } = await open(DESKTOP, "#/now", { data: withPartyAt([{ characterIds: all, locationId: "temple-of-sarenrae" }]) });
  await page.waitForSelector(".cc-now .cc-now-pc");
  eq(await party(page), "Reunidos · Como los deja el registro de la sesión 17.", "together, by the log");
  eq(await camps(page), ["Templo de Sarenrae: Ayante + Ereldra + Mortis + Sorfon"], "one camp, the place confirmed, not 'last'; that they are together, once, in the heading");
  await ctx.close();
  ({ ctx, page } = await open(DESKTOP, "#/now", { lang: "en", data: withPartyAt([{ characterIds: ["ereldra"], locationId: "temple-of-sarenrae" }, { characterIds: ["mortis", "ayante", "sorfon"], locationId: "temple-of-sarenrae" }]) }));
  await page.waitForSelector(".cc-now .cc-now-pc");
  assert(/^Same place, separate groups · /.test(await party(page)), `one place, two groups: ${await party(page)}`);
  eq(await camps(page), ["Temple of Sarenrae: Ayante + Mortis + Sorfon | separately | Ereldra"], "who is with whom");
  await openCards(page);
  const said = await cards(page);
  eq([/Temple of Sarenrae, with Mortis and Sorfon/.test(said.Ayante), /Temple of Sarenrae, separately/.test(said.Ereldra)], [true, true], "and in words, opened");
  await ctx.close();
  // On the narrowest phone, in both languages: everybody somewhere else; groups of two and of one in one place; somebody
  // the log leaves nowhere, who is not placed by us.
  const at = (locationId, ...characterIds) => ({ characterIds, locationId }), NARROW = { ...PHONE, viewport: { width: 320, height: 640 } };
  for (const [lang, log, state, lines] of [
    ["es-AR", [at("emon", "ayante"), at("temple-of-sarenrae", "ereldra"), at("tyrs-forge", "mortis"), at("vasselheim-mountain", "sorfon")], /^En 4 lugaresSeparados, en 4 lugares/, ["Emon: Ayante", "La forja de Tyr: Mortis", "La montaña sobre Vasselheim: Sorfon", "Templo de Sarenrae: Ereldra"]],
    ["en", [at("temple-of-sarenrae", "ereldra", "sorfon"), at("temple-of-sarenrae", "mortis"), at("tyrs-forge", "ayante")], /^In 2 placesPartly separated/, ["Temple of Sarenrae: Ereldra + Sorfon | separately | Mortis", "Tyr's forge: Ayante"]],
    ["es-AR", [at("temple-of-sarenrae", "ereldra"), at("temple-of-sarenrae", "mortis"), at("tyrs-forge", "ayante")], /^En 2 lugares · 1 sin lugar registradoSeparados, en 2 lugares · 1 sin lugar registrado/, ["La forja de Tyr: Ayante", "Sin lugar registrado en la sesión 18: Sorfon (Último lugar (Sesión 17): La forja de Tyr)", "Templo de Sarenrae: Ereldra | por separado | Mortis"]],
    ["es-AR", [at("temple-of-sarenrae", "ereldra"), at("temple-of-sarenrae", "mortis")], /^En 1 lugar · 2 sin lugar registradoNo consta dónde están todos/, ["Sin lugar registrado en la sesión 18: Ayante (Último lugar (Sesión 17): La montaña sobre Vasselheim) + Sorfon (Último lugar (Sesión 17): La forja de Tyr)", "Templo de Sarenrae: Ereldra | por separado | Mortis"]]]) {
    const next = LAST + 1;       // a session without events yet: whoever its log does not place is nowhere
    ({ ctx, page } = await open(NARROW, "#/now", { lang, data: { sessions: { ...sessions, [next]: { title: "Fixture session", playedOn: "2027-01-02", endedHere: "Fixture: dawn.", effects: [], partyAt: log } } } }));
    await page.waitForSelector(".cc-now .cc-now-pc");
    const said = await party(page);
    assert(state.test(said), `${lang}: ${said}`);
    eq((await camps(page)).sort(), lines, `${lang}: who is where, each place by its name, and whoever has no place`);
    eq([await fits(page), await outside(page), await small(page)], [[], [], []], "nothing sticks out at 320 px, 44 px targets");
    await ctx.close();
  }
});

await check("now · a session logged before its events, then with one member: unknown said as unknown, the cards as of their own session", async () => {
  const next = LAST + 1, log = { title: "Fixture session", playedOn: "2027-01-02", endedHere: "Fixture: dawn.", effects: [] };
  const lone = { id: `s${next}_01`, session: next, campaignDay: 41, title: "Fixture scene", summary: "Fixture.", type: "decision", locationId: "emon", characterIds: ["ayante"] };
  for (const events of [[], [lone]]) {
    const { ctx, page } = await open(DESKTOP, "#/now", { data: { sessions: { ...sessions, [next]: log }, events: [...json("data/events.json"), ...events] } });
    await page.waitForSelector(".cc-now .cc-now-pc");
    const said = await party(page), who = await camps(page), none = "Sin lugar registrado en la sesión 18";
    if (!events.length) { eq(said, "No consta dónde está el grupo · ", "nobody placed in the new session"); eq([who, (await counts(page)).some(([x]) => /lugar/.test(x))], [[`${none}: Ayante (Último lugar (Sesión 17): La montaña sobre Vasselheim) + Ereldra (Último lugar (Sesión 17): Templo de Sarenrae) + Mortis (Último lugar (Sesión 17): Templo de Sarenrae) + Sorfon (Último lugar (Sesión 17): La forja de Tyr)`], false], "nor said to be anywhere now, nor counted"); }
    else { assert(/^Último lugar · 3 sin lugar registradoNo consta dónde están todos/.test(said), `one member at Emon is not the party at Emon: ${said}`); eq(who, ["(Último lugar) Emon: Ayante", `${none}: Ereldra (Último lugar (Sesión 17): Templo de Sarenrae) + Mortis (Último lugar (Sesión 17): Templo de Sarenrae) + Sorfon (Último lugar (Sesión 17): La forja de Tyr)`], "who is placed, and who is not"); }
    await openCards(page);
    assert(!/Situación actual/.test((await cards(page)).Ereldra), "no situation carried over from an older log");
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
  await page.waitForSelector(".cc-now h1");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.querySelector(".cc-now h1").textContent.trim() === "Now");
  eq(hashOf(page), "#/now", "route kept");
  await page.click(".is-last .cc-now-more");
  eq([await text(page, ".is-last .cc-now-more"), await text(page, "#cc-now-closing")], ["How it ended", nb(closing.en)], "the English log");
  assert(/^Last placesSplit up, in 3 places/.test(await party(page)), "the party in English");
  eq((await camps(page))[0], "(Last place) Temple of Sarenrae: Ereldra + Mortis", "and who is where");
  await openCards(page);
  Object.values(await cards(page)).forEach(c => assert(/Latest scene/.test(c) && /Personal goal/.test(c), `English labels: ${c}`));
  await ctx.close();
});

await check("now · phone 375: Ahora in the bottom bar, everything fits, 44 px targets, a short page, an entry full screen, Back", async () => {
  let { ctx, page } = await open(PHONE, "#/chronicle");
  await page.locator(".cc-bn", { hasText: "Ahora" }).tap();
  await page.waitForSelector(".cc-now .cc-now-pc");
  eq(hashOf(page), "#/now", "route");
  eq([await fits(page), await outside(page)], [[], []], "every block inside the screen");
  // Whatever can be pressed is a full target, and none covers its neighbour.
  await short(page, 2.3, "what the chronicle alone says");
  eq(await small(page), [], "44 px targets");
  const first = await page.$eval(".cc-now-camp", e => e.getBoundingClientRect().top + document.querySelector(".cc-main").scrollTop);
  assert(first < 400, `with nothing owed, the first camp right under the head: ${first}`);
  await page.screenshot({ path: path.join(OUT, "now-phone.png"), fullPage: true });
  await card(page, "ereldra").locator(".cc-now-more").tap();
  await sheet(page, "ereldra").locator(".is-rest a[href*='/event/']").tap();
  await page.waitForSelector(".cc-doc-h");
  eq(await fits(page), [], "the entry fits");
  await page.locator(".cc-docbar .cc-back").first().tap();
  await page.waitForFunction(() => location.hash === "#/now");
  await ctx.close();
  ({ ctx, page } = await open(PHONE, "#/now", { data: FULL }));
  await page.waitForSelector(".cc-now .is-ongoing");
  eq([await fits(page), await outside(page)], [[], []], "with every block too");
  await short(page, 2.6, "everything recorded: four deadlines of four people, a battle under way, how the last one left everybody");
  await page.screenshot({ path: path.join(OUT, "now-phone-full.png"), fullPage: true });
  eq(await small(page), [], "44 px targets, with what was settled too");
  await ctx.close();
  // As recorded, as it opens and with everything open, on two phones.
  for (const [width, lang] of [[375, "es-AR"], [320, "en"]]) {
    ({ ctx, page } = await open({ ...PHONE, viewport: { width, height: 812 } }, "#/now", { data: "real", lang }));
    await page.waitForSelector(".cc-now .cc-now-fate");
    eq(await small(page), [], `${width} px: 44 px targets`);
    await openAll(page);
    assert(await page.locator(".cc-now .cc-tile").count() > 10 && await page.locator(".cc-now-pc-d:visible").count() === 4, "everything open");
    eq([await small(page), await outside(page), await fits(page)], [[], [], []], `${width} px, everything open: 44 px targets, nothing sticks out`);
    await ctx.close();
  }
});

await check("now · no errors in the console or the network", async () => { eq(errors, [], "errors"); }, { always: true });

await browser.close();
server.close();
const failed = results.filter(r => r[0] !== "ok");
console.log(`\n${results.length - failed.length}/${results.length} now checks passed`);
process.exit(failed.length ? 1 : 0);
