// The visual system's contracts, read from index.html and the shared stylesheets (css/): every event type has exactly one icon and a
// colour family with a token; every quest status has an icon and a tone; and there is one dark theme
// only — no light tokens, no toggle, no stored preference that could bring it back.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const { Model, I18N, ROOT, readText, sharedCss } = require("./helpers");

const Icons = require("../js/chronicle-icons.js");
const html = readText("index.html");
const drawn = shape => JSON.stringify(shape);
const css = sharedCss();

test("1 · every event type has its own icon (and no icon for a type that does not exist)", () => {
  const icons = Object.keys(Icons.EVENT_ICON_SHAPES);
  assert.deepEqual(icons.slice().sort(), Object.keys(Model.EVENT_TYPES).sort());
  const shapes = icons.map(k => drawn(Icons.EVENT_ICON_SHAPES[k]));
  assert.equal(new Set(shapes).size, shapes.length, "each type is drawn differently");
});

test("1b · every kind of place has its own icon, plus a plain marker for a place without a known kind", () => {
  const icons = Object.keys(Icons.PLACE_ICON_SHAPES);
  assert.deepEqual(icons.slice().sort(), [...Object.keys(Model.PLACE_KINDS), "place"].sort());
  const shapes = icons.map(k => drawn(Icons.PLACE_ICON_SHAPES[k]));
  assert.equal(new Set(shapes).size, shapes.length, "each kind is drawn differently");
  assert.match(html, /placeIcon\(pl\)\s+\{ return PLACE_ICONS\[pl&&pl\.kindKey\]\|\|PLACE_ICONS\.place; \}/);
  // Other planes take the arcane family's colour (a token), as "other plane" events do; the rest is gilt.
  assert.match(css, /\.cc-node-row\.is-planar \.cc-node-ico\{color:var\(--ev-arcane\);\}/);
});

test("1c · so does every kind of person (the party's members have their portraits)", () => {
  const icons = Object.keys(Icons.PERSON_ICON_SHAPES);
  assert.deepEqual(["party", ...icons].sort(), Object.keys(Model.PERSON_CATEGORIES).sort());
  assert.equal(new Set(icons.map(k => drawn(Icons.PERSON_ICON_SHAPES[k]))).size, icons.length, "each kind is drawn differently");
  assert.match(html, /personIcon\(p\)\s+\{ return PERSON_ICONS\[p&&p\.category\]\|\|PERSON_ICONS\.person; \}/);
});

test("1d · one concept, one drawing; one drawing, one concept", () => {
  const { CONCEPTS, SETS, shapeOf } = Icons;
  // Every concept has its drawing, and the page asks for it by its name.
  Object.entries(CONCEPTS).forEach(([name, c]) => {
    assert.ok(SETS[c.set] && Array.isArray(SETS[c.set][c.key]) && SETS[c.set][c.key].length, `${name} → ${c.set}.${c.key}`);
    assert.equal(shapeOf(name), SETS[c.set][c.key]);
  });
  const names = Object.keys(CONCEPTS), used = names.map(n => drawn(shapeOf(n)));
  used.forEach((d, i) => assert.equal(used.indexOf(d), i, `${names[i]} is drawn like ${names[used.indexOf(d)]}`));
  // A drawing in two sets is one concept seen from two places, the same array in both — and these are all of them.
  const all = Object.entries(SETS).flatMap(([set, shapes]) => Object.entries(shapes).map(([key, shape]) => ({ at: `${set}.${key}`, shape, d: drawn(shape) })));
  const twice = {};
  all.forEach((x, i) => { const first = all.find(y => y.d === x.d); if (first !== all[i]) { assert.equal(x.shape, first.shape, `${x.at} copies ${first.at}`); twice[first.at] = x.at; } });
  assert.deepEqual(twice, { "ICON.event": "EVENT.other", "ICON.quests": "EVENT.quest", "ICON.places": "PLACE.place", "ICON.battles": "EVENT.combat" });
  // Whatever draws an event, a state, a place or a person is a concept: nothing there is without a name.
  const named = new Set(used);
  ["EVENT", "STATUS", "PLACE", "PERSON"].forEach(set => Object.entries(SETS[set]).forEach(([k, shape]) => assert.ok(named.has(drawn(shape)), `${set}.${k} is no concept`)));
  // A name that is both a concept and a control's or a section's key is the same drawing.
  names.filter(n => SETS.ICON[n]).forEach(n => assert.equal(shapeOf(n), SETS.ICON[n], n));
  // Paths of the 24×24 box: pairs of numbers, no colour, no markup.
  all.forEach(({ at, shape }) => shape.forEach(p => assert.match(typeof p === "string" ? p : p.fill, /^M[\d\sMmLlHhVvCcSsAaZz.,-]+$/, at)));
});

test("1e · the views ask for icons by a name that exists, and nobody draws one apart", () => {
  const files = ["index.html", ...["calendar", "arcs", "battles", "graph", "now"].map(f => `js/chronicle-${f}-view.js`)];
  files.forEach(f => {
    const src = readText(f);
    [...src.matchAll(/\b(?:ui\.icon|iconOf|ui\.fact|factEl)\("(\w+)"/g)].forEach(m => assert.ok(Icons.shapeOf(m[1]), `${f}: «${m[1]}»`));
    [...src.matchAll(/\bICONS\.(\w+)/g)].forEach(m => assert.ok(m[1] === "map" || Icons.ICON_SHAPES[m[1]], `${f}: ICONS.${m[1]}`));
    [...src.matchAll(/ui\.action\([^\n]*?, "(\w+)", /g)].forEach(m => assert.ok(Icons.shapeOf(m[1]), `${f}: action «${m[1]}»`));
  });
  const map = name => Function(`return {${html.match(new RegExp(`^const ${name} = \\{([^}]*)\\}`, "m"))[1]}}`)();
  [map("GROUP_ICON"), map("FACT_ICON")].forEach(o => Object.values(o).forEach(c => assert.ok(Icons.CONCEPTS[c], `«${c}» is a concept`)));
  // What was drawn two ways: a commitment (a calendar, an hourglass), a session (a calendar, a book).
  assert.deepEqual(["commitment", "session", "battle", "arc"].map(k => map("GROUP_ICON")[k]), ["commitment", "session", "combat", "arc"]);
  assert.equal(Icons.shapeOf("commitment"), Icons.STATUS_ICON_SHAPES.pending);
  assert.ok(!/ICON_SHAPES = \{/.test(html), "the drawings live in js/chronicle-icons.js");
});

test("1f · a drawing is used for its one meaning: where each of these may stand, by the words beside it", () => {
  // concept → the words it goes with (a string's key, or the name of the text), in index.html and the features' views. An icon put
  // beside other words is a second meaning: it needs its own concept — or, if the meaning is the same, its place on this list.
  const USES = {
    page: [],                                                                       // page 666: a commitment's own icon, named by the data alone
    note: ["p.notesLabel"],
    objective: ["quest.objectives"],
    // Take the view there: the map to a place, the graph to a person, the calendar to the current day
    target: ["common.map", "common.viewOnMap", "event.openFullMap", "places.onMap", "calendar.today", "graph.card.centreHere", "graph.find.centreOn", "graph.fit"],
    open: ["event.unresolved", "session.unresolved", "recap.pending", "recap.fromEvents", "cc-arc-open-b"],      // the last: an arc's open question, under that heading
    recap: ["recap.entry", "recap.short"],
    recent: ["saved.recent", "graph.history.title", "lastChange"],
    layers: ["map.partyFilters"],
    lore: ["lore.heading"],
    legend: ["guide.tabGlossary", "modes.", "graph.legend.title", "graph.list.title"],      // marks or ties, each with its words
    effects: ["session.effects", "recap.effects"],
    decision: ["recap.decisions"],
    commitment: ["fact.commitments", "characters.inOpen", "calendar.blockH", "calendar.openH"],
  };
  const files = ["index.html", ...["calendar", "arcs", "battles", "graph", "now"].map(f => `js/chronicle-${f}-view.js`)], seen = {}, wrong = [];
  files.forEach(f => readText(f).split("\n").forEach((line, i) => {
    if (/^\s*\/\/|^const (?:PAGE_ICONS|GROUP_ICON|FACT_ICON)\b/.test(line)) return;       // a comment; the tables of names, read below and in guide.test.js
    [...line.matchAll(/\b(?:ICONS|icons)\.(\w+)|\b(?:ui\.icon|iconOf|ui\.fact|factEl)\("(\w+)"/g)].forEach(m => {
      const name = m[1] || m[2]; if (!USES[name]) return;
      // The words come right after it; a button that is its icon alone has them in its label, before.
      const after = line.slice(m.index + m[0].length, m.index + m[0].length + 110), before = line.slice(Math.max(0, m.index - 260), m.index), named = /\b\w+\.\w*[a-z]\w*/i.test(after.replace(/\b(?:h|ui|this)\.\w+/g, ""));
      (seen[name] = seen[name] || new Set()).add(f);
      if (!USES[name].some(k => after.includes(k) || (!named && before.includes(k)))) wrong.push(`${f}:${i + 1} «${name}» beside ${after.trim().slice(0, 60)}`);
    });
  }));
  assert.deepEqual(wrong, [], "an icon with a second meaning");
  assert.deepEqual(Object.keys(USES).filter(k => !seen[k]), ["page"], "every other one is in use");
  // Nobody asks for page 666's drawing under another name, and the concepts of the page's two tables keep off the list's single ones.
  assert.deepEqual(Object.entries(Icons.CONCEPTS).filter(([, c]) => c.set === "ICON" && c.key === "page").map(([k]) => k), ["page"]);
  const words = Object.values(USES).flat(); assert.equal(new Set(words).size, words.length, "one text, one icon");
});

test("2 · every event family has a colour token and a class; every type belongs to one", () => {
  const families = [...new Set(Object.values(Model.EVENT_TYPES).map(t => t.family))];
  assert.ok(families.length >= 5 && families.every(Boolean));
  for (const f of families) {
    assert.match(css, new RegExp(`--ev-${f}:#[0-9a-f]{6};`), `--ev-${f} token`);
    assert.match(css, new RegExp(`\\.ev-${f}\\{--ev:var\\(--ev-${f}\\);\\}`), `.ev-${f} class`);
  }
  const ev = Model.build({ characters: [], npcs: [], locations: [], routes: {}, quests: [], sessions: { 1: {} },
    events: [{ id: "a", session: 1, title: "A", summary: "", type: "combat" }, { id: "b", session: 1, title: "B", summary: "", type: "unheard-of" }] });
  assert.equal(ev.eventById.get("a").typeFamily, "conflict");
  assert.equal(ev.eventById.get("b").typeFamily, "neutral", "unknown types fall back to the neutral family");
});

test("1g · the emblems, the codex's second family: drawings of their own, asked for by a name that exists, never a control's", () => {
  const { EMBLEM_SHAPES, CLASS_EMBLEMS, RACE_EMBLEMS, PLACE_EMBLEMS, personEmblem, placeEmblem } = Icons, names = Object.keys(EMBLEM_SHAPES);
  // Layers of the 48×48 box, each «how path»: a wash, a body, a solid or a line; no colour, no markup; no two alike.
  names.forEach(n => EMBLEM_SHAPES[n].forEach(s => assert.match(s, /^[xbsl][\d.]* M[\d\sMmLlHhVvCcSsAaZz.,-]+$/, n)));
  assert.equal(new Set(names.map(n => EMBLEM_SHAPES[n].join("|"))).size, names.length, "one drawing each");
  // Whoever has no portrait has an emblem: by what the record names, a class or a race in its own words, else the category.
  [...CLASS_EMBLEMS, ...RACE_EMBLEMS].forEach(([re, k]) => assert.ok(re instanceof RegExp && EMBLEM_SHAPES[k], k));
  [...Object.values(PLACE_EMBLEMS), "place", ...Object.keys(Model.PERSON_CATEGORIES).filter(c => c !== "party")].forEach(k => assert.ok(EMBLEM_SHAPES[k], k));
  Object.keys(PLACE_EMBLEMS).forEach(k => assert.ok(Model.PLACE_KINDS[k], k));
  assert.deepEqual([{ category: "party", roleEn: "Wizard · Necromancy / Cleric" }, { category: "party", roleEn: "Something new" }, { category: "creature", raceEn: "blink dog" }, { category: "creature", raceEn: "" },
    { category: "deity", raceEn: "dragon god" }, { category: "deity", emblem: "feather" }, { category: "person", emblem: "no-such" }, null].map(personEmblem), ["hat", "person", "hound", "creature", "deity", "feather", "person", "person"]);
  assert.deepEqual([{ kindKey: "site" }, { kindKey: "city" }, { kindKey: "site", emblem: "temple" }, null].map(placeEmblem), ["site", "city", "temple", "place"]);
  // The published records name only emblems there are; the frame of every category is drawn, with its colour.
  ["npcs", "locations", "characters"].forEach(f => JSON.parse(readText(`data/${f}.json`)).forEach(x => assert.ok(x.emblem === undefined || EMBLEM_SHAPES[x.emblem], `${x.id}: ${x.emblem}`)));
  const frames = html.slice(html.indexOf("const FRAMES = {"), html.indexOf("const FRAME_ELS"));
  Object.keys(Model.PERSON_CATEGORIES).forEach(c => { assert.ok(css.includes(`.cat-${c}{--cat:var(--cat-${c});}`), c); if (c !== "party") assert.match(frames, new RegExp(`\\n  ${c}:`)); });
  ["index.html", ...["calendar", "arcs", "battles", "graph", "now"].map(f => `js/chronicle-${f}-view.js`)].forEach(f =>
    [...readText(f).matchAll(/\b(?:ui\.emblem|emblemOf|ui\.panelHead|panelHeadEl|emblem:)\s*\(?"(\w+)"/g)].forEach(m => assert.ok(EMBLEM_SHAPES[m[1]], `${f}: «${m[1]}»`)));
  // An unknown one is said by the validator, and never an error.
  const odd = Model.validateData({ characters: [], npcs: [{ id: "x", name: "X", emblem: "unicorn" }], locations: [], routes: {}, quests: [], sessions: {}, events: [] }).issues.filter(i => /emblem/.test(i.msg));
  assert.deepEqual(odd.map(i => i.level), ["warn"]);
});

test("2b · a colour says what it means: names over the values there are, with no hue of their own", () => {
  const tokens = readText("css/tokens.css"), names = ["danger", "urgent", "good", "info", "magic", "story", "unknown"];
  assert.deepEqual([...tokens.matchAll(/(--sem-[\w-]+):([^;]+);/g)].map(m => [m[1].slice(6), m[2]]),
    [["danger", "var(--danger)"], ["urgent", "var(--warning)"], ["good", "var(--success)"], ["info", "var(--info)"], ["magic", "var(--ev-arcane)"], ["story", "var(--gilt-pale)"], ["unknown", "var(--muted)"]]);
  names.forEach(n => assert.ok(tokens.includes(`.tone-${n}{--tone:var(--sem-${n});}`), `.tone-${n}`));
});

test("3 · every quest status tone has an icon, a token and a class (never colour alone)", () => {
  const tones = [...new Set(Object.values(Model.QUEST_STATUS).map(s => s.tone)), "other"];
  const icons = Object.keys(Icons.STATUS_ICON_SHAPES);
  for (const t of tones) {
    assert.ok(icons.includes(t), `status icon for ${t}`);
    assert.match(css, new RegExp(`\\.tone-${t}\\{--tone:var\\(`), `.tone-${t}`);
  }
  assert.match(html, /badgeIcon:this\.statusIcon\(q\.statusTone\)/, "status chips carry their icon");
  // …and in the Quests section each status is a tab with its emblem and its word, repeated by the heading of its group when
  // all are seen at once: a tile never says it by its colour alone, nor says it again (its place is for whose the quest is).
  const statuses = Object.keys(Model.QUEST_STATUS).filter(k => k !== "other"), tabs = Function(`return {${html.match(/^const QUEST_TABS = \{([^}]*)\}/m)[1]}}`)();
  statuses.concat("group", "members", "all").forEach(k => { assert.ok(Icons.EMBLEM_SHAPES[tabs[k]], `${k}: an emblem`); for (const code of ["es-AR", "en"]) assert.ok(I18N.dicts[code].quests.tab[k], `${code}: a word for ${k}`); });
  assert.equal(new Set(Object.values(tabs)).size, Object.keys(tabs).length, "one emblem each");
  const at = html.indexOf("  _buildQuests(){"), quests = html.slice(at, html.indexOf("\n  }\n", at));
  assert.ok(quests.includes("this.panelHeadEl(QUEST_TABS[s],t(`quests.tab.${s}`)"), "the group's heading: its emblem and its word");
  assert.ok(quests.includes("this.ownerFigs(own,") && quests.includes("this.ownerWords(own)"), "a tile says whose it is, as a figure and to a screen reader");
  assert.ok(!quests.includes("statusLabel"), "and does not repeat the status");
});

test("4 · one dark theme: no light tokens, no toggle, no theme strings", () => {
  for (const gone of ["theme-light", "theme-dark", "toggleTheme", "darkMode", "onThemeToggle", "t.theme.", "prefers-color-scheme"])
    assert.ok(!html.includes(gone) && !css.includes(gone), `index.html or css/ still mentions ${gone}`);
  assert.match(html, /<meta name="color-scheme" content="dark">/);
  assert.match(html, /<meta name="theme-color" content="#[0-9a-f]{6}">/);
  // The tour popover (.cc-tour, appended to <body> by Driver.js) shares the same dark tokens.
  assert.match(css, /\.cc-app,\.cc-tour\{color-scheme:dark;/);
  // The page is painted dark before any script runs (inline style in <head>, ahead of support.js) — the
  // same warm black as the desk under the pages (--app-bg), so nothing flashes when the app takes over.
  const head = html.slice(0, html.indexOf("</head>"));
  assert.ok(head.indexOf("background:#0e0d0c") >= 0 && head.indexOf("background:#0e0d0c") < head.indexOf("support.js"));
  assert.match(css, /--app-bg:radial-gradient\([^;]*#0e0d0c\);/);
  for (const code of ["en", "es-AR"]) assert.equal(I18N.dicts[code].theme, undefined, `${code}: no theme labels`);
  assert.ok(!/claro\/oscuro|light\/dark/i.test(JSON.stringify(I18N.dicts)), "the guide no longer mentions a light mode");
});

test("5 · an old light-mode preference is discarded on load", () => {
  assert.match(html, /localStorage\.removeItem\("chronicle-theme"\)/);
  assert.ok(!/Prefs\.get\("chronicle-theme"/.test(html), "the old key is never read");
});

test("6 · type filter options carry no decorative glyphs (labels only)", () => {
  assert.ok(!/ty\.glyph/.test(html));
});

// «Grimorio»: texture on the large, still surfaces only; the crimson ribbon only where something is open or saved.
const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2] }));

test("7 · textures: paper and leather are small WebP files, used through tokens, precached, dropped when saving data", () => {
  const fs = require("fs"), path = require("path"), { ROOT } = require("./helpers");
  for (const f of ["paper", "leather"]) {
    const rel = `assets/textures/${f}.webp`, b = fs.readFileSync(path.join(ROOT, rel));
    assert.equal(b.toString("ascii", 0, 4) + b.toString("ascii", 8, 12), "RIFFWEBP", `${rel} is a WebP`);
    assert.ok(b.length < 160 * 1024, `${rel} is ${Math.round(b.length / 1024)} KB`);
    assert.ok(css.includes(`--${f}:url("../${rel}")`), `--${f} token`);
    assert.ok(readText("sw.js").includes(`"${rel}"`), `${rel} is precached`);
  }
  assert.ok(css.includes("@media (prefers-reduced-data:reduce),(max-width:359px){ .cc-app,.cc-tour{--paper:none;--leather:none;} }"), "flat surfaces when saving data / smallest phones");
  // Never inside what you touch: buttons, inputs, chips, cards and plates stay flat.
  const textured = /var\(--(paper|leather|page-bg|panel-bg|popup-bg|bar-bg|float-bg)\)/;
  for (const sel of [".cc-btn", ".cc-input", ".cc-select", ".cc-chip", ".cc-pcchip", ".cc-seg", ".cc-card", ".cc-tile", ".cc-qt", ".cc-vol", ".cc-jump-i", ".cc-qa-i", ".cc-tourrow", ".cc-partyrow"]) {
    const r = rules.filter(x => x.sel === sel);
    assert.ok(r.length, `${sel} rule`);
    r.forEach(x => assert.ok(!textured.test(x.body), `${sel} stays flat`));
  }
  // No stylesheet inside <x-dc>: the runtime rewrites every " camelCase=" of that markup, a data URI's viewBox included.
  assert.doesNotMatch(html.slice(html.indexOf("<x-dc>")), /<(style|helmet)[\s>]/, "styles live in css/, not in the template");
  // …and on the leather only the covers: the bars and the controls floating over the map.
  rules.filter(x => /var\(--(bar-bg|float-bg|leather)\)/.test(x.body) && !x.sel.startsWith(".cc-app,.cc-tour"))
    .forEach(x => assert.match(x.sel, /^\.cc-(top|bottom|mapbtn|zbtn)$/, `leather on ${x.sel}`));
});

test("8 · the reading ribbon marks a state (open, current, saved), never decoration", () => {
  const withRibbon = rules.filter(x => /var\(--ribbon\)/.test(x.body) && !x.sel.startsWith(".cc-app,.cc-tour"));
  assert.ok(withRibbon.length >= 4);
  withRibbon.forEach(x => assert.match(x.sel, /is-sel|is-on|is-entry|cc-minipin/, `ribbon on ${x.sel}`));
  assert.match(css, /--ribbon:#b8404c; --ribbon-text:#e5848c;/);
});

test("9 · the illuminated initial is decoration: the paragraph keeps its whole text, the capital has empty alt text", () => {
  assert.match(html, /<p class="\{\{ e\.leadCls \}\}" data-initial="\{\{ e\.initial \}\}">\{\{ e\.summary \}\}<\/p>/);
  assert.match(css, /\.cc-lead\.drop::before\{content:attr\(data-initial\) \/ "";/);
  assert.match(css, /@supports \(content:"x" \/ ""\)\{/, "without alt text for generated content, a plain drop cap");
  assert.match(html, /initial=\/\\p\{L\}\/u\.test\(first\)\?first:""/, "only a letter goes in the box");
});

test("10 · the design system: two families, ten sizes, one letter-spacing, and every colour a token", () => {
  const bare = f => readText(f).replace(/\/\*[\s\S]*?\*\//g, ""), tokens = bare("css/tokens.css");
  const others = fs.readdirSync(path.join(ROOT, "css")).filter(f => f !== "tokens.css").map(f => `css/${f}`);
  const sizes = [...tokens.matchAll(/(--fs-[\w-]+):([\d.]+)px/g)], names = new Set(sizes.map(m => m[1]));
  assert.ok(names.size >= 5 && names.size <= 10, `${names.size} sizes`);
  sizes.forEach(m => assert.ok(+m[2] >= (m[1] === "--fs-map" ? 12 : 13), `${m[1]} is ${m[2]}px`));
  sizes.filter(m => /^--fs-(read|body)$/.test(m[1])).forEach(m => assert.ok(+m[2] >= 16, "what is read is 16px or more"));
  const spacing = [...tokens.matchAll(/--ls-[\w-]+:([\d.]+)em/g)];
  assert.ok(spacing.length <= 3 && spacing.every(m => +m[1] <= .08), "letter-spacing stays quiet");
  others.forEach(f => {
    const src = bare(f);
    // The graph writes inside an SVG of its own scale: its words are measured in the drawing's units.
    if (f !== "css/graph.css") assert.doesNotMatch(src, /font-size:\s*(?!0[;}])[\d.]/, `${f}: sizes are --fs-*`);     // 0 hides a word that only a screen reader needs
    [...src.matchAll(/font-family:([^;}]+)/g)].forEach(m => assert.match(m[1], /^(var\(--font-(ui|display)\)|inherit)$/, `${f}: ${m[1]}`));
    [...src.matchAll(/letter-spacing:([^;}]+)/g)].forEach(m => assert.match(m[1], /^(var\(--ls-[\w-]+\)|normal|0)$/, `${f}: ${m[1]}`));
    assert.doesNotMatch(src.replace(/font-variant-numeric/g, ""), /small-caps/, `${f}: no small capitals`);
    // The page's edge is painted before .cc-app, where the tokens live, exists; pictures drawn in a data URI cannot read them.
    const colours = src.replace(/html,body\{[^}]*\}/, "").replace(/url\("data:[^"]*"\)/g, "");
    assert.doesNotMatch(colours, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i, `${f}: colours are tokens`);
  });
});

test("11 · how a battle ended, and how each person came out of it, have their own tones and icons, never a quest's", () => {
  const { RESULTS, FATE_TONES } = require("../js/chronicle-battles.js"), icons = Object.keys(Icons.STATUS_ICON_SHAPES);
  const own = new Set([...Object.values(RESULTS), ...Object.values(FATE_TONES)]); own.delete("other");      // "other" = nothing recorded
  assert.ok(own.size >= 8);
  own.forEach(t => {
    assert.ok(!["active", "pending", "done", "failed"].includes(t), `${t} is a quest's`);
    assert.match(css, new RegExp(`\\.tone-${t}\\b[^{]*\\{--tone:var\\(`), `.tone-${t}`);
    assert.ok(icons.includes(t), `an icon for ${t}`);
  });
  // A victory, a defeat, a withdrawal and a fight cut short never look alike.
  assert.equal(new Set(["victory", "defeat", "retreat", "interrupted", "inconclusive"].map(r => RESULTS[r])).size, 5);
});

// Every stylesheet, the Taller's included, as rules (sharedCss() has only what is loaded at start).
const sheets = fs.readdirSync(path.join(ROOT, "css")).map(f => ({ f, src: readText(`css/${f}`).replace(/\/\*[\s\S]*?\*\//g, "") }));
const every = sheets.flatMap(({ f, src }) => [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ f, sel: m[1].trim(), body: m[2] })));

test("12 · what lies over the page is stacked by one ladder of tokens", () => {
  const z = n => { const m = css.match(new RegExp(`--z-${n}:(\\d+);`)); assert.ok(m, `--z-${n}`); return +m[1]; };
  const ladder = ["bar", "welcome", "sheet", "dialog", "search", "skip"].map(z);
  // A sheet is one step over its own backdrop, so nothing else may take that step.
  ladder.slice(1).forEach((v, i) => assert.ok(v > ladder[i], `${ladder} rises`));
  assert.ok(z("dialog") > z("sheet") + 1 && z("skip") < 10000, "under Driver.js's own layer");
  const user = { ".cc-top": "bar", ".cc-bottom": "bar", ".cc-welcome": "welcome", ".cc-sheet-back": "sheet", ".cc-overlay": "dialog", ".cc-sov": "search", ".cc-skip": "skip" };
  for (const [sel, n] of Object.entries(user)) assert.ok(every.some(r => r.sel === sel && r.body.includes(`z-index:var(--z-${n})`)), `${sel} takes --z-${n}`);
  every.forEach(r => [...r.body.matchAll(/(?:^|;)\s*z-index:\s*(-?\d+)/g)].forEach(m => assert.ok(+m[1] < 15, `${r.f} ${r.sel}: ${m[1]} is a layer over the page; use a --z-* token`)));
});

test("13 · one look for each state: chosen, disabled, pressed, dangerous", () => {
  const line = "box-shadow:inset 0 -2px 0 var(--gilt)";
  for (const sel of [".cc-seg button.is-on", ".cc-lang button.is-on"]) assert.ok(every.some(r => r.sel === sel && r.body.includes(line)), `${sel} has the gold line`);
  // Disabled is said once, for every control: half opacity.
  every.filter(r => /:disabled/.test(r.sel) && /opacity/.test(r.body)).forEach(r => { assert.equal(r.f, "base.css", `${r.sel} in ${r.f}`); assert.match(r.body, /opacity:\.5;cursor:not-allowed;/); });
  // A finger gets its answer from :active: whatever changes under the pointer changes when it is pressed too.
  const pressed = every.filter(r => r.sel.includes(":active")).map(r => r.sel).join(" , ");
  for (const c of ["cc-tab", "cc-bn", "cc-iconbtn", "cc-btn", "cc-seg button", "cc-lang button", "cc-chip", "cc-pcchip", "cc-linkbtn", "cc-act", "cc-sheet-item", "cc-hit", "cc-mapbtn", "cc-zbtn", "cc-partyrow", "cc-gchip", "cc-cal-cell", "cc-tl-row", "cc-tl-tab", "cc-mx-item"])
    assert.match(pressed, new RegExp(`\\.${c}(?![\\w-])`), `.${c} answers when pressed`);
  const danger = every.find(r => r.sel === ".cc-btn.is-danger");
  assert.ok(danger && /background:transparent/.test(danger.body), "what deletes is never solid gold");
});

test("14 · the campaign's status colours and the interface's own notices do not lend each other their names", () => {
  // --st-* is what the data records; the Taller speaks about a draft, so it takes the plain --danger, --warning, --success.
  // (.cc-tl-plot is a plot of the session, active or completed: the campaign's own state.)
  every.filter(r => r.f === "taller.css" && !/^\.cc-tl-plot(\.done)?$/.test(r.sel)).forEach(r => assert.doesNotMatch(r.body, /var\(--(st|ev)-/, r.sel));
  every.filter(r => r.sel.startsWith(".cc-banner") || r.sel.startsWith(".cc-offline")).forEach(r => assert.doesNotMatch(r.body, /--st-/, r.sel));
});

// One selector's declarations, wherever they are written (a list of selectors counts for each of them).
const bodies = sel => every.filter(r => r.sel.split(/,(?![^(]*\))/).some(s => s.trim() === sel)).map(r => r.body);
const says = (sel, re, why) => assert.ok(bodies(sel).some(b => re.test(b)), `${sel}: ${why}`);

test("15 · the offline note has a row of its own, so it never lies over a button; the welcome stays inside the page", () => {
  const areas = bodies(".cc-app").map(b => (b.match(/grid-template:([^;]+)/) || [])[1]).find(Boolean) || "";
  assert.deepEqual([...areas.matchAll(/"(\w+)"/g)].map(m => m[1]), ["top", "page", "note", "bar"]);
  for (const [sel, area] of [[".cc-top", "top"], [".cc-body", "page"], [".cc-offline", "note"], [".cc-bottom", "bar"], [".cc-welcome", "page"]]) says(sel, new RegExp(`grid-area:${area}(;|$)`), `in the row «${area}»`);
  bodies(".cc-offline").forEach(b => assert.doesNotMatch(b, /position:|z-index:/, "the note is not a layer"));
  bodies(".cc-welcome").forEach(b => assert.doesNotMatch(b, /position:fixed|--h-bottom/, "the welcome is placed in the page, not in the window"));
  // The map's zoom hint gives way to an open card, which may reach the plate's foot.
  says(".cc-mapwrap.has-popup .cc-zlabel", /display:none/, "gives way to a card");
});

test("16 · what touches the window's edges keeps clear of the notch and the home strip", () => {
  const edges = { ".cc-mx-sheet": ["left", "right", "bottom"], ".cc-offline": ["left", "right", "bottom"], ".cc-top": ["left", "right"], ".cc-zoom": ["right"], ".cc-page": ["left", "right"] };
  for (const [sel, sides] of Object.entries(edges)) for (const s of sides) says(sel, new RegExp(`env\\(safe-area-inset-${s}\\)`), `safe on the ${s}`);
  // …and no width of the window takes it back: a later rule may move them up, never set a bare side.
  for (const sel of [".cc-mx-sheet", ".cc-mapwrap.is-editing .cc-zoom", ".cc-zoom"]) bodies(sel).forEach(b => assert.doesNotMatch(b, /(?:^|;)\s*(?:left|right):\d/, `${sel}: a bare side`));
});

test("17 · with the system's own colours (forced-colors) what is chosen still looks chosen", () => {
  const forced = sheets.flatMap(({ f, src }) => [...src.matchAll(/@media \(forced-colors:active\)\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)].map(m => ({ f, src: m[1] })));
  const pair = forced.flatMap(b => [...b.src.matchAll(/([^{}]+)\{([^{}]*)\}/g)]).filter(m => /background:Highlight\b/.test(m[2]) && /color:HighlightText/.test(m[2])).map(m => m[1]).join(" , ");
  assert.match(pair, /button\[aria-pressed=true\]/, "whatever says it with aria-pressed");
  // Every other class that says it needs its own line there. Left out: a tab of the top bar (two lines under it, which the
  // system keeps), a count, and the ones that are buttons with aria-pressed already.
  const chosen = new Set(every.flatMap(r => [...r.sel.matchAll(/\.(cc-[\w-]+)(?:\.ghost)?\.(is-on|is-active)(?![\w-])/g)].filter(() => /background|box-shadow/.test(r.body) && !/::/.test(r.sel)).map(m => `${m[1]}.${m[2]}`)));
  assert.ok(chosen.size > 5, "found the chosen looks");
  [...chosen].filter(c => !/^cc-(pcchip|gchip|favbtn|mk-n|tab)\./.test(c)).forEach(c => assert.ok(pair.includes("." + c), `.${c} in the forced-colors rule`));
  assert.match(pair, /\.cc-cal-cell\.is-sel/, "the calendar's chosen day");
});

test("18 · «Sesión N» as a label has one look: 600 in the body's ink, on one line", () => {
  says(".cc-sess", /white-space:nowrap;font-weight:600;font-variant-numeric:lining-nums;color:var\(--body\)/, "the label");
  // Its two other names: at the head of a session's events in an arc or a battle, and on the calendar's folds.
  says(".cc-beats-h", /font-size:var\(--fs-sec\);font-weight:600;color:var\(--body\)/, "as the Chronicle's band (15 px)");
  says(".cc-cal-sess .cc-cal-sl", /color:var\(--body\)/, "on a fold");
  assert.match(css, /\.cc-sesshead\{[^}]*font-size:var\(--fs-sec\)/, "the Chronicle's band");
});

test("19 · notes and lines of help stop at 80 characters, whatever the page's width", () => {
  for (const sel of [".cc-graph-hint", ".cc-lore-foot", ".cc-cal-kinds", ".cc-hint>span", ".cc-bt-card .cc-cmeta", ".cc-now-src", ".cc-cal-wrote>p", ".cc-mini-cap>span", ".cc-relrow-b .cc-row-sub"]) says(sel, /(?:^|;)max-width:var\(--m-card\)/, "a line of --m-card");
  says(".cc-plot-npcs li", /max-width:calc\(var\(--m-card\) \+ 14px\)/, "beside its mark");
});

test("20 · a link alone in its line takes 44 px on a touch screen without making that line taller", () => {
  says(".cc-byline:not(.is-marked)>.cc-a", /position:relative;z-index:1;margin-block:calc\(-1\*var\(--tap-pad\)\)/, "its room lies over the lines beside it");
  says(".cc-plot-npcs li:has(>.cc-a)", /min-height:44px/, "a whole row for one link");
  says(".cc-plot-npcs li>.cc-a::after", /position:absolute;inset:0/, "the row answers for its link");
});

test("21 · every colour, size or space a page asks for exists: a name nobody defines draws nothing, in silence", () => {
  const scripts = ["index.html", ...fs.readdirSync(path.join(ROOT, "js")).map(f => `js/${f}`)].map(f => ({ f, src: readText(f).replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, "") }));
  const all = [...sheets, ...scripts], defined = new Set();
  // `--x:` in a stylesheet or an inline style, `"--x": …` in a style object.
  all.forEach(({ src }) => [...src.matchAll(/(?:^|[\s{;"'`(,])(--[a-z][\w-]*)["']?\s*:(?!["']--)/g)].forEach(m => defined.add(m[1])));
  all.forEach(({ f, src }) => [...src.matchAll(/var\((--[a-z][\w-]*)\s*([,)])/g)].forEach(m => assert.ok(defined.has(m[1]) || m[2] === ",", `${f}: ${m[1]} is not defined`)));
  // The name is written whole inside var(): one put together on the way could not be checked.
  scripts.forEach(({ f, src }) => assert.doesNotMatch(src, /var\(\$\{/, `${f}: var(\${…})`));
});

test("22 · movement: only transform and opacity; what is to be read starts from half its strength; one fade never lies under another", () => {
  const frames = sheets.flatMap(({ f, src }) => [...src.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g)].map(m => ({ f, name: m[1], body: m[2] })));
  assert.ok(frames.length > 4, "found the movements");
  frames.forEach(({ f, name, body }) => [...body.matchAll(/([\w-]+):/g)].forEach(m => assert.match(m[1], /^(transform|opacity)$/, `${f}: ${name} moves ${m[1]}`)));
  // From nothing: only what lies behind or over something in sight, and the pulse round a pin.
  assert.deepEqual(frames.filter(x => /(?<!\d)0%\{[^}]*opacity:0[;}]/.test(x.body)).map(x => x.name), ["cc-fade"], "from nothing");
  const uses = every.filter(r => /animation:[^;]*cc-fade/.test(r.body)).map(r => r.sel); assert.ok(uses.length && uses.every(s => /^\.cc-(sheet-back|map-hi)/.test(s)), `cc-fade: ${uses}`);
  assert.match(css, /@keyframes cc-fold\{0%\{transform:translateY\(\d+px\)\}\}/, "from below: never over the control just pressed");
  says(".cc-app details[open]>:not(summary)", /animation:cc-fold /, "a fold only moves: it may open inside a tab's panel, which fades");
  assert.match(html, /c\.matches\("\.cc-docbar,\.cc-leafp,:has\(\.cc-leafp\)"\)\) this\._move\(c,\[\{opacity:\.5\}/, "an entry comes in the same way, and leaves out the panel that has its own");
});
