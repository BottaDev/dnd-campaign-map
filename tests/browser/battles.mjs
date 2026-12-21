// Browser checks of the battle log (run by tests/browser/features.mjs, or alone: node tests/browser/battles.mjs) — the real
// page in Edge through playwright-core. data/battles.json is never written: every case serves its own file through
// page.route — a 404, the shipped [] and a fixture whose records point at real events (their titles say "Fixture", so they
// never read as campaign content; the real battles wait for the DM, D8/D9). Desktop 1280 px and phone 375 px, both
// languages, the keyboard path, deep links, Back, Ctrl+K, favourites and history. Screenshots → test-results/.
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

// ── Fixture: the reference case's shape on real events ──────────────────────
const P = (id, extra) => ({ id, ...(extra || {}) });
const FIXTURE = [
  { id: "fx-clearing", title: "Fixture: the clearing", status: "finished", summary: "Fixture summary of a fight across two sessions.", context: "Fixture context line.",
    sides: [
      { id: "party", label: "Fixture party", participants: [P("sorfon"), P("ayante"), P("mortis"), P("ereldra", { outcome: "survived" }),
        P("locus", { joinedAt: "s15_01" }), P("fungrim", { involvement: "unknown", joinedAt: "s15_01", note: "Fixture participant note." }), P("aldis", { leftAt: "s14_08" })] },
      { id: "foes", participants: [P("elias", { outcome: "captured" }), P("hungar", { joinedAt: "s15_02", outcome: "dead", evidence: "s15_07" }),
        P("eskliga", { joinedAt: "s15_03", outcome: "captured", evidence: "s15_07" })] },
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
const ES_FIXTURE = { "fx-clearing": { title: "Fixture: el claro", summary: "Resumen de prueba de una pelea en dos sesiones.", sides: [{ label: "Grupo de prueba" }, {}, {}] } };
const esContent = JSON.parse(fs.readFileSync(path.join(ROOT, "data/i18n/es-AR.json"), "utf8"));

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge", headless: true });
const results = [];
async function check(name, fn) {
  try { await fn(); results.push(["ok", name]); console.log(`ok   ${name}`); }
  catch (e) { results.push(["FAIL", name, e.message]); console.log(`FAIL ${name}\n     ${e.message}`); }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => assert(JSON.stringify(a) === JSON.stringify(b), `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const DESKTOP = { viewport: { width: 1280, height: 820 } };
const PHONE = { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

// data: "fixture" | "empty" (the shipped []) | "404". Console errors and failed requests (other than the 404 asked for)
// are collected per page and checked by every case.
// The calendar's interface (docs/plans/SHARED_ARCHITECTURE.md §3) as a stand-in for js/chronicle-calendar.js — the real one is
// built on another branch; this checks that the battle page uses it when it is there.
const CALENDAR_STANDIN = `(function(){var M=self.ChronicleModel;var ext={id:"calendar",order:10,files:["commitments"],kinds:{commitment:function(m){return m.commitmentById;}}};
  if(M&&M.use)M.use(ext);
  self.ChronicleCalendar={extension:ext,dateKey:function(d){return "d"+String(d).padStart(4,"0");},
    spanOf:function(m,ids){var ds=ids.map(function(i){return m.eventById.get(i).campaignDay;}).filter(function(d){return d!=null;});
      return ds.length?{from:Math.min.apply(null,ds),to:Math.max.apply(null,ds),precision:"exact"}:{from:null,to:null,precision:"unknown"};},
    labelFor:function(m,d,f){return f==="date"?"Stand-in date "+d:"Day "+d;}};})();`;

async function open(ctxOpts, hash, { data = "fixture", lang, calendar = false } = {}) {
  const ctx = await browser.newContext({ ...ctxOpts, serviceWorkers: "block" });
  if (calendar) await ctx.route("**/js/chronicle-calendar.js*", route => route.fulfill({ status: 200, contentType: "text/javascript", body: CALENDAR_STANDIN }));
  await ctx.addInitScript(l => { try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed"); if (l) localStorage.setItem("chronicle-lang", l); } catch (e) {} }, lang || null);
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on("response", r => { if (r.status() >= 400 && !/favicon.ico$/.test(r.url()) && !(data === "404" && /battles\.json/.test(r.url()))) errors.push(`${r.status()} ${r.url()}`); });
  await page.route("**/data/battles.json*", route => data === "404" ? route.fulfill({ status: 404, body: "not found" })
    : route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(data === "fixture" ? FIXTURE : []) }));
  await page.route("**/data/i18n/es-AR.json*", route => route.fulfill({ status: 200, contentType: "application/json",
    body: JSON.stringify(data === "fixture" ? { ...esContent, battles: ES_FIXTURE } : esContent) }));
  await page.goto(BASE + (hash || ""));
  await page.waitForSelector(".cc-page, .cc-mapwrap, .cc-doc", { timeout: 15000 });
  page.errors = errors;
  return { ctx, page };
}
const nb = s => String(s).replace(/\u00a0/g, " ");   // metaLine joins with no-break spaces
const hashOf = page => new URL(page.url()).hash;
const go = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(200); };
const tabs = page => page.$$eval(".cc-tabs .cc-tab-label", ls => ls.map(l => l.textContent.trim()));
const cards = page => page.$$eval(".cc-bt-card .cc-ctitle", ts => ts.map(t => t.textContent.trim()));
const noErrors = page => eq(page.errors, [], "console errors / failed requests");
const noOverflow = async page => { const w = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); assert(w[0] <= w[1], `page wider than the screen: ${w[0]} > ${w[1]}`); };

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

// ── The section ─────────────────────────────────────────────────────────────
await check("section · desktop: the tab, the cards in story order with their verdicts, order both ways", async () => {
  const { ctx, page } = await open(DESKTOP, "#/chronicle");
  assert((await tabs(page)).includes("Combates"), "the tab shows with battles");
  await page.click(".cc-tabs a[href='#/battles']");
  await page.waitForSelector(".cc-bt-card");
  eq(await cards(page), ["Fixture: the siege", "Fixture: el claro", "Fixture: an incomplete battle"], "story order, event-less last");
  const badges = await page.$$eval(".cc-bt-card .cc-badge", bs => bs.map(b => b.textContent.trim()));
  eq(badges, ["En curso", "Victoria — para Grupo de prueba", "Resultado no registrado"], "verdicts with their perspective");
  assert(/Día 40 · Sesiones 14, 15 · /.test(nb(await page.textContent(".cc-bt-card[data-battle='fx-clearing'] .cc-cmeta"))), "meta line");
  await page.click(".cc-seg button:has-text('Más recientes primero')");
  eq(await cards(page), ["Fixture: el claro", "Fixture: the siege", "Fixture: an incomplete battle"], "latest first, event-less still last");
  eq(await page.getAttribute(".cc-seg button.is-on", "aria-pressed"), "true", "pressed state");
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
  await page.click("#cc-bt-filters .cc-linkbtn");
  await page.waitForTimeout(120);
  eq((await cards(page)).length, 3, "cleared");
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
  eq((await page.textContent(".cc-dockind")).trim(), "Enfrentamiento", "kind");
  eq(await page.$$eval(".cc-bt-side-h > span:first-child", h => h.map(x => x.textContent)), ["Grupo de prueba", "Elías, Hungar (?), Eskeliga", "Ashardalon"], "sides");
  assert(await page.isVisible(".cc-bt-side.is-neutral .cc-badge:has-text('Tercero')"), "neutral side marked");
  const fungrim = await page.textContent(".cc-bt-p.is-uncertain .cc-chip-sub");
  assert(/Participación desconocida/.test(fungrim) && /se sumó en/.test(fungrim), `participant line: ${fungrim}`);
  eq(await page.$$eval(".cc-bt-development > .cc-beats > .cc-beats-s > .cc-beats-h", h => h.map(x => x.textContent)), ["Sesión 14", "Sesión 15"], "moments by session");
  assert(/Fixture moment note\./.test(await page.textContent(".cc-bt-development")), "a moment's note");
  assert(await page.isVisible(".cc-bt-development details summary:has-text('1 momento antes o después')"), "aftermath folded");
  assert(await page.isVisible(".cc-bt-outs .cc-badge:has-text('Victoria — para Grupo de prueba')"), "outcome");
  assert(/Fixture reward\./.test(await page.textContent(".cc-bt-rewards")), "reward");
  await page.screenshot({ path: path.join(OUT, "battles-desktop-detail.png") });
  await page.click(".cc-bt-side a[href$='/character/hungar']");
  await page.waitForSelector(".cc-doc-h:has-text('Hungar')");
  eq(hashOf(page), "#/battles/character/hungar", "links keep the section");
  assert(await page.isVisible(".cc-bt-block a[href$='/battle/fx-clearing']"), "and back: the character's battles");
  await page.goBack();
  await page.waitForSelector(".cc-bt .cc-doc-h");
  eq(hashOf(page), "#/battles/battle/fx-clearing", "Back returns to the battle");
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
  eq(nb(await page.textContent(".cc-bt .cc-byline")), "Fecha desconocida·Sin lugar registrado", "unknown date and place");
  eq(await page.$$eval(".cc-bt .cc-byline a", a => a.length), 0, "no calendar: no link");
  await go(page, "#/chronicle/battle/fx-siege");
  await page.waitForSelector(".cc-bt .cc-doc-h:has-text('Fixture: the siege')");
  assert(await page.isVisible(".cc-bt-verdict .cc-badge:has-text('En curso')"), "ongoing");
  await go(page, "#/battles/battle/nope");
  await page.waitForSelector(".cc-notfound");
  noErrors(page);
  await ctx.close();
});

await check("calendar · when the calendar is loaded the date is its span, with its date and a link to its day", async () => {
  const { ctx, page } = await open(DESKTOP, "#/battles/battle/fx-clearing", { calendar: true });
  await page.waitForSelector(".cc-bt .cc-doc-h");
  const link = await page.$(".cc-bt .cc-byline a[title='Ver en el calendario']");
  assert(link, "a link to the calendar");
  eq(await link.getAttribute("href"), "#/chronicle/calendar/d0040", "the day's calendar route");
  eq(nb(await link.textContent()), "Día 40 (Stand-in date 40)", "the calendar's date");
  noErrors(page);
  await ctx.close();
});

await check("blocks · a character, an event, a session and a place (with what lies inside it) list their battles", async () => {
  const { ctx, page } = await open(DESKTOP, "#/characters/character/ereldra");
  const block = async (hash, title) => { await go(page, hash); await page.waitForSelector(".cc-doc-h");
    const h = await page.$$eval(".cc-bt-block .cc-h2", hs => hs.map(x => x.textContent.trim()));
    const rows = await page.$$eval(".cc-bt-block .cc-relrow", rs => rs.map(r => r.textContent.trim().replace(/\u00a0/g, " ")));
    assert(h.length === 1 && h[0].startsWith(title), `${hash}: block "${title}", got ${JSON.stringify(h)}`); return rows; };
  const ereldra = await block("#/characters/character/ereldra", "Combates");
  assert(/bando: Grupo de prueba · Sobrevivió/.test(ereldra[0]), `side and fate: ${ereldra[0]}`);
  const aldis = await block("#/characters/character/aldis", "Combates");
  assert(/bando: Grupo de prueba/.test(aldis[0]) && !/Destino/.test(aldis[0]), "an unknown fate is left out of the row");
  const ev = await block("#/chronicle/event/s15_04", "Parte de un enfrentamiento");
  assert(/Acción/.test(ev[0]), `role: ${ev[0]}`);
  const aft = await block("#/chronicle/event/s15_08", "Parte de un enfrentamiento");
  assert(/Después/.test(aft[0]), "an aftermath event knows its battle");
  await block("#/sessions/session/15", "Enfrentamientos de la sesión");
  const place = await block("#/places/place/vasselheim-mountain", "Enfrentamientos aquí");
  assert(/en The clearing on the mountain|en El claro/i.test(place[0]), `inside: ${place[0]}`);
  await go(page, "#/sessions/session/16");
  await page.waitForSelector(".cc-doc-h");
  eq(await page.$$eval(".cc-bt-block", b => b.length), 0, "no block where there is no battle");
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
  eq((await page.textContent(".cc-dockind")).trim(), "Battle", "kind");
  assert(await page.isVisible(".cc-tabs .cc-tab-label:has-text('Battle Log')"), "tab");
  const text = await page.evaluate(() => document.querySelector(".cc-app").innerText);
  for (const w of ["Bandos", "Desarrollo", "Resultado", "Enfrentamiento", "Victoria", "Sesión"]) assert(!text.includes(w), `Spanish left: ${w}`);
  assert(/Victory — for Fixture party/.test(text), "outcome in English");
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
  assert(/Victoria — para Grupo de prueba/.test(nb(await page.textContent("#cc-sresults [aria-selected=true] .cc-hit-s"))), "its row says the verdict");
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
  assert(await tabTo(() => /\/character\/ashardalon$/.test(document.activeElement.getAttribute("href") || "")), "the page's links are reachable");
  noErrors(page);
  await ctx.close();
});

// ── Phone ───────────────────────────────────────────────────────────────────
await check("phone · 375 px: the section under More, the list and the page full width, sides stacked, filters fit", async () => {
  const { ctx, page } = await open(PHONE, "#/chronicle");
  await page.tap(".cc-bottom button[aria-haspopup=true]");
  await page.waitForSelector(".cc-sheet a[href='#/battles']");
  await page.tap(".cc-sheet a[href='#/battles']");
  await page.waitForSelector(".cc-bt-card");
  await noOverflow(page);
  await page.click("button[aria-controls=cc-bt-filters]");
  await page.waitForSelector("#cc-bt-filters");
  await noOverflow(page);
  await page.screenshot({ path: path.join(OUT, "battles-phone-list.png") });
  await page.click("button[aria-controls=cc-bt-filters]");
  await page.tap(".cc-bt-card[data-battle='fx-clearing']");
  await page.waitForSelector(".cc-bt .cc-doc-h");
  await noOverflow(page);
  const xs = await page.$$eval(".cc-bt-side", s => s.map(x => Math.round(x.getBoundingClientRect().left)));
  assert(xs.length === 3 && xs.every(x => x === xs[0]), `sides stacked: ${xs}`);
  await page.screenshot({ path: path.join(OUT, "battles-phone-detail.png"), fullPage: true });
  await page.goBack();
  await page.waitForSelector(".cc-bt-card");
  eq(hashOf(page), "#/battles", "Back to the list");
  noErrors(page);
  await ctx.close();
});

await browser.close();
server.close();
const failed = results.filter(r => r[0] === "FAIL");
console.log(`\n${results.length - failed.length}/${results.length} battle log checks passed`);
process.exit(failed.length ? 1 : 0);
