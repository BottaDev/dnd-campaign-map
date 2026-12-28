# Shared architecture — contracts for the five new features

> Status: **v1 (Technical Lead), approved and implemented (2026-12-21 to 23; §12 as built).** v0 was handed to the four engineers; their contract
> change requests were reviewed and the accepted ones are folded in here (log in §11). From approval on, no agent changes
> a contract on its own: a change request goes to the TL with the reason and the alternative considered.
>
> Specs: `docs/plans/specs/*.md`. Base: `main` @ `35c4ef3`. Project conventions: `CLAUDE.md`, `docs/architecture.md`,
> `docs/data-model.md`, `docs/DESIGN_SYSTEM.md`.

## 0. What already exists and must be reused

| Need | Existing piece | Rule |
|---|---|---|
| Linked data model | `ChronicleModel.build(raw, {locale,t,translations})` — `events`, `sessions`, `quests`, `people`, `places`, `…ById`, reverse indexes, `issues` | New entities are linked into this model; no second model, no copies of events/people/places/quests. |
| Validation | `ChronicleModel.validateData` (shared by `tools/validate-data.js` and the Taller) | Every new rule lives in the feature's pure module and runs through the hook in §3. |
| Bilingual content | `data/i18n/es-AR.json` keyed by id, English fallback per field, positional arrays only when lengths match | New text fields follow the same rule (§6). |
| UI strings | `ChronicleI18n` + `locales/*.js`; `ChronicleI18n.extend(code, dict)` (precedent `locales/taller.<code>.js`) | No hard-coded visible text. |
| Routing | `#/<section>[/<kind>/<id>]`, `parseHash`, `routeHash`, `href(kind,id)` keeps the current section | New kinds/sections registered as in §4; every existing URL keeps working. |
| Reading pane | `_buildDetail` → `[meta, vm]`; beside the list ≥1024 px, full screen below | New detail kinds open in the same pane. |
| Universal search | `searchAll` (relevance 0–5 over `nameKeys`/`searchText`/`contextText`) + `entityRow(kind, ent, q)` | New kinds join through §5. |
| Section search | `findIn` / `excerpt` / `_findVm` / `setFind` / `_why` | New sections reuse it; no second matcher or search widget. |
| Chips / rows | `personChip`, `placeChip`, `entityRow`, event cards, `plotVm`, `hl`/`marked` | Reused through the UI facade (§7). |
| Map viewport | `MapViewport` (wheel, drag, pinch, clamp) | The graph reuses it through a factory (§7). |
| Theme | One dark theme «Grimorio», tokens on `.cc-app`; icons inline SVG next to a text label | No new colours outside tokens; new icons added to the icon maps by the TL only. |
| Feature split precedent | The Taller: pure core + `h()` view + `locales/taller.*.js` | New features follow the same split (§2). |

## 1. Data — one source of truth per fact

- **Events stay the only record of what happened.** Arcs, battles and commitments *reference* events by id; they never copy
  an event's title, summary, date, place or people. Dates, sessions, places and participants of an arc/battle are **derived**
  from its events. A feature stores its own field only for what events cannot express (a battle's outcome, an arc's
  explicit situation), and only with text the DM wrote or approved.
- **New files** (all optional: 404 = none, like `npcs.json`/`lore.json`; array of records, English, `id` first, 2-space
  pretty JSON): `data/commitments.json` (calendar), `data/arcs.json`, `data/battles.json`.
- **Relations stay where they are**: `relations[]` on `characters.json`/`npcs.json`, stored once, reversed in the model.
  The graph adds optional fields (`type`, `role`, `certainty`, `eventIds`); there is no `relations.json`. Faction
  membership stays `factionIds` (an edge derived from it, never written into `relations[]`).
- **Links are stored once and reversed in the model** (existing rule). An arc lists its beats' events; the event learns
  its arcs in the model (`event.arcIds`), never in `events.json`.
- **Cross-feature links are derived through events, never stored twice.** A battle's arcs = the arcs containing any of its
  events (`ChronicleArcs.arcsOfEvents`); a commitment's arcs/battles likewise.
- **Never invent.** Records hold only what session logs/events record. Initial content is proposed in the plans as
  *candidates* and enters `data/` only after the user approves it (master plan §7). Features are built and tested on
  fixtures, so code never waits for content.
- **Not edited by engineers in phases 4–6:** `events.json`, `sessions.json`, `quests.json`, `locations.json`, `routes.json`.
  New optional fields proposed for them (calendar D4, dashboard D11) are TL changes after approval.

### Shared vocabularies — defined once in `js/chronicle-model.js` by the TL

| Name | Values | Used by |
|---|---|---|
| `CERTAINTY` | `confirmed` (default) · `suspected` | arcs (beats, open items), graph (relations), commitments |
| `DATE_PRECISION` | `exact` · `approximate` · `unknown` (`approximate` includes days the model inferred, `dayApprox`) | calendar, commitments, battles' and arcs' spans |
| **Event reference** | `{ eventId, role, note?, certainty? }` — `role` from the feature's own enum; `note` translatable (positional) | arc `beats[]`, battle `moments[]` |
| Status tones | features map their statuses onto the existing `tone-*` / `--st-*` (active, done, pending, failed, other) | arcs, battles, commitments |

Feature-specific enums live in the feature module: `ARC_STATUS`, `ARC_SCOPES`, `BEAT_ROLES`; battles `STATUS`, `RESULTS`,
`INVOLVEMENT`, `PERSONAL_OUTCOMES`, `MOMENT_ROLES`; commitments status; `RELATION_TYPES`.

### Identifier conventions

- Record ids: lowercase ASCII kebab-case, English, unique **within their file** (`sorfon-origin`, `battle-in-the-clearing`,
  `ashardalon-24h`); never translated, never renamed once published (favourites, history and links store them).
- Battle side ids are local to their battle (`party`, `warlocks`). Graph edge ids are derived (`<owner>:<index>`,
  `<member>@<faction>`), never stored.
- Calendar keys: day `d0040` (campaign day, 4 digits), month `m0867-02` — ASCII, sortable, language-free.
- Validation codes: `<feature>.<code>` (`calendar.*`, `arcs.*`, `battles.*`, `graph.*`, `now.*`), one style per feature as its
  plan lists them; messages in English (console/validator), Taller labels through `taller.v.<code>` later.

## 2. Code layout per feature (ownership = isolation)

| Feature | Pure module (no DOM; UMD `window.X` + `module.exports`) | View (`h()`, browser only) | UI strings | Styles | Tests | Data |
|---|---|---|---|---|---|---|
| Calendar + commitments | `js/chronicle-calendar.js` → `ChronicleCalendar` | `js/chronicle-calendar-view.js` | `locales/calendar.<code>.js` | `css/calendar.css` | `tests/calendar.test.js`, `tests/browser/calendar.mjs` | `data/commitments.json` |
| Narrative arcs | `js/chronicle-arcs.js` → `ChronicleArcs` | `js/chronicle-arcs-view.js` | `locales/arcs.<code>.js` | `css/arcs.css` | `tests/arcs.test.js`, `tests/browser/arcs.mjs` | `data/arcs.json` |
| Battle log | `js/chronicle-battles.js` → `ChronicleBattles` | `js/chronicle-battles-view.js` | `locales/battles.<code>.js` | `css/battles.css` | `tests/battles.test.js`, `tests/browser/battles.mjs` | `data/battles.json` |
| Relationship graph | `js/chronicle-graph.js` → `ChronicleGraph` | `js/chronicle-graph-view.js` | `locales/graph.<code>.js` | `css/graph.css` | `tests/graph.test.js`, `tests/browser/graph.mjs` | `relations[]` in `characters.json`/`npcs.json` |
| Dashboard «Ahora» (TL, phase 7) | `js/chronicle-now.js` → `ChronicleNow` | `js/chronicle-now-view.js` | `locales/now.<code>.js` | `css/now.css` | `tests/now.test.js`, `tests/browser/now.mjs` | — (derived) |

- All feature files load **eagerly** with plain `<script>`/`<link>` tags (before `support.js`) and are precached: the pure
  modules are needed by `build()`; the views are small. Heavy work (graph layout, month grids) runs only when its view shows.
- Styles: `css/<feature>.css`, linked from `<helmet>`; only existing tokens (`design.test.js` is extended to scan them).
- Each engineer **owns** its row; everything else is a shared file (§10).

## 3. Model extension contract — `ChronicleModel.use`

Added by the TL in the **foundation** (F0) so no feature edits `build()`, `validateData()` or `searchAll()`:

```js
ChronicleModel.use({
  id: "arcs",                 // calendar | arcs | battles | graph | now
  order: 20,                  // calendar 10, arcs 20, battles 30, graph 40, now 50 — fixed by the TL
  files: ["arcs"],            // optional data files it reads (raw.arcs); the page and validate-data fetch them
  kinds: { arc: m => m.arcById },          // detail kinds it resolves (resolveRef, favourites, history, prune)
  build(model, raw, ctx) {},               // after the base model is linked
  validate(raw, model, report) {},         // report("error" | "warning", code, message)
  checkTranslations(raw, content, report) {},
  search: { kind: "arc", entries: m => m.arcs, tie: e => e.titleEn, byNumber: (e, no) => e.sessionNos.includes(no) },
});
```

- `ctx` = `{ locale, t, L, translations, content, warn, error, fold, variants, vocab, part, textsOf, within, dayRange, dateLabel }`
  — the base model's existing bilingual and date helpers, exported so no feature re-implements them.
- `ChronicleModel` also exports `findIn`, `numberQuery`, `CERTAINTY`, `DATE_PRECISION` and `extensions()`.
- Registration at load: `(root.ChronicleModel || require("./chronicle-model.js")).use(ext)`. `tools/validate-data.js`,
  the tests and the Taller load the same feature modules (one list, `FEATURE_MODULES`, kept by the TL).
- Extensions run in `order`; an extension may read the namespaces of lower-order ones (calendar before arcs before
  battles) but must work when they are absent (`ev.arcIds || []`).
- `build()` writes **only its namespace** and the reverse-index properties below; it never mutates base fields.
- The base model is deep-equal with and without every feature module (each feature tests it).

### Reverse indexes (names fixed)

| Feature | On the model | On base entities |
|---|---|---|
| Calendar | `model.calendar` (`def`, `current`, `index`, `sessionSpans`, `first`, `last`), `model.commitments`, `model.commitmentById` | `event.when` `{from,to,precision,source,label,key}`; `event/person/quest.commitmentIds` |
| Arcs | `model.arcs`, `model.arcById` | `event.arcIds`, `person.arcIds`, `quest.arcIds`, `place.arcIds` |
| Battles | `model.battles`, `model.battleById` | `event.battleIds`, `person.battleIds`, `session.battleIds`, `place.battleIds` |
| Graph | `model.graph` (`edges`, `edgeById`, `edgesOf`, `typesPresent`, `stats`) | `person.relationEdges`, `event.relationEdgeIds` |

Rule for places: `place.<x>Ids` includes records located **at the place or anywhere inside it** (like `allEventIds`).

### Dates — one implementation

Only the calendar computes dates. Others use `event.when`, `ChronicleCalendar.spanOf(model, eventIds)` →
`{from,to,precision}`, `labelFor(model, day)`, `dateKey(day)`. A day's position comes from `campaignDay` only; recorded
`igDate` text is shown verbatim. No module reads the device clock (`Date.now`/`new Date` are banned in feature modules —
a source test checks it).

## 4. Routes and navigation

| Route | Meaning |
|---|---|
| `#/arcs`, `#/battles` | new sections (list) |
| `#/now` | new section and **new home** (phase 7, D11) |
| `#/<section>/arc/<id>`, `#/<section>/battle/<id>`, `#/<section>/commitment/<id>` | new detail kinds — reading pane, favourites, history |
| `#/chronicle/calendar[/<dateKey>]` | the Chronicle's calendar mode (no pane) |
| `#/characters/graph[/<personId>]` | the Characters' graph mode (no pane) |

- **Modes**: a section's view (`chronicle`: list | calendar; `characters`: list | graph) is *visit state*
  (`state.modes[section]` + the mode's own state), set by its route and kept while an entry is open: at ≥1024 px the left
  page beside an open entry shows the section's current mode. One generic segmented switch renders the registered modes.
- The TL adds every section, kind, mode route, `FAV_KINDS`, `FIND_STATE` key (`arcs`, `battles`), `GROUP_ICON` and nav icon in
  F0, with `nav.*`, `nav.desc.*`, `kinds.*`, `person.viewGraph` keys in both main locales. Engineers never edit these tables.
- Nav: arcs and battles are secondary sections (desktop tabs; phones: under *Más*). A section's tab shows only when it has
  records (the URL always works and shows the empty state).
- Every existing URL keeps its meaning; links inside a detail keep the current section (`href(kind,id)`).

## 5. Universal search

`searchAll` iterates the base kinds, then each extension's `search.kind` in `order`. A searchable entry exposes `id`,
`name`, `nameEn`, `nameKeys`, `searchText`, `contextText` (built in `build()`, both languages folded); `tie` orders equal
scores; `byNumber` makes "15" find that session's records (never stray digits). The view module provides
`searchRow(kind, ent, q)` → `{title, sub, href, icon}` so `entityRow`, Saved and history render the new kinds. New kinds:
`arc`, `battle`, `commitment`. Section searches use `findIn` with `find` parts built in `build()`.

## 6. Localization

- UI strings: `locales/<feature>.<code>.js` → `ChronicleI18n.extend(code, {<feature>: {...}})`, one top-level namespace
  per feature (`calendar`, `arcs`, `battles`, `graph`, `now`); `en` and `es-AR` with identical keys (parity test).
- Content: `data/i18n/es-AR.json` gets one top-level key per new file — `commitments`, `arcs`, `battles` — keyed by id,
  positional arrays aligned with the English, per-field English fallback. The graph adds **no** translatable fields.
- Proper names (months, people) stay verbatim. Never translate ids, dates, keys or references.
- Wording: the section is «Combates» / "Battle Log"; a record is «Enfrentamiento» / "Battle" (so it is not confused with the
  event type «Combate»); «Arcos narrativos» / "Narrative arcs"; «Compromisos» / "Commitments"; «Ahora» / "Now".

## 7. View integration — `ChronicleViews` and the UI facade

```js
ChronicleViews.register({
  id: "arcs", order: 20,
  section: { id: "arcs", render(ui) {} },                         // arcs, battles, now
  modes:   { },                                                   // e.g. { chronicle: { calendar: { label, render(ui, id) } } }
  details: { arc: { render(ui, id) /* → [meta, element] */ } },
  blocks:  { character(ui, p) {}, event(ui, ev) {}, quest(ui, q) {}, session(ui, s) {}, place(ui, pl) {}, arc(ui, a) {}, battle(ui, b) {} },
  actions: { event(ui, ev) {}, character(ui, p) {} },            // header links: "Ver en el calendario", "Ver en el grafo"
  searchRow(ui, kind, ent, q) {},
});
```

- `blocks` render in a fixed slot at the end of every entity page (existing kinds and registered ones), in `order`;
  `actions` render as links in the page's action row. Both return `null` when there is nothing to show.
- **`ui` facade** — the only API views use. Base: `h`, `t`, `M`, `model`, `href(kind,id)`, `viewHref(section,mode,id)`,
  `navigate`, `say`, `isWide`, `isMobile`, `local` (the feature's own visit-state slice + `setLocal`).
  Rendering helpers already in `Component`: `personChip`, `placeChip`, `entityRow`, `evRow`, `questRow`, `eventCard(ev,opts)`,
  `hl`, `marked`, `excerpt`, `why(hit,words,own)`, `metaLine`, `dayText`, `sessLabel`, `title(ev)`, `fmtPlayed(iso)`,
  `options(list,anyLabel)`, `cmp`, `isOpen`/`curOf`, `evFamily`, `seal`, `sealCls`, `mono`, `icon`, `eventIcon`, `statusIcon`,
  `placeIcon`, `beats(refs, opts)` (§8). Search: `findVm(key)`, `setFind`, `findMsg(key,msg)`, `openSearch(q)`. Chronicle: `filteredEvents()`,
  `activeFilterCount`. Map: `Viewport(options)` — a factory over `MapViewport`.
- Views hold no data beyond UI state for the visit; never `innerHTML`/`dangerouslySetInnerHTML`; external links only via
  `safeExternalUrl`.

## 8. Reusable components (one implementation each)

| Component | Where | Used by |
|---|---|---|
| Section search field + count + reason line | `findVm`/`setFind`/`why` | arcs, battles, graph (`characters` key) |
| Status/result badge (icon + label, tone) | `statusIcon` + `.tone-*` | arcs, battles, commitments, dashboard |
| Event-reference timeline (`<ol>` grouped by session, role chip, note else summary) | `ui.beats(refs, {roles, groupBySession})` + `.cc-beats*` styles, both added by the TL in F0 (no feature imports another feature's CSS) | arcs, battles |
| Event card / row | `eventCard`, `evRow` | calendar, arcs, battles, dashboard |
| People chips with a second line | `personChip(p, sub)` | arcs, battles, graph, dashboard |
| Viewport (zoom/pan/pinch) | `Viewport` factory | graph |

## 9. Testing strategy

- **Unit** (`node --test`, no dependencies, `readText` for CRLF): each feature covers normalization, every validation code
  (positive and negative), reverse indexes, both languages, a missing file, search, and *the base model deep-equal with and
  without the module*. Fixtures for everything content-dependent; real data checked once approved.
- **Wiring**: registrations in `index.html`, locale parity, every `t` key used exists, no banned APIs (`Date` in features,
  `innerHTML`), no new colours outside tokens.
- **Browser** (`tests/browser/<feature>.mjs`, playwright-core on Edge, from PowerShell): desktop 1280 px + phone 375 px, keyboard
  path, deep links, Back, language switch, 404 of the feature's file, fixture data via `page.route` (never `data/`).
- **Gates**: `node tools/validate-data.js`, `npm test` and `npm run test:browser` green on every branch before review and after
  each merge on the integration branch.
- Node is not on PATH on this machine: run it through GitHub Desktop's Electron (`ELECTRON_RUN_AS_NODE=1`), as recorded in the
  project memory; browser suites from PowerShell.

## 10. Shared files — single writer

| File | Writer | When |
|---|---|---|
| `js/chronicle-model.js` (`use`, vocabularies, exports, `searchAll`/`resolveRef` hooks) | TL | F0; later only by TL on request |
| `index.html` (registry, slots, facade, sections, kinds, modes, script/link tags, icons) | TL | F0; integration |
| `locales/en.js`, `locales/es-AR.js` (`nav.*`, `kinds.*`, `person.viewGraph`) | TL | F0 |
| `sw.js` (PRECACHE + VERSION), `tools/validate-data.js` (FILES, `FEATURE_MODULES`), `package.json` (scripts), `tests/i18n.test.js`, `tests/design.test.js`, `tests/pwa.test.js` | TL | F0 (all features listed up front; files created as stubs) |
| Feature stubs (`js/chronicle-<f>.js` + view + locales + css, empty but registered) | TL creates in F0; **owner** fills in | F0 → phase 4 |
| `data/i18n/es-AR.json` | each engineer, **its own top-level key only** (`commitments`, `arcs`, `battles`) | feature branch, after content approval; TL resolves the merge |
| `relations[]` in `data/characters.json`, `data/npcs.json` | graph engineer | feature branch, after D10 |
| `events.json`, `sessions.json`, `quests.json`, `locations.json`, `routes.json` | nobody in phases 4–6 | — |
| `js/chronicle-editor.js`, `js/chronicle-taller.js` | nobody in phases 4–6 (they keep new relation fields intact — graph tests it) | — |
| `docs/data-model.md`, `docs/features.md`, `docs/architecture.md`, `docs/DESIGN_SYSTEM.md`, `README*.md`, `CLAUDE.md` | TL at integration, from each engineer's `docs/<feature>.md` | phase 6 |

## 11. Change log v0 → v1 (contract change requests)

| Request | From | Decision |
|---|---|---|
| Event reference gains `certainty` | arcs CCR-1 | **Accepted** (§1) |
| Export `findIn`/`numberQuery`; build helpers on `ctx` | arcs CCR-2, battles CR2/CR3 | **Accepted** (§3) |
| `blocks` on registered kinds (`arc`, `battle`) | arcs CCR-3 | **Accepted** (§7) |
| Search hook `{kind, entries, tie, byNumber}` | arcs CCR-4, battles CR3 | **Accepted** (§3, §5) |
| Facade members | all | **Accepted** — one merged list (§7) |
| `ctx.error`; report levels `error`/`warning` | arcs CCR-6, battles CR1 | **Accepted** |
| `resolveRef` for registered kinds | battles CR4 | **Accepted** via `kinds` (§3) |
| `place.*Ids` include sub-places | battles CR6 | **Accepted**, one rule for all (§3) |
| `battlesOrder` pref | battles CR7 | **Rejected for now** — visit state, like the Quests status |
| Section mode in visit state; left page keeps the mode beside an open entry; one generic switch | calendar CCR-1, graph CCR-2/CCR-5 | **Accepted** (§4) |
| `parseHash` accepts mode kinds with or without id | calendar CCR-3 | **Accepted** (§4) |
| `cancelled` → `other` tone | calendar CCR-4 | **Accepted** |
| `session.when` | calendar CCR-5 | **Rejected** — `model.calendar.sessionSpans` + `sessionSpan()` |
| Header `actions` slot; `person.viewGraph` key | graph CCR-3 | **Accepted** (§7) |
| `event.relationEdgeIds` | graph CCR-4 | **Accepted** (§3) |
| Dates computed only by the calendar (`spanOf`) | TL (battles/arcs both planned span maths) | **Added** (§3) |
| Feature files eager, not lazy | TL (graph evaluation) | **Added** (§2) |

## 12. Foundation F0 — as built (v1.1, binding for phase 4)

Commit `F0` on `integration/campaign-features`. Where this section is more precise than §1–§10, it wins.

**Model (`js/chronicle-model.js`).** `use(ext)` (replace by id, sorted by `order`), `extensions()`, `extensionFiles()`,
`findIn`, `numberQuery`, `CERTAINTY`, `DATE_PRECISION` exported. `build()` builds the base model, then runs every
`ext.build(model, raw, ctx)`; `ctx` = `{locale, t, L, translations, content, overlays, warn, error, fold, foldAll, nonEmpty,
arr, str, uniq, overlay(kind,id), pickStr, pickArr, sameLen, variants, vocab, part, named, textsOf, within, dayRange,
dateLabel}`. An extension that throws becomes an `error` issue with code `<id>.build` (`.validate`, `.checkTranslations`) —
the chronicle still loads. `validateData` runs `ext.validate(raw, model, report)`; `checkTranslations` runs
`ext.checkTranslations(raw, content, report)` (messages get the `i18n/<code>:` prefix). Issues from extensions carry `code`.
`searchAll` appends each `search.kind` after the base kinds; with a number query an entry scores 4 when
`byNumber(entry, no, num)` is true (`num.day` says the number is a campaign day), else never; `tie(entry)` returns the
string to compare (default `nameEn || titleEn || id`). Searchable entries need `nameKeys` (**array** of folded strings),
`searchText`, `contextText` (folded). `resolveRef` asks each `kinds[kind](model)` (a `Map` or an object by id).

**Feature files.** Stubs exist and are registered, loaded at start (pure modules after the model; views after
`js/chronicle-views.js`; locales after the main ones) and precached. Styles are `<link>`ed in `<head>` (not `<helmet>`).
The pure stubs already declare `files` and `kinds` (calendar → `commitments`/`commitment`, arcs → `arcs`/`arc`,
battles → `battles`/`battle`). `data/commitments.json`, `data/arcs.json`, `data/battles.json` exist as `[]` (no
404s) and are precached; each engineer fills its own after content approval. The page fetches `M.extensionFiles()`
(a missing or broken file = that feature with no records); `tools/validate-data.js` and `tools/apply-draft.js` load
the same modules through `tools/feature-modules.js` (`FEATURES`, `FEATURE_MODULES`, `loadFeatures()`) — tests use it too.

**Views (`js/chronicle-views.js`).** `register`, `list`, `sectionOf`, `modesOf`, `detailOf`, `blocksFor`, `actionsFor`,
`searchRowsFor`. Precisions to §7:
- `section: { id, has(model) → bool, render(ui) }` — the tab shows only while `has` is true; `#/<section>` always works
  (no view → a generic empty page).
- `modes: { chronicle|characters: { <mode>: { label(ui) → string, icon?: ICONS key, render(ui, arg) } } }` — the switch is
  drawn by the page (first button `modes.<section>`); the mode replaces the section's list (Chronicle: the toolbar, filters
  and active-filter chips stay; Characters: the search field stays). `arg` is the route's optional id.
- `details: { <kind>: { render(ui, id) → [meta, element] | null } }` — `meta` may set `kindLabel`, `mapHref`,
  `prevHref/nextHref…`; `null` = not found. The element must put `ref: ui.headRef` on its `h1` (focus on phones).
  **The reading pane is memoized** on route, language, layout, model and the section's mode: blocks must
  be pure functions of `(model, id/entity)` — never of `ui.local`. A detail with parts keeps the open one in the address
  (V2: `ENTRY_TABS`, `ui.route.tab`, `ui.openTab(id | null)`, `ui.tabHref(id | null)`; `null` = the first).
- `blocks` / `actions` per kind return an element or `null`; actions render in the event page's action row (under the
  byline) and in the character page's row (beside *Show in the Chronicle*). Use `ui.action(href, icon, label)`.
- `searchRow(ui, kind, ent, q)` → `{title, sub, icon?, icoCls?}` or `null` (default icon: `GROUP_ICON[kind]`).
- A view that throws renders nothing for that slot and logs once (`[chronicle] <owner> <slot>`).

**Facade additions** (beyond §7): `id`, `MapL`, `I18N`, `lang`, `route`, `mode` (the current section's `{id,arg}` or
null), `setLocal(patch | fn, cb)`, `chip(vm)` (personChip/placeChip markup), `relRow(vm)` (questRow markup),
`evRowEl(vm)`, `badge(tone, label, id)`, `cardIds(kind, id)` (a card's name and description for a screen reader), `action(href, icon, label)`, `beats(refs, {roles, groupBySession, suspected})`; `suspected` = the words of its mark when «sin confirmar» is not enough
(`.cc-beat ev-<family>`, `is-suspected` dashed; groups link to their session), `eventCard(ev, {meta, summary, key})`,
`seal(p)` returns a style **object** (for `h()`), `viewHref(section, mode, arg)`.

**Routes.** `parseHash` → `{section, kind, id, mode?, modeId?}`; `state.modes[section]` follows mode routes (bare
section → list; entries keep it); closing an entry / Back fallback / *Return* go to `sectionRoute(section)`. Sections
`arcs`, `battles` (`view:true`, tab only with records), `now` (`view:true, hidden:true` until phase 7).

**Tests.** `tests/extensions.test.js` (hooks, registry, wiring, locale parity, banned APIs, CSS tokens and scoping —
selectors must start with `.cc-` or `.cc-app`); `tests/browser/features.mjs` runs `tests/browser/<feature>.mjs` for every
feature that has one (`npm run test:features`, also the end of `npm run test:browser`; `FEATURES_ONLY=<regex>`).
Known, pre-existing: smoke check *find · 320px* fails on this machine on `main` too (hint 195 px in a 174 px field).

**v1.2 — reverse-index properties (TL decision after the calendar's C1).** The properties a feature adds to base
entities (`EXTENSION_PROPS` in `tools/feature-modules.js`: `when`, `commitmentIds`, `arcIds`, `battleIds`,
`relationEdges`, `relationEdgeIds`) are **ordinary enumerable properties** — never `Object.defineProperty` tricks, which
spread/JSON copies silently drop. Deep-equal tests compare `baseView(model, Object.keys(baseline))` (same file), which
drops those names and the features' namespaces; any other change to a base field still fails. A new name goes on that
list only through the TL.

**v1.3 — features reach each other through `ChronicleModel.peer(id)` (TL decision after the arcs/battles reviews).**
A feature that offers functions to others registers them as `use({ id, …, api: { … } })`; a consumer calls
`Model.peer("calendar")` and gets that object, or `null` when the feature is not loaded (then it degrades). Same in the
page and in Node (validator, tests) — never `root.ChronicleCalendar` (absent in Node) or `require.cache` lookups by
file name. The calendar's `api` holds at least `spanOf`, `dateKey`, `labelFor`; arcs' and battles' hold their dashboard
helpers. Also: `ui.metaLine` joins parts with no-break spaces (`\u00a0`) — tests reading meta lines normalise them.

**v1.4 — no texture tokens in feature stylesheets (TL decision after the graph's CCR).** `--paper`/`--leather` and
the surfaces built on them (`--page-bg`, `--panel-bg`, `--popup-bg`, `--bar-bg`, `--float-bg`) hold `url()`s relative
to `index.html`; used from `css/<feature>.css` they resolve against `css/` (404). Root-relative paths would break the
GitHub Pages sub-path, so feature sheets use the flat tokens (`--popup-top`, `--card-bg`, …) and draw inside the page's
own textured surfaces. `tests/extensions.test.js` #10 enforces it.

**v1.5 — refinement round (`MASTER_REFINEMENT_PLAN.md` §5–§6, approved by the DM).** Additions only: every name of
v1–v1.4 stays, every new field is optional, and a consumer works without it, so the branches can land in any order.

*Navigation.* `SECTIONS` holds a fixed bar: `tab` (desktop/tablet: now, chronicle, sessions, quests, characters, map)
and `primary` (phones: now, chronicle, sessions, quests). Every other visible section lies under **Más** — a disclosure
menu (`.cc-menu`, `[data-more=tab]`) from 720 px, the bottom sheet (`.cc-sheet`, `[data-more=sheet]`) below. A new
section never adds a tab.

*Page.*
- A view marks the chosen thing of a mode with `data-reveal` (one element); the page brings it into view, clear of the
  sticky bar, when the mode's argument changes (`#/chronicle/calendar/d0032`). Same argument again (Back from an entry)
  = the scroll the reader left. `data-reveal="inside"`: only for an argument changed in the view itself, never when it has
  just been opened (the graph: its title and switch stay on screen). `ui.reveal()` does it on demand (a choice kept in `ui.local`); call it after the render
  (`ui.setLocal(patch, () => ui.reveal())`).
- Each `.cc-beat` of `ui.beats` carries `data-role` (the reference's role), so a stylesheet can treat a prelude or an
  outcome differently.
- The Relationships rows of a person's page show the relation's kind from `model.graph` (`graph.type.*`, "(?)" when
  suspected), nothing while it is `unknown`.

*Between features (all through `peer`).*

| Provider | Interface | Read by |
|---|---|---|
| battles | `pendingFates(model)` → `[{battleId, personId, sideId, outcome, evidence, session, later: {eventId, session, text}\|null, mention: {eventId, session}\|null}]` — only `captured`/`escaped`, never `later.closed`; `text` in the model's language | now |
| calendar | `commitmentState(model, c)` also gives `dueText` and `leftText` (whole phrases in the model's language, `""` when nothing can be said) | now, battles |
| calendar | `settledIn(model, sessionNo)` → commitments whose recorded resolution belongs to that session | now |
| calendar | `dateInfo(model, day)` → `{day, date, recorded, provisional}`: `date` = the date to show (computed once the calendar is confirmed, the logs' wording until then), `recorded` = the logs' wording, filled only when it differs from `date`, `provisional` = the canon reading while unconfirmed | arcs, graph, battles, the page |
| calendar | `openCommitments(model, {personId})` counts `responsibleIds` as well as `characterIds`/`npcIds` | now |

Deadline and fate wording has one source each (`calendar.*`, `battles.personal.*`): consumers never re-word it. Dates are
written through `peer("calendar").labelFor`, never from `event.when.label` directly.

*Optional data fields.* `battles.json`: `locationIds[]`, participant `later: {eventId, text, closed?}`. `commitments.json`:
`responsibleIds[]`, `setBy.personId`, status `unknown`. `sessions.json`: `partyAt: [{characterIds[], locationId}]` (where the
log leaves each member; read by now). `quests.json`: `protagonistIds[]` (subset of `characterIds`, as in arcs; read by now).
`relations[]`: `changes: [{eventId, kind}]` with `kind` = `start`·`strain`·`break`·`betrayal`·`reconciliation`·`end`; type
`rival`; role `client` instead of `warlock`; `binding` may go without a role. Each is validated by the feature that reads it
(its `validate`/`build` hook, its own codes), translated by position where it holds text, and kept intact by the Taller.
The base model does not carry `partyAt`/`protagonistIds`: the dashboard's `build` hook reads them from `raw` into its own
namespace `model.now`; base entities get no new property.

*Taller.* `E.publishedFiles()` = the files read again before checking and exporting, features included. Changing a
relation's person drops `type`, `role`, `certainty`, `eventIds` and `changes` (`E.withRelationPerson`).

*Tests.* `SMOKE_PART=<i>/<n>` runs one of n parts of `smoke.mjs` side by side with the others; `SMOKE_ONLY=<regex>` a subset. The
known failure of §12 (*find · 320px*) is fixed: the phones' hints are shorter.

**v1.6 — refinement round 2 (`REFINEMENT_ROUND_2.md`).** Additions only; every consumer works without them.

- **Calendar.** `peer("calendar").groupCommitments(model, list)` → `[{key, by: {kind: "character"|"quest", id}|null, items: [commitment],
  responsibleIds, title, display, label, tone, dueText, leftText}]`: a list (from `openCommitments`) with the ones that belong
  together side by side — one person's demands on the same people, else one quest's. A group of one has `by: null`. The group
  says only what all its items share (`""` when they differ) and the most pressing state; each item keeps its own page, state,
  deadline and source. Now and the calendar show the same groups; nobody else groups commitments. Words: `calendar.groupBy`,
  `calendar.groupCount`.
- **Graph.** `relations[].changes[].kind` also takes `strengthen`, `nature` (the tie turned into another kind), `confirm` and
  `refute` (a suspected tie settled). Same rule as before: only what an event records as happening there.
- **Battles.** `battles.json` → `scale`: `major` (default) | `minor` (a skirmish worth keeping, told by one event or two).
  Never derived from who won, nor from how long the text is.
- **`ui` facade.** `partyChips()` → the party filter's chips `[{id, name, on, cls, sealCls, seal, mono, onToggle}]` (the
  Chronicle's own filter, the same the map's party rows use) and `resetFilters()`. While a Chronicle mode is on screen the row of
  active filters leaves the people out: the mode shows the chips.
- **Tests.** The frozen campaign has none of this; new fields are tested on fixtures, and rules that must hold of any campaign in
  `published.test.js` (TL).
