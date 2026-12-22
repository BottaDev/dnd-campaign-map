# Relationship graph — technical notes

> Folded into the shared documentation at integration ([features](features.md#the-relationship-graph), [data model](data-model.md#relation-types-optional-for-the-relationship-graph), [architecture](architecture.md#campaign-features-extensions), [development](development.md#tests)); kept for the engineer-level detail and the D10 candidate table. Where they differ, the shared docs and the code win.

The Characters section's second mode: who is tied to whom, drawn from what the chronicle records. Plan:
`docs/plans/RELATIONSHIP_GRAPH_PLAN.md` (approved; contract `docs/plans/SHARED_ARCHITECTURE.md` §12). These notes say what
was built, how, and what still waits on the DM.

## Files

| File | What it holds |
|---|---|
| `js/chronicle-graph.js` | `window.ChronicleGraph` / `module.exports`, registered with `ChronicleModel.use({id:"graph", order:40})`. Pure: no DOM, no storage, no clock. |
| `js/chronicle-graph-view.js` | `ChronicleViews.register({id:"graph", order:40, modes, actions, blocks})`: the graph mode, the character page's action and block. `ui.*` only. |
| `locales/graph.{en,es-AR}.js` | The `graph` namespace (identical keys; a test checks every key the view uses). |
| `css/graph.css` | `.cc-graph*`, `.cc-g*` rules, tokens only. The phone layout hangs on `.cc-graph.is-phone` (set from `ui.isMobile`, the same breakpoint the page uses). |
| `tests/graph.test.js`, `tests/browser/graph.mjs` | Unit and browser tests (below). |

## Data (optional fields on `relations[]`)

`characters.json` / `npcs.json` relations may carry, besides `id` / `label` / `reverseLabel`:

- `type` — a `RELATION_TYPES` key (below); missing = `unknown` (drawn plain, no arrow, listed as unclassified).
- `role` — the role of the record's **target** (`id`) in a directed type; it decides the arrow, whichever side stores the
  record. `role === roles[0]` → the arrow starts at the target; `roles[1]` → it ends there.
- `certainty` — `confirmed` (default) | `suspected` (dashed, “?”).
- `eventIds` — events that show the tie; kept unique, sorted in story order (`firstEventId` = the earliest).

They are never translated (`graph.translatedField`); `label` / `reverseLabel` keep their meaning (the owner's side / the
target's side, as the character pages show them). Faction membership is **not** a relation: it comes from `factionIds`
(edge `<member>@<faction>`, faction → member).

**None of the real records carries these fields yet** (D10, below). Everything works on untyped data: 43 relations, all
`unknown`, plus 4 memberships.

### `RELATION_TYPES`

| key | direction | roles [from, to] | family (colour) |
|---|---|---|---|
| family | optional | parent, child | turning |
| romance, friend, ally | none | — | social |
| acquaintance | none | — | neutral |
| pact | none | — | arcane |
| patronage | required | patron, warlock | arcane |
| devotion | required | deity, devotee | vision |
| service | required | master, servant | vision |
| mentorship | required | mentor, student | discovery |
| protection | required | protector, protected | journey |
| binding | required | binder, bound | arcane |
| enemy | optional | aggressor, target | conflict |
| membership (derived only) | required | faction, member | family |
| unknown | none | — | neutral |

## Model (`model.graph`)

`build(model, raw, ctx)` adds, after the base build:

- `model.graph = { edges, edgeById, edgesOf (Map personId → edge[]), typesPresent, stats }`.
- Edge: `{ id, owner, target, from, to, directed, type, role, certainty, labels: {personId: text}, eventIds, firstEventId, origin: "relation"|"faction" }`.
  Ids are derived, never stored: `<owner>:<index in its relations[]>`, `<member>@<faction>`.
- `person.relationEdges` — `[{edgeId, otherId, type, label, dir: "out"|"in"|"none"}]`, by type then name; ordinary
  enumerable property (contract v1.2, `EXTENSION_PROPS`).
- `event.relationEdgeIds` — on every event (`[]` when none).

Labels come through `ctx.pickStr` exactly as the base model's relations (same language, same fallback). The base model is
unchanged (`baseView` deep-equal test).

### Validation (`graph.*`)

| code | level | when |
|---|---|---|
| `graph.self` | error | a relation to oneself |
| `graph.duplicate` | error | two typed records of one type between one pair agreeing in direction and certainty (either side) |
| `graph.badRole` | error | a role that is not one of its type's |
| `graph.membershipInRelations` | error | `type: "membership"` written by hand (it comes from `factionIds`) |
| `graph.unknownEvent` | error | an `eventIds` entry that is no event |
| `graph.unknownType` | warning | an unknown `type` (shown as `unknown`) |
| `graph.missingRole` | warning | a required-direction type without a role (drawn without arrow) |
| `graph.roleOnSymmetric` | warning | a role on a symmetric type |
| `graph.contradiction` | warning | two typed records of one type between one pair disagreeing in direction or certainty |
| `graph.badCertainty` | warning | `certainty` not `confirmed` / `suspected` |
| `graph.dupEvent` | warning | an event listed twice |
| `graph.translatedField` | warning | `id` / `type` / `role` / `certainty` / `eventIds` in `data/i18n/*.json` |

Untyped records are never duplicates of each other (they may say different things).

### API for other features

`relationsOf(model, id, {types?})` → `[{edge, other, label}]`; `edgesAmong(model, ids)`; `stats(model)`;
`graphHref(id?)`; `defaultCenter(model)`; `labelFrom(edge, id)`; `otherEnd(edge, id)`.

View helpers (pure, tested in Node): `ego(model, centre, expanded, filters)` → `{center, expanded, nodes:[{id, ring,
parentId, expanded, hiddenCount}], edges}` (BFS; ring 1 = the centre's relations; an expanded node adds its own relations
once; every edge between visible people is drawn); `applyFilters(view, filters, model)` (adds `hidden:{nodes, edges}`;
people only reachable through hidden ones are pruned; the centre always stays); `expand` / `collapse` (collapsing forgets
what hung from the node); `normalizeFilters`, `isDefault`, `activeFilterCount`; `layout(view, model)` → `{size, nodes:
Map(id → {x, y, r, ring, angle})}` (hand-written radial: ring 1 evenly from the top, children in their parent's sector,
ring radius grown from the labels' widths; deterministic; ring 1 does not move when a node expands); `edgeGeometry`
(parallel edges as side-by-side curves, ends trimmed at the rims); `nearestInDirection` (arrow keys).

Performance (Node, test 14): 300 people / 600 relations, build + ego + filters + layout + geometry: median well under 10 ms.

## View

- Route `#/characters/graph[/<personId>]` through `modes.characters.graph` (`label`, `icon: "graph"`, `render(ui, arg)`).
  The page draws the List | Graph switch and keeps the Characters search above; the search lights matches in the graph
  and offers *Centrar en …* for those not shown (`ui.M.findPeople`, count through `ui.findMsg`).
- Centre: the route's id, else the last centre of this visit (`ui.local.center`), else `defaultCenter` (the most
  connected, party first on a tie — Sorfon on the real data; D10).
- Visit state in `ui.local`: `center`, `filters`, `byCenter[centre] = {expanded, view, selected, focus}`. Back to a centre
  finds its expansion, zoom/pan, selection and focus again; the language switch keeps them.
- `ui.Viewport({min: .25, max: 4, aspectRatio: 1})`: wheel, drag, pinch; transforms applied straight to the world div
  during gestures, saved on gesture end (wheel: 300 ms later) only when changed. Phones start at a readable zoom centred
  on the centre; *Ajustar* fits the graph.
- SVG: nodes are `role="button"` with one roving tab stop; arrows move to the nearest person in that direction, `Home`
  the centre, `Enter`/`Space` select, `+`/`−` expand/collapse, `Esc` closes the card. Touch targets ≥ 44 px on screen.
- Panels (a bottom sheet on phones, beside the plate otherwise): a person's card (kind, ties to the centre, *Abrir ficha*,
  *Centrar aquí*, expand/collapse, their visible ties), an edge's panel (direction in words, type and role, each side's
  own label, the events with their date — `ev.when.label` when the calendar has put it on the event, else the campaign day; the calendar module
  itself is never read), filters
  (kind, type with counts, certainty, party only, factions, how many are hidden, clear), a legend.
- Text alternative: `#cc-graph-list` (`aria-describedby` of the SVG), a nested list of everyone shown and their ties.
- At ≥ 1024 px with an entry open the graph stays on the left page (the plate is narrower, not docked).
- Character page: *Ver en el grafo de relaciones* (`actions.character`, only with relations) and, for classified,
  suspected or evidenced relations only, the block *Relaciones en detalle* (none on the real data today: the page's own
  list already says everything an unclassified relation records).

## D10 — still with the DM

The plan's §1 table proposes a `type` / `role` / `certainty` for every record; nothing has been written onto the data.
Re-checked against the data after session 17 (43 records now, file order; the plan numbered 41):

| record | change since the plan | candidate (not written) |
|---|---|---|
| melissa → ayante | now “…kissed her under the stars” | **romance** (plan: friend, R) — or keep friend |
| melissas-blink-dog → melissa (new) | “His mistress; he comes to her whistle” / “Her blink dog” | **service**, role `master` (melissa → dog), or friend |
| torog → ereldra (new) | “The warlock who made a pact with him: the Soul Forge for her freedom” / “The lord of secrets she made a pact with” | **pact** (↔), or **patronage** role `warlock` (torog → ereldra) |
| raven-queen → mortis | reverseLabel now “His matron; once his mortal lover” | unchanged (devotion, role devotee); the #38 split question stands |
| forge-satyr (new NPC) | no relations | — |

Also pending in D10: the default centre (most connected = Sorfon), the arrow convention (role of the target).

## Contract change requests

1. *(Decided in `SHARED_ARCHITECTURE.md` v1.4: feature stylesheets use no texture tokens; `tests/extensions.test.js` #10 enforces it.)* **Token values with relative `url()`** (`--paper`, hence `--popup-bg`, `--page-bg`, `--panel-bg`, `--bar-bg`,
   `--float-bg`) resolve against the stylesheet that uses them: from `css/*.css` they request `css/assets/…` (404). The
   graph uses `--popup-top`; an absolute or root-relative path in the tokens (or a note in §12) would let feature CSS use
   the textured surfaces.
