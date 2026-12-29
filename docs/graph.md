# Relationship graph — technical notes

> Folded into the shared documentation at integration ([features](features.md#the-relationship-graph), [data model](data-model.md#relation-types-optional-for-the-relationship-graph), [architecture](architecture.md#campaign-features-extensions), [development](development.md#tests)); kept for the engineer-level detail. Where they differ, the shared docs and the code win.

The Characters section's second mode: who is tied to whom, drawn from what the chronicle records. Plans:
`docs/plans/RELATIONSHIP_GRAPH_PLAN.md` and `docs/plans/RELATIONSHIP_GRAPH_REFINEMENT.md` (approved; contract
`docs/plans/SHARED_ARCHITECTURE.md` §12). These notes say what was built, how, and what the DM decided.

## Files

| File | What it holds |
|---|---|
| `js/chronicle-graph.js` | `window.ChronicleGraph` / `module.exports`, registered with `ChronicleModel.use({id:"graph", order:40})`. Pure: no DOM, no storage, no clock. |
| `js/chronicle-graph-view.js` | `ChronicleViews.register({id:"graph", order:40, modes, actions, blocks})`: the graph mode, the character page's action and block. `ui.*` only. |
| `locales/graph.{en,es-AR}.js` | The `graph` namespace (identical keys; a test checks every key the view uses). |
| `css/graph.css` | `.cc-graph*`, `.cc-g*` rules and the small map's (`.cc-mm*`, `.cc-ties`), tokens only. The phone layout hangs on `.cc-graph.is-phone` (set from `ui.isMobile`, the same breakpoint the page uses). |
| `tests/graph.test.js`, `tests/browser/graph.mjs` | Unit tests (every rule both ways, the list = the drawing, nobody overlapping at any centre, on the small map either) and browser tests at 1280 and 375 px on classified fixtures served through `page.route`; the small map at 390 × 699, 320 × 640, 1280 and 1440 on the frozen campaign. |

## Data (optional fields on `relations[]`)

`characters.json` / `npcs.json` relations may carry, besides `id` / `label` / `reverseLabel`:

- `type` — a `RELATION_TYPES` key (below); missing = `unknown` (drawn plain, no arrow, listed as unclassified).
- `role` — the role of the record's **target** (`id`) in a directed type; it decides the arrow, whichever side stores the
  record. `role === roles[0]` → the arrow starts at the target; `roles[1]` → it ends there.
- `certainty` — `confirmed` (default) | `suspected` (dashed, “?”): how the tie entered the chronicle.
- `eventIds` — events that show the tie; kept unique, sorted in story order (`firstEventId` = the earliest).
- `sessions` — session numbers whose log says it, where no event does (a tie only a list of characters records).
- `changes` — what happened to the tie, `[{ eventId, kind }]`, each in one event. Only what an event records as *happening
  there*, in its own words: “kisses her” starts a romance; an oath to go on serving, a wish to be free or a favour between
  friends shows the tie, it does not say that it changed. That, and what is merely learned in an event (an old kinship
  revealed, a spirit already in the armour), goes in `eventIds`. The events of the changes count as evidence, no need to
  repeat them.

| `kind` | what happened | the tie from then on |
|---|---|---|
| `start` | it began | current |
| `strengthen` | it grew closer or firmer | current |
| `strain` | it was strained | strained («se resintió») |
| `break`, `betrayal`, `end` | it broke, was betrayed, ended | past («terminó», a thin line) |
| `reconciliation` | they made peace | current |
| `nature` | it turned into another kind of tie: `type` is what it is **now**; what happened before is told without it («cuando era de otro tipo») | current |
| `confirm` | what was suspected proved true | confirmed; its state stays as it was |
| `refute` | what was suspected proved false | ruled out («se descartó», a dotted line), never confirmed |

What became of a tie follows from its **last** change (story order) and is never stored; without `changes` nothing is said
about it. There is no measure of affinity: only what happened, and where it is written. `confirm` and `refute` settle a tie
recorded as `suspected`, and the record keeps saying so (`graph.notSuspected` otherwise): the history then reads from the
hypothesis to its answer. Two people tied in two ways at once are two records, which the graph draws side by side.

They are never translated (`graph.translatedField`); `label` / `reverseLabel` keep their meaning (the owner's side / the
target's side, as the character pages show them). The Spanish overlay pairs relations **by position**: one entry each, in
the same order (an empty `{}` = English); a list of another length is ignored with the base model's warning, and people
left without a list are named by `graph.untranslated`. Faction membership is **not** a relation: it comes from
`factionIds` (edge `<member>@<faction>`, member → faction).

The real records carry them since the DM approved the classification (D10, below): 53 relations, none `unknown`, plus 4
memberships. Everything still works on untyped data.

### `RELATION_TYPES`

**One convention for every arrow: it starts at whoever does what the word says and ends at whoever it is done to** —
"X —word→ Y": Sorfon —devotion→ Pelor, Vax'ildan —service→ the Raven Queen, a member —membership→ the faction, the Raven
Queen —patronage→ Mortis; in a family, from parent to child. `roles` is written in that order, the sentence of each kind
names the two in that order (test 3b), and the legend says it in one line. A record's `role` never depends on it: it names
what its target *is* (`devotee`, `patron`…), so changing the convention changes this table and no data.

| key | direction | roles [from, to] | family (colour) |
|---|---|---|---|
| family | optional | parent, child | turning |
| romance, friend, ally | none | — | social |
| acquaintance | none | — | neutral |
| pact | none | — | arcane |
| patronage | required | patron, client | arcane |
| devotion | required | devotee, deity | vision |
| service | required | servant, master | vision |
| mentorship | required | mentor, student | discovery |
| protection | required | protector, protected | journey |
| binding (*vínculo mágico*) | optional | binder, bound | arcane |
| rival | none | — | conflict |
| enemy | optional | aggressor, target | conflict |
| membership (derived only) | required | member, faction | member (its own colour, thin line) |
| unknown | none | — | neutral |

A new type = one entry in `RELATION_TYPES` (with its `group`), its name (`graph.type.<key>`) and, when it can be directed, its sentence
(`graph.sentence.<key>`, with `{from}` and `{to}`) in both locales.

## Model (`model.graph`)

`build(model, raw, ctx)` adds, after the base build:

- `model.graph = { edges, edgeById, edgesOf (Map personId → edge[]), typesPresent, stats }`.
- Edge: `{ id, owner, target, from, to, directed, type, role, certainty, labels: {personId: text}, eventIds, firstEventId, sessions, changes, state: "current"|"strained"|"past"|"refuted"|null, origin: "relation"|"faction" }`.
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
| `graph.unknownEvent` | error | an `eventIds` entry, or a change's event, that is no event |
| `graph.unknownSession` | error | a `sessions` entry that is no session |
| `graph.badChange` | error | `changes` is not a list, or an entry lacks its `eventId` or a known `kind` |
| `graph.unknownType` | warning | an unknown `type` (shown as `unknown`) |
| `graph.missingRole` | warning | a required-direction type without a role (drawn without arrow) |
| `graph.roleOnSymmetric` | warning | a role on a symmetric type |
| `graph.contradiction` | warning | two typed records of one type between one pair disagreeing in direction or certainty |
| `graph.badCertainty` | warning | `certainty` not `confirmed` / `suspected` |
| `graph.notSuspected` | warning | a `confirm` or `refute` on a tie not recorded as `suspected` |
| `graph.dupEvent` | warning | an event listed twice |
| `graph.translatedField` | warning | `id` / `type` / `role` / `certainty` / `eventIds` / `sessions` / `changes` in `data/i18n/*.json` |
| `graph.untranslated` | warning | people whose relations have no list in a language that translates other people's (one message, naming them) |

Untyped records are never duplicates of each other (they may say different things).

### API for other features

`relationsOf(model, id, {types?})` → `[{edge, other, label}]`; `edgesAmong(model, ids)`; `stats(model)`;
`graphHref(id?)`; `defaultCenter(model)`; `labelFrom(edge, id)`; `otherEnd(edge, id)`.

View helpers (pure, tested in Node): `ego(model, centre, expanded, filters)` → `{center, expanded, nodes:[{id, ring,
parentId, expanded, hiddenCount}], edges}` (BFS; ring 1 = the centre's relations; an expanded node adds its own relations
once; every edge between visible people is drawn; ring 1 puts people tied to each other next to each other);
`expand` / `collapse` (collapsing forgets what hung from the node); `normalizeFilters`, `isDefault`, `activeFilterCount`;
`nearestInDirection` (arrow keys); and:

- `applyFilters(view, filters, model)` — **the ties on the view that pass, the people they join, and the centre**, + `hidden:
  {nodes, edges}`. A tie between two others stays although the way from the centre to them is hidden: they hang from
  someone they are still tied to, or, when nothing joins their group to the centre, from the centre without a line.
- `filterOptions(view, model)` — the values worth offering: `types` with their counts, `categories` and `factions`, each of
  which leaves some tie; `certainty` and `party` (booleans) only when they tell the ties apart.
- `listOf(view)` — the view in words: `tree` (`[{id, ties, kids}]`, everyone under the one they hang from) and `between`
  (the other ties). Exactly the people and ties drawn, once each (test 7c, at every centre, with and without filters).
- `changesOf(edge)` → `[{edge, eventId, kind, before}]` — what happened to a tie, in story order; `before` = a later `nature`
  made it what its `type` says now, so that type is not to be read into this change. `historyOf(view, model)` = the same for
  all the ties on the view.
- `inSpanish(write, ...people)` → `write(...names)` with the names' articles as a Spanish sentence wants them: «del perro
  intermitente de Melissa», «a la Reina Cuervo». An article the English name has too is part of the name and stays: «a La
  Toma». Every phrase with a name inside goes through the view's `about(ui, key, {name: person})`.
- `nameLines(name)` → a name in at most three lines of up to 16 characters, as even as they can be; never cut unless it
  needs a fourth (none of the campaign's does, test 8a).
- `layout(view, model, shape)` → `{size, nodes: Map(id → {x, y, r, ring, angle, name, w, h})}` — deterministic, radial. Ring 1
  evenly from the top; it does not move when a node expands. A crowd (25 or 40 ties, test 8f) stands in up to three shells,
  one person in, the next out, as near the centre as leaves everyone clear of each other and of the lines between them.
  Each outer ring is packed on the whole circle (`spread`: everyone as near as possible to the angle of the one they hang
  from, side by side the width of the names apart, one above the other the height of a person) and is only as large as what
  it holds and what lies inside it need. `shape` = the proportions the circles are drawn in: `round`, `tall` (a phone's
  plate) or `slim` (under 360 px), for up to 14 ties; more are always round. Nobody's shape or name touches another's; with
  everybody expanded the side stays ≤ 2,000 around every person of the campaign, in every shape (test 8b).
- `edgeGeometry(view, layout)` → `[{id, d, mx, my, curve}]` — several ties of one pair side by side; a tie between two others
  bends just enough to pass clear of everyone else, never through the centre; ends stop at the rim — an arrowhead also
  before the «+N» (`badgeOf(place)`, the one place that says where it is drawn) — or, from below, under the name while the
  line has room for it.
- `labelPlaces(layout, geometry, [[edgeId, [line, …]]])` → where the words on the lines go: along (or beside, up to 48 units off) their
  line, clear of people, names, arrowheads (`geometry[].head`) and the words already placed. A head says who does what to
  whom: on a short line the word moves towards where the arrow starts (test 8g). A place nearer another line than its own
  costs `STRAY`: it is taken only when there is no other (7 of 119 words at 320 px, one at most at 375, none at 1280).
- `bounds(place)` (a person with their name), `extent(layout, geometry)` (all of it, lines included).

Known limit: with several people expanded, far ties cross other names, and now and then a person, however they bend (3 of
2,127 lines over the 145 ways of expanding one or two people around the nine busiest centres).

A centre with dozens of ties: on a phone the first view is readable around the centre and the rest is a drag away. What
narrows it: the filters (each kind with its count), the search (it lights who matches), *Ajustar a la vista*, the list in
words, or centring on someone else.

Performance (Node, test 14): 300 people / 600 relations, build + ego + filters + layout + geometry: median under 10 ms.

## View

- Route `#/characters/graph[/<personId>]` through `modes.characters.graph` (`label`, `icon: "graph"`, `render(ui, arg)`).
  The page draws the List | Graph switch and keeps the Characters search above; the search lights matches in the graph
  and offers *Centrar en …* for those not shown (`ui.M.findPeople`, count through `ui.findMsg`).
- Centre: the route's id, else the last centre of this visit (`ui.local.center`), else `defaultCenter` (the most
  connected, party first on a tie — Sorfon on the real data).
- Visit state in `ui.local`: `center`, `filters`, `byCenter[centre] = {expanded, view, selected, focus}`. Back to a centre
  finds its expansion, zoom/pan, selection and focus again; the language switch keeps them.
- **The pose** `{k, cx, cy}` = screen pixels per world unit and the world point (from the centre) in the middle of the
  plate. In those units neither a bigger layout nor a smaller plate resizes or moves what is on screen: expanding keeps
  everyone where they were and only pans if the people who appear need it. `ui.Viewport` wires wheel, drag and pinch; the
  arithmetic is here (`bound`, `zoomAt`, `reveal`), because the page's own pins a small world to the middle, under the
  card. Written straight to the world div during gestures, saved when they end (wheel: 300 ms later) only when changed.
- `freeArea()` = the plate without the open card (beside or below) and, on a phone, without the buttons' row. Fitting,
  zooming and `reveal(ids)` use it: whoever is chosen, focused or just expanded is never left under the card. The first
  view fits everybody (up to 1.35 px per unit); where that would be too small to read (a small phone) it starts readable
  (0.8): whole across or down where it fits, around the centre where it does not. With the buttons' row over it, a graph
  taller than the plate starts from its top instead, so nobody starts under them: it runs over at the bottom only, the
  centre always in sight (at 320 × 640, up to two of the nine around Sorfon are a drag away). Filters lay the graph out anew, so they
  drop the saved poses. The page's `data-reveal` is the bar with the plate, or the plate alone while a card or the filters
  are open: another centre chosen in the graph, or a card opened on a phone, brings it into view. It is marked `inside`:
  opening the graph scrolls nothing, so its title and the *Lista / Grafo* switch are on screen, and from 768 px of height
  the whole plate is too (`100vh` less the page over it, never under 420 px).
- On a phone the bar is one row (the centre, *Filtros*, the reset as an icon with its name for assistive technology), so
  the centre, the filters and the whole graph are on the first screen at 375 × 812. In a low window the plate leaves at
  least 76 px of the page free, so a finger can scroll past it; lower than 420 px the card lies under the plate, in the
  page, instead of over it. The filters open in a sheet (`ui.sheet`), so the plate keeps its place under them; on a touch
  screen Back closes them, and the card (`ui.layer`), before leaving the graph.
- **Words on the lines**: one person's ties at a time — the centre's at rest, the chosen person's, or only the chosen tie —
  with, under the kind, what became of it. A suspected tie between two others keeps its “?”. Once something is chosen,
  everything it does not touch recedes. Line = certainty (dashed only when suspected, dotted when ruled out) and weight
  (thin when over, or a membership); colour = the kind's family; none of them is the only cue: the words, the list and the panel say it all.
- SVG: nodes are `role="button"` with one roving tab stop; arrows move to the nearest person in that direction, `Home`
  the centre, `Enter`/`Space` select, `+`/`−` expand/collapse, `Esc` closes the card. Touch targets are 44 px on screen
  from the starting zoom up (they shrink with the graph when it is zoomed out, never into each other).
- Focus: opening a tie, from the card or its line, moves it to the panel's title; ✕ and `Esc` give it back to the person.
  A press counts once and a click without a press (assistive technology's) is never taken for the end of a drag.
- Panels (a bottom sheet on phones, beside the plate otherwise): a person's card (kind, their ties to the centre, *Abrir
  ficha*, *Centrar aquí*, expand/collapse, their other visible ties — each with the last thing that happened to it, and a
  way to the rest); a tie's panel (the pair, its kind and state, the direction in a sentence — `graph.sentence.*`; of a family, only the words recorded for it —, **Qué
  pasó**: its changes with their date, each side's own label, **Registrada en**: its other events and the session logs that
  say it); filters (only what `filterOptions` offers, or is on; how many are hidden, clear); a legend.
- **How a relation came to be what it is** is reached in two taps on a phone (the person, then their tie), and under the
  plate, folded, *Cómo cambiaron estas relaciones*: every change of the ties on it (`historyOf`), each to its event. The
  part is not there when nothing is recorded. Never a figure: only what happened, when, and where it is written.
- Dates: only `ChronicleModel.peer("calendar")` — `labelFor(model, day, "date")` and, where the log's wording differs,
  `dateInfo(model, day).recorded` («el registro dice …»). Without the calendar, the event's own row (day and session).
- Text alternative: `#cc-graph-list` (`aria-describedby` of the SVG), `listOf` as a nested list plus *Entre ellos*. On a
  phone every link and button that stands alone, here, in the panels and in the block of a page, answers over 44 px.
- At ≥ 1024 px with an entry open the graph stays on the left page (the plate is narrower, not docked).
- Character page: *Ver en el grafo de relaciones* (`actions.character`, only with relations) and, for the recorded
  relations, the folded block *Relaciones en detalle* in the *Relaciones* tab: what happened to each (those that changed
  first, and how many they are on the fold) and where it is recorded.
- That tab's list is the page's own, grouped by `relationGroups(model, id)` (also in `api`): `[{id, ties: [{personId, label,
  edge, family}]}]` in the order of `GROUPS`, none empty, the party first and then the recorded order. Each type names its group in
  `RELATION_TYPES` (`group`; `unknown` → `other`), and `graph.group.<id>` names it in both languages: a new type needs one.

## The small map on a character's page

Over that list (beside it from 600 px of page), for whoever is tied to three people or more: the person in the middle, six
others around them. It answers *who, and what are they to them*; how a tie came to be, and who else they know, is the
graph's. With one or two people the list keeps its tiles with their figures. The page draws it (`index.html` › `_tieMap`,
rules `.cc-mm*` / `.cc-ties` in `css/graph.css`) from three pure functions here, of which `api` has the first and the last:

- `tiedTo(model, id)` → `[{id, group, ties: [{edge, personId, label, family, group, words, doubt}]}]`: everyone, each once
  with all their ties, by what the first one means (`GROUPS`), the party first in each. Ties in doubt or over come after
  the ones that stand, one that was ruled out never. This order is all the "importance" there is: none is recorded. The
  first six are on the map and in the summary's *Vínculos*.
- `shortTie(label, suspected)` → `{words, doubt}`: the label's first clause, up to 20 letters — never one the log then takes back or says in quotes («Su vieja 'socia', nunca por voluntad de él») —; `""` = the page names the kind
  instead (`graph.type.*`). A clause whose doubt is in the part left out («Su asesino, según dicen») is not used either: the
  kind, with «?». `HEDGE` lists the words of doubt of both languages; a third language adds its own there.
- `miniMap(model, id, {all, say})` → `{nodes, height, cy, rest}`, `null` under three: where each stands, in pixels but `x`
  (−1 … 1 across). One above, one below when they are even, the others in rows at both sides, as far apart as the words
  `say(tie)` returns need. `all` = up to twelve (`MINI`). Deterministic; at 390 px no name reaches another's (test 15c), at
  320 px a seal may touch a figure.

The drawing — the oval, the lines, the seal of each kind over its line, the light of its colour — is `aria-hidden`; what it
says is in the people's links (name, words, «?» read as «sin confirmar») and in the list, which holds **every** tie with the
log's whole words, a line each, and the kind again only for one in doubt, strained or over. Dashed = suspected, thin = over, two
lines = two ties. *+N más* (`state.ties`, this visit only, part of the pane's memo key) stands in the corner the layout
leaves free, so neither it nor anything over it moves when the map grows, and the focus stays on it. Without this feature
the page has the plain list and the bonds by name.

## D10 — answered on 2026-12-23

The DM approved the kind of the 43 recorded relations and the ten documented ones that were missing, row by row with
their evidence in `docs/plans/CONTENT_PROPOSAL.md`. Five stay `suspected`, as the chronicle words them. A relation and
its Spanish pair change together, and unit test 11 (53 relations, all classified) with them. The default centre stays the
most connected person (Sorfon).

## Contract change requests

1. *(Decided in `SHARED_ARCHITECTURE.md` v1.4: feature stylesheets use no texture tokens; `tests/extensions.test.js` #10 enforces it.)* **Token values with relative `url()`** (`--paper`, hence `--popup-bg`, `--page-bg`, `--panel-bg`, `--bar-bg`,
   `--float-bg`) resolve against the stylesheet that uses them: from `css/*.css` they request `css/assets/…` (404). The
   graph uses `--popup`; an absolute or root-relative path in the tokens (or a note in §12) would let feature CSS use
   the textured surfaces.
