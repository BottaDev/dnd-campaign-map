// The campaign features' foundation (docs/plans/SHARED_ARCHITECTURE.md): ChronicleModel.use and its hooks
// (build, validate, checkTranslations, search, resolveRef), the ChronicleViews registry, and the page's wiring —
// every feature module, view, locale and stylesheet loaded and precached, the routes/kinds/modes tables, the shared
// locale keys, and the rules every feature file keeps (no device clock, no HTML from strings, only theme tokens).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { Model, I18N, ROOT, campaign, ev, loadRealData, loadContent, readText, SHARED_CSS, TALLER_CSS } = require("./helpers");
const { FEATURES, loadFeatures, baseView, EXTENSION_PROPS } = require("../tools/feature-modules.js");
const Views = require("../js/chronicle-views.js");

const html = readText("index.html");
const sw = readText("sw.js");
const realBuild = () => Model.build(loadRealData(), { locale: "es-AR", t: I18N.createTranslator("es-AR"),
  translations: { "es-AR": loadContent("es-AR") }, searchTs: I18N.LOCALES.map(l => I18N.createTranslator(l.code)) });

// Before any feature module is loaded: the base model, to compare with the one built with all of them.
const baseline = realBuild();

test("1 · the base model is the same with or without every feature module", () => {
  assert.equal(Model.extensions().length, 0, "nothing registered before the modules load");
  loadFeatures();
  assert.deepEqual(Model.extensions().map(x => x.id), FEATURES, "registered in their order");
  const withAll = realBuild();
  // Features add their namespaces and the declared reverse-index properties (ordinary properties); nothing else changes.
  const keys = Object.keys(baseline), base = baseView(baseline, keys), now = baseView(withAll, keys);
  keys.filter(k => k in base).forEach(k => assert.deepStrictEqual(now[k], base[k], `model.${k} unchanged`));
  assert.deepEqual(EXTENSION_PROPS, ["when", "commitmentIds", "arcIds", "battleIds", "relationEdges", "relationEdgeIds"]);
  // …and baseView really sees an added property (a feature that changed a base field would fail above).
  const ev0 = withAll.events[0], had = ev0.title; ev0.title = "changed";
  assert.notDeepStrictEqual(baseView(withAll, ["events"]).events, baseView(baseline, ["events"]).events);
  ev0.title = had;
  assert.deepEqual(Model.extensionFiles(), ["commitments", "arcs", "battles"]);
  assert.equal(withAll.issues.length, baseline.issues.length, "no new issues");
});

test("2 · use(): one registration per id, kept in order; extensions() is a copy", () => {
  const before = Model.extensions().length;
  Model.use({ id: "zz-test", order: 99 });
  Model.use({ id: "zz-test", order: 99, files: ["zz"] });
  const list = Model.extensions();
  assert.equal(list.length, before + 1);
  assert.equal(list[list.length - 1].files[0], "zz", "a second use() replaces the first");
  list.pop();
  assert.equal(Model.extensions().length, before + 1, "the returned list is a copy");
  assert.throws(() => Model.use({}), /needs an id/);
  assert.deepEqual(Model.CERTAINTY, ["confirmed", "suspected"]);
  assert.deepEqual(Model.DATE_PRECISION, ["exact", "approximate", "unknown"]);
  assert.equal(typeof Model.findIn, "function");
  assert.equal(typeof Model.numberQuery, "function");
  // peer(id): a feature's registered api — how features reach each other in the page and in Node alike.
  const api = { spanOf: () => null };
  Model.use({ id: "zz-test", order: 99, files: ["zz"], api });
  assert.equal(Model.peer("zz-test"), api);
  assert.equal(Model.peer("nope"), null);
  Model.use({ id: "zz-test", order: 99, files: ["zz"] });
  assert.equal(Model.peer("zz-test"), null, "an extension without api has none");
});

test("3 · build(): each extension gets the model, the raw data and the shared helpers; a failure is an issue, not a crash", () => {
  let seen = null;
  Model.use({ id: "zz-build", order: 98, build(model, raw, ctx) {
    seen = Object.keys(ctx);
    model.zzThings = (raw.zz || []).map(x => ({ id: x.id, title: ctx.L("nope", x.title), variants: ctx.variants("events", "e1", "title", x.title) }));
    model.zzById = new Map(model.zzThings.map(x => [x.id, x]));
  } });
  Model.use({ id: "zz-broken", order: 97, build() { throw new Error("boom"); } });
  const m = campaign([ev("e1", ["ayante"])], { zz: [{ id: "a", title: "A thing" }] });
  ["locale", "t", "L", "translations", "content", "warn", "error", "fold", "variants", "vocab", "part", "textsOf", "within", "dayRange", "dateLabel"]
    .forEach(k => assert.ok(seen.includes(k), `ctx.${k}`));
  assert.equal(m.zzThings[0].title, "A thing");
  assert.ok(m.issues.some(i => i.level === "error" && i.code === "zz-broken.build" && /boom/.test(i.msg)));
  assert.ok(Array.isArray(m.events) && m.events.length === 1, "the chronicle still builds");
});

test("4 · validate() and checkTranslations(): report(level, code, message) becomes the validator's issues", () => {
  Model.use({ id: "zz-check", order: 96,
    validate(raw, model, report) { (raw.zz || []).forEach(x => { if (!x.title) report("error", "zz.noTitle", `zz "${x.id}" has no title`); }); report("warning", "zz.note", "just a note"); },
    checkTranslations(raw, content, report) { Object.keys(content.zz || {}).forEach(id => { if (!(raw.zz || []).some(x => x.id === id)) report("warning", "zz.unknown", `unknown zz "${id}"`); }); },
  });
  const raw = { characters: [], routes: {}, events: [], sessions: {}, quests: [], zz: [{ id: "a", title: "" }] };
  const { issues } = Model.validateData(raw, { translations: { "es-AR": { zz: { b: { title: "B" } } } } });
  assert.ok(issues.some(i => i.level === "error" && i.code === "zz.noTitle" && i.msg === `zz "a" has no title`));
  assert.ok(issues.some(i => i.level === "warn" && i.code === "zz.note"), '"warning" is the model\'s "warn"');
  assert.ok(issues.some(i => i.level === "warn" && i.code === "zz.unknown" && /^i18n\/es-AR: unknown zz "b"$/.test(i.msg)));
});

test("5 · searchAll: an extension's kind after the base kinds, same scale, numbers through byNumber; resolveRef through kinds", () => {
  Model.use({ id: "zz-search", order: 95,
    kinds: { zzkind: m => m.zzSearchById },
    build(model) {
      model.zzSearch = [
        { id: "x1", name: "Silver Oath", nameEn: "Silver Oath", nameKeys: ["silver oath"], searchText: "silver oath a pact", contextText: "", sessions: [2] },
        { id: "x2", name: "Iron Debt", nameEn: "Iron Debt", nameKeys: ["iron debt"], searchText: "iron debt", contextText: "silver", sessions: [1] },
      ];
      model.zzSearchById = new Map(model.zzSearch.map(x => [x.id, x]));
    },
    search: { kind: "zzkind", entries: m => m.zzSearch, tie: e => e.nameEn, byNumber: (e, no) => e.sessions.includes(no) },
  });
  const m = campaign([ev("e1", ["ayante"], { title: "Silver rain" })]);
  const r = Model.searchAll(m, "silver");
  const kinds = r.groups.map(g => g.kind);
  assert.ok(kinds.includes("zzkind") && kinds.includes("event"));
  const g = r.groups.find(x => x.kind === "zzkind");
  assert.deepEqual(g.items.map(x => x.id), ["x1", "x2"], "name match before context match");
  assert.deepEqual(Model.searchAll(m, "2").groups.find(x => x.kind === "zzkind").items.map(x => x.id), ["x1"], "a number: that session's records");
  assert.equal(Model.searchAll(m, "silver", { kinds: ["event"] }).groups.some(x => x.kind === "zzkind"), false, "kinds option still filters");
  assert.equal(Model.resolveRef(m, "zzkind", "x2").name, "Iron Debt");
  assert.equal(Model.resolveRef(m, "zzkind", "nope"), null);
  assert.equal(Model.resolveRef(m, "arc", "anything"), null, "a stub's kind resolves to nothing until it builds");
});

test("6 · ChronicleViews: section, modes, details, blocks, actions and search rows by registration order", () => {
  Views.register({ id: "b", order: 30, blocks: { event: () => "b-block" }, modes: { chronicle: { calendar: { label: () => "Cal", render: () => "cal" } } } });
  Views.register({ id: "a", order: 20, section: { id: "arcs", has: () => true, render: () => "arcs" }, details: { arc: { render: () => [{}, "arc"] } },
    blocks: { event: () => "a-block" }, actions: { character: () => "graph" }, searchRow: () => ({ title: "A" }) });
  assert.deepEqual(Views.list().map(v => v.id), ["a", "b"]);
  assert.equal(Views.sectionOf("arcs").owner, "a");
  assert.equal(Views.sectionOf("battles"), null);
  assert.deepEqual(Views.modesOf("chronicle").map(x => [x.id, x.owner]), [["calendar", "b"]]);
  assert.deepEqual(Views.modesOf("characters"), []);
  assert.equal(Views.detailOf("arc").owner, "a");
  assert.equal(Views.detailOf("battle"), null);
  assert.deepEqual(Views.blocksFor("event").map(x => x.fn()), ["a-block", "b-block"]);
  assert.deepEqual(Views.actionsFor("character").map(x => x.owner), ["a"]);
  assert.equal(Views.searchRowsFor().length, 1);
  Views.register({ id: "a", order: 20 });
  assert.equal(Views.sectionOf("arcs"), null, "registering the same id again replaces it");
  assert.throws(() => Views.register({}), /needs an id/);
});

// ── The page's wiring ────────────────────────────────────────────────────────
const preList = (() => { const m = /const PRECACHE = \[([\s\S]*?)\];/.exec(sw); return [...m[1].matchAll(/"([^"]+)"/g)].map(x => x[1]); })();
const codes = I18N.LOCALES.map(l => l.code);
const featureFiles = FEATURES.flatMap(f => [`js/chronicle-${f}.js`, `js/chronicle-${f}-view.js`, `css/${f}.css`, ...codes.map(c => `locales/${f}.${c}.js`)]);

test("7 · every feature file exists, is loaded at start and is precached; modules before the views, locales after the main ones", () => {
  featureFiles.forEach(f => assert.ok(fs.existsSync(path.join(ROOT, f)), `${f} exists`));
  featureFiles.forEach(f => assert.ok(preList.includes(f), `${f} is precached`));
  const loaded = [...html.matchAll(/<(?:script src|link rel="stylesheet" href)="\.\/([^"]+)"/g)].map(m => m[1]);
  featureFiles.forEach(f => assert.ok(loaded.includes(f), `${f} is loaded by index.html`));
  const at = f => loaded.indexOf(f);
  FEATURES.forEach(f => {
    assert.ok(at(`js/chronicle-${f}.js`) > at("js/chronicle-model.js"), `${f} after the model`);
    assert.ok(at(`js/chronicle-${f}-view.js`) > at("js/chronicle-views.js"), `${f} view after the registry`);
    codes.forEach(c => assert.ok(at(`locales/${f}.${c}.js`) > at(`locales/${c}.js`), `${f}.${c} after ${c}`));
    assert.ok(at(`locales/${f}.en.js`) < at("support.js"), "before the runtime");
  });
  assert.ok(at("js/chronicle-views.js") < at("support.js"));
  // Styles: Driver.js's first, then the tokens, the shared sheets and one per zone, then the features', whose rules win ties.
  const styles = loaded.filter(f => /\.css$/.test(f));
  assert.deepEqual(styles, ["vendor/driver.js/driver.css", ...SHARED_CSS, ...FEATURES.map(f => `css/${f}.css`)], "the order of the stylesheets");
});

test("7b · the shared stylesheets: every rule scoped to the page, tokens declared in css/tokens.css only, pictures that exist", () => {
  const inert = src => src.replace(/\/\*[\s\S]*?\*\//g, "");
  const known = new Set([...inert(readText("css/tokens.css")).matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
  [...SHARED_CSS, TALLER_CSS].forEach(file => {
    const src = inert(readText(file));
    assert.doesNotMatch(src, /@import/, `${file}: no chained stylesheet`);
    [...src.matchAll(/url\((["']?)(?!data:|#)([^"')]+)\1\)/g)].forEach(m => {
      assert.match(m[2], /^\.\.\/assets\//, `${file}: ${m[2]} is relative to css/`);
      assert.ok(fs.existsSync(path.join(ROOT, "css", m[2])), `${file}: ${m[2]} exists`);
    });
    // Keyframes have no selectors to scope; @media, @supports and @container headers are dropped, the rules inside checked.
    const rules = src.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "").replace(/@(media|supports|container)[^{]*\{/g, "");
    rules.split("}").map(r => r.trim()).filter(r => r.includes("{")).forEach(r => {
      const sel = r.slice(0, r.indexOf("{")).trim(); if (sel.startsWith("@")) return;
      assert.match(sel, /\.(cc|ev|tone|cat|driver)-|^(\*|html|body|#dc-root|:root|::selection)/, `${file}: "${sel}" is scoped`);
    });
  });
  // Every token used exists: declared in tokens.css, beside its use as a rule's own variable, or set inline by index.html.
  [...html.matchAll(/(--[\w-]+)\s*:/g)].forEach(m => known.add(m[1]));
  [...SHARED_CSS, TALLER_CSS, ...FEATURES.map(f => `css/${f}.css`)].forEach(file => {
    const src = inert(readText(file)), own = new Set([...src.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
    [...src.matchAll(/var\((--[\w-]+)(\s*,)?/g)].forEach(m => assert.ok(m[2] || known.has(m[1]) || own.has(m[1]), `${file}: ${m[1]} is not a token`));
  });
});

test("8 · routes, kinds, modes, favourites, section searches and search icons know the new features", () => {
  const line = name => (html.match(new RegExp(`^const ${name} = .*$`, "m")) || [""])[0];
  ["arc", "battle", "commitment"].forEach(k => {
    assert.match(line("KINDS"), new RegExp(`\\b${k}:1\\b`), `KINDS.${k}`);
    assert.match(line("FAV_KINDS"), new RegExp(`\\b${k}:1\\b`), `FAV_KINDS.${k}`);
    assert.match(line("GROUP_ICON"), new RegExp(`\\b${k}:"\\w+"`), `GROUP_ICON.${k}`);
  });
  assert.match(line("MODES"), /chronicle:\{ calendar:1 \}, characters:\{ graph:1 \}/);
  assert.match(line("FIND_STATE"), /arcs:"arcsQuery", battles:"battlesQuery"/);
  ["arcs", "battles", "now"].forEach(s => assert.match(html, new RegExp(`\\{ id:"${s}",\\s+icon:"${s}",\\s+view:true`), `section ${s}`));
  const { ICON_SHAPES } = require("../js/chronicle-icons.js");
  ["arcs", "battles", "calendar", "graph", "now"].forEach(k => assert.ok(Array.isArray(ICON_SHAPES[k]) && ICON_SHAPES[k].length, `icon ${k}`));
  assert.match(html, /<sc-if value="\{\{ md\.view \}\}">\{\{ md\.view \}\}<\/sc-if>/, "a mode replaces a section's list");
  assert.match(html, /<sc-if value="\{\{ v\.ext \}\}">\{\{ xs\.view \}\}<\/sc-if>/, "a feature's own section");
  assert.match(html, /<sc-if value="\{\{ d\.ext \}\}">\{\{ x\.view \}\}<\/sc-if>/, "a feature's own entry");
  // Each feature's block stands where the entry needs it (XB_PLACES); whatever has no place of its own still comes at the end.
  const at = html.slice(html.indexOf("const XB_PLACES = {"), html.indexOf("\n};", html.indexOf("const XB_PLACES = {")));
  const slots = new Set([...at.matchAll(/:"(\w+)"/g)].map(m => m[1]));
  ["rest", ...slots].forEach(k => assert.match(html, new RegExp(`<sc-if value="\\{\\{ xb\\.${k} \\}\\}"><div class="cc-xblocks">\\{\\{ xb\\.${k} \\}\\}</div></sc-if>`), `the place «${k}» of the features' blocks`));
  const page = k => html.slice(html.indexOf(`<sc-if value="{{ d.${k} }}">`), html.indexOf("\n        </sc-if>", html.indexOf(`<sc-if value="{{ d.${k} }}">`)));
  ["event", "session", "quest", "character", "place"].forEach(k => {
    const own = [...(at.match(new RegExp(`^  ${k}:\\{(.*)\\}`, "m")) || ["", ""])[1].matchAll(/:"(\w+)"/g)].map(m => m[1]);
    assert.ok(own.length, `${k} places blocks`);
    own.forEach(s => assert.ok(page(k).includes(`{{ xb.${s} }}`), `${k}: its page has the place «${s}»`));
  });
  assert.match(html, /const k=places\[x\.owner\]\|\|"rest"/, "a feature without a place is never left out");
  assert.ok((html.match(/\{\{ xa \}\}/g) || []).length >= 3, "actions on the event and character pages");
  const data = /const extFiles=M\.extensionFiles\?M\.extensionFiles\(\):\[\];/;
  assert.match(html, data, "the page fetches the features' files");
});

test("8b · contracts v1.5: a fixed bar with the rest under «Más», the chosen thing of a mode in view, a beat's role, a relation's kind", () => {
  const html = readText("index.html"), at = html.indexOf("const SECTIONS = ["), block = html.slice(at, html.indexOf("\n];", at));
  const ids = flag => [...block.matchAll(/\{ id:"(\w+)",[^}]*\}/g)].filter(m => !flag || m[0].includes(`${flag}:true`)).map(m => m[1]);
  assert.deepEqual(ids("tab"), ["now", "chronicle", "sessions", "quests", "characters", "map"], "the bar");
  assert.deepEqual(ids("primary"), ["now", "chronicle", "quests", "characters"], "the phones' bar, with «Más» at the end");
  assert.ok(!/isSearch|bottomNav\.splice/.test(html), "the search is at the top right on every width, never in the bar");
  for (const cls of ["cc-iconbtn cc-searchbtn", "cc-iconbtn sm cc-docsearch"]) assert.match(html, new RegExp(`<button class="${cls}" onClick="\\{\\{ onOpenSearch \\}\\}" title="\\{\\{ searchTitle \\}\\}" aria-label="\\{\\{ t\\.search\\.dialogAria \\}\\}"`), `${cls}: the top bar's and an open entry's, with a name and a title`);
  assert.match(html, /bottomNav\.push\(\{ isMore:true, label:t\("nav\.more"\), icon:ICONS\.more, current:inSheet\?"true":undefined/, "«Más» never takes a section's name; it says the current one is in it");
  assert.deepEqual(ids().filter(s => !ids("tab").includes(s) && !ids("hidden").includes(s)), ["places", "arcs", "battles"], "under «Más»");
  assert.match(html, /"data-role":ref\.role\|\|undefined/, "beats carry their role");
  assert.match(html, /reveal:\(\)=>app\._reveal\(\)/, "ui.reveal()");
  assert.match(html, /querySelector\("\[data-reveal\]"\)/);
  assert.match(html, /<sc-if value="\{\{ r\.kind \}\}">/, "a relation's kind on the person's page");
});

test("9 · the shared locale keys exist in every language, and each feature's strings have the same keys everywhere", () => {
  for (const code of codes) {
    const t = I18N.createTranslator(code), missing = [];
    ["nav.arcs", "nav.battles", "nav.now", "nav.desc.arcs", "nav.desc.battles", "nav.desc.now", "kinds.arc", "kinds.battle", "kinds.commitment",
      "person.viewGraph", "search.group.arc", "search.group.battle", "search.group.commitment", "modes.aria", "modes.chronicle", "modes.characters",
      "common.suspected", "common.nothingYet"].forEach(k => { if (t(k) === k || !t(k)) missing.push(k); });
    assert.deepEqual(missing, [], `${code}: shared keys`);
    ["nav.desc.arcs", "nav.desc.battles", "nav.desc.now"].forEach(k => assert.ok(t(k).length <= 70, `${code} ${k} is one short line`));
  }
  const keys = (o, p = "") => Object.entries(o).flatMap(([k, v]) => v && typeof v === "object" && !Array.isArray(v) && !("other" in v) ? keys(v, `${p}${k}.`) : [`${p}${k}`]).sort();
  FEATURES.forEach(f => {
    const dicts = codes.map(c => require(`../locales/${f}.${c}.js`));
    dicts.forEach((d, i) => assert.deepEqual(Object.keys(d), [f], `locales/${f}.${codes[i]}.js holds only the "${f}" namespace`));
    dicts.slice(1).forEach((d, i) => assert.deepEqual(keys(d), keys(dicts[0]), `locales/${f}.${codes[i + 1]}.js has the same keys as ${codes[0]}`));
  });
});

test("10 · feature files never read the device clock, never write HTML from strings, and style only with the theme's tokens", () => {
  FEATURES.forEach(f => [`js/chronicle-${f}.js`, `js/chronicle-${f}-view.js`].forEach(file => {
    const src = readText(file).replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(src, /\bDate\.now\b|\bnew Date\b|\bDate\(/, `${file}: dates come from the campaign calendar, never the device clock`);
    assert.doesNotMatch(src, /innerHTML|dangerouslySetInnerHTML|insertAdjacentHTML|document\.write/, `${file}: no HTML from strings`);
    assert.doesNotMatch(src, /\bfetch\(|XMLHttpRequest|localStorage|sessionStorage|indexedDB/, `${file}: data comes through the model, visit state through ui.local`);
  }));
  FEATURES.forEach(f => {
    const src = readText(`css/${f}.css`).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(src, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i, `css/${f}.css: colours only through the theme's custom properties`);
    // Texture belongs to the large, still surfaces, and the page's own (cc-page, cc-doc, popups) already carry it: a
    // feature's pieces are what lies on them, so its sheet uses the flat tokens (--popup, --card-bg…).
    assert.doesNotMatch(src, /var\(--(paper|leather|page-bg|panel-bg|popup-bg|bar-bg|float-bg)\b/, `css/${f}.css: no texture tokens in a feature stylesheet`);
    // @media / @supports / @container blocks are allowed: their headers are dropped and the rules inside are checked like any other.
    const rules = src.replace(/@(media|supports|container)[^{]*\{/g, "");
    assert.doesNotMatch(rules, /@(?!media|supports|container)[a-z-]+/i, `css/${f}.css: only @media / @supports / @container blocks`);
    rules.split("}").map(r => r.trim()).filter(Boolean).forEach(r => r.split("{")[0].split(/,(?![^(]*\))/).forEach(sel =>
      assert.match(sel.trim(), /^(\.cc-app|:where\(\.cc-app\)|\.cc-)/, `css/${f}.css: "${sel.trim()}" is scoped`)));
  });
});
