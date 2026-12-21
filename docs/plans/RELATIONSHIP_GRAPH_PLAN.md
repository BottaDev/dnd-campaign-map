# Relationship Graph — implementation plan

> Owner: **Relationship Graph Engineer** (agent `graph-engineer`). Branch: `feature/relationship-graph`.
> Spec: `docs/plans/specs/relationship-graph.md`. Contracts: `SHARED_ARCHITECTURE.md` (v1). Status: **proposed — awaiting approval**.
>
> **TL review:** accepted. CCR-1…5 accepted into the contracts (facade gains `seal`/`sealCls`/`mono`, a `Viewport` factory
> over `MapViewport` and `viewHref`; the left page keeps the section's chosen mode beside an open entry; entry links through
> the generic `actions` slot with `person.viewGraph`; `event.relationEdgeIds`; one generic mode switch). Writing
> `type/role/certainty` onto the 41 records waits for the user's review of §1 (decision D10).

## 1. Analysis

**Current model.** A relation is `relations[{id,label,reverseLabel}]`, stored once on one of the two people. `build()`
(`chronicle-model.js` ~667–681) pushes `{id,label}` onto the owner and `{id, reverseLabel||label}` onto the target. `label`
describes the *target* as the owner sees it. Spanish: `people[id].relations[i]` `{label, reverseLabel}`, positional. `factionIds`
→ `faction.memberIds`.

**Figures (verified):** 27 NPCs carry 40 relations + 1 PC (Ayante) carries 1 = **41 records**; 53 people (party 4, person 32,
creature 7, deity 5, faction 5); 4 `factionIds` links to two factions (sorfons-mother, tessa → sarenraes-faithful; hungar,
ocisa → la-toma). At most **45 edges** (41 relations + 4 memberships).

**Limitations / inconsistencies:**
1. No type, direction or certainty stored — certainty lives only in wording ("Likely …", 4 records), direction only in wording.
2. The storing side does not tell direction: Ashardalon → Ereldra ("His warlock") is on the patron; the three suspected
   patronages are on the warlocks (Fungrim, Elías, Eskeliga). Meaning must be explicit in the data.
3. One record can hold two facts: Raven Queen → Mortis "Her devotee; once her mortal lover" (devotion + past romance).
4. Labels are long (up to ~90 chars) — they cannot be drawn along an edge: short type label on the edge, full wording in a panel.
5. Nothing links a relation to an event or dates it; the only way would be co-occurrence (forbidden). A start must come from
   events the DM names (`eventIds`).
6. Connectivity: one main component, three small clusters (de Rolo: Percy, Cassandra, Ripley, Sylas; Bahamut, Cromulus, Ubu;
   La Toma, Hungar, Ocisa), 13 people with no edges (gilmore, high-priestess-pelor, warlock-founder, iron-fist, dwarf-engineer,
   gnome-trader, marco, tyr, palace-postmaster, baba-yaga, sarenrae, metrodidacts, monster-jagers). Locus's label mentions
   "La Toma's bounty" but no link is recorded — not inferred. Sarenrae has no edge to her own faithful.
7. No duplicates or contradictions today. The base model accepts a self-relation unchecked (only the Taller flags `selfRef`).
8. "(?)" in a name (Hungar (?), Agro (?)) = the *name* is uncertain, never the relation's certainty.

### Type vocabulary (from the data's wording)

Arrows point **from the acting or senior party to the other**. `role` = role of the **target** (`id`), mirroring `label`.

| type | direction | roles (from → to) | edges today |
|---|---|---|---|
| family | optional | parent → child; no role = siblings/kin | 4 |
| romance | symmetric | — | 0 (1 if #38 is split) |
| friend (friendship, companionship) | symmetric | — | 4 |
| acquaintance | symmetric | — | 4 |
| ally | symmetric | — | 0 (the spec asks for it; never inferred) |
| enemy | optional | aggressor → target | 7 |
| pact (sworn between equals) | symmetric | — | 1 |
| patronage (warlock patron) | required | patron → warlock | 4 |
| devotion | required | deity → devotee | 4 |
| service (guard, emissary, champion, hound) | required | master → servant | 4 |
| mentorship | required | mentor → student | 1 |
| protection | required | protector → protected | 3 |
| binding (spell, thrall, charm, corruption) | required | binder → bound | 5 |
| membership | required, **derived from `factionIds` only** | faction → member | 4 |
| unknown | symmetric | — | fallback for untyped records |

### Classification of every record (candidates; R = needs DM review)

All confirmed unless marked suspected.

| # | stored on → id | label / reverseLabel (short) | type | role (of id) | arrow | certainty | R |
|---|---|---|---|---|---|---|---|
| 1 | ayante → sorfon | Pact sworn beneath the noon sun (both) | pact | — | ↔ | confirmed | |
| 2 | diomedes → ayante | His student / His master | mentorship | student | diomedes→ayante | confirmed | |
| 3 | sorfons-mother → sorfon | Her son / His mother | family | child | mother→sorfon | confirmed | |
| 4 | allura → mortis | Bound by her spell / Bound him… wardens | binding | bound | allura→mortis | confirmed | |
| 5 | vox-machina-emissary → raven-queen | Whose emissary / Her emissary | service | master | RQ→emissary | confirmed | R: service or devotion |
| 6 | cassandra → percy | Her brother / His sister | family | — | ↔ | confirmed | |
| 7 | ubu → bahamut | Whose guard he is / One of his guards | service | master | bahamut→ubu | confirmed | |
| 8 | caval → mortis | The one he betrayed / His betrayer | enemy | target | caval→mortis | confirmed | |
| 9 | locus → sorfon | Paid his bounty to redeem him / Claimed from La Toma's bounty | protection | protector | sorfon→locus | confirmed | R: protection, patronage or debt |
| 10 | gerard-cousland → sorfon | Likely kin (both) | family | — | ↔ | **suspected** | |
| 11 | vaxildan → raven-queen | Goddess he serves as champion / Her champion | service | master | RQ→vax | confirmed | R: service or devotion |
| 12 | fungrim → ereldra | His friend, pendant… / Her friend… | friend | — | ↔ | confirmed | |
| 13 | fungrim → ashardalon | Likely his patron / Likely one of his fourteen warlocks | patronage | patron | ash→fungrim | **suspected** | |
| 14 | fungrim → elias | Someone close, saved from the axe's light / …who shoved him out | protection | protected | fungrim→elias | confirmed | R: the closeness itself is of unknown kind (maybe a 2nd `unknown` record) |
| 15 | elias → ereldra | The warlock he hunted… pistol / Hunted her… | enemy | target | elias→ereldra | confirmed | R: current or past? |
| 16 | elias → ashardalon | Likely his patron | patronage | patron | ash→elias | **suspected** | |
| 17 | elias → ayante | The fighter from a bar in Emon / Remembers him… | acquaintance | — | ↔ | confirmed | |
| 18 | eskliga → ashardalon | Likely her patron | patronage | patron | ash→eskliga | **suspected** | |
| 19 | eskliga → ereldra | The warlock she charmed… / Charmed her… | binding | bound | eskliga→ereldra | confirmed | R: binding or enemy |
| 20 | melissa → ayante | Helmet for a lock of her hair | friend | — | ↔ | confirmed | R: friend or romance |
| 21 | melissa → sorfon | Shared her wine… | acquaintance | — | ↔ | confirmed | R: acquaintance or friend |
| 22 | dargan → sorfon | The son he raised / His adoptive father | family | child | dargan→sorfon | confirmed | |
| 23 | dargan → sorfons-mother | The woman he took in / Took her in | protection | protected | dargan→mother | confirmed | R: protection or family |
| 24 | ripley → percy | The de Rolo she tortured / …tortured him | enemy | target | ripley→percy | confirmed | |
| 25 | ripley → cassandra | The sibling she did not kill / Killed her brothers… | enemy | target | ripley→cassandra | confirmed | |
| 26 | zerxus → pike | Knew him when a paladin / A paladin she once knew | acquaintance | — | ↔ | confirmed | |
| 27 | zerxus → ashardalon | Besieges Dis / The lord of Dis… | enemy | aggressor | ash→zerxus | confirmed | |
| 28 | strahd → locus | Bred to be his hound / Wants him as his hound | service | servant | strahd→locus | confirmed | R: an intent, not actual service (binding or enemy?) |
| 29 | strahd → raven-queen | Robbed of Ravenloft… / Tore Ravenloft… | enemy | target | strahd→RQ | confirmed | |
| 30 | sylas-briarwood → cassandra | Enthralled by him / The vampire who enthralled her | binding | bound | sylas→cassandra | confirmed | |
| 31 | agro → elias | His rider / His jet-black horse, prized companion | friend | — | ↔ | confirmed | R: companion or service (a mount) |
| 32 | agro → ereldra | A rider from an old camp | acquaintance | — | ↔ | confirmed | |
| 33 | aldis → sorfon | Bound in the plate he wears / Spirit caught in his plate | binding | binder (bearer) | sorfon→aldis | confirmed | R: the binder is not recorded; maybe `unknown` |
| 34 | ashardalon → ereldra | His warlock / Her patron | patronage | warlock | ash→ereldra | confirmed | |
| 35 | pelor → sorfon | His devotee / His god | devotion | devotee | pelor→sorfon | confirmed | |
| 36 | pelor → ayante | His devotee / His god | devotion | devotee | pelor→ayante | confirmed | |
| 37 | pelor → torog | The Betrayer God he cast down / Cast him down | enemy | target | pelor→torog | confirmed | |
| 38 | raven-queen → mortis | Her devotee; once her mortal lover | devotion | devotee | RQ→mortis | confirmed | R: split into devotion + romance? (changes text in both languages) |
| 39 | bahamut → cromulus | His old dragon companion | friend | — | ↔ | confirmed | |
| 40 | torog → haftifaflmorhen | The dragon he corrupted / His corrupter | binding | bound | torog→haft | confirmed | R: binding or enemy |
| 41 | shadar-kai → raven-queen | The goddess they serve / Her hooded faithful | devotion | deity | RQ→shadar-kai | confirmed | |
| M1–M4 | from `factionIds` | — | membership | — | faction→member | confirmed | derived, never stored |

## 2. Technology evaluation

| Option | Size (min.) | Mobile | Offline / no build | Accessibility | Maintenance |
|---|---|---|---|---|---|
| **Hand-written SVG + deterministic radial layout (pure module)** | 0 deps; ~12–18 KB own code | DOM SVG, fine well beyond 100 nodes | plain scripts, precached | real focusable elements, token-themed | same pattern as `chronicle-map.js`/`_buildRoutesSvg`; layout testable in Node |
| d3-force (+quadtree/dispatch/timer), vendored | ~25 KB | animated ticks to settle (CPU on phones); nodes move on expand (lost bearings) | vendorable UMD | rendering still ours | physics not needed at 53 nodes |
| cytoscape.js | ~360 KB | canvas | vendorable | canvas: no nodes for screen readers/keyboard | heavy, own styling system |
| vis-network | ~500 KB+ | canvas | vendorable | poor | heavy |
| sigma + graphology | ~150 KB+ | WebGL, built for thousands of nodes | ESM, needs a bundler | poor | wrong scale, breaks no-build |

**Recommendation: (a).** ≤ 53 nodes / 45 edges; the largest first ring today is Sorfon's 8 neighbours — no library is
justified. Layout: ring 1 evenly around the centre (sorted by type, then name); ring k+1 inside its parent's angular sector,
so expanding never moves what is on screen; radii grow with node count using a minimum arc per node estimated from label
length; labels radially outside; edges between visible nodes as chords; several edges between one pair as parallel curves.

**Lazy loading — rejected for code, applied to work.** `chronicle-graph.js` must load at start (`build()`/`validate()`,
`person.relationEdges`); the view + locales are ~15 KB (~1 ms to parse); on-demand loading would add a loader, late registry
registration and a "first use must be online" gap. All graph files are precached; no graph is built and no layout computed
until the graph view is shown; layouts are memoized on (model, centre, expanded, filters, size).

## 3. Data model

Additive optional fields on a relation record (English file only; **no new translatable fields → `es-AR.json` unchanged**):

```json
{ "id": "ayante", "label": "His student", "reverseLabel": "His master", "type": "mentorship", "role": "student", "certainty": "confirmed", "eventIds": ["…"] }
```

- `type` — key of `RELATION_TYPES`; missing = `unknown` (drawn "unclassified", no message).
- `role` — the target's role, one of the type's roles; required for directed types, optional for `family`/`enemy`, not allowed
  on symmetric types. The model turns it into `from`/`to`.
- `certainty` — `ChronicleModel.CERTAINTY`, default `confirmed`.
- `eventIds` — only events the DM names; a relation's start is **derived** as the earliest of them. A `since` field was
  rejected (one source for dates); `note` dropped (`label`/`reverseLabel` already are the description).
- `RELATION_TYPES` lives in `chronicle-graph.js`: `{direction:"none"|"optional"|"required", roles, family, order}`. Extending =
  add an entry, its locale labels and its colour family. Families reuse existing `--ev-*` tokens (enemy = conflict; friend,
  ally, romance = social; patronage, pact, binding = arcane; devotion, service = vision; mentorship = discovery; protection =
  journey; family = turning; acquaintance, unknown = neutral; membership = `--gilt-dim` dotted).
- `membership` is never written into `relations[]` (the validator rejects it).

**Taller compatibility (verified by reading the code):** `finObject` copies `{...x}` and only touches label/reverseLabel;
`orderKeys` keeps a record's own key order, new keys last; `setIn` paths, `withList` add/move/remove and the id rename
(`{...r,id:to}`, line 452) keep the new fields. The Taller cannot *edit* them (out of scope): relations added there arrive as
`unknown`. **Layout gotcha:** `npcs.json` uses the "compact" layout (an object stays on one line only when flat) — a relation
with `eventIds` expands to several lines; data must be written exactly as `serialize` produces it (the byte-for-byte test
catches slips). A cited event deleted/renamed in a draft is reported by the graph's validate hook.

## 4. Model API — `ChronicleGraph` (`use({id:"graph", order:40})`)

- **`build(model)`:** `model.graph = {edges, edgeById, edgesOf: Map(personId → edgeIds), typesPresent, stats}` (nodes are
  existing person ids, not copies). Edge: `{id:"<owner>:<i>"|"<member>@<faction>", owner, target, from, to, directed, type,
  certainty, labels:{[owner]:label,[target]:reverseLabel}, eventIds, firstEventId, origin:"relation"|"faction"}`.
  `person.relationEdges = [{edgeId, otherId, label (this person's side), dir:"out"|"in"|"none"}]` sorted by type order, then
  name; `event.relationEdgeIds` (CCR-4).
- **`validate`:** errors `graph.self`, `graph.duplicate` (same unordered pair + same type, either side), `graph.badRole`,
  `graph.membershipInRelations`, `graph.unknownEvent`; warnings `graph.unknownType`, `graph.missingRole` (drawn undirected),
  `graph.roleOnSymmetric`, `graph.contradiction` (opposite directions for one directed type, or confirmed + suspected for the
  same pair/type), `graph.badCertainty`, `graph.dupEvent`. **`checkTranslations`:** warns when ids/enums appear in the overlay.
- **Pure helpers:** `ego(graph, centerId, expanded)` → `{nodes:[{id,ring,parentId,hiddenCount}], edges}` (all edges among
  visible nodes, no duplicate nodes); `expand`/`collapse` (collapse also removes nodes reachable only through it);
  `applyFilters(view, filters, model)` (never mutates; centre always kept; nodes cut off from the centre pruned; `hidden`
  counts); `FILTER_DEFAULTS`, `isDefault`, `layout(view,{w,h,labelWidth})` (deterministic), `nearestInDirection(positions,
  id, dx, dy)`; `relationsOf(model,id,opts)`, `edgesAmong(model,ids)`, `stats(model)`.

## 5. UI

- **Routes:** `#/characters/graph` (the centre used last this visit, else a default centre — D10); `#/characters/graph/<id>`
  (unknown id → not-found state with a person picker). "Centre here" pushes a route, so Back returns to the previous centre.
- **Context:** `ui.local = {center, byCenter:{id:{expanded,view,selected}}, filters}` (visit only). "Open page" →
  `#/characters/character/<id>`; Back restores expansion, zoom, selection, filters. A "Ver en el grafo" action on the character
  page when `relationEdges.length > 0` (actions slot, `person.viewGraph`).
- **Switch:** List | Graph segmented control in the Characters toolbar (the generic mode switch).
- **Plate:** viewport-height like the map; the `Viewport` factory over `MapViewport` (wheel zoom, drag, pinch, clamping;
  `aspectRatio` = layout h/w; fit = scale 1; recentre = `center({xp:50,yp:50})`); a move > 6 px is a pan; `touch-action:none`;
  floating `data-nopan` controls (zoom ±, fit, filters, list, legend), ≥ 44 px.
- **Nodes:** shape by category (PC portrait seal, person circle + monogram, deity double ring, creature diamond, faction
  shield); name always written (full name in `aria-label`); centre `--elev`, selected `--ribbon`; "+N" badge for hidden
  neighbours; 44 px hit area at any zoom.
- **Edges:** colour by type family, arrowhead when directed, dashed + "?" when suspected (colour never the only cue), 14 px
  invisible hit stroke; the selected node's edges show a short type label at their midpoint.
- **Edge panel** (side panel wide, bottom sheet on phones): "A → B · Patronazgo · sospechada", both sides' labels, linked events
  via `entityRow("event")` earliest first, or "sin acontecimientos registrados".
- **Node card:** name, kind, relation to the centre, Open page / Centre here / Expand-Collapse, its edges as buttons (keyboard
  and touch path to edges).
- **Search:** `findVm("characters")` + `M.findPeople`; matches highlighted, the rest dimmed; Enter selects a visible match or
  offers "Centrar en X".
- **Filters:** category; relation type (types present, with counts); confirmed/suspected/both; protagonists (edges touching a PC);
  faction (faction + members); "N ocultos"; **Borrar filtros**; **Restablecer vista** (clear, collapse, fit).
- **Keyboard:** one tab stop, roving tabindex; arrows → nearest node in that direction; Home → centre; Enter/Space select;
  `+`/`−` expand/collapse; Esc closes the card and returns focus; the plate keeps the focused node visible.
- **Accessible alternative:** a list of the ego network by ring (person link, type, label in the reader's direction, certainty
  badge, event count, "Centrar"); the SVG is `role="group"` with a summary `aria-label` and `aria-describedby` → the list.
- **Legend:** always-reachable `<details>` (types present, node shapes, line styles). **Empty:** "sin relaciones registradas"
  (memberships if any), "todo oculto por los filtros" (+ Borrar), "persona desconocida". `prefers-reduced-motion` disables
  expand transitions.

## 6. Incremental steps

0. TL foundation. 1. DM review of §1 (blocks step 9 only). 2. Pure module: vocabulary, edges + membership, `relationEdges`,
validate/checkTranslations, fixture tests (untyped data works: all `unknown`). 3. Ego, expand/collapse, filters. 4. Layout,
arrow-key navigation, performance tests. 5. Locales + parity test. 6. View: static render, legend, card, edge panel, list
alternative, `css/graph.css`. 7. Interactions: viewport, click vs drag, keyboard, search, filters + clear. 8. Routes + context
in `ui.local`, entry from the character page, Back restores. 9. Write approved `type/role/certainty` onto the 41 records;
validator clean; byte-for-byte test passes. 10. Browser tests + `docs/graph.md`.

## 7. Files

**Create:** `js/chronicle-graph.js`, `js/chronicle-graph-view.js`, `locales/graph.en.js`, `locales/graph.es-AR.js`,
`css/graph.css`, `tests/graph.test.js`, `tests/browser/graph.mjs`, `docs/graph.md`.
**Modify (owned):** `relations[]` in `data/npcs.json` and `data/characters.json` (es-AR unchanged).
**Requests to the TL:** `index.html` (facade, switch, actions slot, left page beside an entry), `sw.js`, `tools/validate-data.js`,
`package.json`, a "graph" icon (existing `target`, `filter`, `legend`, `unfold`, `fold` reused), `docs/data-model.md`.

## 8. Tests

- **Unit:** one edge per record; labels on the right sides; direction from `role` (#2, #13 stored on the warlock's side);
  membership derived; every validation code; `ego` on Sorfon = 8 neighbours; expanding Ayante adds Diomedes and Elías without a
  second Pelor; collapse removes only what hangs from the node; filters leave the model deep-equal; pruning; clear returns to
  defaults; layout deterministic, minimum node distance, in bounds, ring 1 stable on expand; arrow-key helper; locale parity
  with a label per type and role; base model deep-equal with/without the module; Taller (`putRecord`, `withText`, `withList`,
  rename, `finishPair`, `exportFiles`) keeps the new fields and order; real-data round trip.
- **Browser (desktop + 375 px):** switch + URL; the centre's real edges; card → page → Back restores context; expand/collapse;
  filters + clear; arrow markers + dashed suspected edges; wheel, drag, pinch (CDP touch), fit; keyboard path; list alternative;
  offline; the Characters list DOM unchanged.
- **Performance:** synthetic 300 nodes / 600 edges builds, filters and lays out < 10 ms in Node; graph route renders < 100 ms
  at ×4 CPU throttling; pan/zoom changes only the wrapper transform (memoized node subtree), no long task > 50 ms over 30 frames.
- **Accessibility:** names and roles on nodes/controls, visible focus, ≥ 44 px targets, colour never the only cue, polite live count.

## 9. Interfaces offered / needed

**Offered:** `ChronicleGraph.stats(model)` (dashboard), `relationsOf`, `edgesAmong(model, ids)` (arcs: relations within an
arc's cast), `graphHref(id)`; edge panels show event dates through `event.when` when the calendar provides it (optional).
**Needed:** TL foundation, the accepted CCRs, DM approval of §1.

## 10. Risks, questions, contract change requests

- **Risks:** classification partly subjective (all R rows to the DM); label width estimated by character count; thin edges hard
  to tap on phones (the node card's edge list is the fallback).
- **Questions (→ D10):** approve the table, especially R rows; split #38; default centre for `#/characters/graph`; the arrow
  convention ("from the acting or senior party"); will the DM supply `eventIds`; link Locus to La Toma only if recorded.
- **CCR-1** facade `seal`, `sealCls`, `mono`, `Viewport`, `viewHref`. **CCR-2** ≥1024 px with an entry open, the left page shows
  the section's chosen mode. **CCR-3** entry link by the Relationships heading / `cc-actrow` with `person.viewGraph`. **CCR-4**
  `event.relationEdgeIds`. **CCR-5** one generic view switch for sections with registered `modes`.

## 11. Acceptance

| Criterion | Covered by |
|---|---|
| A centre shows its real connections | `ego` uses recorded relations + `factionIds` only (unit + browser) |
| Expanding reveals more relations | expand/collapse tests, ring stability |
| Filters change the view, not the data | deep-equal test, pure `applyFilters` |
| Directed relations drawn correctly | `role` → from/to, arrowheads, tests on #2/#13/#34 |
| Unknown/suspected distinguished | `certainty` dashed + badge; `unknown` type |
| Nodes lead to their pages | card → `#/characters/character/<id>`, Back restores |
| No duplicated relations | `graph.duplicate`, one node per id, one edge per record |
| Desktop and mobile | browser at desktop + 375 px, pinch, 44 px targets |
| No list regressions | list DOM snapshot; base model unchanged with the module |
