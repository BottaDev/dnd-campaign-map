// Browser tests of the dashboard «Now» (run by tests/browser/features.mjs, or on their own from PowerShell/cmd:
// node tests/browser/now.mjs). The real campaign's latest state; arcs, commitments, battles and a log's partyAt from
// fixtures served with page.route (data/ is never written): the blocks and their order, the party's state, the commitments
// that go together, the cards, what folds and what opens in place, the size of the page, every width, few records and many,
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
// The blocks, in reading order, the same at every width.
const BLOCKS = ["deadlines", "undated", "party", "remember", "last", "quests", "arcs", "battles"];
const without = (...x) => BLOCKS.filter(b => !x.includes(b));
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
const isOpenAt = (page, sel) => page.$eval(sel, e => e.open);
// A member's card, by name: shut it says how they stand and how much more it holds; its button opens the rest in place.
const card = (page, id) => page.locator(`.cc-now-pc[data-pc=${id}]`);
const openCards = async page => { for (const b of await page.locator(".cc-now-pc .cc-now-more[aria-expanded=false]").elementHandles()) await b.click(); };
const cards = async page => Object.fromEntries((await page.$$eval(".cc-now-pc", els => els.map(e => [e.querySelector("h3").textContent, e.innerText]))).map(([k, v]) => [nb(k), nb(v)]));
const PARTY = ["Ayante", "Ereldra", "Mortis", "Sorfon"], each = f => Object.fromEntries(PARTY.map(k => [k, f(k)]));
// Who is where, as each card says it, in the cards' order; and the party's state, with where it comes from.
const placed = async page => (await page.$$eval(".cc-now-pc", ls => ls.map(l => [l.querySelector("h3").textContent, l.querySelector(".cc-now-at").textContent]))).map(([who, place]) => `${nb(who)}: ${nb(place)}`);
const party = async page => `${await text(page, "#cc-now-party .n")} · ${await page.locator(".is-party .cc-now-bh>p").count() ? await text(page, ".is-party .cc-now-bh>p") : ""}`;
// What a counter or a card's button says to the eye, and to a screen reader.
const counts = page => page.$$eval(".cc-now-counts li>*", els => els.map(e => [e.querySelector(".cc-sr").textContent, e.getAttribute("href") || e.tagName]));
const holds = async page => Object.fromEntries((await page.$$eval(".cc-now-pc", els => els.map(e => [e.querySelector("h3").textContent, [...e.querySelectorAll(".cc-now-more .cc-fact")].map(f => f.querySelector(".cc-fact-v").textContent + "=" + f.querySelector(".cc-sr").textContent).join(", ")]))).map(([k, v]) => [nb(k), nb(v)]));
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
const outside = page => page.evaluate(() => { const box = document.querySelector(".cc-now").getBoundingClientRect();
  return [...document.querySelectorAll(".cc-now *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && !e.closest(".cc-sr") && (r.left < box.left - 0.5 || r.right > box.right + 0.5); }).map(e => e.className || e.tagName); });
// Which of these end on the first screen, over the phones' bottom bar.
const inSight = (page, sels) => page.evaluate(sels => { const bar = document.querySelector(".cc-bottom"), r = bar && bar.getBoundingClientRect(), fold = r && r.height ? r.top : innerHeight; return sels.map(q => { const els = [...document.querySelectorAll(q)]; return els.length > 0 && els.every(e => e.getBoundingClientRect().bottom <= fold); }); }, sels);

await check("now · desktop: the date and the four members' places on the first screen, a card each, the party's quests, a short page", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now");
  await page.waitForSelector(".cc-now .cc-now-pc");
  eq(await text(page, ".cc-now .cc-sec-h"), "Ahora", "title");
  assert(await page.isVisible(".cc-tab[href='#/now']"), "a tab");
  eq([await text(page, ".cc-now .cc-sec-note.is-end .cc-fact-v"), await text(page, ".cc-now .cc-sec-note.is-end .cc-sr")], [`S${LAST}`, `Al día hasta la sesión ${LAST}`], "up to date through the latest session, whole for a screen reader");
  eq(await blocks(page), ["party", "remember", "last", "quests"], "only the blocks with something recorded, in order");
  assert(/^Día 40\b/.test(await text(page, ".cc-now .cc-sec-fact")), "the day number first");
  eq(await hrefs(page, ".cc-now .cc-sec-fact a"), ["#/chronicle/calendar/d0040"], "leading to that day of the calendar");
  eq([await hrefs(page, ".is-last .cc-linkrow"), await texts(page, ".is-last .cc-linkrow .cc-fact-v")], [[`#/now/session/${LAST}`], [`S${LAST}`, "10 dic 2026", String(json("data/events.json").filter(e => e.session === LAST).length), "39 Horisal 867"]], "the last session: its number, when it was played, how much it holds and the last long rest, the way to its log");
  eq(await counts(page), [["14 misiones en curso", "#/quests"], ["16 lugares marcados en el mapa", "#/map"]], "how much there is of what is recorded, and nothing about what is not");
  const group = await party(page);
  assert(/^En 3 lugaresSeparados, en 3 lugares/.test(group), `how they stand, short on screen and whole for a screen reader: ${group}`);
  eq(await placed(page), ["Ereldra: Último lugar: Templo de Sarenrae, con Mortis", "Mortis: Último lugar: Templo de Sarenrae, con Ereldra", "Ayante: Último lugar: La montaña sobre Vasselheim", "Sorfon: Último lugar: La forja de Tyr"], "who is where, Ereldra and Mortis in one scene; 'last', never 'is at'");
  assert(/últimas escenas, sesión 17/.test(group), "as last seen, not as a fact");
  eq(await inSight(page, [".cc-now .cc-sec-fact", ".cc-now-pc>.cc-plate"]), [true, true], "the date and the four cards without scrolling");
  const shut = await cards(page);
  eq(Object.keys(shut).sort(), PARTY, "four party members");
  eq(await holds(page), { Ereldra: "3=3 misiones", Mortis: "3=3 misiones", Ayante: "2=2 misiones", Sorfon: "2=2 misiones" }, "shut, a card says how much more it holds");
  eq(each(k => (shut[k].match(/Bruja|Mago \/ Clérigo|Guerrero|Paladín/) || [])[0]), { Ayante: "Guerrero", Ereldra: "Bruja", Mortis: "Mago / Clérigo", Sorfon: "Paladín" }, "and what each one is");
  await openCards(page);
  const list = await cards(page);
  PARTY.forEach(k => { assert(/Última escena/.test(list[k]), `their latest scene: ${list[k]}`); assert(/Objetivo personal/.test(list[k]), `a goal of their own: ${list[k]}`); assert(list[k].lastIndexOf("Última escena") > list[k].lastIndexOf("Objetivo"), `what already happened comes last: ${list[k]}`); });
  eq(await card(page, "ereldra").locator(".is-state li").count(), 3, "three lines of the log are Ereldra's");
  eq(each(k => [...new Set(list[k].match(/Compartido con \S+/g) || [])].join()), { Ayante: "Compartido con Sorfon", Ereldra: "Compartido con Mortis", Mortis: "Compartido con Ereldra", Sorfon: "Compartido con Ayante" }, "shared goals named as such, each with whom");
  eq(await page.$$eval(".cc-now-pc a[href*='/quest/']", as => as.length), 10, "4 own goals and 3 shared ones, each on its two cards — not a dozen each");
  eq([await text(page, "#cc-now-quests .n"), await page.$$eval(".is-quests .cc-linkrow", as => as.length)], ["7", 7], "the party's quests: as many as the heading says");
  eq([await page.getAttribute(".is-quests .cc-act", "href"), await text(page, ".is-quests .cc-act")], ["#/quests", "Ver las 14 misiones en curso"], "every active quest one click away");
  eq(await hrefs(page, ".cc-now-links a"), [`#/now/recap/${LAST}`], "and what came before, one click away");
  await foldAll(page); await page.locator(".is-quests summary").click();
  await short(page, 2, "as it opens");
  eq([await outside(page), await fits(page)], [[], []], "nothing sticks out");
  await page.screenshot({ path: path.join(OUT, "now-desktop.png"), fullPage: true });
  await ctx.close();
});

await check("now · as recorded: every block the campaign fills, on a computer and on a phone, in both languages", async () => {
  for (const [view, lang, screens] of [[DESKTOP, "es-AR", 2], [DESKTOP, "en", 2], [PHONE, "es-AR", 2.3], [PHONE, "en", 2.3]]) {
    const { ctx, page } = await open(view, "#/now", { data: "real", lang }), at = `${view.viewport.width} px, ${lang}`, en = lang === "en", desk = view === DESKTOP;
    await page.waitForSelector(".cc-now .cc-now-pc");
    eq(await blocks(page), without("undated"), `${at}: the most urgent first`);
    const group = await party(page);
    assert(/^(En 3 lugaresSeparados, en 3 lugares|In 3 placesSplit up, in 3 places)/.test(group) && !/últimas escenas|latest scenes/.test(group), `${at}: as the log leaves them, not as last seen: ${group}`);
    eq(await placed(page), en ? ["Ereldra: Temple of Sarenrae, separately", "Mortis: Temple of Sarenrae, separately", "Ayante: The mountain above Vasselheim", "Sorfon: Tyr's forge"]
      : ["Ereldra: Templo de Sarenrae, por separado", "Mortis: Templo de Sarenrae, por separado", "Ayante: La montaña sobre Vasselheim", "Sorfon: La forja de Tyr"], `${at}: two in one place, that the log leaves as two groups; the others, each at their place`);
    // How much there is: each number, what its way leads to shows.
    eq(await counts(page), en ? [["4 open commitments", "BUTTON"], ["14 quests in progress", "#/quests"], ["4 active arcs", "#/arcs"], ["16 places marked on the map", "#/map"]]
      : [["4 compromisos abiertos", "BUTTON"], ["14 misiones en curso", "#/quests"], ["4 arcos activos", "#/arcs"], ["16 lugares marcados en el mapa", "#/map"]], `${at}: the counters`);
    // The deadline first: with its icon, at 15 px or more (AC-22); in few words, in the calendar's own for a screen reader.
    const group1 = ".cc-now-dated>.cc-now-g", said = await page.evaluate(() => { const e = document.querySelector(".cc-now-dated .cc-fact"), s = getComputedStyle(e); return { size: parseFloat(s.fontSize), icon: !!e.querySelector("svg"), first: e.closest(".cc-now-g").textContent.startsWith(e.textContent), short: e.querySelector(".cc-fact-v").textContent, full: e.querySelector(".cc-sr").textContent }; });
    assert(said.size >= 15 && said.icon && said.first, `${at}: the deadline, with its icon, before anything else: ${JSON.stringify(said)}`);
    eq([nb(said.short), nb(said.full)], en ? ["≈ Day 41 · hour not recorded", "Deadline: ≈ Day 41 · Due around the next day; the hour is not recorded"] : ["≈ Día 41 · hora no registrada", "Plazo: ≈ Día 41 · Vence alrededor del día siguiente; la hora no está registrada"], `${at}: with every qualification the calendar gives it`);
    eq([await text(page, `${group1} h3`), await text(page, `${group1} .cc-now-who .cc-seals>.cc-sr`), await page.locator(`${group1} .cc-seal`).count(), await page.locator(`${group1} .cc-fact`).count()], [en ? "What Ashardalon demands" : "Lo que exige Ashardalon", "Ereldra", 1, 1], `${at}: Ashardalon's demands together, who owes them and when said once`);
    eq([(await hrefs(page, `${group1} .cc-linkrow`)).map(h => h.split("/").pop()), await page.locator(`${group1} .cc-linkrow svg`).count(), await page.locator(".cc-now-dated details").count()], [["ashardalon-heart", "ashardalon-white-stone", "ashardalon-page-666", "ashardalon-dis-castle"], 4, 0], `${at}: and the four in view, each with its icon; what has a date never folds`);
    const shut = await holds(page), words = await text(page, ".cc-now");
    eq(each(k => /\b1 (arco|arc)$/.test(shut[k])), { Ayante: false, Ereldra: true, Mortis: true, Sorfon: true }, `${at}: an arc on its protagonist's card`);
    assert(!/undefined|null|\[object/.test(words), `${at}: nothing broken in the words`);
    // The date, the last session recorded and what is owed without scrolling; on a computer, where everybody is too (AC-21).
    eq(await inSight(page, [".cc-now .cc-sec-fact", ".cc-now .cc-sec-note.is-end", ".cc-now-counts", group1, ...(desk ? [".cc-now-at"] : [])]), Array(desk ? 5 : 4).fill(true), `${at}: on the first screen`);
    eq(await page.$$eval(".cc-now .cc-disc.is-block", ds => ds.map(d => d.open)), Array(3).fill(desk), `${at}: the long lists, folded on a phone`);
    eq([await texts(page, ".cc-now .is-block .cc-h2>.n:not(:has(.cc-fact))"), await texts(page, "#cc-now-battles .cc-fact .cc-sr"), await page.locator(".cc-now .is-block .cc-h2>svg").count()], [["7", "1"], en ? ["2 were captured", "1 escaped"] : ["2 cayeron en cautiverio", "1 escapó"], 3], `${at}: each heading says how many it holds, or what came of them, with its icon`);
    // Few words: what is on the page as it opens (the plan's measure: 305 before on a phone).
    const read = await page.evaluate(() => { const w = document.createTreeWalker(document.querySelector(".cc-now"), NodeFilter.SHOW_TEXT); let n, k = 0; while ((n = w.nextNode())) if (!n.parentElement.closest(".cc-sr") && n.parentElement.checkVisibility()) k += (n.data.match(/\S+/g) || []).length; return k; });
    if (!desk) assert(read <= 245, `${at}: at most 245 words on the page: ${read}`);
    await short(page, screens, at);
    eq([await outside(page), await fits(page)], [[], []], `${at}: nothing sticks out`);
    await page.screenshot({ path: path.join(OUT, `now-recorded-${view.viewport.width}-${lang}.png`), fullPage: true });
    await ctx.close();
  }
});

await check("now · nothing said twice, nothing lost: folded, each dated commitment once and each member's place; open, a link to all it is made of", async () => {
  const real = f => json(`data/${f}.json`), open1 = real("commitments").filter(c => /pending|overdue/.test(c.status)).map(c => c.id), log = real("sessions")[LAST], pcs = real("characters").map(c => c.id);
  const want = ["#/chronicle/calendar/d0040", `#/now/session/${LAST}`, `#/now/recap/${LAST}`, "#/quests", "#/arcs", "#/map", "#/now/character/ashardalon", ...open1.map(id => `#/now/commitment/${id}`), ...pcs.map(id => `#/now/character/${id}`),
    ...log.partyAt.map(x => `#/now/place/${x.locationId}`), ...real("quests").filter(q => q.status === "active").map(q => `#/now/quest/${q.id}`), ...real("arcs").filter(a => a.status === "active").map(a => `#/now/arc/${a.id}`)];
  for (const [view, lang] of [[DESKTOP, "es-AR"], [PHONE, "en"]]) {
    const { ctx, page } = await open(view, "#/now", { data: "real", lang }), at = `${view.viewport.width} px, ${lang}`, name = (id, kind, raw) => (lang === "en" ? raw : (es[kind][id] || {}).title || (es[kind][id] || {}).name || raw);
    await page.waitForSelector(".cc-now .cc-now-pc");
    await foldAll(page);
    // Outside the log's own sentences, which name what they please.
    const words = nb(await page.$$eval(".cc-now h2,.cc-now-g,.cc-now-at,.is-undated summary,.cc-now-more", els => els.filter(e => e.checkVisibility()).map(e => e.innerText).join(" | "))), times = s => words.split(s).length - 1;
    eq(real("commitments").filter(c => open1.includes(c.id)).map(c => times(name(c.id, "commitments", c.title))), open1.map(() => 1), `${at}: every commitment, once`);
    eq([...new Set(log.partyAt.map(x => x.locationId))].map(id => times(name(id, "places", real("locations").find(l => l.id === id).name))), [...new Set(log.partyAt.map(x => x.locationId))].map(id => log.partyAt.filter(x => x.locationId === id).reduce((n, x) => n + x.characterIds.length, 0)), `${at}: a place on the card of whoever is there, and nowhere else`);
    await openAll(page);
    const have = new Set(await hrefs(page, ".cc-now a[href]"));
    eq(want.filter(h => !have.has(h)), [], `${at}: every link, open`);
    await ctx.close();
  }
});

await check("now · every width, both languages: four in a row where they fit, no gap between columns, nothing sticks out, open or shut", async () => {
  for (const [width, h] of [[320, 568], [390, 844], [768, 1024], [1024, 768], [1366, 768], [1920, 1080]]) for (const lang of ["es-AR", "en"]) {
    const phone = width < 720, { ctx, page } = await open({ viewport: { width, height: h }, isMobile: phone, hasTouch: width < 1100 }, "#/now", { data: "real", lang }), at = `${width} px, ${lang}`;
    await page.waitForSelector(".cc-now .cc-now-pc"); await height(page);
    const look = await page.evaluate(() => {
      const plates = [...document.querySelectorAll(".cc-now-pc>.cc-plate")].map(e => e.getBoundingClientRect()), foot = e => Math.max(...[e, ...e.querySelectorAll("*")].filter(x => x.checkVisibility()).map(x => x.getBoundingClientRect().bottom));
      const rows = new Set(plates.map(r => Math.round(r.top))).size, uneven = [...new Set(plates.map(r => Math.round(r.top)))].some(t => { const hs = plates.filter(r => Math.round(r.top) === t).map(r => r.height); return Math.max(...hs) - Math.min(...hs) > 1; });
      const gaps = [...document.querySelectorAll(".cc-now-cols.is-two")].map(e => [...e.children]).filter(([a, z]) => a.getBoundingClientRect().left !== z.getBoundingClientRect().left).map(([a, z]) => Math.round(Math.abs(foot(a) - foot(z))));
      return { rows, uneven, gaps, side: getComputedStyle(document.querySelector(".cc-now-cols.is-two")).gridTemplateColumns.split(" ").length, party: Math.round(document.querySelector(".is-party").getBoundingClientRect().height), card: Math.max(...plates.map(r => Math.round(r.height))), head: Math.round(document.querySelector(".cc-now .cc-sechead").getBoundingClientRect().height),
        strip: Math.round(document.querySelector(".cc-now-counts").getBoundingClientRect().height), oneLine: new Set([...document.querySelectorAll(".cc-now-counts li")].map(e => Math.round(e.getBoundingClientRect().top))).size === 1,
        cut: [...document.querySelectorAll(".cc-now *")].filter(e => { const s = getComputedStyle(e); return e.checkVisibility() && !e.closest(".cc-sr") && (s.webkitLineClamp !== "none" || s.textOverflow === "ellipsis") && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2); }).length };
    });
    eq([look.rows, !phone && look.uneven], [width >= 1366 ? 1 : phone ? 4 : 2, false], `${at}: the cards' rows, even where there are two or more in one`);
    eq([look.cut, look.oneLine], [0, true], `${at}: no text cut; the four numbers in one row`);
    assert(look.strip <= (phone ? 72 : 64), `${at}: the numbers: ${look.strip}`);
    eq(look.side, width < 1024 ? 1 : 2, `${at}: the blocks side by side`);
    if (width >= 1366) assert(look.gaps.length && look.gaps.every(g => g <= 80), `${at}: columns that end together (AC-23): ${look.gaps}`);
    if (width >= 1366) assert(look.party <= 260, `${at}: the party in at most 260 px (AC-24): ${look.party}`);
    if (width === 390) assert(look.party <= 600 && look.card <= h / 4, `${at}: the party in at most 600 px (AC-24), nobody more than a quarter of the screen: ${look.party}, ${look.card}`);
    if (width >= 390) assert(look.head <= (phone ? 48 : 52), `${at}: the head (AC-01): ${look.head}`);
    eq([await outside(page), await fits(page)], [[], []], `${at}: nothing sticks out`);
    await openAll(page);
    eq([await outside(page), await fits(page)], [[], []], `${at}, everything open: nothing sticks out`);
    if (width < 1100) eq(await small(page), [], `${at}, everything open: 44 px targets for a finger`);
    await ctx.close();
  }
});

await check("now · links open their entry beside the dashboard, which still fits; Back returns; the keyboard does it too", async () => {
  const { ctx, page } = await open({ viewport: { width: 1024, height: 800 } }, "#/now");
  await page.waitForSelector(".cc-now-pc");
  await openCards(page);
  const scene = ".cc-now-pc .is-rest a[href*='/event/']", href = await page.getAttribute(scene, "href");
  assert(/^#\/now\/event\//.test(href), `an event link keeps the section: ${href}`);
  await page.click(scene);
  await page.waitForSelector(".cc-detail .cc-doc-h");
  eq([await page.isVisible(".cc-now .cc-sec-h"), await page.isVisible(".cc-now .cc-sec-fact a")], [true, true], "the dashboard stays beside the entry, with its date");
  eq([await outside(page), await fits(page)], [[], []], "and fits in half the screen");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/now");
  eq(await page.locator(".cc-now-more[aria-expanded=true]").count(), 4, "what was open stays open, for the visit");
  // A card by keyboard: the member, its button, and what it opens — how they stand, the goals and, last, the latest scene.
  await foldAll(page);
  await card(page, "ayante").locator("h3 a").focus();
  await page.keyboard.press("Tab");
  const drawn = () => page.evaluate(() => { const e = document.activeElement, on = s => s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0; return on(getComputedStyle(e)) || on(getComputedStyle(e, "::before")); });
  eq([await page.evaluate(() => document.activeElement.getAttribute("aria-expanded")), await drawn()], ["false", true], "the button, focus shown");
  await page.keyboard.press("Enter");
  eq(await page.evaluate(() => { const e = document.activeElement; return [e.getAttribute("aria-expanded"), document.getElementById(e.getAttribute("aria-controls")).checkVisibility()]; }), ["true", true], "it opens in place and the focus stays");
  const seen = [];
  for (let i = 0; i < 5; i++) { await page.keyboard.press("Tab"); seen.push([await page.evaluate(() => document.activeElement.getAttribute("href").split("/")[2]), await drawn()]); }
  eq(seen, [["session", true], ["quest", true], ["quest", true], ["place", true], ["event", true]], "reading order, focus shown");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => /^#\/now\/quest\//.test(location.hash));
  await page.waitForSelector(".cc-detail .cc-doc-h");
  await ctx.close();
});

await check("now · deadlines, arcs and battles: overdue first, each on its member's card, only what is still open, nothing twice", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now", { data: FULL });
  await page.waitForSelector(".cc-now .is-arcs");
  eq(await blocks(page), BLOCKS, "every block with records, the most urgent first");
  eq([await text(page, ".cc-now .cc-sec-fact"), await text(page, ".cc-now .cc-now-wrote")], ["Día 40 11 Misuthar 867", "registrado como «40 Horisal 867»"], "the date shown, and what the log recorded when it differs");
  const dated = await texts(page, ".cc-now-dated>*"), undated = await texts(page, ".is-undated .cc-linkrow"), shown = await texts(page, ".cc-now-dated .cc-fact-v");
  eq(dated.map(r => r.match(/Fixture: (overdue|due today|hours|exact)/)[1]), ["overdue", "due today", "hours", "exact"], "overdue, then the nearest");
  eq(await page.$$eval(".cc-now-dated>*", es => es.map(e => e.textContent.startsWith(e.querySelector(".cc-fact").textContent))), Array(4).fill(true), `the deadline before anything else: ${dated.join(" | ")}`);
  eq([shown.map(r => /[Vv]encido/.test(r)), await page.$$eval(".cc-now-dated>*", ds => ds.map(d => [d.classList.contains("is-late"), d.querySelector(".cc-fact").className.match(/tone-(\w+)/)[1]]))], [[true, false, false, false], [[true, "danger"], [false, "urgent"], [false, "urgent"], [false, "urgent"]]], "what is late says so, and is drawn so");
  assert(/Plazo: .*Día.* · \S.*Fixture: hours.*Ereldra$/.test(dated[2]), `the calendar's words, and whose it is: ${dated[2]}`);
  eq([await text(page, ".is-undated summary"), undated], ["Sin plazoCompromisos: Sin plazo conocido1", ["Fixture: no dateResponsable: No consta quién responde"]], "what has no known deadline, apart; who answers for it is said to be unknown");
  assert(!/undefined|null/.test(dated.join()) && dated.every(r => !/No consta/.test(r)), `and only there: ${dated.join(" | ")}`);
  const settled = await text(page, ".is-deadlines>.cc-now-src");
  assert(/^Resuelto en la sesión 17: Fixture: settled/.test(settled) && !/long ago/.test(settled), `settled in the latest session only: ${settled}`);
  const shut = await cards(page);
  eq(each(k => /Fixture: [a-z ]+ · Vencido/.test(shut[k])), { Ayante: false, Ereldra: false, Mortis: true, Sorfon: false }, "an overdue one says so on the card, shut");
  await openCards(page);
  const list = await cards(page);
  eq(each(k => /Arco Fixture/.test(list[k])), { Ayante: false, Ereldra: true, Mortis: true, Sorfon: true }, "an arc only on its protagonist's card");
  eq(each(k => (list[k].match(/Compromiso (Fixture: (?:due today|hours|overdue|exact))/) || [])[1]), { Ayante: "Fixture: due today", Ereldra: "Fixture: hours", Mortis: "Fixture: overdue", Sorfon: "Fixture: exact" }, "each one's own commitment");
  eq(await hrefs(page, ".is-arcs .cc-linkrow"), ["#/now/arc/fx-now-world"], "below, the arc that is nobody's own");
  eq(await text(page, ".is-arcs .cc-act"), "Ver los 4 arcos activos", "the whole list");
  eq(await hrefs(page, ".is-battles .cc-linkrow"), ["#/now/battle/fx-now-siege", "#/now/event/s16_04"], "under way, and the event behind where the captured one stands now");
  const fights = await text(page, ".is-battles");
  assert(fights.includes(LATER) && /Mortis · Cayó en cautiverio/.test(fights), `its words: ${fights}`);
  assert(!/Ashardalon|Haftif/.test(fights), "an escape with nothing recorded since is history, not the present");
  eq([await texts(page, "#cc-now-battles .cc-fact-v"), await texts(page, "#cc-now-battles .cc-fact .cc-sr")], [["1", "1"], ["1 en curso", "1 cayó en cautiverio"]], "the heading counts them, in the battle log's words for a screen reader");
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
    const press = i => page.locator(".cc-now-counts li>*").nth(i)[phone ? "tap" : "click"]();
    const now = async () => { await go("#/now"); await page.waitForSelector(".cc-now-counts"); return counts(page); };
    const listed = kind => page.evaluate(k => new Set([...document.querySelectorAll(`.cc-main a[href*='/${k}/']`)].map(a => a.getAttribute("href"))).size, kind);
    // Left on in Quests: words that match nothing, a status and whose. In Arcs: words, a status. In the Chronicle, whose
    // filters the map shares: somebody together with a type of event that leaves nothing.
    await leave(".cc-main .cc-search input", "zzzz"); eq(await listed("quest"), 0, `${at}: nothing left in Quests`);
    const said = await now();
    eq(said.map(([x]) => +x.split(" ")[0]), [4, 14, arcs.length - 1, 16], `${at}: the numbers`);
    await press(1); await page.waitForSelector(".cc-main a[href*='/quest/']");
    eq([await page.inputValue(".cc-main .cc-search input"), await listed("quest"), hashOf(page)], ["", 14, "#/quests"], `${at}: the 14 in progress, no words left`);
    await page.evaluate(() => { const b = [...document.querySelectorAll(".cc-main button")].find(x => /^Completadas?\b/.test(x.textContent.trim())); if (b) b.click(); });
    if (!phone) { assert(await listed("quest") !== 14, `${at}: another status chosen`); await page.selectOption("[name=quests-whose]", { index: 1 }); }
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
    eq(await now(), said, `${at}: and the map's number is the map's, not the filter's`);
    await press(3); await page.waitForSelector(".cc-marker");
    const ids = await page.$$eval(".cc-marker", bs => bs.flatMap(b => b.dataset.ev.split(" "))), by = new Map(events.map(e => [e.id, e]));
    eq([new Set(ids.map(i => `${by.get(i).xp},${by.get(i).yp}`)).size, hashOf(page)], [16, "#/map"], `${at}: the 16 on the map`);
    eq(JSON.parse(await page.evaluate(() => sessionStorage.getItem("chronicle-filters"))).pcs, [], `${at}: cleared for good, not only drawn so`);
    await ctx.close();
  }
  // The links under the quests and the arcs keep the same promise; opened in another tab, nothing changes here.
  const { ctx, page } = await open(DESKTOP, "#/quests", { data: asRecorded }), find = ".cc-main .cc-search input";
  await page.fill(find, "zzzz"); await page.evaluate(() => { location.hash = "#/now"; }); await page.waitForSelector(".is-quests .cc-act");
  await page.evaluate(() => { const a = document.querySelector(".is-quests .cc-act"); a.addEventListener("click", e => e.preventDefault(), { once: true }); a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true, metaKey: true })); });
  await page.evaluate(() => { location.hash = "#/quests"; }); await page.waitForSelector(find);
  eq(await page.inputValue(find), "zzzz", "with a modifier, this tab stays as it was left");
  await page.evaluate(() => { location.hash = "#/now"; }); await page.waitForSelector(".is-quests .cc-act"); await page.click(".is-quests .cc-act"); await page.waitForSelector(".cc-main a[href*='/quest/']");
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
  for (const [name, data, gone] of [["no commitments", { commitments: [] }, ["deadlines", "undated"]], ["no arcs", { arcs: [] }, ["arcs"]], ["no battles", { battles: [] }, ["battles"]], ["none of the three", { commitments: [], arcs: [], battles: [] }, ["deadlines", "undated", "arcs", "battles"]], ["many deadlines", { commitments: many }, ["undated"]],
    ["nothing dated", { commitments: REST }, ["undated"]]]) for (const view of [DESKTOP, PHONE]) {
    const { ctx, page } = await open(view, "#/now", { data: { ...asRecorded, ...data } }), at = `${name}, ${view.viewport.width} px`;
    await page.waitForSelector(".cc-now .cc-now-pc");
    eq(await blocks(page), without(...gone), at);
    const words = await text(page, ".cc-now");
    assert(!/undefined|null|NaN|\[object|\bnow\.[a-z]/.test(words), `${at}: nothing broken in the words`);
    if (data.commitments && !data.commitments.length) assert(!/compromiso/i.test(words), `${at}: it never says that there are none`);
    if (data.commitments === many) {
      eq(await text(page, "#cc-now-deadlines-h .n"), "14", `${at}: how many`);
      eq((await page.$$eval(".cc-now-dated>*", els => els.map(e => +(/D[ií]a (\d+)/.exec(e.textContent) || [])[1])))[0], 37, `${at}: the most overdue first`);
      eq(new Set(await hrefs(page, ".cc-now-dated a[href*='/commitment/']")).size, 14, `${at}: all of them, a group's one under the other`);
    }
    if (name === "nothing dated") eq([await text(page, "#cc-now-deadlines-h"), await page.isVisible("#cc-now-deadlines-h"), await page.locator(".is-deadlines .cc-linkrow").count(), await page.locator(".is-undated").count()], ["Compromisos abiertos 2", true, 2, 0], `${at}: what is owed stands in its place, unfolded`);
    // Every counter is there only when there is something to count, and says how many.
    eq((await counts(page)).map(([x]) => x.replace(/^\d+ /, "").split(" ")[0]), [...(data.commitments && !data.commitments.length ? [] : ["compromisos"]), "misiones", ...(data.arcs ? [] : ["arcos"]), "lugares"], `${at}: the counters`);
    await openAll(page);
    eq([await outside(page), await fits(page)], [[], []], `${at}, everything open: nothing sticks out`);
    if (view === PHONE) eq(await small(page), [], `${at}: 44 px targets`);
    await ctx.close();
  }
});

await check("now · with a feature not loaded, its block is not there and the rest is", async () => {
  for (const [file, gone] of [["calendar", ["deadlines"]], ["arcs", ["arcs"]], ["battles", ["battles"]]]) {
    const { ctx, page } = await open(DESKTOP, "#/now", { data: "real", off: file });
    await page.waitForSelector(".cc-now .cc-now-pc");
    eq([await blocks(page), (await counts(page)).length], [without("undated", ...gone), file === "battles" ? 4 : 3], `without ${file}`);
    assert(/^Día 40\b/.test(await text(page, ".cc-now .cc-sec-fact")), `without ${file}: the day is still said`);
    assert(!/undefined|null|\[object|\b(calendar|arcs|battles|now)\.[a-z]/.test(await text(page, ".cc-now")), `without ${file}: nothing broken in the words`);
    await ctx.close();
  }
});

await check("now · commitments that go together: one block that says once what they share, each item its own icon and page; all of them on the card", async () => {
  const ids = ["ashardalon-heart", "ashardalon-white-stone", "ashardalon-page-666", "ashardalon-dis-castle"], sel = ".is-deadlines .cc-now-g", ICONS = { "ashardalon-heart": "heart", "ashardalon-white-stone": "gem", "ashardalon-page-666": "page", "ashardalon-dis-castle": "castle" };
  const real = json("data/commitments.json"), drawn = (page, at) => page.$$eval(`${at} svg`, es => es.map(e => Object.keys(window.ChronicleIcons.CONCEPTS).find(k => window.ChronicleIcons.shapeOf(k).every((d, i) => e.querySelectorAll("path")[i] && e.querySelectorAll("path")[i].getAttribute("d") === d)) || "?"));
  const asRecorded = Object.fromEntries(["sessions", "quests", "arcs", "battles"].map(f => [f, json(`data/${f}.json`)]));
  let { ctx, page } = await open(PHONE, "#/now", { data: { ...asRecorded, commitments: [...real.map(c => (ICONS[c.id] ? { ...c, icon: ICONS[c.id] } : c)), ...REST] } });
  await page.waitForSelector(sel);
  const more = () => card(page, "ereldra").locator(".cc-now-more");
  eq([await drawn(page, `${sel} .cc-linkrow`), await drawn(page, ".is-undated .cc-linkrow")], [Object.values(ICONS), ["commitment", "commitment"]], "each what it is about; the hourglass without an icon, or with one that is not on the list");
  eq((await hrefs(page, `${sel} .cc-linkrow`)).map(h => h.split("/").pop()), ids, "each leads to its own page");
  eq((await texts(page, `${sel} .cc-linkrow`)).filter(x => /Pendiente|Plazo|Ereldra/.test(x)), [], "what they share is not repeated");
  eq([await hrefs(page, `${sel} h3 a`), await page.locator(".cc-now input, .cc-now [role=checkbox]").count()], [["#/now/character/ashardalon"], 0], "who demands them; nothing to tick off");
  // The number leads to them, with the focus; the ones with no known deadline are the next line, once, to unfold there.
  await page.locator(".cc-now-counts button").tap();
  eq(await page.evaluate(() => [document.activeElement.id, Math.round(document.activeElement.getBoundingClientRect().top - document.querySelector(".cc-main").getBoundingClientRect().top)]), ["cc-now-deadlines", 0], "the block on top, with the focus");
  eq(await page.evaluate(() => [...document.querySelectorAll(".cc-now-b")].slice(0, 2).map(b => b.className.match(/is-(\w+)/)[1])), ["deadlines", "undated"], "right under the ones with a deadline");
  await page.locator(".is-undated summary").tap();
  await page.waitForSelector(".is-undated .cc-linkrow", { state: "visible" });
  eq(await page.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return [a.tagName, !!a.closest(".is-undated"), a.parentElement.open, r.top >= 0 && r.bottom <= innerHeight]; }), ["SUMMARY", true, true, true], "and the rest, open and in view");
  await page.evaluate(() => { document.querySelector(".cc-main").scrollTop = 0; });
  // The card: how many, whoever's name it carries; it opens wherever it is touched, but for the member's name and portrait.
  eq((await holds(page)).Ereldra, "5=5 compromisos, 3=3 misiones, 1=1 arco", "all of them on the card");
  eq(await card(page, "ereldra").locator(".cc-plate").evaluate(e => { e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [[r.width - 6, 6], [r.width / 2, r.height - 20], [6, r.height - 6], [r.width - 6, r.height - 6]].map(([x, y]) => !!document.elementFromPoint(r.left + x, r.top + y).closest(".cc-now-more")); }), Array(4).fill(true), "all of it the button");
  eq(await card(page, "ereldra").locator(".cc-plate>.cc-seal").evaluate(e => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest("a").getAttribute("href"); }), "#/now/character/ereldra", "and the portrait, the way to the character");
  await more().tap();
  eq((await card(page, "ereldra").locator(".is-due a").evaluateAll(as => as.map(a => a.getAttribute("href")))).map(h => h.split("/").pop()), [...ids, "fx-forge"], "the same ones");
  eq(await drawn(page, ".cc-now-pc[data-pc=ereldra] .is-due"), [...Object.values(ICONS), "commitment"], "with the same icons");
  // An entry and Back: what was open stays open, for the visit.
  await page.locator(`${sel} .cc-linkrow`).first().tap();
  await page.waitForSelector(".cc-doc-h");
  await page.goBack();
  await page.waitForSelector(".is-undated details[open]");
  eq(await more().getAttribute("aria-expanded"), "true", "the card too");
  await more().tap();
  eq(await more().getAttribute("aria-expanded"), "false", "closed by the same button");
  await ctx.close();
  // Two of one person's demands, one late: each says its own deadline, and the group is drawn as late.
  const some = real.filter(c => ids.includes(c.id)).slice(0, 2);
  some[0] = { ...some[0], deadline: { day: 39, precision: "exact" }, setBy: { eventId: "s16_02", personId: "ashardalon" } };
  ({ ctx, page } = await open(PHONE, "#/now", { data: { commitments: some }, lang: "en" }));
  await page.waitForSelector(sel);
  eq([await text(page, `${sel} h3`), await page.locator(`${sel} .cc-now-gh .cc-fact`).count(), await page.locator(`${sel}.is-late`).count()], ["What Ashardalon demands", 0, 1], "the group says nothing they do not share");
  eq(await page.$$eval(`${sel} .cc-linkrow`, as => as.map(a => [a.querySelector(".cc-linkrow-t").textContent, a.querySelector(".cc-fact-v").textContent, a.querySelector(".cc-fact").className.includes("tone-danger")])), [["Deliver a sample of the white stone", "Day 39 · overdue", true], ["Deliver page 666 of Baba Yaga's book", "≈ Day 41 · hour not recorded", false]], "each says its own");
  assert(/Deliver a sample of the white stone · Overdue/.test((await cards(page)).Ereldra), `the late one is named on the card: ${(await cards(page)).Ereldra}`);
  eq([await outside(page), await fits(page)], [[], []], "nothing sticks out");
  await ctx.close();
});

await check("now · a shortened text opens in place, all of it: the closing line, and every line of the log about a member", async () => {
  for (const [view, press] of [[PHONE, l => l.tap()], [DESKTOP, l => l.press("Enter")]]) {
    const { ctx, page } = await open(view, "#/now", { data: "real" }), at = `${view.viewport.width} px`, effects = es.sessions[LAST].effects.filter(x => /^(Ereldra se|Ereldra lleva|Haftif)/.test(x));
    await page.waitForSelector(".cc-now-pc");
    const end = page.locator(".is-last .cc-now-more");
    eq([await page.isVisible("#cc-now-closing"), await end.getAttribute("aria-expanded"), await end.getAttribute("aria-controls")], [false, "false", "cc-now-closing"], `${at}: where the last session ended, a tap away`);
    await press(end);
    eq([await page.isVisible("#cc-now-closing"), await end.getAttribute("aria-expanded"), await text(page, "#cc-now-closing")], [true, "true", nb(closing["es-AR"])], `${at}: whole, as written`);
    const her = card(page, "ereldra"), first = nb(await her.locator(".cc-now-pc-s").textContent());
    assert(first.endsWith("…") && nb(effects[0]).startsWith(first.slice(0, -1)) && /\(\?\)…$/.test(first), `${at}: the first words of the log's sentence, its doubt kept, and that there is more: ${first}`);
    eq([effects.length, await her.locator(".is-state li").count()], [3, 0], `${at}: three lines of the log`);
    const his = await card(page, "mortis").locator(".cc-now-pc-s").textContent(); eq(nb(his), nb(es.sessions[LAST].effects.find(x => /^Mortis/.test(x))), `${at}: a sentence that is short enough, whole`);
    await press(her.locator(".cc-now-more"));
    eq((await her.locator(".is-state li").allTextContents()).map(nb), effects.map(nb), `${at}: every line of the log about her, as written`);
    eq(await her.locator(".is-state dd>a").getAttribute("href"), `#/now/session/${LAST}`, `${at}: and its source`);
    eq(await her.locator(".cc-now-pc-s").count(), 0, `${at}: open, not said twice`);
    eq([await outside(page), await fits(page)], [[], []], `${at}: nothing sticks out`);
    // The last long rest, as the log gives it.
    eq([await text(page, ".is-last .cc-fact:last-child .cc-fact-v"), await text(page, ".is-last .cc-fact:last-child .cc-sr")], ["39 Horisal 867", `Último descanso largo: ${nb(es.sessions[LAST].ig.rest)}`], `${at}: the last long rest, whole for a screen reader`);
    await ctx.close();
  }
});

await check("now · the log's own word on where everyone is: confirmed, and still not 'together' for two groups in one place", async () => {
  const all = ["ayante", "ereldra", "mortis", "sorfon"];
  let { ctx, page } = await open(DESKTOP, "#/now", { data: withPartyAt([{ characterIds: all, locationId: "temple-of-sarenrae" }]) });
  await page.waitForSelector(".cc-now .cc-now-pc");
  eq(await party(page), "Reunidos · Como los deja el registro de la sesión 17.", "together, by the log");
  eq(await placed(page), PARTY.map(k => `${k}: Templo de Sarenrae`), "the place confirmed, not 'last'; that they are together, once, in the heading");
  await ctx.close();
  ({ ctx, page } = await open(DESKTOP, "#/now", { lang: "en", data: withPartyAt([{ characterIds: ["ereldra"], locationId: "temple-of-sarenrae" }, { characterIds: ["mortis", "ayante", "sorfon"], locationId: "temple-of-sarenrae" }]) }));
  await page.waitForSelector(".cc-now .cc-now-pc");
  assert(/^Same place, separate groups · /.test(await party(page)), `one place, two groups: ${await party(page)}`);
  eq(await placed(page), ["Ayante: Temple of Sarenrae, with Mortis and Sorfon", "Mortis: Temple of Sarenrae, with Ayante and Sorfon", "Sorfon: Temple of Sarenrae, with Ayante and Mortis", "Ereldra: Temple of Sarenrae, separately"], "who is with whom");
  await ctx.close();
  // On the narrowest phone, in both languages: everybody somewhere else; groups of two and of one in one place; somebody
  // the log leaves nowhere, who is not placed by us.
  const at = (locationId, ...characterIds) => ({ characterIds, locationId }), NARROW = { ...PHONE, viewport: { width: 320, height: 640 } };
  for (const [lang, log, state, lines] of [
    ["es-AR", [at("emon", "ayante"), at("temple-of-sarenrae", "ereldra"), at("tyrs-forge", "mortis"), at("vasselheim-mountain", "sorfon")], /^En 4 lugaresSeparados, en 4 lugares/, ["Ayante: Emon", "Ereldra: Templo de Sarenrae", "Mortis: La forja de Tyr", "Sorfon: La montaña sobre Vasselheim"]],
    ["en", [at("temple-of-sarenrae", "ereldra", "sorfon"), at("temple-of-sarenrae", "mortis"), at("tyrs-forge", "ayante")], /^Partly separated/, ["Ayante: Tyr's forge", "Ereldra: Temple of Sarenrae, with Sorfon", "Mortis: Temple of Sarenrae, separately", "Sorfon: Temple of Sarenrae, with Ereldra"]],
    ["es-AR", [at("temple-of-sarenrae", "ereldra"), at("temple-of-sarenrae", "mortis"), at("tyrs-forge", "ayante")], /^En 2 lugaresSeparados, en 2 lugares/, ["Ayante: La forja de Tyr", "Ereldra: Templo de Sarenrae, por separado", "Mortis: Templo de Sarenrae, por separado", "Sorfon: Sin lugar registrado en la sesión 18. Último lugar (Sesión 17): La forja de Tyr"]],
    ["es-AR", [at("temple-of-sarenrae", "ereldra"), at("temple-of-sarenrae", "mortis")], /^No consta dónde están todos/, ["Ayante: Sin lugar registrado en la sesión 18. Último lugar (Sesión 17): La montaña sobre Vasselheim", "Ereldra: Templo de Sarenrae, por separado", "Mortis: Templo de Sarenrae, por separado", "Sorfon: Sin lugar registrado en la sesión 18. Último lugar (Sesión 17): La forja de Tyr"]]]) {
    const next = LAST + 1;       // a session without events yet: whoever its log does not place is nowhere
    ({ ctx, page } = await open(NARROW, "#/now", { lang, data: { sessions: { ...sessions, [next]: { title: "Fixture session", playedOn: "2027-01-02", endedHere: "Fixture: dawn.", effects: [], partyAt: log } } } }));
    await page.waitForSelector(".cc-now .cc-now-pc");
    const said = await party(page);
    assert(state.test(said), `${lang}: ${said}`);
    eq((await placed(page)).sort(), lines, `${lang}: who is where, each place by its name, and whoever has no place`);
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
    const said = await party(page), who = await placed(page);
    if (!events.length) { eq(said, "No consta dónde está el grupo · ", "nobody placed in the new session"); eq(who, ["Ayante: Sin lugar registrado en la sesión 18. Último lugar (Sesión 17): La montaña sobre Vasselheim", "Ereldra: Sin lugar registrado en la sesión 18. Último lugar (Sesión 17): Templo de Sarenrae", "Mortis: Sin lugar registrado en la sesión 18. Último lugar (Sesión 17): Templo de Sarenrae", "Sorfon: Sin lugar registrado en la sesión 18. Último lugar (Sesión 17): La forja de Tyr"], "nor said to be anywhere now"); }
    else { assert(/^No consta dónde están todos/.test(said), `one member at Emon is not the party at Emon: ${said}`); eq(who, ["Ayante: Último lugar: Emon", "Ereldra: Sin lugar registrado en la sesión 18. Último lugar (Sesión 17): Templo de Sarenrae", "Mortis: Sin lugar registrado en la sesión 18. Último lugar (Sesión 17): Templo de Sarenrae", "Sorfon: Sin lugar registrado en la sesión 18. Último lugar (Sesión 17): La forja de Tyr"], "who is placed, and who is not"); }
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
  await page.waitForSelector(".cc-now .cc-sec-h");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.querySelector(".cc-now .cc-sec-h").textContent.trim() === "Now");
  eq(hashOf(page), "#/now", "route kept");
  await page.click(".is-last .cc-now-more");
  eq([await text(page, ".is-last .cc-now-more"), await text(page, "#cc-now-closing")], ["How it ended", nb(closing.en)], "the English log");
  assert(/^In 3 placesSplit up, in 3 places/.test(await party(page)), "the party in English");
  eq((await placed(page))[0], "Ereldra: Last place: Temple of Sarenrae, with Mortis", "and who is where");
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
  // The lists are folded, and open with a tap. Whatever can be pressed is a full target, and none covers its neighbour.
  eq([await isOpenAt(page, ".is-quests .cc-disc"), await text(page, ".is-quests summary")], [false, "Misiones del grupo7"], "a folded list says what it holds and how many");
  await short(page, 1.8, "what the chronicle alone says");
  await page.locator(".is-quests summary").tap();
  await page.waitForSelector(".is-quests .cc-linkrow", { state: "visible" });
  eq(await small(page), [], "44 px targets");
  const first = await page.$eval(".cc-now-pc", e => e.getBoundingClientRect().top + document.querySelector(".cc-main").scrollTop);
  assert(first < 300, `with nothing owed, the first card right under the head: ${first}`);
  await page.screenshot({ path: path.join(OUT, "now-phone.png"), fullPage: true });
  await card(page, "ereldra").locator(".cc-now-more").tap();
  await card(page, "ereldra").locator(".is-rest a[href*='/event/']").tap();
  await page.waitForSelector(".cc-doc-h");
  eq(await fits(page), [], "the entry fits");
  await page.locator(".cc-docbar .cc-back").first().tap();
  await page.waitForFunction(() => location.hash === "#/now");
  await ctx.close();
  ({ ctx, page } = await open(PHONE, "#/now", { data: FULL }));
  await page.waitForSelector(".cc-now .is-arcs");
  eq([await fits(page), await outside(page)], [[], []], "with every block too");
  await short(page, 2.3, "everything recorded");
  await page.screenshot({ path: path.join(OUT, "now-phone-full.png"), fullPage: true });
  eq(await small(page), [], "44 px targets, with what was settled too");
  await ctx.close();
  // As recorded, as it opens and with everything open, on two phones.
  for (const [width, lang] of [[375, "es-AR"], [320, "en"]]) {
    ({ ctx, page } = await open({ ...PHONE, viewport: { width, height: 812 } }, "#/now", { data: "real", lang }));
    await page.waitForSelector(".cc-now .is-battles");
    eq(await small(page), [], `${width} px: 44 px targets`);
    await openAll(page);
    assert(await page.locator(".cc-now .cc-linkrow").count() > 12, "everything open");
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
