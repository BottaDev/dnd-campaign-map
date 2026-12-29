// The characters' pages: the tabs of an entry's address, what each stands for, and ties told by what they mean.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), { spawnSync } = require("node:child_process");
const { ROOT, FROZEN, I18N, buildFrozen, buildReal, readText } = require("./helpers.js");
const { loadFeatures } = require("../tools/feature-modules.js");
loadFeatures();
const M = require("../js/chronicle-model.js"), G = require("../js/chronicle-graph.js"), { EMBLEM_SHAPES } = require("../js/chronicle-icons.js");
const html = readText("index.html");

// The page's own constants and routing, as written in index.html.
const grab = name => { const at = html.indexOf(`const ${name} = {`); assert.ok(at > 0, name); return new Function(`return ${html.slice(html.indexOf("{", at), html.indexOf("};", at) + 1)};`)(); };
const ENTRY_TABS = grab("ENTRY_TABS"), TAB_EMBLEM = grab("TAB_EMBLEM"), TIE_EMBLEM = grab("TIE_EMBLEM"), XB_PLACES = grab("XB_PLACES");
const routing = () => {
  const src = html.slice(html.indexOf("function parseHash(hash){"), html.indexOf("\n", html.indexOf("const entryHash = ")));
  return new Function("SECTION_IDS", "KINDS", "MAP_KINDS", "TALLER_KINDS", "MODES", "ENTRY_TABS", "enc", "HOME", `${src}\n; return { parseHash, routeHash, entryHash };`)(
    ["now", "chronicle", "quests", "characters", "map", "taller"], { event: 1, quest: 1, character: 1, place: 1 }, { at: 1, edit: 1 }, { tab: 1, character: 1 }, { characters: { graph: 1 } }, ENTRY_TABS, encodeURIComponent, "now");
};

test("1 · a tab is the fourth part of a character's address: it goes and comes back whole; anything else adds nothing", () => {
  const { parseHash, routeHash, entryHash } = routing();
  for (const tab of ENTRY_TABS.character) for (const section of ["characters", "quests", "map"]) {
    const r = parseHash(`#/${section}/character/sorfon/${tab}`);
    assert.equal(r.tab, tab); assert.equal(routeHash(r), `#/${section}/character/sorfon/${tab}`, "round trip");
    assert.equal(entryHash(r), `#/${section}/character/sorfon`, "the entry itself, whatever tab is open");
  }
  // The summary has no address of its own; an unknown tab, another kind's page and the Taller have none.
  for (const h of ["#/characters/character/sorfon", "#/characters/character/sorfon/summary", "#/characters/character/sorfon/nope", "#/characters/character/sorfon/toString"]) {
    const r = parseHash(h); assert.ok(!r.tab, h); assert.equal(routeHash(r), "#/characters/character/sorfon");
  }
  assert.ok(!parseHash("#/quests/quest/temple/history").tab); assert.ok(!parseHash("#/taller/character/sorfon/quests").tab);
  assert.deepEqual(parseHash("#/characters/graph/sorfon"), { section: "characters", kind: null, id: null, mode: "graph", modeId: "sorfon" }, "a section's mode is what it was");
});

test("2 · every tab has its emblem and its name in both languages, and the features' blocks stand in one of them", () => {
  for (const id of ENTRY_TABS.character) {
    assert.ok(EMBLEM_SHAPES[TAB_EMBLEM[id]], `${id}: emblem`);
    for (const code of ["en", "es-AR"]) assert.ok(I18N.get(require(`../locales/${code}.js`), `person.tab.${id}`), `${code}: person.tab.${id}`);
  }
  Object.entries(XB_PLACES.character).forEach(([feature, tab]) => assert.ok(ENTRY_TABS.character.includes(tab), `${feature} → ${tab}`));
});

test("3 · ties by what they mean: every kind of relation belongs to a group, and every group has a name and an emblem", () => {
  Object.entries(G.RELATION_TYPES).forEach(([type, x]) => assert.ok(G.GROUPS.includes(x.group), `${type}: ${x.group}`));
  assert.equal(G.RELATION_TYPES.unknown.group, "other", "nobody recorded what it is: no guess");
  assert.deepEqual(Object.keys(TIE_EMBLEM).sort(), [...G.GROUPS].sort());
  G.GROUPS.forEach(g => { assert.ok(EMBLEM_SHAPES[TIE_EMBLEM[g]], g);
    for (const code of ["en", "es-AR"]) assert.ok(require(`../locales/graph.${code}.js`).graph.group[g], `${code}: graph.group.${g}`); });
});

test("4 · ties by what they mean: all of somebody's, each once, the party first, in the log's words; nothing that is not recorded", () => {
  for (const m of [buildFrozen(), buildReal()]) m.people.forEach(p => {
    const groups = G.relationGroups(m, p.id), ties = groups.flatMap(g => g.ties);
    assert.equal(ties.length, p.relations.length + p.factionIds.length + p.memberIds.length, `${p.id}: as many as recorded`);
    assert.equal(new Set(ties.map(x => x.edge.id)).size, ties.length, `${p.id}: each once`);
    assert.deepEqual(groups.map(g => g.id), G.GROUPS.filter(g => groups.some(x => x.id === g)), `${p.id}: the groups in their order, none empty`);
    groups.forEach(g => { const pc = g.ties.map(x => m.personById.get(x.personId).kind === "pc"); assert.deepEqual(pc, [...pc].sort((a, b) => b - a), `${p.id} ${g.id}: the party first`);
      g.ties.forEach(x => { assert.equal(G.RELATION_TYPES[x.edge.type].group, g.id); if (x.label) assert.ok(p.relations.some(r => r.id === x.personId && r.label === x.label), `${p.id} → ${x.personId}: ${x.label}`); }); });
  });
  assert.deepEqual(G.relationGroups(buildFrozen(), "nobody"), []);
});

test("5 · the page asks for a tab's content only when it is open, and the Taller's preview for all of it, without a strip", () => {
  assert.match(html, /const vm=this\._personVm\(p,r\.tab\|\|"summary"\)/, "the tab of the address");
  assert.match(html, /shown=k=>!vm\.shows\|\|vm\.shows\.includes\(k\)/, "the features' blocks too");
  assert.match(html, /whole=tab===undefined\|\|tabs\.length<2/, "no tab asked for: everything, one part under another");
  assert.match(readText("js/chronicle-taller.js"), /_personVm\(\s*\w+(\.\w+|\([^)]*\))*\s*\)/, "the preview names no tab");
  assert.equal(M.peer("graph").relationGroups, G.relationGroups, "the page reads the groups from the graph feature");
});

test("6 · a portrait's file: a square WebP, large enough, light, with who made it; anything else is said, and only a missing file is an error", () => {
  const { webpSize, portraitIssues } = require("../tools/portrait.js");
  // The first bytes of each kind of WebP, as many bytes as asked.
  const webp = (kind, w, h, bytes = 4096) => { const b = Buffer.alloc(bytes); b.write("RIFF", 0, "latin1"); b.write("WEBP", 8, "latin1"); b.write(kind, 12, "latin1");
    if (kind === "VP8X") { b.writeUIntLE(w - 1, 24, 3); b.writeUIntLE(h - 1, 27, 3); } else if (kind === "VP8L") { b[20] = 0x2f; b.writeUInt32LE((((h - 1) << 14) | (w - 1)) >>> 0, 21); } else { b[23] = 0x9d; b[24] = 1; b[25] = 0x2a; b.writeUInt16LE(w, 26); b.writeUInt16LE(h, 28); }
    return b; };
  for (const kind of ["VP8 ", "VP8L", "VP8X"]) { assert.deepEqual(webpSize(webp(kind, 512, 384)), { width: 512, height: 384 }, kind); assert.deepEqual(portraitIssues(webp(kind, 256, 256), "Ana, CC BY 4.0"), [], `${kind}: nothing to say`); }
  assert.equal(webpSize(fs.readFileSync(path.join(ROOT, "assets/icon-bund-der-vier.png"))), null);
  const says = (b, credit) => portraitIssues(b, credit).map(x => /not a WebP|square|blurred|weighs|portraitCredit/.exec(x)[0]);
  assert.deepEqual(says(webp("VP8 ", 300, 400), "Ana"), ["square"]); assert.deepEqual(says(webp("VP8 ", 200, 200), "Ana"), ["blurred"]);
  assert.deepEqual(says(webp("VP8 ", 256, 256, 41 * 1024), "Ana"), ["weighs"]); assert.deepEqual(says(webp("VP8 ", 256, 256), "  "), ["portraitCredit"]);
  assert.deepEqual(says(Buffer.from("GIF89a"), ""), ["not a WebP", "portraitCredit"]);
  // The validator itself, on a copy of the frozen campaign.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "chronicle-portrait-")), run = change => { const npcs = JSON.parse(fs.readFileSync(path.join(FROZEN, "npcs.json"), "utf8")); Object.assign(npcs.find(p => p.id === "pike"), change); fs.writeFileSync(path.join(dir, "npcs.json"), JSON.stringify(npcs));
    const r = spawnSync(process.execPath, [path.join(ROOT, "tools", "validate-data.js"), "--data", dir], { encoding: "utf8" }); return [r.status, r.stdout + r.stderr]; };
  try {
    fs.cpSync(FROZEN, dir, { recursive: true });
    const [ok, said] = run({ portrait: "assets/icon-bund-der-vier.png" }); assert.equal(ok, 0, "advice only"); assert.match(said, /"pike": portrait .* is not a WebP image/); assert.match(said, /has no portraitCredit/);
    const [bad, lost] = run({ portrait: "assets/portraits/nobody.webp", portraitCredit: "Ana" }); assert.equal(bad, 1); assert.match(lost, /"pike": portrait .* not found/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("7 · a portrait lies over what stands for somebody without one, everywhere; a member of the party keeps their symbol where they are small", () => {
  assert.match(html, /picOf\(p,big\)\s*\{ return !p\?"":p\.kind==="pc"&&!big\?p\.sealImg\|\|"":p\.portrait\|\|p\.sealImg\|\|""; \}/);
  assert.match(html, /FRAME_ELS\[cat\],em==="person"\?h\("span",\{className:"cc-fig-i"\},this\.letters\(p\)\):emblemOf\(em\),img,mark/, "the frame and what is in it, then the picture");
  for (const f of ["index.html", "js/chronicle-taller.js", "js/chronicle-graph-view.js"]) assert.ok(!/(?<!p\.)\bportrait:\s*"assets/.test(readText(f)), `${f}: no picture is named by the code`);
  const m = buildReal(); m.people.filter(p => p.portrait).forEach(p => assert.ok(fs.existsSync(path.join(ROOT, p.portrait)), `${p.id}: ${p.portrait}`));
});
