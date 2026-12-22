// Browser tests of the dashboard «Now» (run by tests/browser/features.mjs, or on their own from PowerShell/cmd:
// node tests/browser/now.mjs). The real campaign's latest state; arcs and battles from fixtures served with page.route
// (data/ is never written): the tab, every block, links keeping the section, Back, the language switch, a phone, the
// blocks of features without records left out. Screenshots → test-results/now-*.png.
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
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html", file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const sessions = json("data/sessions.json"), es = json("data/i18n/es-AR.json");
const LAST = Math.max(...Object.keys(sessions).map(Number));
const closing = { en: sessions[LAST].endedHere, "es-AR": (es.sessions && es.sessions[LAST] && es.sessions[LAST].endedHere) || sessions[LAST].endedHere };

// Test-only records over real events (their titles say they are fixtures; nothing here is campaign content).
const ARCS = [{ id: "fx-now-arc", title: "Fixture open story", summary: "Fixture summary.", status: "active", scope: "individual",
  protagonistIds: ["sorfon"], beats: [{ eventId: "s1_02" }, { eventId: "s16_07", role: "turning" }] }];
const BATTLES = [{ id: "fx-now-siege", title: "Fixture: a siege under way", status: "ongoing",
  sides: [{ id: "party", participants: [{ id: "mortis", outcome: "captured" }] }, { id: "dragon", participants: [{ id: "ashardalon" }] }],
  moments: [{ eventId: "s13_07", role: "start" }] }];

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge", headless: true });
const results = [], errors = [];
async function check(name, fn) {
  try { await fn(); results.push(["ok", name]); console.log(`ok   ${name}`); }
  catch (e) { results.push(["FAIL", name, e.message]); console.log(`FAIL ${name}\n     ${e.message}`); }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => assert(JSON.stringify(a) === JSON.stringify(b), `${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const nb = s => (s || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
const DESKTOP = { viewport: { width: 1280, height: 820 } };
const PHONE = { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

async function open(ctxOpts, hash, { fixtures = false, lang } = {}) {
  const ctx = await browser.newContext({ ...ctxOpts, serviceWorkers: "block" });
  await ctx.addInitScript(l => { try { localStorage.setItem("chronicle-tour-version", "3"); localStorage.setItem("chronicle-tour-invite", "dismissed"); if (l) localStorage.setItem("chronicle-lang", l); } catch (e) {} }, lang || null);
  if (fixtures) {
    await ctx.route("**/data/arcs.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ARCS) }));
    await ctx.route("**/data/battles.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(BATTLES) }));
  }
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

await check("now · desktop: the tab, the latest session's own words, the party as last seen, pending quests, quick links", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now");
  await page.waitForSelector(".cc-now .cc-sec-h");
  eq(nb(await page.textContent(".cc-now .cc-sec-h")), "Ahora", "title");
  assert(await page.isVisible(".cc-tab[href='#/now']"), "a tab");
  eq(nb(await page.textContent(".cc-now .cc-sec-sub")), `Al día hasta la sesión ${LAST}`, "up to date through the latest session");
  eq(await blocks(page), ["where", "party", "pending", "battles", "remember"], "the blocks with something to show, in order (battles recorded, no arcs)");
  assert(nb(await page.textContent(".cc-now-sit")).startsWith(nb(closing["es-AR"]).slice(0, 40)), "the log's closing line, as written");
  eq(await page.$$eval(".cc-now-pc", els => els.length), 4, "four party members");
  eq(await page.$$eval(".cc-now-seen", els => els.filter(e => /Visto por última vez en/.test(e.textContent)).length), 4, "'last seen', never 'is at'");
  assert(/no están registrados/.test(await page.textContent(".is-pending .cc-now-src")), "no priority invented");
  const links = await page.$$eval(".cc-now-links a", as => as.map(a => a.getAttribute("href")));
  eq(links, [`#/now/recap/${LAST}`, `#/now/session/${LAST}`, "#/quests", "#/characters", "#/chronicle/calendar", "#/battles"], "links only to what exists (battles recorded, no arcs)");
  await page.screenshot({ path: path.join(OUT, "now-desktop.png"), fullPage: true });
  await ctx.close();
});

await check("now · links open their entry beside the dashboard; Back returns; the recap is linked, not repeated", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now");
  await page.waitForSelector(".cc-now-recent a");
  const href = await page.getAttribute(".cc-now-recent a", "href");
  assert(/^#\/now\/event\//.test(href), `an event link keeps the section: ${href}`);
  await page.click(".cc-now-recent a");
  await page.waitForSelector(".cc-detail .cc-doc-h");
  assert(await page.isVisible(".cc-now .cc-sec-h"), "the dashboard stays beside the entry");
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#/now");
  await page.click(".is-where .cc-now-src a");
  await page.waitForFunction(n => location.hash === `#/now/recap/${n}`, LAST);
  await page.waitForSelector(".cc-detail .cc-doc-h");
  await ctx.close();
});

await check("now · arcs and battles appear when they have records, with links to them", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now", { fixtures: true });
  await page.waitForSelector(".cc-now .is-arcs");
  eq(await blocks(page), ["where", "party", "pending", "arcs", "battles", "remember"], "every block");
  assert(await page.isVisible(".is-arcs a[href='#/now/arc/fx-now-arc']"), "the arc");
  assert(/Punto de inflexión: /.test(nb(await page.textContent(".is-arcs"))), `its latest turning point: ${nb(await page.textContent(".is-arcs"))}`);
  assert(await page.isVisible(".is-battles a[href='#/now/battle/fx-now-siege']"), "the battle under way");
  assert(/capturado/.test(await page.textContent(".is-battles")), "the documented capture");
  assert(await page.isVisible(".cc-now-pc a[href='#/now/arc/fx-now-arc']"), "the arc on its protagonist's row");
  const links = await page.$$eval(".cc-now-links a", as => as.map(a => a.getAttribute("href")));
  assert(links.includes("#/arcs") && links.includes("#/battles"), `links to the arcs and battle log: ${links}`);
  await ctx.close();
});

await check("now · the language switch keeps the route and translates the dashboard", async () => {
  const { ctx, page } = await open(DESKTOP, "#/now");
  await page.waitForSelector(".cc-now .cc-sec-h");
  await page.click(".cc-lang button:has-text('EN')");
  await page.waitForFunction(() => document.querySelector(".cc-now .cc-sec-h").textContent.trim() === "Now");
  eq(hashOf(page), "#/now", "route kept");
  assert(nb(await page.textContent(".cc-now-sit")).startsWith(nb(closing.en).slice(0, 40)), "the English log");
  eq(await page.$$eval(".cc-now-seen", els => els.filter(e => /Last seen at/.test(e.textContent)).length), 4, "English labels");
  await ctx.close();
});

await check("now · phone 375: More → Ahora, everything fits, 44 px links, an entry full screen, Back", async () => {
  const { ctx, page } = await open(PHONE, "#/chronicle");
  await page.locator("button.cc-bn").tap();
  await page.locator(".cc-sheet-item", { hasText: "Ahora" }).tap();
  await page.waitForSelector(".cc-now .cc-now-pc");
  eq(hashOf(page), "#/now", "route");
  eq(await fits(page), true, "no sideways scroll");
  const out = await page.$$eval(".cc-now-b, .cc-now-b *", els => els.filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -0.5 || r.right > 375.5); }).map(e => e.className || e.tagName));
  eq(out, [], "every block inside the screen");
  const small = await page.$$eval(".cc-now-links a", els => els.filter(e => e.getBoundingClientRect().height < 44).length);
  eq(small, 0, "44 px quick links");
  await page.screenshot({ path: path.join(OUT, "now-phone.png"), fullPage: true });
  await page.locator(".cc-now-recent a").first().tap();
  await page.waitForSelector(".cc-doc-h");
  eq(await fits(page), true, "the entry fits");
  await page.locator(".cc-docbar .cc-back").first().tap();
  await page.waitForFunction(() => location.hash === "#/now");
  await ctx.close();
});

await check("now · no errors in the console or the network", async () => { eq(errors, [], "errors"); });

await browser.close();
server.close();
const failed = results.filter(r => r[0] !== "ok");
console.log(`\n${results.length - failed.length}/${results.length} now checks passed`);
process.exit(failed.length ? 1 : 0);
