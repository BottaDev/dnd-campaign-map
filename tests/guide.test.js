// The help centre ("How the Chronicle works"): the guided tours (tests/tour.test.js), short answers
// to frequent questions, what each section holds, and the glossary of icons and colours; the
// first-visit welcome (it appears by itself on the Chronicle's home, never as a modal and never over
// a direct link); the contextual hints. The help itself never opens on its own.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Model, I18N, readText, sharedCss } = require("./helpers");

const html = readText("index.html");
const mount = html.slice(html.indexOf("componentDidMount(){"), html.indexOf("componentDidUpdate(){"));
const helpTpl = html.slice(html.indexOf("<!-- ═══ HELP"), html.indexOf("<!-- ═══ UNIVERSAL SEARCH"));
const SECTIONS = ["chronicle", "sessions", "quests", "characters", "places", "map"];

test("1 · help centre: the three tours, what each section holds, six short answers — in both languages", () => {
  for (const code of ["es-AR", "en"]) {
    const t = I18N.createTranslator(code);
    for (const id of ["main", "map", "search"]) {
      assert.ok(t(`help.tour.${id}`).length <= 32, `${code} help.tour.${id}`);
      assert.ok(t(`help.tour.${id}Sub`).length <= 80, `${code} help.tour.${id}Sub`);
    }
    SECTIONS.forEach(s => assert.ok(t(`nav.desc.${s}`).length <= 70, `${code} nav.desc.${s} is one short line`));
    for (let n = 1; n <= 6; n++) {
      assert.ok(t(`help.faq.q${n}`).endsWith("?"), `${code} q${n}`);
      assert.ok(t(`help.faq.a${n}`).length <= 240, `${code} a${n} is a short answer`);
    }
    ["title", "intro", "faqH", "sectionsQ", "completed", "unavailable"].forEach(k => assert.ok(t(`help.${k}`), `${code} help.${k}`));
  }
  const es = I18N.createTranslator("es-AR");
  assert.equal(es("help.faq.q1"), "¿Qué diferencia hay entre Crónica y Sesiones?");
  assert.match(es("help.faq.a5"), /spoilers/, "lore vs. campaign answer mentions spoilers");
  assert.match(es("help.faq.a6"), /ES \/ EN/, "the language answer points at the real switch");
  // The tab titles carry the same one-line description (a hint on hover, no extra text on screen).
  assert.match(html, /title:`\$\{label\(s\)\} — \$\{t\(`nav\.desc\.\$\{s\.id\}`\)\}`/);
});

test("2 · first visit: a welcome to the tour appears by itself on the home and the Chronicle — a card, not a modal; never over a direct link", () => {
  assert.ok(!/openHelp\(|startTour\(|help:\{/.test(mount), "componentDidMount opens no help and starts no tour");
  // Shown once the chronicle is loaded, on the home only (no entry open, no panel, no tour), until answered.
  const welcome = html.slice(html.indexOf("_buildWelcome(){"), html.indexOf("// ── Interactive tours"));
  assert.match(welcome, /const on=!!this\.model&&!!this\.tour&&\(r\.section===HOME\|\|r\.section==="chronicle"\)&&!r\.kind&&!st\.tourOn&&!st\.help&&!st\.search\.open&&!st\.moreOpen&&!st\.filtersOpen&&this\.onboarding\.showInvite\(\);/);
  assert.match(welcome, /Tour\.plan\("main",this\._tourCtx\(\)\)\.length/, "it says how many steps the tour has");
  assert.match(html, /wc:this\._buildWelcome\(\)/);
  // Non-modal: a labelled dialog without a backdrop, focus taken once only when nothing else has it.
  assert.match(html, /<section class="cc-welcome" role="dialog" aria-modal="false" aria-labelledby="cc-welcome-h" aria-describedby="cc-welcome-d" tabIndex="-1" ref="\{\{ welcomeRef \}\}">/);
  assert.match(html, /if\(el&&!this\._welcomeFocused\)\{ this\._welcomeFocused=true; const a=document\.activeElement; if\(!a\|\|a===document\.body\) el\.focus\(\{preventScroll:true\}\); \}/);
  assert.ok(!/cc-welcome[^{]*\{[^}]*inset:0/.test(sharedCss()), "no full-screen layer");
  assert.match(html, /onClick="\{\{ wc\.onStart \}\}">\{\{ t\.tour\.inviteGo \}\}/, "“Comenzar recorrido” starts the tour");
  assert.match(html, /onClick="\{\{ wc\.onLater \}\}" aria-label="\{\{ t\.tour\.inviteNoAria \}\}">\{\{ t\.tour\.inviteNo \}\}/, "“Ahora no” dismisses it");
  assert.match(html, /e\.key==="Escape"&&this\._welcomeEl&&this\._welcomeEl\.isConnected&&this\._welcomeEl\.contains\(document\.activeElement\)\)\{ e\.preventDefault\(\); return this\.dismissInvite\(\); \}/, "Esc inside it = “Ahora no”");
  // In the page's own area: above the phones' bar and the offline note, never over them; inside the screen. Desktop: a corner card.
  assert.match(sharedCss(), /\.cc-welcome\{grid-area:page;position:absolute;/);
  assert.match(sharedCss(), /\.cc-welcome\{left:max\(12px,env\(safe-area-inset-left\)\);right:max\(12px,env\(safe-area-inset-right\)\);width:auto;bottom:10px;max-height:calc\(100% - 22px\)/);
  for (const code of ["es-AR", "en"]) {
    const t = I18N.createTranslator(code);
    ["inviteKicker", "inviteTour", "inviteGo", "inviteNo", "inviteNoAria", "inviteLater", "inviteLaterPhone"].forEach(k => assert.ok(t(`tour.${k}`), `${code} tour.${k}`));
    assert.ok(t("tour.inviteT", { party: "Bund Der Vier" }).includes("Bund Der Vier"));
    assert.ok(t("tour.inviteNoAria").startsWith(t("tour.inviteNo")), `${code}: the visible label is in the accessible name`);
  }
  const es = I18N.createTranslator("es-AR");
  assert.equal(es("tour.inviteT", { party: "Bund Der Vier" }), "Descubrí las aventuras de Bund Der Vier, explorá los lugares que visitaron y seguí las historias, personajes y misiones de la campaña.");
  assert.equal(es("tour.inviteTour"), "Te mostramos cómo funciona todo con un breve recorrido interactivo.");
  assert.deepEqual([es("tour.inviteGo"), es("tour.inviteNo"), es("tour.inviteSteps", { count: 8 })], ["Comenzar recorrido", "Ahora no", "8 pasos"]);
  // The old inline introduction is gone (one welcome, not two explaining the same thing).
  for (const gone of ["cc-intro", "cc-invite", "c.intro", "onStartTour", "onDismissInvite"]) assert.ok(!html.includes(gone), gone);
  // The band says how many events there are (announced); the tagline closes the list, with the endnote.
  assert.match(html, /<h1 class="cc-sec-h">\{\{ t\.chronicle\.title \}\}<\/h1>\s*<p class="cc-sec-sub"><span class="cc-results-t" aria-live="polite">\{\{ c\.resultsText \}\}<\/span><\/p>/);
  assert.ok(html.includes('sampleNote:`${t("chronicle.introH")} ${t("chronicle.endnote",{n:lastSess})}`'));
  // The help is reachable from the top bar, the More sheet (phones) and the map; the welcome gives the focus to whichever shows.
  assert.match(html, /_helpWay\(\)\{ return this\._shown\("\.cc-top \[data-tour=help\]"\)\|\|this\._shown\("\.cc-bottom \[data-more\]"\)/);
  assert.match(html, /class="cc-iconbtn" onClick="\{\{ onOpenHelp \}\}"/);
  assert.match(html, /class="cc-sheet-item" onClick="\{\{ onOpenHelp \}\}"/);
  assert.match(html, /class="cc-sheet-item" onClick="\{\{ onOpenGlossary \}\}"/);
  assert.match(html, /class="cc-mapbtn cc-maphelp" onClick="\{\{ mp\.onTour \}\}"/);
  // The old three-card tutorial is gone (one tutorial, not two explaining the same thing).
  for (const gone of ["GUIDE_STEPS", "_mapSketch", "guideTry", "cc-guide-ill", "chronicle-tutorial-seen\";"]) assert.ok(!html.includes(gone), gone);
});

test("3 · catching up: one link to the real latest recap; the search and the help are the bar's", () => {
  const chronicle = html.slice(html.indexOf("═══ CHRONICLE ═══"), html.indexOf("═══ SESSIONS"));
  assert.equal((chronicle.match(/<a class="cc-latest" href="\{\{ recapEntry\.href \}\}"/g) || []).length, 1);
  assert.ok(!chronicle.includes("onOpenSearch") && !chronicle.includes("onOpenHelp"), "nothing the bar already offers");
  assert.match(html, /cc-searchbtn" onClick="\{\{ onOpenSearch \}\}"/, "the search is in the bar");
  for (const code of ["es-AR", "en"]) ["introH"].forEach(k => assert.ok(I18N.dicts[code].chronicle[k], `${code} chronicle.${k}`));
  assert.equal(I18N.createTranslator("es-AR")("chronicle.introH"), "Nuestra historia, en un solo lugar.");
});

test("4 · contextual help only where it is needed: filters, the recap's source, the map, the lore", () => {
  const panel = html.slice(html.indexOf("  _chronBar(c){"), html.indexOf("  _buildSessions("));
  assert.match(panel, /h\("p",\{key:"hint",className:"cc-hint"\},ICONS\.help,h\("span",null,t\("chronicle\.filtersHint"\)\)\)/);
  assert.match(html, /<p class="cc-hint">\{\{ icons\.help \}\}<span>\{\{ rc\.source \}\}<\/span><\/p>/);
  assert.match(html, /source:t\(rc\.curated\?"recap\.sourceCurated":"recap\.source",\{n:s\.no\}\)/);
  for (const code of ["es-AR", "en"]) {
    const t = I18N.createTranslator(code);
    assert.match(t("chronicle.filtersHint"), code === "en" ? /combine/ : /combinan/);
    assert.match(t("recap.source", { n: 12 }), /12/);
    const loreHint = t("lore.hint", { sources: "Critical Role Wiki" });
    assert.match(loreHint, /Critical Role Wiki/, `${code}: the lore names where it comes from`);
    assert.match(loreHint, /spoilers/, `${code}: the lore says it is external and may spoil`);
    assert.ok(t("map.howTo") && t("map.howToAria"));
  }
  // Few question marks: the hints are text lines, not a row of "?" icons.
  assert.ok((html.match(/class="cc-hint"/g) || []).length <= 3);
});

test("5 · glossary: every event type, every colour family and every quest status, labelled in both languages", () => {
  const families = [...new Set(Object.values(Model.EVENT_TYPES).map(t => t.family))];
  for (const code of ["es-AR", "en"]) {
    families.forEach(f => assert.ok(I18N.dicts[code].glossary.family[f], `${code}: family ${f}`));
    ["mapPin", "mapSeal", "mapCount", "mapCluster", "mapRoute", "mapShared", "mapGap", "approx", "lore", "star", "latest"].forEach(k => assert.ok(I18N.dicts[code].glossary[k], `${code}: glossary.${k}`));
  }
  // What the lists say with an icon and a number or a date: each has its word here, and none of the page's own is missing.
  const listed = JSON.parse(/const facts=(\[[^\]]+\])\.map/.exec(html)[1]), Icons = require("../js/chronicle-icons.js");
  const used = [...new Set([.../const FACT_ICON = \{([^}]+)\}/.exec(html)[1].matchAll(/:"(\w+)"/g)].map(m => m[1]))];
  assert.ok(used.length > 8, "the page's own facts, read from its table");
  assert.deepEqual(used.filter(k => !listed.includes(k)), [], "every icon of a fact is explained");
  listed.forEach(k => assert.ok(Icons.shapeOf(k), `${k}: a drawing`));
  for (const code of ["es-AR", "en"]) assert.deepEqual(Object.keys(I18N.dicts[code].glossary.fact).sort(), [...listed].sort(), `${code}: a word for each`);
  // …nor any a page or a view asks for by its name (a side and a person always come with their words, never with a number).
  const asked = [html, ...["calendar", "arcs", "battles", "graph", "now"].map(f => readText(`js/chronicle-${f}-view.js`))].flatMap(s => [...s.matchAll(/\b(?:factEl|ui\.fact)\("(\w+)"/g)].map(m => m[1]));
  assert.ok(asked.length > 15); assert.deepEqual([...new Set(asked)].filter(k => !listed.includes(k) && !["side", "person"].includes(k)), [], "every icon of a fact is explained");
  // The controls that say no word on a phone: their drawing, and the name each one has in the page.
  const controls = JSON.parse(/const controls=Object\.entries\((\{[^}]+\})\)/.exec(html)[1].replace(/(\w+):"/g, '"$1":"'));
  assert.deepEqual(Object.keys(controls).sort(), ["calendar", "compact", "detailed", "filter", "gallery", "graph", "search", "sort", "star", "target", "undo"]);
  for (const [k, key] of Object.entries(controls)) { assert.ok(Icons.shapeOf(k), k); if (!/^(calendar|graph)\./.test(key)) for (const code of ["es-AR", "en"]) assert.ok(key.split(".").reduce((o, p) => o && o[p], I18N.dicts[code]), `${code}: ${key}`); }
  // Built from the vocabularies themselves, so a new type or status appears without editing the glossary.
  assert.match(html, /Object\.keys\(M\.EVENT_TYPES\)\.filter\(k=>M\.EVENT_TYPES\[k\]\.family===f\)/);
  assert.match(html, /const statuses=Object\.keys\(M\.QUEST_STATUS\)/);
  assert.match(html, /\.\.\.Object\.values\(M\.EVENT_TYPES\)\.map\(x=>x\.family\)/, "unknown families are appended, never dropped");
});

test("6 · the help is text and real controls — no images, no illustrations standing in for the app", () => {
  assert.ok(!/<img/.test(helpTpl), "no <img> in the help");
  assert.match(helpTpl, /data-dialog="help"/);
  assert.match(helpTpl, /<details class="cc-faq-i">/, "answers fold away");
});
