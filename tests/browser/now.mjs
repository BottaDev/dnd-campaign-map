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
// The blocks, in reading order. On a wide screen each column is read down: the stories go on under the last session.
const BLOCKS = ["deadlines", "party", "remember", "last", "quests", "arcs", "battles"], WIDE = ["deadlines", "party", "remember", "last", "arcs", "quests", "battles"];
const without = (view, ...x) => (view === DESKTOP && !x.includes("arcs") && !x.includes("battles") ? WIDE : BLOCKS).filter(b => !x.includes(b));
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
const card = (page, id) => page.locator(`.cc-now-pc:has(h4 a[href$='/character/${id}'])`);
const openCards = async page => { for (const b of await page.locator(".cc-now-pc .cc-now-more[aria-expanded=false]").elementHandles()) await b.click(); };
const cards = async page => Object.fromEntries((await page.$$eval(".cc-now-pc", els => els.map(e => [e.querySelector("h4").textContent, e.innerText]))).map(([k, v]) => [nb(k), nb(v)]));
const PARTY = ["Ayante", "Ereldra", "Mortis", "Sorfon"], each = f => Object.fromEntries(PARTY.map(k => [k, f(k)]));
// Who is where: each place, as it is drawn (its parts stand apart by the layout), and the names under it; and the party's
// state, with where it comes from.
const placed = async page => (await page.$$eval(".cc-now-at", ls => ls.map(l => [l.querySelector("h3").innerText, [...l.querySelectorAll("h4")].map(x => x.textContent)]))).map(([place, who]) => `${nb(place)}: ${who.map(nb).join(", ")}`);
const party = async page => `${await text(page, "#cc-now-party .n")} · ${await page.locator(".is-party .cc-now-bh>.cc-now-src").count() ? await text(page, ".is-party .cc-now-bh>.cc-now-src") : ""}`;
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
  eq(await text(page, ".cc-now .cc-sec-note.is-end"), `Al día hasta la sesión ${LAST}`, "up to date through the latest session");
  eq(await blocks(page), ["party", "remember", "last", "quests"], "only the blocks with something recorded, in order");
  assert(/^Día 40\b/.test(await text(page, ".cc-now .cc-sec-fact")), "the day number first");
  eq(await hrefs(page, ".cc-now .cc-sec-fact a"), ["#/chronicle/calendar/d0040"], "leading to that day of the calendar");
  assert((await text(page, "#cc-now-last")).startsWith(`Última sesión${LAST} · `), "the last session, by its title");
  const group = await party(page);
  assert(/^Separados, en 3 lugares/.test(group), `how they stand: ${group}`);
  eq(await placed(page), ["Último lugar: Templo de Sarenrae: Ereldra, Mortis", "Último lugar: La montaña sobre Vasselheim: Ayante", "Último lugar: La forja de Tyr: Sorfon"], "who is where, Ereldra and Mortis in one scene; 'last', never 'is at'");
  assert(/últimas escenas, sesión 17/.test(group), "as last seen, not as a fact");
  eq(await inSight(page, [".cc-now .cc-sec-fact", ".cc-now-pc>.cc-plate"]), [true, true], "the date and the four cards without scrolling");
  eq(await text(page, ".cc-now-end"), `Cómo terminó${nb(closing["es-AR"])}`, "the log's closing line, as written");
  eq(await page.locator(".cc-now-end button").count(), 0, "whole: nothing to open on a computer");
  const shut = await cards(page);
  eq(Object.keys(shut).sort(), PARTY, "four party members");
  eq(each(k => (shut[k].match(/(\d+ misi\S+)$/) || [])[1]), { Ayante: "2 misiones", Ereldra: "3 misiones", Mortis: "3 misiones", Sorfon: "2 misiones" }, "shut, a card says how much more it holds");
  await openCards(page);
  const list = await cards(page);
  PARTY.forEach(k => { assert(/Última escena/.test(list[k]), `their latest scene: ${list[k]}`); assert(/Objetivo personal/.test(list[k]), `a goal of their own: ${list[k]}`); assert(list[k].lastIndexOf("Última escena") > list[k].lastIndexOf("Objetivo"), `what already happened comes last: ${list[k]}`); });
  eq(await card(page, "ereldra").locator(".is-state li").count(), 3, "three lines of the log are Ereldra's");
  eq(each(k => [...new Set(list[k].match(/Compartido con \S+/g) || [])].join()), { Ayante: "Compartido con Sorfon", Ereldra: "Compartido con Mortis", Mortis: "Compartido con Ereldra", Sorfon: "Compartido con Ayante" }, "shared goals named as such, each with whom");
  eq(await page.$$eval(".cc-now-pc a[href*='/quest/']", as => as.length), 10, "4 own goals and 3 shared ones, each on its two cards — not a dozen each");
  eq([await text(page, "#cc-now-quests .n"), await page.$$eval(".is-quests .cc-linkrow", as => as.length)], ["7", 7], "the party's quests: as many as the heading says");
  eq([await page.getAttribute(".is-quests .cc-act", "href"), await text(page, ".is-quests .cc-act")], ["#/quests", "Ver las 14 misiones en curso"], "every active quest one click away");
  eq(await hrefs(page, ".cc-now-links a"), [`#/now/session/${LAST}`, `#/now/recap/${LAST}`], "and where to read on, one click away");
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
    eq(await blocks(page), without(view), `${at}: the most urgent first`);
    const group = await party(page);
    assert(/^(Separados, en 3 lugares|Split up, in 3 places)/.test(group) && !/últimas escenas|latest scenes/.test(group), `${at}: as the log leaves them, not as last seen: ${group}`);
    eq((await placed(page))[0], en ? "Temple of Sarenrae separately: Ereldra, Mortis" : "Templo de Sarenrae por separado: Ereldra, Mortis", `${at}: two in one place, and that the log leaves them as two groups`);
    eq((await placed(page)).map(x => x.replace(/^.*: /, "")).slice(1), ["Ayante", "Sorfon"], `${at}: the others, each at their place`);
    // The deadline first: with its icon, at 15 px or more (AC-22), in the calendar's own words.
    const group1 = ".cc-now-dated>.is-group", said = await page.evaluate(() => { const m = window.ChronicleModel, e = document.querySelector(".cc-now-dated .cc-due"), s = getComputedStyle(e); return { size: parseFloat(s.fontSize), icon: !!e.querySelector("svg"), first: e.closest("summary").textContent.startsWith(e.textContent), text: e.textContent, peer: !!m.peer("calendar") }; });
    assert(said.size >= 15 && said.icon && said.first, `${at}: the deadline, with its icon, before anything else: ${JSON.stringify(said)}`);
    eq(nb(said.text), en ? "Deadline: ≈ Day 41 · Due around the next day; the hour is not recorded" : "Plazo: ≈ Día 41 · Vence alrededor del día siguiente; la hora no está registrada", `${at}: with every qualification the calendar gives it`);
    const due = await text(page, `${group1}>summary`), titles = await texts(page, desk ? `${group1} .cc-linkrow-t` : `${group1} .cc-now-g-l>span`);
    assert(/(Lo que exige Ashardalon 4 compromisos|What Ashardalon demands 4 commitments) · Ereldra/.test(due) && (due.match(/(Día|Day) 41/g) || []).length === 1, `${at}: Ashardalon's demands together, who owes them and when said once: ${due}`);
    assert(titles.length === 4 && new Set(titles).size === 4, `${at}: and the four can be read as it opens: ${titles.join(" | ")}`);
    const shut = await cards(page), words = await text(page, ".cc-now");
    eq(each(k => /\b1 (arco|arc)$/.test(shut[k])), { Ayante: false, Ereldra: true, Mortis: true, Sorfon: true }, `${at}: an arc on its protagonist's card`);
    assert(!/undefined|null|\[object/.test(words), `${at}: nothing broken in the words`);
    // The date, the last session recorded and what is owed without scrolling; on a computer, where everybody is too (AC-21).
    eq(await inSight(page, [".cc-now .cc-sec-fact", ".cc-now .cc-sec-note.is-end", group1, ...(desk ? [".cc-now-at>h3"] : [])]), Array(desk ? 4 : 3).fill(true), `${at}: on the first screen`);
    eq(await page.$$eval(".cc-now .cc-disc.is-block", ds => ds.map(d => d.open)), Array(3).fill(desk), `${at}: the long lists, folded on a phone`);
    eq((await texts(page, ".cc-now .is-block .cc-h2")).map(x => x.replace(/^\D+/, "")), (x => (desk ? [x[1], x[0], x[2]] : x))(["7", "1", en ? "2 were captured, 1 escaped" : "2 cayeron en cautiverio, 1 escapó"]), `${at}: each heading says how many it holds, or what came of them`);
    await short(page, screens, at);
    eq([await outside(page), await fits(page)], [[], []], `${at}: nothing sticks out`);
    await page.screenshot({ path: path.join(OUT, `now-recorded-${view.viewport.width}-${lang}.png`), fullPage: true });
    await ctx.close();
  }
});

await check("now · nothing said twice, nothing lost: folded, each place and commitment once; open, a link to all it is made of", async () => {
  const real = f => json(`data/${f}.json`), open1 = real("commitments").filter(c => /pending|overdue/.test(c.status)).map(c => c.id), log = real("sessions")[LAST], pcs = real("characters").map(c => c.id);
  const want = ["#/chronicle/calendar/d0040", `#/now/session/${LAST}`, `#/now/recap/${LAST}`, "#/quests", "#/arcs", "#/now/character/ashardalon", "#/now/event/s15_10", ...open1.map(id => `#/now/commitment/${id}`), ...pcs.map(id => `#/now/character/${id}`),
    ...log.partyAt.map(x => `#/now/place/${x.locationId}`), ...real("quests").filter(q => q.status === "active").map(q => `#/now/quest/${q.id}`), ...real("arcs").filter(a => a.status === "active").map(a => `#/now/arc/${a.id}`)];
  for (const [view, lang] of [[DESKTOP, "es-AR"], [PHONE, "en"]]) {
    const { ctx, page } = await open(view, "#/now", { data: "real", lang }), at = `${view.viewport.width} px, ${lang}`, name = (id, kind, raw) => (lang === "en" ? raw : (es[kind][id] || {}).title || (es[kind][id] || {}).name || raw);
    await page.waitForSelector(".cc-now .cc-now-pc");
    await foldAll(page);
    // Outside the log's own sentences, which name what they please.
    const words = nb(await page.$$eval(".cc-now h2,.cc-now h3,.cc-now h4,.cc-now-g,.cc-now-more", els => els.filter(e => e.checkVisibility()).map(e => e.innerText).join(" | "))), times = s => words.split(s).length - 1;
    eq(real("commitments").filter(c => open1.includes(c.id)).map(c => times(name(c.id, "commitments", c.title))), open1.map(() => 1), `${at}: every commitment, once`);
    eq([...new Set(log.partyAt.map(x => x.locationId))].map(id => times(name(id, "places", real("locations").find(l => l.id === id).name))), [1, 1, 1], `${at}: every place, once`);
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
      const gaps = [...document.querySelectorAll(".cc-now-due.is-two,.cc-now-cols.is-two")].map(e => [...e.children]).filter(([a, z]) => a.getBoundingClientRect().left !== z.getBoundingClientRect().left).map(([a, z]) => Math.round(Math.abs(foot(a) - foot(z))));
      return { rows, uneven, gaps, side: getComputedStyle(document.querySelector(".cc-now-cols.is-two")).gridTemplateColumns.split(" ").length, party: Math.round(document.querySelector(".is-party").getBoundingClientRect().height), head: Math.round(document.querySelector(".cc-now .cc-sechead").getBoundingClientRect().height) };
    });
    eq([look.rows, look.uneven], [width >= 1366 ? 1 : phone ? 4 : 2, false], `${at}: the cards' rows, even`);
    eq(look.side, width < 1024 ? 1 : 2, `${at}: the blocks side by side`);
    if (width >= 1366) assert(look.gaps.length && look.gaps.every(g => g <= 80), `${at}: columns that end together (AC-23): ${look.gaps}`);
    if (width >= 1366) assert(look.party <= 260, `${at}: the party in at most 260 px (AC-24): ${look.party}`);
    if (width === 390) assert(look.party <= 640, `${at}: the party in at most 640 px (AC-24): ${look.party}`);
    if (width >= 390) assert(look.head <= (phone ? 48 : 72), `${at}: the head (AC-01): ${look.head}`);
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
  await card(page, "ayante").locator("h4 a").focus();
  await page.keyboard.press("Tab");
  const drawn = () => page.evaluate(() => { const e = document.activeElement, on = s => s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0; return on(getComputedStyle(e)) || on(getComputedStyle(e, "::before")); });
  eq([await page.evaluate(() => document.activeElement.getAttribute("aria-expanded")), await drawn()], ["false", true], "the button, focus shown");
  await page.keyboard.press("Enter");
  eq(await page.evaluate(() => { const e = document.activeElement; return [e.getAttribute("aria-expanded"), document.getElementById(e.getAttribute("aria-controls")).checkVisibility()]; }), ["true", true], "it opens in place and the focus stays");
  const seen = [];
  for (let i = 0; i < 4; i++) { await page.keyboard.press("Tab"); seen.push([await page.evaluate(() => document.activeElement.getAttribute("href").split("/")[2]), await drawn()]); }
  eq(seen, [["session", true], ["quest", true], ["quest", true], ["event", true]], "reading order, focus shown");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => /^#\/now\/quest\//.test(location.hash));
  await page.waitForSelector(".cc-detail .cc-doc-h");
  await ctx.close();
});

await check("now · deadlines, arcs and battles: overdue first, each on its member's card, only what is still open, nothing twice", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now", { data: FULL });
  await page.waitForSelector(".cc-now .is-arcs");
  eq(await blocks(page), without(DESKTOP), "every block with records, the most urgent first");
  eq([await text(page, ".cc-now .cc-sec-fact"), await text(page, ".cc-now .cc-sec-note")], ["Día 40 · 11 Misuthar 867", "registrado como «40 Horisal 867»"], "the date shown, and what the log recorded when it differs");
  const dated = await texts(page, ".cc-now-dated>*"), undated = await texts(page, ".cc-now-due .is-plain .cc-linkrow");
  eq(dated.map(r => r.match(/Fixture: (overdue|due today|hours|exact)/)[1]), ["overdue", "due today", "hours", "exact"], "overdue, then the nearest");
  assert(dated.every(r => /^Plazo: /.test(r)), `the deadline before anything else: ${dated.join(" | ")}`);
  eq([dated.map(r => (r.match(/Vencido/g) || []).length), await page.$$eval(".cc-now-dated .cc-due", ds => ds.map(d => d.classList.contains("is-late")))], [[1, 0, 0, 0], [true, false, false, false]], "what is late says so once, and is drawn so");
  assert(/^Plazo: .*Día.* · \S.*Fixture: hours Ereldra$/.test(dated[2]), `the calendar's words, and whose it is: ${dated[2]}`);
  eq([await text(page, ".cc-now-due .is-plain>summary"), undated], ["Sin plazo conocido 1", ["Fixture: no dateNo consta quién responde"]], "what has no known deadline, apart and last; who answers for it is said to be unknown");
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
  assert(/Punto de inflexión: /.test(await text(page, ".is-arcs")), "its latest turning point");
  eq(await text(page, ".is-arcs .cc-act"), "Ver los 4 arcos activos", "the whole list");
  eq(await hrefs(page, ".is-battles .cc-linkrow"), ["#/now/battle/fx-now-siege", "#/now/event/s16_04"], "under way, and the event behind where the captured one stands now");
  const fights = await text(page, ".is-battles");
  assert(fights.includes(LATER) && /Mortis · Cayó en cautiverio/.test(fights), `its words: ${fights}`);
  assert(!/Ashardalon|Haftif/.test(fights), "an escape with nothing recorded since is history, not the present");
  eq(await text(page, "#cc-now-battles .n"), "1 en curso, 1 cayó en cautiverio", "the heading says it, in the battle log's words");
  await page.evaluate(() => document.querySelectorAll(".cc-now-more[aria-expanded=true]").forEach(b => b.click()));
  await short(page, 2, "everything recorded, as it opens");
  eq([await outside(page), await fits(page)], [[], []], "nothing sticks out");
  await page.screenshot({ path: path.join(OUT, "now-full.png"), fullPage: true });
  await ctx.close();
});

await check("now · few records or many: a block with nothing is left out, with nothing said about it; many deadlines stay in order and in place", async () => {
  const many = Array.from({ length: 14 }, (_, i) => due(`fx-many-${i}`, `Fixture ${String.fromCharCode(97 + i)}: a promise made to somebody, with a fairly long title`, { day: 37 + i, precision: i % 3 ? "exact" : "approximate" }, [["ayante", "ereldra", "mortis", "sorfon"][i % 4]], i % 2 ? { setBy: { eventId: "s15_10", personId: "ashardalon" } } : {}));
  const real = f => json(`data/${f}.json`), asRecorded = { sessions: real("sessions"), quests: real("quests"), arcs: real("arcs"), commitments: real("commitments"), battles: real("battles") };
  for (const [name, data, gone] of [["no commitments", { commitments: [] }, ["deadlines"]], ["no arcs", { arcs: [] }, ["arcs"]], ["no battles", { battles: [] }, ["battles"]], ["none of the three", { commitments: [], arcs: [], battles: [] }, ["deadlines", "arcs", "battles"]], ["many deadlines", { commitments: many }, []]]) for (const view of [DESKTOP, PHONE]) {
    const { ctx, page } = await open(view, "#/now", { data: { ...asRecorded, ...data } }), at = `${name}, ${view.viewport.width} px`;
    await page.waitForSelector(".cc-now .cc-now-pc");
    eq(await blocks(page), without(view, ...gone), at);
    const words = await text(page, ".cc-now");
    assert(!/undefined|null|NaN|\[object|\bnow\.[a-z]/.test(words), `${at}: nothing broken in the words`);
    if (data.commitments && !data.commitments.length) assert(!/compromiso/i.test(words), `${at}: it never says that there are none`);
    if (data.commitments === many) {
      eq(await text(page, "#cc-now-deadlines .n"), "14", `${at}: how many`);
      eq((await page.$$eval(".cc-now-dated>*", els => els.map(e => +(/D[ií]a (\d+)/.exec(e.textContent) || [])[1])))[0], 37, `${at}: the most overdue first`);
      eq(new Set(await hrefs(page, ".cc-now-dated a[href*='/commitment/']")).size, 14, `${at}: all of them, a group's inside its fold`);
    }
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
    eq(await blocks(page), without(DESKTOP, ...gone), `without ${file}`);
    assert(/^Día 40\b/.test(await text(page, ".cc-now .cc-sec-fact")), `without ${file}: the day is still said`);
    assert(!/undefined|null|\[object|\b(calendar|arcs|battles|now)\.[a-z]/.test(await text(page, ".cc-now")), `without ${file}: nothing broken in the words`);
    await ctx.close();
  }
});

await check("now · commitments that go together: read folded, each with its page, deadline and source when open; all of them on the card", async () => {
  const ids = ["ashardalon-heart", "ashardalon-white-stone", "ashardalon-page-666", "ashardalon-dis-castle"], sel = ".is-deadlines .is-group";
  let { ctx, page } = await open(PHONE, "#/now", { data: "real" });
  await page.waitForSelector(sel);
  const more = () => card(page, "ereldra").locator(".cc-now-more");
  eq(await isOpenAt(page, sel), false, "folded");
  await page.focus(`${sel}>summary`);
  await page.keyboard.press("Enter");
  await page.waitForSelector(`${sel}[open] .cc-linkrow`);
  eq((await hrefs(page, `${sel} .cc-linkrow`)).map(h => h.split("/").pop()), ids, "each leads to its own page");
  eq((await texts(page, `${sel} .cc-linkrow`)).filter(x => /Pendiente|Plazo|Ereldra/.test(x)), [], "what they share is not repeated");
  eq(await hrefs(page, `${sel} .is-links a`), ["#/now/character/ashardalon", "#/now/event/s15_10"], "who demands them, and the event that set them");
  eq(await page.locator(`${sel} .cc-now-g-l`).count(), 0, "open, the titles are not there twice");
  eq(await page.evaluate(() => document.activeElement.tagName), "SUMMARY", "the focus stays");
  // The card: how many, whoever's name it carries; it opens wherever it is touched, but for the member's name and portrait.
  assert(/4 compromisos · 3 misiones · 1 arco$/.test((await cards(page)).Ereldra.replace(/ Ereldra se liberó.*/, "")) || /4 compromisos/.test((await cards(page)).Ereldra), `all of them on her card: ${(await cards(page)).Ereldra}`);
  eq(await card(page, "ereldra").locator(".cc-plate").evaluate(e => { e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [[r.width - 6, 6], [r.width / 2, r.height / 2], [6, r.height - 6], [r.width - 6, r.height - 6]].map(([x, y]) => !!document.elementFromPoint(r.left + x, r.top + y).closest(".cc-now-more")); }), Array(4).fill(true), "all of it the button");
  eq(await card(page, "ereldra").locator("h4 .cc-seal").evaluate(e => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest("a").getAttribute("href"); }), "#/now/character/ereldra", "and the portrait, the way to the character");
  await more().tap();
  eq((await card(page, "ereldra").locator(".is-due a").evaluateAll(as => as.map(a => a.getAttribute("href")))).map(h => h.split("/").pop()), ids, "the same four");
  // An entry and Back: what was open stays open, for the visit.
  await page.locator(`${sel} .cc-linkrow`).first().tap();
  await page.waitForSelector(".cc-doc-h");
  await page.goBack();
  await page.waitForSelector(`${sel}[open]`);
  eq(await more().getAttribute("aria-expanded"), "true", "the card too");
  await more().tap();
  eq(await more().getAttribute("aria-expanded"), "false", "closed by the same button");
  await ctx.close();
  // Two of one person's demands, one late and with its own source; the folded group hides none of it.
  const some = json("data/commitments.json").filter(c => ids.includes(c.id)).slice(0, 2);
  some[0] = { ...some[0], deadline: { day: 39, precision: "exact" }, setBy: { eventId: "s16_02", personId: "ashardalon" } };
  ({ ctx, page } = await open(PHONE, "#/now", { data: { commitments: some }, lang: "en" }));
  await page.waitForSelector(sel);
  const shut = await text(page, `${sel}>summary`);
  assert(/^What Ashardalon demands 2 commitments · Ereldra\s*Overdue\s*Deliver a sample of the white stone \(Deadline: Day 39 · Overdue\)\s*Deliver page 666 of Baba Yaga's book \(Deadline: ≈ Day 41\)$/.test(shut), `each says its own: ${shut}`);
  assert(/Deliver a sample of the white stone · Overdue/.test((await cards(page)).Ereldra), `the late one is named on the card: ${(await cards(page)).Ereldra}`);
  await page.locator(`${sel}>summary`).tap();
  const open2 = await texts(page, `${sel} .cc-linkrow`);
  assert(/^Deliver a sample of the white stone\s*Deadline: Day 39 · .*Session 16$/.test(open2[0]) && /Deadline: ≈ Day 41 · .* · What Ashardalon Wants · Session 15$/.test(open2[1]), `its deadline and source: ${open2.join(" | ")}`);
  eq([await outside(page), await fits(page)], [[], []], "nothing sticks out");
  await ctx.close();
});

await check("now · a cut text opens in place, all of it: the closing line on a phone, and every line of the log about a member", async () => {
  for (const [view, press] of [[PHONE, l => l.tap()], [DESKTOP, l => l.press("Enter")]]) {
    const { ctx, page } = await open(view, "#/now", { data: "real" }), at = `${view.viewport.width} px`, effects = es.sessions[LAST].effects.filter(x => /^(Ereldra se|Ereldra lleva|Haftif)/.test(x));
    await page.waitForSelector(".cc-now-pc");
    const cut = sel => page.$eval(sel, e => e.scrollHeight > e.clientHeight + 2);
    eq(await cut("#cc-now-closing"), view === PHONE, `${at}: the closing line, cut on a phone only`);
    if (view === PHONE) {
      await press(page.locator(".cc-now-end button"));
      eq([await cut("#cc-now-closing"), await page.getAttribute(".cc-now-end button", "aria-expanded")], [false, "true"], `${at}: opened, whole`);
    }
    eq(await text(page, "#cc-now-closing"), nb(closing["es-AR"]), `${at}: as written`);
    const her = card(page, "ereldra");
    eq([effects.length, await her.locator(".is-state li").count(), await page.evaluate(() => { const p = document.querySelector(".cc-now-pc-s"); return p.scrollHeight > p.clientHeight + 2; })], [3, 0, true], `${at}: three lines of the log, cut on the card`);
    await press(her.locator(".cc-now-more"));
    eq((await her.locator(".is-state li").allTextContents()).map(nb), effects.map(nb), `${at}: every line of the log about her, as written`);
    eq(await her.locator(".is-state dd>a").getAttribute("href"), `#/now/session/${LAST}`, `${at}: and its source`);
    eq(await her.locator(".cc-now-pc-s").count(), 0, `${at}: open, not said twice`);
    eq([await outside(page), await fits(page)], [[], []], `${at}: nothing sticks out`);
    await ctx.close();
  }
});

await check("now · the log's own word on where everyone is: confirmed, and still not 'together' for two groups in one place", async () => {
  const all = ["ayante", "ereldra", "mortis", "sorfon"];
  let { ctx, page } = await open(DESKTOP, "#/now", { data: withPartyAt([{ characterIds: all, locationId: "temple-of-sarenrae" }]) });
  await page.waitForSelector(".cc-now .cc-now-pc");
  eq(await party(page), "Reunidos · Como los deja el registro de la sesión 17.", "together, by the log");
  eq(await placed(page), ["Templo de Sarenrae: Ayante, Ereldra, Mortis, Sorfon"], "the place once, confirmed, not 'last'");
  await ctx.close();
  ({ ctx, page } = await open(DESKTOP, "#/now", { lang: "en", data: withPartyAt([{ characterIds: ["ereldra"], locationId: "temple-of-sarenrae" }, { characterIds: ["mortis", "ayante", "sorfon"], locationId: "temple-of-sarenrae" }]) }));
  await page.waitForSelector(".cc-now .cc-now-pc");
  assert(/^Same place, separate groups · /.test(await party(page)), `one place, two groups: ${await party(page)}`);
  assert(/^Temple of Sarenrae Ayante, Mortis,? and Sorfon · Ereldra: Ayante, Mortis, Sorfon, Ereldra$/.test((await placed(page))[0]), `who is with whom: ${await placed(page)}`);
  await ctx.close();
  // On the narrowest phone, in both languages: everybody somewhere else; groups of two and of one in one place; somebody
  // the log leaves nowhere, who is not placed by us.
  const at = (locationId, ...characterIds) => ({ characterIds, locationId }), NARROW = { ...PHONE, viewport: { width: 320, height: 640 } };
  for (const [lang, log, state, lines] of [
    ["es-AR", [at("emon", "ayante"), at("temple-of-sarenrae", "ereldra"), at("tyrs-forge", "mortis"), at("vasselheim-mountain", "sorfon")], /^Separados, en 4 lugares/, ["Emon: Ayante", "La forja de Tyr: Mortis", "La montaña sobre Vasselheim: Sorfon", "Templo de Sarenrae: Ereldra"]],
    ["en", [at("temple-of-sarenrae", "ereldra", "sorfon"), at("temple-of-sarenrae", "mortis"), at("tyrs-forge", "ayante")], /^Partly separated/, ["Temple of Sarenrae Ereldra and Sorfon · Mortis, separately: Ereldra, Sorfon, Mortis", "Tyr's forge: Ayante"]],
    ["es-AR", [at("temple-of-sarenrae", "ereldra"), at("temple-of-sarenrae", "mortis"), at("tyrs-forge", "ayante")], /^Separados/, ["La forja de Tyr: Ayante", "Sin lugar registrado en la sesión 18: Sorfon", "Templo de Sarenrae por separado: Ereldra, Mortis"]],
    ["es-AR", [at("temple-of-sarenrae", "ereldra"), at("temple-of-sarenrae", "mortis")], /^No consta dónde están todos/, ["Sin lugar registrado en la sesión 18: Ayante, Sorfon", "Templo de Sarenrae por separado: Ereldra, Mortis"]]]) {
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
    const said = await party(page), who = await placed(page), list = await cards(page);
    if (!events.length) { eq(said, "No consta dónde está el grupo · ", "nobody placed in the new session"); eq(who.length, 1, "nor said to be anywhere"); }
    else { assert(/^No consta dónde están todos/.test(said), `one member at Emon is not the party at Emon: ${said}`); eq(who, ["Último lugar: Emon: Ayante", "Sin lugar registrado en la sesión 18: Ereldra, Mortis, Sorfon"], "who is placed, and who is not"); }
    eq(each(k => /Último lugar \(Sesión 17\)/.test(list[k])), { Ayante: !events.length, Ereldra: true, Mortis: true, Sorfon: true }, "the others as of their own latest session");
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
  eq(await text(page, ".cc-now-end"), `How it ended${nb(closing.en)}`, "the English log");
  assert(/^Split up, in 3 places/.test(await party(page)), "the party in English");
  eq((await placed(page))[0], "Last place: Temple of Sarenrae: Ereldra, Mortis", "and who is where");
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
