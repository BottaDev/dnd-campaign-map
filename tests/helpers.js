// Shared fixtures for the unit tests (node --test). Small synthetic campaigns keep each rule visible. Two whole ones:
//   • the published campaign (data/*.json): loadRealData / loadContent / buildReal — only for rules that hold whatever
//     is logged next (references, order, coverage), never for what it says today;
//   • the frozen campaign (tests/fixtures/campaign-17: data/ as it was after session 17, never updated):
//     loadFrozenData / loadFrozenContent / buildFrozen — for anything that names an entry, a count, a day or a state.
// tests/new-session.test.js runs the suite with one more session in the published campaign (CHRONICLE_DATA = its folder).
"use strict";
const fs = require("fs");
const path = require("path");
const Model = require("../js/chronicle-model.js");
const MapL = require("../js/chronicle-map.js");
const I18N = require("../js/i18n.js");
I18N.register("en", require("../locales/en.js"));
I18N.register("es-AR", require("../locales/es-AR.js"));

const ROOT = path.resolve(__dirname, "..");
const DATA = path.resolve(process.env.CHRONICLE_DATA || path.join(ROOT, "data"));
const FROZEN = path.join(__dirname, "fixtures", "campaign-17");
// "data/…" is the published campaign's folder, wherever it is.
const fileOf = rel => (rel.startsWith("data/") ? path.join(DATA, rel.slice(5)) : path.join(ROOT, rel));
const readJson = rel => JSON.parse(fs.readFileSync(fileOf(rel), "utf8"));
// Source text with LF line ends: on Windows checkouts (core.autocrlf) the files are CRLF on disk,
// and the tests read index.html by its lines.
const readText = rel => fs.readFileSync(fileOf(rel), "utf8").replace(/\r\n/g, "\n");

// The shared stylesheets in the order index.html loads them (after Driver.js's, before the features' css/<feature>.css);
// the Taller's comes with its scripts, on demand.
const SHARED_CSS = ["tokens", "base", "sections", "lists", "entry", "people", "map", "overlays"].map(f => `css/${f}.css`), TALLER_CSS = "css/taller.css";
const sharedCss = () => [...SHARED_CSS, TALLER_CSS].map(readText).join("\n");

const PCS = [
  { id: "ayante", name: "Ayante", color: "#3D3830" },
  { id: "ereldra", name: "Ereldra", color: "#474B68" },
  { id: "mortis", name: "Mortis", color: "#858590" },
  { id: "sorfon", name: "Sorfon", color: "#C49B6A" },
];

// ev("id", ["ayante"], { xp, yp, questIds, … })
const ev = (id, characterIds, extra) => ({ id, session: 1, campaignDay: 1, title: `Event ${id}`, summary: `Summary ${id}`, characterIds, ...(extra || {}) });

function campaign(events, more) {
  return Model.build({
    characters: PCS, npcs: [], locations: [], routes: {},
    sessions: { 1: { title: "One", playedOn: "2026-01-01" }, 2: { title: "Two", playedOn: "2026-01-08" } },
    quests: [{ id: "q1", title: "Quest one", status: "active", sessions: [1, 2] }, { id: "q2", title: "Quest two", status: "completed", sessions: [1, 2] }],
    events, ...(more || {}),
  });
}

// Every file the page fetches: the base ones and the features' optional ones (Model.extensionFiles(): commitments, arcs, battles).
const loadFrom = dir => Object.fromEntries(["characters", "routes", "events", "sessions", "quests", "npcs", "locations", "lore", ...Model.extensionFiles()]
  .map(n => [n, JSON.parse(fs.readFileSync(path.join(dir, `${n}.json`), "utf8"))]));
const contentFrom = (dir, code) => JSON.parse(fs.readFileSync(path.join(dir, "i18n", `${code}.json`), "utf8"));
const loadRealData = () => loadFrom(DATA), loadContent = code => contentFrom(DATA, code);
const loadFrozenData = () => loadFrom(FROZEN), loadFrozenContent = code => contentFrom(FROZEN, code);
const buildFrom = (dir, locale) => Model.build(loadFrom(dir), { locale, t: I18N.createTranslator(locale), translations: { "es-AR": contentFrom(dir, "es-AR") },
  searchTs: I18N.LOCALES.map(l => I18N.createTranslator(l.code)) });
const buildReal = locale => buildFrom(DATA, locale), buildFrozen = locale => buildFrom(FROZEN, locale);

const ids = list => list.map(e => e.id);

module.exports = { Model, MapL, I18N, ROOT, DATA, FROZEN, PCS, ev, campaign, loadRealData, loadContent, buildReal, loadFrozenData, loadFrozenContent, buildFrozen, readJson, readText, SHARED_CSS, TALLER_CSS, sharedCss, ids };
