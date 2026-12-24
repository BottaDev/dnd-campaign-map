# Narrative arcs — technical notes

> Folded into the shared documentation at integration ([features](features.md#narrative-arcs), [data model](data-model.md#arcsjson--narrative-arcs), [architecture](architecture.md#campaign-features-extensions), [development](development.md#tests)); kept for the engineer-level detail. Where they differ, the shared docs and the code win.

Notes on the arcs feature for the technical lead. The plan is `docs/plans/NARRATIVE_ARCS_PLAN.md` and the contracts are in `docs/plans/SHARED_ARCHITECTURE.md` (§12 is binding). `data/arcs.json` holds the four arcs the DM approved on 2026-12-23 (D5–D7), with their Spanish under `arcs` in `data/i18n/es-AR.json`; their texts and evidence are in `docs/plans/CONTENT_PROPOSAL.md`.

## Files

| File | Role |
|------|------|
| `js/chronicle-arcs.js` | `ChronicleArcs`, a pure module with no DOM. It registers itself through `ChronicleModel.use(extension)`. |
| `js/chronicle-arcs-view.js` | Registers through `ChronicleViews.register(...)`. Covers the `#/arcs` section, the `arc` detail, the blocks on other pages and `searchRow`. It uses only `ui.*`. |
| `locales/arcs.en.js`, `locales/arcs.es-AR.js` | The `arcs.*` namespace. Both files have the same keys. |
| `css/arcs.css` | Tokens only. Every selector starts with `.cc-`. It also draws the timeline's hierarchy: a plain step is quiet, a revelation, conflict or decision is bold beside a full dot, a turning point stands on a plate with a gilt diamond. The word always says it too. |
| `tests/arcs.test.js`, `tests/browser/arcs.mjs` | Unit tests on fixtures (the last one on the frozen campaign's four arcs), and the browser tests. The browser suite serves fixture arcs through `ctx.route` and never writes `data/`. |

## Data (`data/arcs.json`, optional)

```
[{ id, title, summary, status, scope, protagonistIds?, questIds?,
   beats: [{ eventId, role?, note?, certainty? }],
   situation?, open?: [{ text, eventIds?, certainty? }], resolution?, parentId?, relatedArcIds? }]
```

- `status` is one of `active | suspended | resolved | abandoned`. Each maps to an existing tone: `active`, `pending`, `done`, `other`. Arcs have no new colours, no progress figure and no percentage.
- `scope` is one of `individual | group | world`.
- A beat's `role` is one of `revelation | conflict | decision | turning | step`.
  - Without a role, the role comes from the event's type: revelation→revelation, decision→decision, combat→conflict. Any other type gives `step`. The beat is then marked `roleDerived`.
- `certainty` is `confirmed` (the default) or `suspected`.
- Spanish goes in `data/i18n/es-AR.json` → `arcs.<id>`: `{title, summary, situation, resolution, beats:[{note}], open:[{text}]}`.
  - Arrays are positional and apply only when they are as long as the English ones.
  - English is the fallback per field. Fields shown in English are listed in `arc.enOnly`, so the page can say so and mark them `lang="en"`.

## The model

`build` sets `model.arcs` (in stored order) and `model.arcById`. Everything else is derived from the beats' events and never stored:

| Field | What it holds |
|-------|---------------|
| `beats`, `eventIds` | In story order (`chronoIndex`), whatever the stored order. |
| `participantIds` | Everyone in the beats' events except the protagonists. Most beats come first, ties go by first appearance. Counts are in `beatCounts`. |
| `sessionNos`, `days` | The sessions and campaign days of the beats' events. |
| `placeIds`, `allPlaceIds` | The beats' places, and the same places together with the places they lie in (`within`). |
| `firstEventId`, `lastEventId` | The first and last events in the story. |
| `lastUpdate` | `{session, eventId}`: the highest session, then the latest event within that session. It is not the same as `lastEventId`; there is a test for this. |
| `open` | The arc's own open items. |
| `eventOpen` | The events' own `unresolved[]` lines. |
| `childIds`, `relatedIds` | `relatedIds` is symmetric, drops self-links and drops duplicates. A `parentId` loop is cut at its first arc, as the places tree does. |
| Search fields | `nameKeys`, `searchText`, `contextText`, plus `find` / `findText` for the section's search. |

Reverse indexes are ordinary enumerable `arcIds` (contract v1.2). They are added only to the entities an arc touches:

- the beats' events;
- the protagonists and participants;
- the arc's own `questIds` (never quests reached only through its events);
- `allPlaceIds`.

With no file, or an empty one, the base model is deep-equal to the model built without the module. With arcs, it differs only by `arcIds`. `tests/arcs.test.js` #1 checks this with `baseView`.

**Issues.** `build` pushes coded issues (`arcs.<code>`) into `model.issues`. They reach the console and `validateData`, which copies `m.issues`. No `validate` hook is used, so nothing is reported twice. Each code is tested both ways.

| Errors | Warnings |
|--------|----------|
| notArray, noId, dupId, badId, noTitle, noSummary, badStatus, badScope, noBeats, unknownEvent, dupEvent, badRole, badCertainty, unknownPerson, unknownQuest, unknownOpenEvent, parentSelf, unknownParent, parentLoop, unknownRelated | protagonistAbsent (a protagonist in no beat), sameAsQuest (exactly one quest, and every event in it), questDisjoint, scopeMismatch (individual ≠ 1 protagonist, group < 2), oneSession, resolvedNoResolution, resolutionNotResolved, relatedIsParent, emptyOpen |

Translation checks (`checkTranslations`): `arcs.i18n.unknownArc`, `beatsLength`, `openLength`, `noSource` (a translated text whose English is empty).

## Exports other features read

| Export | Returns |
|--------|---------|
| `listArcs(model, {status, scope, personId, sort: "updated" \| "start"})` | The arcs that match. Ties go by English title. |
| `activeArcs(model)` | The arcs with status `active`. |
| `recentBeats(model, {roles?, sinceSession?, limit?})` | `{arcId, eventId, role, …}`, newest first. |
| `openItems(model)` | The open items of active and suspended arcs, each with `source` set to `"arc"` or `"event"`. |
| `arcsOfEvents(model, eventIds)` | The arcs that contain those events. The battles feature uses it. |
| `roleOf(arc, personId)` | `"protagonist"`, `"participant"` or `null`. |
| `dates(model, arc, calendar?)` | `{first, last, span}`. |
| `findArcs(model, query)` | The section's search: `Model.findIn` over the `find` parts. A number means that session only. |

`dates` gets its span only from `calendar.spanOf(model, eventIds)`. The calendar is injected, or else reached through `ChronicleModel.peer("calendar")` (contract v1.3; `ChronicleArcs.calendar()`). Without it, `span` is `null` and the page shows the events' days (`days.one` / `days.range`). The view links days through the calendar's `dateKey` and labels them through `labelFor` when they exist, and uses `ev.when.label` when an event has it. Nothing in these files computes a date or uses `Date`; a test checks this.

## The view

| Part | What it does |
|------|--------------|
| Section `arcs` | Present only when `has(model)` (at least one arc), so the tab appears only then. It shows the field (`ui.findVm("arcs")`) with the *Filters* button beside it (the Battle Log's pattern: the number of active filters, `aria-expanded`), its panel — status, kind, character —, and the order beside the count. Every status and kind is listed with how many arcs have it, and one that none has is disabled: the filter can be found even while all arcs are active. Filters live in `ui.local`, for this visit only (`""` = any). The count is announced through `findMsg` / `say`. |
| Detail `arc` | Pure of `(model, id)`, as the memoized pane requires; it never reads `ui.local`. The timeline is `ui.beats(arc.beats, {roles})`. Suspected items are marked and hypotheses carry a badge. When no situation is recorded, the page shows "the last recorded moment" and says that is what it is; it is never invented. It also shows who else takes part (the first 8, the rest in a fold), quests, places, first and last appearance, the in-world span, the parent, children and related arcs (each saying the moments both share, else its kind and sessions). Sessions are listed as they are, never first–last: *Sesiones 8, 12, 13, 15–17* (`sessionsText`; three or more in a row read as a range). |
| Blocks | On character, event, quest, place and session pages. A block returns `null` when there is nothing to show; beyond three arcs the rest fold. On a character's page the arcs they lead go first. |
| `searchRow` | Gives the `arc` rows in the universal search and in Saved: status · scope · sessions. |

## Contract change requests

1. *(Done in 9b40f93 / 7524fb4: the scoping check now accepts media queries.)* **`tests/extensions.test.js` CSS scoping rejects `@media`.** The rule splits on `}` and then on `{`, so the selector of a rule nested in `@media` reads as the `@media` line, and the check fails. `css/arcs.css` uses a wrap layout instead, which works at 375 px. If features may use media queries, the check should skip the at-rule line. Suggested change: strip `@media…{` before splitting.
2. *(Done in b46a921.)* `ChronicleLibrary.KINDS` lacked the feature kinds.
3. *(Done in the refinement round.)* The Taller reads the features' files with the rest (`E.publishedFiles()`), so deleting an event a beat references is reported there too (`arcs.unknownEvent`). Editing arcs in the Taller stays out of this feature's scope.
