# Architecture

How Crónica de Exandria is built: a static single-page app with no backend and no build step, whose content is JSON in the repository and whose only "server" is GitHub Pages. This document covers the folder structure, the modules, routing, state, local persistence, the service worker and how the Taller del Cronista fits in without a backend.

← [Back to the README](../README.md) · Related: [Data model](data-model.md) · [Map system](map-system.md) · [Development](development.md) · [`CLAUDE.md`](../CLAUDE.md) (working notes for Claude Code)

**Contents:** [Overview](#overview) · [Repository layout](#repository-layout) · [How the page starts](#how-the-page-starts) · [Modules](#modules) · [The Design Component](#the-design-component) · [Navigation and routes](#navigation-and-routes) · [State and rendering](#state-and-rendering) · [Local persistence](#local-persistence) · [Internationalisation](#internationalisation) · [Campaign features (extensions)](#campaign-features-extensions) · [Guided tours](#guided-tours) · [The Taller del Cronista](#the-taller-del-cronista) · [Service worker and offline](#service-worker-and-offline) · [Static publishing](#static-publishing) · [Security notes](#security-notes) · [Design decisions](#design-decisions)

## Overview

```mermaid
flowchart LR
  subgraph repo["Repository, served by GitHub Pages"]
    data["data/*.json<br/>data/i18n/es-AR.json"]
    code["index.html · js/ · locales/<br/>support.js · vendor/"]
    swf["sw.js · manifest.webmanifest"]
  end
  subgraph browser["Visitor's browser"]
    model["ChronicleModel.build()<br/>one linked model per language"]
    ui["Design Component<br/>React 18 through dc-runtime"]
    caches[("Cache Storage<br/>offline copy")]
    local[("localStorage · sessionStorage<br/>preferences, favourites")]
    idb[("IndexedDB<br/>Taller drafts")]
  end
  data -- "fetch at runtime" --> model --> ui
  code --> ui
  swf -. "network first, saved copy offline" .-> caches
  ui --- local
  ui -. "only in the Taller" .- idb
```

- **Static files only.** `index.html` plus plain scripts; nothing to compile. React 18.3.1 comes from unpkg (with Subresource Integrity) and the fonts from Google Fonts.
- **Content is data.** Every session, event, quest, person and place lives in `data/*.json`; the page fetches it and builds a linked model in the browser.
- **No backend.** There is no server code, database, account or API. Personal state (preferences, favourites, history, Taller drafts) stays in the visitor's browser.
- **Publishing is a commit.** A change reaches readers only when it is committed to `main` and GitHub Pages serves it.

## Repository layout

```
index.html               the app: template, styles and Component logic (a dc-runtime Design Component)
support.js               generated dc-runtime bundle that loads React — do not edit
js/chronicle-icons.js    every icon's drawing, and which one stands for what
js/chronicle-model.js    data layer: normalisation, translations, links, filters, searches, validation
js/chronicle-map.js      map geometry: route lines, pins per coordinate, zoom-dependent groups
js/chronicle-library.js  favourites + recently viewed (localStorage)
js/chronicle-tour.js     guided tours: steps, versioned onboarding flags, the Driver.js runtime
js/chronicle-editor.js   the Taller's data core (no DOM): coordinates, drafts, conflicts, export, storage
js/chronicle-taller.js   the Taller del Cronista and the map editor's panel (UI), loaded on demand
js/chronicle-views.js    the registry the campaign features' views plug into
js/chronicle-<f>.js      a campaign feature's pure module (calendar, arcs, battles, graph, now)
js/chronicle-<f>-view.js its view: section, mode, detail page, blocks (browser only)
css/<f>.css              its stylesheet (Grimorio tokens only)
css/{tokens,base,sections,lists,entry,people,map,overlays}.css
                         the shared stylesheets; taller.css loads on demand
js/i18n.js               translation function t(), plural forms, language preference
locales/en.js, es-AR.js  interface strings, one dictionary per language (same keys)
locales/<f>.*.js         a feature's strings, one namespace, merged into the dictionaries
locales/taller.*.js      the Taller's strings, loaded with it and merged into the dictionaries
vendor/driver.js/        Driver.js 1.8.0 (MIT), unchanged npm copy: the tours' highlight and popover
sw.js                    service worker: the offline copy
manifest.webmanifest     web app manifest (name, icons, dark colours)
data/                    campaign content (see data-model.md)
assets/                  map images, portraits, party seal, app icons, textures (assets/textures/)
tools/                   validate-data.js, apply-draft.js, feature-modules.js, make-icons.mjs, make-textures.mjs
tests/                   unit tests (node --test) and real-browser checks (tests/browser/)
docs/                    this documentation and its screenshots (docs/images/); docs/plans/ the features' plans and contracts
.claude/launch.json      the local server used by Claude Code's preview
```

`node_modules/` and `test-results/` are git-ignored; GitHub Pages never needs them.

**Assets:**

| File | Use |
|---|---|
| `assets/exandria-map.jpeg` | The full-resolution map (8100×5400, ~15 MB), loaded only when the zoomed map needs it; never stored offline. |
| `assets/exandria-map-preview.jpeg` | A 2400×1600 copy for the map's first paint, the mini-maps and offline. |
| `assets/icon-{ayante,ereldra,mortis,sorfon}.jpeg` | Round portraits of the party members. |
| `assets/icon-bund-der-vier.png` | The shared seal for events involving several party members. |
| `assets/app-icon.svg` (+ `app-icon-180/192/512.png`, `app-icon-maskable-512.png`) | The app icon and favicon; the PNGs are rendered from the SVG. |
| `assets/textures/paper.webp`, `leather.webp` | The Grimorio's page and cover textures. |

## How the page starts

1. `index.html` registers `sw.js` (on `http(s)` only), links the stylesheets in `<head>` (Driver.js's, then `css/{tokens,base,sections,lists,entry,people,map,overlays}.css`, then the features' `css/<f>.css`) and loads the scripts, in order: `js/chronicle-icons.js`, `js/chronicle-model.js`, the features' pure modules (`js/chronicle-{calendar,arcs,battles,graph,now}.js`), `js/chronicle-views.js`, the features' views (`js/chronicle-<f>-view.js`), `js/chronicle-map.js`, `js/chronicle-library.js`, Driver.js, `js/chronicle-tour.js`, `js/i18n.js`, `locales/en.js`, `locales/es-AR.js`, the features' locales (`locales/<f>.<code>.js`) and finally `support.js`.
2. `support.js` (the dc-runtime) loads React and ReactDOM 18.3.1 from unpkg, parses the `<x-dc>` template and the `<script type="text/x-dc">` logic block, and mounts the Component.
3. `componentDidMount()` fetches the data: `characters`, `routes`, `events`, `sessions`, `quests` (required), `npcs`, `locations`, `lore` and the features' files (`ChronicleModel.extensionFiles()`: `commitments`, `arcs`, `battles`) (optional; a 404 means "none") and `data/i18n/es-AR.json` (always loaded, so search works in both languages).
4. `this.model = this._modelFor(lang)` builds the linked model for the current language (one cached model per language), the features' `build` hooks included. Data-quality issues are logged to the console as warnings.

Locale files are scripts, not JSON, so even the first loading or error message is already translated. Opening `index.html` through `file://` fails at step 3 (browsers block `fetch` there), which is why the app must be served over HTTP.

## Modules

| Module | Global | Responsibility |
|---|---|---|
| `js/chronicle-icons.js` | `ChronicleIcons` | Pure data: the five sets of drawings (`ICON_SHAPES`, `EVENT_ICON_SHAPES`, `STATUS_ICON_SHAPES`, `PLACE_ICON_SHAPES`, `PERSON_ICON_SHAPES`; `SETS`) and `CONCEPTS`, concept → `{set, key}`; `find(name)`, `shapeOf(name)` ([design system](DESIGN_SYSTEM.md#icons)). |
| `js/chronicle-model.js` | `ChronicleModel` | Pure data, no DOM. `build(raw, { locale, t, translations, searchTs })` normalises the files (legacy records included), overlays the translation for the locale (English fallback per field), builds the linked model (`events`, `sessions`, `quests`, `people`, `places` + `…ById` maps and reverse indexes, `routeById`, `issues`). Also: filters (`filterEvents`, `FILTER_PREDICATES`, the party filter), the universal search (`searchAll`) and the section searches (`findSessions`, `findQuests`, `findPeople`, `excerpt`; `findEvents` = why the Chronicle's text filter shows each event), presentation order (`chronicleGroups`, `sessionListItems`, preferences), the turning points (`turningPoints`: the events an arc or a battle records as one, never a role worked out from an event's type), the places index (`placeIndex`, `placeTreeView`, `revealPlace`), the recap (`latestSession`, `recapOf`), shorter texts (`firstClause`, `classOf`), lore (`normalizeLore`), `safeExternalUrl`, vocabularies (`EVENT_TYPES`, `QUEST_STATUS`, `PERSON_CATEGORIES`, `PLACE_KINDS`, `LORE_FACTS`), `validateData`, and the features' registry (`use`, `peer`, `extensions`, `extensionFiles`; `findIn`, `numberQuery`, `CERTAINTY`, `DATE_PRECISION` shared with them). **Relationship logic belongs here, not in `index.html`.** |
| `js/chronicle-map.js` | `ChronicleMap` | Map geometry, no DOM ([map system](map-system.md)). |
| `js/chronicle-library.js` | `ChronicleLibrary` | Favourites (newest first) and recently viewed (20 kept, 5 shown, no consecutive duplicates) as `{kind, id}` references; corrupt data reads as empty; blocked or full storage falls back to memory. |
| `js/chronicle-tour.js` | `ChronicleTour` | The guided tours ([below](#guided-tours)). |
| `js/i18n.js` | `ChronicleI18n` | `createTranslator(code)` → `t(key, params)`; `extend()` merges the Taller's and the features' strings. |
| `js/chronicle-editor.js` | `ChronicleEditor` | The Taller's data core, no DOM — also used in Node by `tools/apply-draft.js` and the tests. |
| `js/chronicle-taller.js` | `ChronicleTaller` | The Taller's UI and the map editor's panel and layer, as React elements through `h()`. |
| `js/chronicle-views.js` | `ChronicleViews` | The registry the features' views plug into ([below](#campaign-features-extensions)). |
| `js/chronicle-{calendar,arcs,battles,graph,now}.js` | `ChronicleCalendar`, `ChronicleArcs`, `ChronicleBattles`, `ChronicleGraph`, `ChronicleNow` | The campaign features' pure modules, no DOM; each registers with `ChronicleModel.use` ([below](#campaign-features-extensions)). |
| `js/chronicle-<f>-view.js` | — | Each feature's view, registered with `ChronicleViews.register`; browser only. |
| `index.html` | — | Template + CSS + the `Component`: routing, view-model builders, the map viewport, overlays. **No visible text is hard-coded**: template strings are `{{ t.section.key }}`, code strings `this.t("section.key", params)`. |

The pure modules use a UMD wrapper (`module.exports` in Node, a `window` global in the browser), which is what lets `node --test` and the tools run the page's own logic.

## The Design Component

`index.html` is a single *Design Component* rendered by the dc-runtime (`support.js`):

- `<x-dc>` wraps the whole template; the runtime replaces it with a React root.
- `{{ expr }}` interpolates values returned by `renderVals()`; `<sc-for list="{{ … }}" as="item">` and `<sc-if value="{{ … }}">` become React elements.
- `<helmet>` injects tags into `<head>`. The styles do not use it: they are plain stylesheets in `css/`, linked in `<head>`, so the first paint already has them ([Where the styles live](DESIGN_SYSTEM.md#where-the-styles-live)).
- `<script type="text/x-dc" data-dc-script>` defines `class Component extends DCLogic` with `renderVals()`, `setState()` (applied synchronously), `componentDidMount()`, `componentDidUpdate()`, `componentWillUnmount()`.

`support.js` is generated from a separate `dc-runtime` repository that is not part of this one (`cd dc-runtime && bun run build`); never edit it by hand. The runtime's gotchas (template images and `loading="lazy"`, `<option>` lists built in JS, `:where(.cc-app)` base selectors, the camelCase attribute encoding of the template) are listed in [`CLAUDE.md`](../CLAUDE.md#dc-runtime-concepts).

## Navigation and routes

Navigation uses hash routes — `#/<section>[/<kind>/<id>[/<tab>]]`, or `#/<section>/<mode>[/<arg>]` for a section's other view — which work on GitHub Pages from a project sub-path without any server configuration. `parseHash` / `routeHash` convert between hashes and `{ section, kind, id, tab?, mode?, modeId? }`; `entryHash(r)` is the entry without its tab — what the lists' marks, the focus and the change of entry go by.

| Route | Opens |
|---|---|
| `#/` or an unknown section | The home, *Now* (`HOME` in `index.html`; also the brand's link and the manifest's `start_url`). |
| `#/chronicle`, `#/sessions`, `#/quests`, `#/characters`, `#/places`, `#/map` | The six base sections. |
| `#/arcs`, `#/battles`, `#/now` | The features' sections (`view: true` in `SECTIONS`): offered only while the view's `has(model)` is true; the URL always works. |
| `#/chronicle/calendar[/<key>]`, `#/characters/graph[/<id>]` | A section's other view (`MODES`): the calendar (`d0040` a day, `m0867-01` a month; anything else asks for nothing: the calendar opens on the current date) and the relationship graph (centred on a person). `parseHash` returns `{ section, mode, modeId }`; `state.modes[section]` keeps the mode while an entry is open beside it (≥ 1024 px, the mode stays on the left page); a bare section route returns to the list. |
| `#/<section>/<kind>/<id>` with kind `event`, `session`, `quest`, `character`, `place` — or the features' `arc`, `battle`, `commitment` (`ChronicleViews.detailOf`) | An entry in the reading pane, beside the list (≥ 1024 px) or full screen. The section stays in the URL, so links inside an entry keep you in that section (e.g. `#/map/session/8` = map + session log beside it). |
| `#/<section>/character/<id>/<tab>` | A tab of a character's page (`ENTRY_TABS`, stable English ids). `parseHash` adds `tab` only when the kind has it and the section is not the Taller; the summary has none, and one this person has nothing for falls back to it when drawn. Choosing a tab replaces the hash (`_openTab`): Back leaves the entry. |
| `#/<section>/recap/<n>` | *Previously on…* for session `n`. |
| `#/map/at/<eventId>`, `#/map/near/<placeId>`, `#/map/edit…` | Map-only routes ([map system](map-system.md#map-urls)). |
| `#/saved` | Favourites and history (hidden section: the top-bar star or *More*). |
| `#/taller`, `#/taller/tab/<tab>`, `#/taller/<kind>/<id>` | The Taller del Cronista (hidden section, reached from the help). Tabs: `home`, `sessions`, `events`, `quests`, `characters`, `places`, `map`, `draft`. |

- `navigate(hash, { replace })` changes the route; `_routeChanged` keeps a stack to know whether the in-app **Back** can use `history.back()`. The page numbers its own history entries (`history.state.ccStep`), so an entry the visitor comes back to is told apart from the same address opened again, also after a reload; `_afterRoute` restores the list scroll of each view (`_viewKey`: a section's list or its mode) and per-route detail scroll, keeps the open card visible, syncs the map and names the tab (`_docTitle`: *entry or section — Crónica de Exandria*).
- `isEntryRoute(r)` — a public entry route, never a Taller route — decides the reading pane, focus, recently viewed and the favourite star. Taller routes never open the public pane, history or favourites.
- **The language is never in the URL**: a shared link works for everyone, in their own language.
- **Focus follows the reader's hand.** `_onModality` records whether the last input was the keyboard (or a click without a pointer, as screen readers send) in `_byKey`; `_afterRoute` then focuses an opened entry's heading on every screen, and `_focusRow` gives the focus back to the entry's row when it closes. A mouse on a wide screen moves nothing; tours keep their own focus.
- **Overlays are dialogs, not routes.** The help centre and the universal search each own one same-URL history entry, so Back (or Android's back gesture) closes them; following a link from inside replaces that entry with the destination; any route change closes them. A reload closes them too, and the page then steps back over the entry they left, so the next Back is never an empty one. Focus is kept on open, trapped inside and restored on close.

## State and rendering

- Component state holds the route, filters, the map view, open panels, overlays and per-visit UI state (section searches, folded places, the quest status, sections' modes, the features' `local` state). `setState` is synchronous; callbacks run after commit.
- `renderVals()` builds only the visible section. View-model builders: `_buildChronicle`, `_buildSessions`, `_buildQuests`, `_buildPeople`, `_buildPlaces`, `_buildDetail` (→ `_eventVm`, `_sessionVm`, `_questVm`, `_personVm`, `_placeVm`, `_loreVm`), `_buildMap`, `_buildSearch`, `_buildHelp`, `_buildWelcome`.
- **Memoisation:** returning the *same* React element lets React skip a subtree, so the map's route SVG, the pins and the reading pane are memoised (`this._memo`) and panning or zooming does not rebuild them. The pane's key includes the section's mode, so a feature's detail pages and blocks must be pure of `(model, id/entity)`.
- **Features' slots:** `_sectionShown` / `_buildExtSection` (a feature's section), `_modeVm` (a section's mode switch and current mode), `_extSlot` (blocks and actions on an entry page), each call guarded by `_run` ([below](#campaign-features-extensions)).
- **Language switch:** `setLang(code)` swaps the translator and the model (`_modelFor`), updates `<html lang>` and the title, and re-renders in place — route, filters, scroll and map view are kept.

## Local persistence

Nothing personal leaves the browser. What is kept, and where:

| Storage | Key | Content |
|---|---|---|
| `localStorage` | `chronicle-lang` | Interface language (`es-AR` by default, or `en`). |
| `localStorage` | `chronicle-prefs` | Chronicle grouping and orders (`groupBy`, `chronicleOrder`, `sessionsOrder`) and how much every list says (`view`: `compact`, the default, or `detailed`; `state.density` in the page), and how the Characters are seen, a choice of their own (`people`: `auto`, `gallery`, `list` or `detailed`; settled once by `migratePrefs`), written only when the visitor picks them, so defaults are never frozen — and every time they do, also the option already lit: another tab may have stored a different one. |
| `localStorage` | `chronicle-favorites`, `chronicle-recent` | Favourites and recently viewed, stored as `{ v: 1, items }`. |
| `localStorage` | `chronicle-tour-version`, `chronicle-tour-completed`, `chronicle-tour-invite` | Onboarding flags: the version they refer to (`3`), the completed tours (`["main","map","search"]`), the dismissed welcome (`dismissed`). |
| `localStorage` | `chronicle-docs` | Legacy per-event title/summary overrides (`DocsStore`), still read if present; no current screen writes them. |
| `sessionStorage` | `chronicle-filters` | The Chronicle and map filters, for this tab. |
| IndexedDB | `chronicle-taller` (`draft`, `backups`) | Taller drafts and up to 30 backups. |
| Component state only | — | Section searches (Sessions, Quests, Characters, Places, Arcs, Battle Log), the quest status filter, the Places folding, each section's mode (`state.modes`) and each feature's visit state (`state.local[<feature>]`: the calendar's view and month, the graph's centre, expansion, zoom and filters, the arcs' and battles' filters): kept while navigating and switching language, gone on the next visit. |

Old keys are cleaned up on load: `chronicle-theme` (there is a single theme) and `chronicle-tutorial-seen` (the previous guide). The service worker never touches any of this, so updates and cache clean-ups never lose it. `storage` events keep favourites in sync across tabs. References to entries that no longer exist are pruned from favourites and history (`prune`), but never against an offline copy, which may be older than the entry, nor on a load where an optional file failed (anything but a 404, which means the file does not exist).

## Internationalisation

**Interface.** Every visible string, `aria-label` and tooltip comes from `locales/es-AR.js` / `locales/en.js` through `t("section.key", params)` (`js/i18n.js`). Both files have the same semantic keys; `{name}` placeholders are filled from params and `{ "one": …, "other": … }` objects are plural forms; a missing key falls back to English. `t.dict` (the merged dictionary) is passed to the template as `t`.

- **Adding a string:** add the key to **both** files and use `{{ t.section.key }}` in the template or `this.t("section.key")` in code — `npm test` fails if a key used in `index.html` is missing in either language.
- **Adding a language:** a new `locales/<code>.js` (and `locales/taller.<code>.js`, `locales/<feature>.<code>.js` for each feature), an entry in `LOCALES` in `js/i18n.js`, a script tag in `index.html`, the new files in `PRECACHE`, and optionally `data/i18n/<code>.json`.
- **Branding:** the party name, the world's name and the other branding texts live in the interface dictionaries — edit them there to reuse the project for another campaign.

**Content.** English `data/*.json` is the source of truth; Spanish lives in `data/i18n/es-AR.json` ([data model › Translations](data-model.md#translations-datai18nes-arjson)).

**Search.** Each entry is indexed in every loaded language, folded to lower case without accents: `revelación`, `revelacion` and `revelation` find the same events whatever the interface language. Translated categories (event types, quest statuses, kinds of place) are searchable too. The universal search (`ChronicleModel.searchAll`) ranks every kind on one scale — whole name, name prefix, word prefix, all words in the name, all words in the entry's own text, all words in its linked people/places/events — with ties broken by the English names, so results come in the same order in both languages.

**Dates.** Real play dates are formatted per language (`25 jun 2026` / `25 Jun 2026`); in-world dates (`11 Misuthar 867`) are proper names, the same in both languages, and come from the calendar (`dateInfo`).

## Campaign features (extensions)

Five features sit beside the base chronicle, each in its own files and none changing what the base model builds. The contracts are [`docs/plans/SHARED_ARCHITECTURE.md`](plans/SHARED_ARCHITECTURE.md) (§12 *as built* and its v1.2–v1.4 notes win over the earlier sections); each engineer's detailed notes — full export lists, view helpers, candidate content, change requests — stay in [`calendar.md`](calendar.md), [`arcs.md`](arcs.md), [`battles.md`](battles.md) and [`graph.md`](graph.md). What they show is in [Features](features.md#the-campaign-calendar), their data in [Data model](data-model.md#commitmentsjson--promises-and-deadlines).

| Feature (`id`, order) | Pure module | Data | Adds to the model | View |
|---|---|---|---|---|
| Calendar + commitments (`calendar`, 10) | `js/chronicle-calendar.js` | `commitments.json` (kind `commitment`) | `event.when`, `model.calendar` (definition, day pairs, session spans, current date, day index), `model.commitments` / `commitmentById`, `commitmentIds` | the Chronicle's `calendar` mode, the `commitment` page, blocks on event / character / quest / session, the event's *View on the calendar* |
| Narrative arcs (`arcs`, 20) | `js/chronicle-arcs.js` | `arcs.json` (`arc`) | `model.arcs` / `arcById`, `arcIds` | section `arcs`, the `arc` page, blocks on character / event / quest / place / session |
| Battle log (`battles`, 30) | `js/chronicle-battles.js` | `battles.json` (`battle`) | `model.battles` / `battleById`, `battleIds` | section `battles`, the `battle` page, blocks on character / event / session / place |
| Relationship graph (`graph`, 40) | `js/chronicle-graph.js` | optional fields on `relations[]` | `model.graph` (edges, `edgeById`, `edgesOf`, types present, stats), `relationEdges`, `relationEdgeIds` | the Characters' `graph` mode, a character action and block |
| Now (`now`, 50) | `js/chronicle-now.js` | — | `model.now` (`partyAt`, `protagonists`: the two optional fields only it reads); `nowOf(model)` derives the dashboard at read time (cached per model) | section `now`, the home |

Each also has `js/chronicle-<f>-view.js`, `locales/<f>.{en,es-AR}.js` (one namespace `<f>`, the same keys in every language, merged by `ChronicleI18n.extend`) and `css/<f>.css`.

**Model side — `ChronicleModel.use({ id, order, files, kinds, build, validate, checkTranslations, search, api })`.** Each pure module calls it once at load (a second call with the same `id` replaces the first; `extensions()` lists them in `order`).

- `files` — the optional data files it reads (`data/<name>.json` → `raw[name]`). `extensionFiles()` gives the page, `tools/validate-data.js` and `tools/apply-draft.js` the same list; a missing or broken file = no records.
- `build(model, raw, ctx)` — runs after the base model is linked, in order, so a feature can read the namespaces of those before it. `ctx` hands over the base model's own bilingual helpers (`locale`, `t`, `L`, `translations`, `overlay(kind, id)`, `pickStr`, `pickArr`, `sameLen`, `textsOf`, `variants`, `vocab`, `fold`, `foldAll`, `within`, `dayRange`, `dateLabel`, `warn`, `error`, …) so no feature re-implements them.
- `validate(raw, model, report)` and `checkTranslations(raw, content, report)` — `report(level, code, msg)`; the issues join `validateData` / `checkTranslations` with their `code` ([data model › The features' rules](data-model.md#the-features-rules)). A hook that throws becomes an error issue `<id>.build` (`.validate`, `.checkTranslations`); the chronicle still loads.
- `kinds: { <kind>: model => Map | object }` — lets `resolveRef` resolve the feature's entries (favourites, history, links).
- `search: { kind, entries(model), tie(entry), byNumber(entry, no, num) }` — `searchAll` appends the kind after the base kinds, on the same relevance scale; entries carry `nameKeys` (an array), `searchText`, `contextText`. A number query scores an entry only through `byNumber` (`num.day` = no such session, so a campaign day). `findIn` and `numberQuery` are exported for the features' own section searches.
- `api` — the functions it offers other features. **`ChronicleModel.peer(id)`** returns that object, or `null` when the feature is not loaded — then the caller degrades. It is the only way features reach each other, in the page and in Node alike (never `window.ChronicleCalendar` or a `require`). The calendar's `api` (`spanOf`, `dateKey`, `labelFor`, `currentDate`, `sessionSpan`, `dayIndex`, `commitmentState`, `openCommitments`) is the only place narrative dates are computed; arcs offer `listArcs`, `activeArcs`, `recentBeats`, `openItems`, `arcsOfEvents`, `roleOf`; battles `ongoing`, `pendingFates`, `recent`, `mainOutcome`.
- **The base model stays the same.** A feature writes only its own top-level keys and the reverse-index properties listed in `EXTENSION_PROPS` (`tools/feature-modules.js`: `when`, `commitmentIds`, `arcIds`, `battleIds`, `relationEdges`, `relationEdgeIds`) — ordinary enumerable properties, never `Object.defineProperty` tricks, which spread and JSON copies silently drop. Each feature's tests compare `baseView(model, baseKeys)` — the model without those names and namespaces — deep-equal with the model built without the features; any other change to a base field fails. A new name joins the list only through the Technical Lead.

**View side — `ChronicleViews.register({ id, order, section, modes, details, blocks, actions, searchRow })`** (`js/chronicle-views.js`, pure bookkeeping; `index.html` asks it what to render in fixed slots):

- `section: { id, has(model), render(ui) }` — a section of its own (`arcs`, `battles`, `now`, declared `view: true` in `SECTIONS`). The tab shows only while `has` is true (`_sectionShown`); the URL always works — the view's own empty state, or a generic empty page without a view (`_buildExtSection`).
- `modes: { chronicle | characters: { <mode>: { label(ui), icon?, render(ui, arg) } } }` — another view of a base section, only for the pairs `MODES` allows (`chronicle/calendar`, `characters/graph`). The page draws the switch (`_modeVm`, first button `modes.<section>`); the mode replaces the list while the Chronicle's toolbar, filters and active-filter chips (or the Characters search) stay. `arg` is the route's optional id.
- `details: { <kind>: { render(ui, id) → [meta, element] | null } }` — the reading pane for `arc`, `battle`, `commitment` (`null` = not found; `meta` may set `kindLabel`, `mapHref`, `prevHref`/`nextHref`; the `h1` takes `ref: ui.headRef`). The pane is memoised on route, language, layout, model and mode: details and blocks are pure functions of `(model, id/entity)`, never of `ui.local`. An entry with parts keeps the open one in the address: `#/<section>/<kind>/<id>/<tab>`, only the tabs `ENTRY_TABS` lists for that kind (`character`, `session`, `quest`, `place`, `battle`, `arc`; the first has none); a feature's page reads `ui.route.tab` and uses `ui.openTab` / `ui.tabHref`.
- `blocks` / `actions: { <kind>(ui, entity) }` — a block at the end of a base entry page, a link in its action row (`ui.action(href, icon, label)`); `null` when there is nothing to show.
- The pages of a character, a session, a quest and a place have tabs (`_tabbed`), so their blocks do not stand at the end: `XB_PLACES.<kind>` (`index.html`) says which tab holds each feature's, and a block is built only while its tab is open. The tab is there when the feature registers a character block and the person's reverse index (`commitmentIds`, `arcIds`, `battleIds`) holds something; its number comes from those and from Now's `memberOf`, never from the drawn block.
- `searchRow(ui, kind, entity, q)` → `{ title, sub, icon?, icoCls? }` — the feature's rows in the universal search and in Saved.
- A view that throws renders nothing in that slot and logs once (`_run`: `[chronicle] <owner> <slot>`).

**The `ui` facade** (`_makeUi(id)` in `index.html`, one per feature through `ui(id)`) is the only API a view uses; it never reaches into the Component. Getters always read the current `t`, `model`, `lang`, `route`, `mode`, `isWide`, `isMobile`; `local` / `setLocal(patch | fn, cb)` is the feature's own visit state (`state.local[id]`, never stored). It also gives links (`href`, `viewHref(section, mode, arg)`, `navigate`; `linkTo(section, want)` = the props of a link that opens a section with its search and filters cleared and only `want` chosen, for a number that promises what is there — a feature's section declares its own as `filters` in its registration), the page's own markup (`chip`, `personChip`, `placeChip`, `relRow` — with `emblem` (and `tone`), a tile with a medallion —, `questRow`, `evRow` / `evRowEl`, `eventCard`, `entityRow`, `token(person, {mark, sub})` — somebody as a figure over their name, one link —, `more(text, {key, cls, lang})` — a long text, short, which opens whole in its place —, `tile` (the profile's tile: emblem or figure, title, a line of facts), `badge`, `cardIds(kind, id)` — the ids that name a card (one link) by its title and state and make the rest its description —, `beats` — the event timeline shared by arcs and battles —, `action`, `sectionHead(title, sub)` — a feature section's heading —, `icon`, `eventIcon`, `statusIcon`, `placeIcon`, `seal`), text helpers (`hl`, `marked`, `excerpt`, `why(hit, words, own, labelOf)` — `labelOf(field)` labels a feature's own search fields —, `metaLine` — joined with no-break spaces —, `dayText`, `sessLabel`, `title`, `fmtPlayed`, `cmp`), the section-search behaviour (`findVm`, `setFind`, `findMsg`, `say`), `filteredEvents()` (the Chronicle's events under its filters), `openSearch`, `Viewport(opts)` (the map's pan/zoom, reused by the graph) and `h`, `M`, `MapL`, `I18N`.

**Loading.** Feature files are loaded at start, not on demand, and precached: the pure modules right after `js/chronicle-model.js`, then `js/chronicle-views.js` and the views, the stylesheets as `<link>`s in `<head>` (not in `<helmet>`), the locales after the main ones ([How the page starts](#how-the-page-starts)). In Node, `tools/feature-modules.js` (`FEATURES`, `FEATURE_MODULES`, `loadFeatures()`, `EXTENSION_PROPS`, `baseView`) loads the same five modules for `tools/validate-data.js`, `tools/apply-draft.js` and the tests.

**Now reads the others only through `peer`.** `ChronicleNow` registers `use({ id: "now", order: 50 })` with `build` (the two optional fields, into `model.now`) and `validate` (`now.*`). `nowOf(model)` takes the current date, its month, the day of the last long rest and the open commitments from `peer("calendar")`, active arcs from `peer("arcs")`, ongoing battles and the fates with a recorded situation since from `peer("battles")`; an absent feature just leaves its block out (`tests/now.test.js` runs it with none loaded). Its section's `has` is true once a session is recorded.

**Styles and code rules** (checked by `tests/extensions.test.js`): `css/<f>.css` uses the Grimorio tokens only, every selector starts with `.cc-` (or `.cc-app`), `@media`, `@supports` and `@container` are allowed (lay out by the page's width: `@container page`). **No texture tokens** in feature stylesheets (`--paper`, `--leather` and the surfaces built on them: `--page-bg`, `--panel-bg`, `--popup-bg`, `--bar-bg`, `--float-bg`): a feature draws inside a page that already has the texture, so it uses the flat tokens (`--popup`, `--card-bg`, …). Feature code never reads the device clock and never builds HTML from strings.

## Guided tours

The tours teach by pointing at the app's own controls. [Driver.js](https://driverjs.com/) 1.8.0 (MIT) is vendored unchanged in `vendor/driver.js/` — no CDN, so it works offline — and dims the page, cuts a hole around one real element and shows a popover; `js/chronicle-tour.js` decides what to show and when. To update Driver.js, replace it with a newer npm `dist/` copy and re-read its API; never edit the vendored file.

- **Steps are data.** Each entry of `STEPS` says where it needs to be (`screen.ok` / `screen.go` → a hash), which panels must be open or closed (`ui`: the More sheet, the search, the map's party panel, a map popup), what to highlight (`target`, only elements really on screen — the first one already visible, so the tour does not move the page), its texts (`tour.<step>T` / `tour.<step>D`, with variants picked by context), what action moves it on (`done`), what *Next* does for the visitor (`perform`), a `fallback` when the screen cannot be reached or the element never comes, `none` when the element cannot come (fallback at once) and `when` for content-dependent steps (decided before the tour starts, so *Step N of M* stays true). A step is never skipped in silence. `TOURS` lists the steps of each tour: `main` (8 steps), `map` and `search`.
- **Across screens.** `createRunner({ driver, app })` closes the spotlight over the whole page before changing screen, establishes the step's screen, waits until the element exists and has stopped moving (animation frames, no fixed delays; a timeout only ends a wait for an element that never comes), then calls `highlight()`. *Next* and *Previous* act only once the popover rendered; refreshes wait until Driver.js finished moving; a `ResizeObserver` and font/resize events keep the highlight on its element (map panning, panes opening, scrolling, fonts loading). `marker()` says which map marker a step points at, by its events: the map keeps it on screen when the phone is turned, and the highlight follows it if another element draws it then. `clamp()` keeps the popover inside the safe area and the part of the screen the virtual keyboard leaves, and off its element: when no side has room (a low screen, a tall card) it moves to the larger free band above or below — its text shortened, scrolling, faded at the edge — or beside the element, narrower, on a phone held sideways. While typing in the search the focus stays in the field, and a highlighted control always stays tappable. `sync()`, called from `componentDidUpdate`, advances on the awaited action and re-highlights re-rendered elements; it restores the `aria-*` attributes Driver.js strips.
- **History.** A tour owns one history entry (`{ ccTour }`); while it runs every navigation replaces that entry, so the tour adds no history and Back ends it where it started. Leaving early restores the starting route, scrolls, map view, panels, filters and section searches (`_tourSnap`); finishing marks the tour completed and leaves the visitor where it ended (the main tour ends on the Chronicle's home, the focus on its *How does it work?*). A tap on the dimmed page never ends a tour by accident; starting a tour again from the help always starts from its first step.
- **Remembered** in separate `localStorage` keys (`chronicle-tour-version`, `-completed`, `-invite`); bump `VERSION` (currently 3) in `js/chronicle-tour.js` when the tours change enough to be offered again.
- **Adding a step:** add it to `STEPS` (screen, ui, target, text, done/perform, fallback), list it in `TOURS`, add `tour.<step>T` / `tour.<step>D` to both locale files (a title and one or two sentences), and give the element a stable hook if needed (`data-tour="…"`; today `help`, `event-people`, `party-rows`). `tests/tour.test.js` checks texts in both languages, fallbacks, and runs the runtime against a stand-in Driver.js.

## The Taller del Cronista

The DM's editor runs entirely in the browser. For how to use it, see the [Taller guide (Spanish)](editor-guide.md); this section covers how it is wired.

```mermaid
flowchart LR
  T["Taller del Cronista<br/>forms + map editor"] -- "autosave" --> IDB[("IndexedDB chronicle-taller<br/>draft + 30 backups")]
  T -- "Export" --> ZIP["cronica-cambios-….zip<br/>LEEME.txt · cambios.json · data/*.json"]
  ZIP -- "handed over" --> M["Repository maintainer"]
  M -- "node tools/apply-draft.js" --> D["data/*.json"]
  D -- "npm test · commit · push" --> GH["GitHub Pages"]
```

- **Loaded on demand.** `Component._taller()` loads `TALLER_SCRIPTS` (`js/chronicle-editor.js`, `locales/taller.<code>.js`, `js/chronicle-taller.js`) only when `#/taller` or the map editor opens — never through a `<script>` tag and never precached, so visitors never download it. Its strings are merged by `ChronicleI18n.extend`; only the few keys `index.html` itself uses (`taller.title`, `taller.loading`, `taller.loadError`, `taller.helpLine`, `mx.title`, `mx.exit`, `mx.pickMarker`) stay in the main locale files.
- **Drafts are record-level changes.** A record is a pair `{ en, es }`: its object in `data/*.json` and its entry in `data/i18n/es-AR.json`. Kinds: `session`, `event`, `quest`, `place`, `character`, `npc`. The draft (`cambios.json`) is:

  ```
  { format: "chronicle-taller-draft", version: 1, id, createdAt, updatedAt, rev,
    base: { files: { <file>: hash }, at },
    changes: { <kind>: { <id>: { op: "set" | "delete", en, es, base: { en, es } | null, at } } } }
  ```

  `base` on a change is the published pair when the record was first edited (`null` for a new record).
- **Editing.** Every change goes through `commit()`: the draft in memory at once, IndexedDB 400 ms later; previews and checks follow the *settled* draft 300 ms after typing pauses. Records are kept tidy (empty fields dropped unless published empty, the published key order kept, new keys at their usual place); bilingual lists stay aligned item by item (`withText`, `withList`). New records' ids follow the repository's conventions and can still change (a renamed title, an event moved to another session): every link inside the draft follows. Published ids never change.
- **Preview.** A record's preview is the public page itself: the public view-model builders (`_eventVm`, `_sessionVm`, …) run with `app.model` swapped for the draft's model (restored in `finally`), and their links are made inert.
- **Storage.** `createStore` uses IndexedDB (`draft` and `backups` stores); each save is checked against the `{ id, rev }` it last saw, so two tabs never overwrite each other silently (a `BroadcastChannel` tells the other tab). Up to 30 backups are kept before anything destructive. The Taller asks the browser for persistent storage; without IndexedDB (some private windows) it works from memory and says so.
- **Conflicts.** A change whose record is no longer the published version it was edited from is a conflict, shown field by field with *Combine both* / *Keep mine* / *Use the published one* / *Give mine another id*; export waits until each is decided. Changes the published data already holds (an incorporated export) are not conflicts: they leave the draft by themselves after a backup (`publishedChanges` / `dropPublished`).
- **Validation.** `ChronicleEditor.validate` = form checks per record and field (codes `taller.v.<code>`) + `ChronicleModel.validateData` on the data as it will be, reporting only what the draft introduced. Errors block the export.
- **Export.** It flushes the save, re-fetches the published data past every cache (`cache: "no-store"`), writes each changed file in its own layout (`serialize` / `exportFiles`: untouched records stay byte-identical) and builds a dependency-free ZIP (stored entries, CRC-32): `LEEME.txt` (what the package holds, that nothing is published yet, how to incorporate it), `cambios.json` (the draft with the base fingerprint) and `data/<file>.json`. Name: `cronica-cambios-YYYY-MM-DD-HHMM.zip`. The same files can be downloaded one by one.
- **Import.** At most 8 MB. A ZIP yields its `cambios.json`; a draft is parsed and sanitised (`parseDraft`: plain values only, no `__proto__`/`constructor` keys, bounded size and depth, malformed entries skipped and reported) and merged or replaces the current one after asking; a data file (`events.json`, `es-AR.json`…) becomes changes for its differences from the published data (`changesFromFile`), never deletions. Imported content is only ever shown as text.
- **Isolation** (checked by `tests/taller.test.js`): IndexedDB only, no HTML built from data, no external host, no credentials.
- **No password, on purpose.** Hiding a page is not security, and there is nothing to protect: whoever opens the Taller edits only their own copy in their own browser. It cannot change the published data.
- **Not implemented, on purpose: publishing from the Taller.** Opening a pull request directly (a Git-based CMS such as Decap CMS or TinaCMS, or the GitHub API with an OAuth device flow) would need an OAuth app or a small token-exchange service — a backend — and the Taller must never store GitHub credentials in the browser. The draft format (record-level changes with their base versions) is already what such a flow would send.

Incorporating an export is done with `tools/apply-draft.js` ([development › Incorporating the DM's changes](development.md#incorporating-the-dms-changes)).

## Service worker and offline

After one visit with a connection, the chronicle opens without one: every section and entry page, both languages, search, favourites, the help and the guided tours. Browsers that support it offer to install it, and it then opens in its own dark window.

`sw.js` (registered from `index.html` on `http(s)` only):

| Request | Strategy |
|---|---|
| Navigations, scripts, `data/*.json`, translations (same origin) | **Network first**, revalidated past the HTTP cache (`cache: "no-cache"`); each good response refreshes the offline copy. If the network fails, the server answers with an error (5xx) or nothing comes within **6 s**, the saved copy is served with the header `x-chronicle-offline: 1`, and the page shows *Offline — you are reading the last copy saved on this device.* |
| `assets/` (portraits, icons, textures, the map preview) | Stale-while-revalidate. |
| unpkg (React) and Google Fonts | Cache first (versioned / immutable URLs); React's same bytes pass its integrity check. |
| `assets/exandria-map.jpeg` | **Never intercepted or stored** (15 MB): offline, the map shows the preview. |

- **Precache** (`PRECACHE`, on install): the app shell, the shared stylesheets, the startup scripts (the features' modules, views, stylesheets and locales included), Driver.js, the locale files, every `data/*.json` (the features' files too), the Spanish content, the portraits, the party seal, the main icons and the two textures (about 1 MB in all); React is precached from unpkg. The 2400 px map preview and the fonts are stored the first time they are used. The Taller's scripts and `css/taller.css` are not precached: network-first stores them on their first use online, so the Taller opens offline afterwards. Its drafts live in IndexedDB, never in these caches.
- **Versions.** Caches are named `chronicle-shell-<VERSION>` / `chronicle-runtime-<VERSION>`; a new `sw.js` installs at once (`skipWaiting`, `clients.claim`) and deletes older `chronicle-*` caches. **Bump `VERSION` when `PRECACHE` changes** (a new file loaded at start); new content in existing files needs no bump. `tools/validate-data.js` and `tests/pwa.test.js` check that every precached file exists and every startup file is precached.
- **Limitations:** the first visit must be online; offline you see the last version you loaded; the full-resolution map needs a connection; favourites and drafts are per browser and device. To reset everything, clear the site's data in the browser.

## Static publishing

GitHub Pages serves the repository exactly like a local static server: all paths are relative and navigation uses hash URLs, so the app works from a project sub-path (`https://<user>.github.io/<repo>/`) with no server configuration. `sw.js` and `manifest.webmanifest` must stay at the root next to `index.html` (a service worker's scope is its own folder). There is no build or CI step: what is on `main` is what is published. Deployment details are in [development › Deploying](development.md#deploying-github-pages).

## Security notes

- Every external link goes through `ChronicleModel.safeExternalUrl` (absolute `https://` only) and opens in a new tab with `rel="noopener noreferrer"`.
- At runtime the page contacts only its own origin, unpkg (React, with Subresource Integrity) and Google Fonts. Nothing is fetched from wikis: lore is curated text stored in the repository.
- Data is rendered as text by React; no HTML is built from data, in the public page or the Taller.
- There are no accounts, tokens or credentials anywhere; the Taller's imports are sanitised and validated before use.

## Design decisions

- **No backend, no build.** The site is a folder of files: easy to host, to fork and to read offline. Interactivity that needs persistence stays in the visitor's browser.
- **English data, bilingual interface.** The English files are the single source; translations are a sparse overlay with field-level fallback, so a missing translation never breaks a page.
- **Links stored once.** Reverse links are computed, never typed twice.
- **Routes are recorded, never inferred**, and narrative filters never change them ([map system](map-system.md#routes)).
- **Quests and session plots are two deliberate views** (current state vs. per-session snapshots) ([data model](data-model.md#questsjson)).
- **Lore is a layer beside the campaign**: it never alters campaign data, search or relations.
- **Features are layers beside the base model**: each in its own files, registered through `use` / `register`, adding only its namespace and declared reverse indexes, reaching the others only through `peer`; removing one leaves the rest working.
- **Narrative time, never the clock**: dates come from the recorded campaign days, computed only by the calendar; what is not recorded is said to be unknown.
- **Exporting is not publishing.** The Taller prepares a package; publishing stays a reviewed commit to the repository.
