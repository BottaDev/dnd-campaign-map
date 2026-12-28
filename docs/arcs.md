# Narrative arcs — technical notes

> Folded into the shared documentation at integration ([features](features.md#narrative-arcs), [data model](data-model.md#arcsjson--narrative-arcs), [architecture](architecture.md#campaign-features-extensions), [development](development.md#tests)); kept for the engineer-level detail. Where they differ, the shared docs and the code win.

Notes on the arcs feature for the technical lead. The plan is `docs/plans/NARRATIVE_ARCS_PLAN.md` and the contracts are in `docs/plans/SHARED_ARCHITECTURE.md` (§12 is binding). `data/arcs.json` holds six arcs, with their Spanish under `arcs` in `data/i18n/es-AR.json`: the four the DM approved on 2026-12-23 (D5–D7; first texts and evidence in `docs/plans/CONTENT_PROPOSAL.md`) and two added in refinement round 2, still to be confirmed by the DM ([below](#which-stories-are-arcs)).

## Files

| File | Role |
|------|------|
| `js/chronicle-arcs.js` | `ChronicleArcs`, a pure module with no DOM. It registers itself through `ChronicleModel.use(extension)`. |
| `js/chronicle-arcs-view.js` | Registers through `ChronicleViews.register(...)`. Covers the `#/arcs` section, the `arc` detail, the blocks on other pages and `searchRow`. It uses only `ui.*`. |
| `locales/arcs.en.js`, `locales/arcs.es-AR.js` | The `arcs.*` namespace. Both files have the same keys. |
| `css/arcs.css` | Tokens only. Every selector starts with `.cc-`. It also draws the compact line's columns (by the page's width) and the timeline's hierarchy: a plain step is a dot, a revelation, a conflict or a decision has a medal with its icon on the line, a turning point stands on a plate too. The word always says it as well. |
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
- `certainty` is `confirmed` (the default) or `suspected`. On a beat it is about the moment's link with *this* arc (is the voice Torog's?), never about the event, which happened as recorded: the page says *vínculo con el arco sin confirmar* / *link with this arc unconfirmed* (`arcs.unsure`), in the timeline and on the event's own page, and the beat's note claims no more than its event does (*the voice*, *Torog (?)*). On an `open` item it is about the item itself (*Hipótesis* / *Hypothesis*).
- Spanish goes in `data/i18n/es-AR.json` → `arcs.<id>`: `{title, summary, situation, resolution, beats:[{note}], open:[{text}]}`.
  - Arrays are positional and apply only when they are as long as the English ones.
  - So a moment added to an arc needs its place in the Spanish `beats` too (`{}` when it has no text yet): with one missing, every note of that arc shows in English and the validator says `arcs.i18n.beatsLength`.
  - English is the fallback per field. Fields shown in English are listed in `arc.enOnly`, so the page can say so and mark them `lang="en"`.

- A beat's `note` says what the event is *to this arc*, in one or two sentences (up to about 150 characters), only with what the event records. Every beat has one: without it the timeline shows the start of the event's summary, which often stops before the reason for its role. The note is also what the event's own page and the search show.
- `summary`, `situation` and `open` keep to the same rule: what only one person says is given as theirs, and what was said once is told in the past.

## Which stories are arcs

An arc crosses several sessions and quests, has turning points of its own, and is not a quest told again. What was decided, and on which events:

| Story | Decision |
|-------|----------|
| Ayante (`ayante-far-from-ilion`) | An arc. Five sessions (1, 8, 14, 16, 17) and what the quest `aristeia` cannot hold: the pact (s1_03), Pelor's request that he be tested (s8_05), his fight with Elías (s14_05), his origin (s16_16), and the two kinds of deed he names in one night (s16_17, s17_09). What a deed of love is stays in his words and Melissa's. The aristeia itself stays a quest (D6). |
| Whitestone and the de Rolos (`whitestone-de-rolo`) | A world arc. Sessions 8, 13, 16 and 17, across `cassandra`, `pelor-charge` and `ashardalon`; its turning point is Cassandra's return (s13_04). No quest tells the city, the family and the white stone together. |
| Strahd, Ravenloft and Locus | Not an arc: all of it is in the quests `locus` and `strahd`, which already say how they are tied, and the recommendation the DM accepted (D6, U13) keeps them as quests. The strongest candidate if the DM wants one more. |
| Ashardalon's war and the Soul Forge | Not an arc: told by the quest `ashardalon` and the arcs `ereldra-ashardalon` and `torog`. |
| La Toma's hunt | Not an arc: it is the quest `hunted` (`arcs.sameAsQuest`). |

Two arcs are related (`relatedArcIds`) only when they share events; the page names them.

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
| Section `arcs` | Present only when `has(model)` (at least one arc), so the tab appears only then. It shows the field (`ui.findVm("arcs")`) with the *Filters* button beside it (the Battle Log's pattern: the number of active filters, `aria-expanded`), its panel — status, kind, character —, and the order beside the count. Every status and kind is listed with how many arcs have it, and one that none has is disabled: the filter can be found even while all arcs are active. Filters live in `ui.local`, for this visit only (`""` = any). The count is announced through `findMsg` / `say`. *Clear filters* disappears with the filters it clears, so it moves the focus to the *Filters* button, as in the Battle Log. |
| Its list | A desk (`.cc-page.is-desk`), two arcs across from 900 px of page width. What is open first and what is over (`resolved`, `abandoned`) after it, each under its heading, only when the list has both; the chosen order holds in each. Two densities (`ui.view`, the switch `ui.density()` in the heading's band). **Compact**: `ui.line` as a tile: whoever leads it as a figure (`leads`; nobody = the emblem `arc`), the title, one quiet line of facts — state (icon and word), moments, open questions, latest session, and with a character chosen their part in it —, their name (or the kind of arc) at the end. Where there is no room the *word* of a count goes, never the count: `.cc-arc-w`, still read and in the title. **Detailed** (`.is-full`): a chapter bound at its left edge, with the first clause of the summary (`M.firstClause`), its sessions and the same facts. A search's reason is a third line, at most `LINE_WHY` characters. |
| Detail `arc` | Pure of `(model, id)`, as the memoized pane requires; it never reads `ui.local`. Its head is `ui.entryHead`: whoever leads it large (else the emblem of an arc), kind, title and their names. Under it, the strip `.cc-arc-strip`: state, sessions, moments, open questions, days in the world (linked to the calendar). Then its parts as tabs with an address (`ENTRY_TABS.arc`: *Situación* first, `story`, `links`), all of them on the page and one shown. The first has a link to the arc's latest moment (`lastUpdate.eventId`: its event, not the session), named by its title. The timeline is the view's own (`timeline` / `beat`, on the page's `.cc-beats` markup): each moment its role with its emblem on the line (`.cc-beat-m`; a plain step has a dot), its kind of event with its day, whether its link is unconfirmed, its title, the arc's note, and *Qué cambió* — the consequences the event itself records, never inferred. Over `FOLD_OVER` (6) moments in several sessions each session is a fold, the latest open; closed, it names what weighed in it, and inside it leads to the session. Hypotheses carry a badge. When no situation is recorded, the page shows "the last recorded moment" and says that is what it is; it is never invented; the situation stands in a well, each open question on a plate, and a long summary or situation starts short (`ui.more`). It also shows who else its moments name (*También nombra a*, the first 9 as figures with in how many moments, the rest in a fold: being named is not having been there, so neither the heading nor *Aparece* on cards and characters' pages says they took part), quests, places, first and last appearance, the parent, children and related arcs (each saying the moments both share, else its state and sessions). Sessions are listed as they are, never first–last: *Sesiones 8, 12, 13, 15–17* (`sessionsText`; three or more in a row read as a range). On phones every link that stands alone has a target of 44 px (`css/arcs.css`): the extra room lies over the plain text around it, never over another link. |
| Blocks | On character, event, quest, place and session pages. A block returns `null` when there is nothing to show; beyond three arcs the rest fold. On a character's page they are tiles in the *Arcos* tab: the arcs they lead (*Como protagonista*), then the others (*También aparece en*); the tab's number is the active ones they lead (the same as in Now), and the block's heading says both. A row is the title over its facts, with the icons of the list: part in it, state and open questions on a character's; role, whether the link is unconfirmed, state and the arc's note on an event's; state, sessions and open questions on a quest's and a place's; moments in it and state on a session's. What kind of arc it is goes with the state: written when nobody leads the arc, and otherwise in the state's whole wording (its title, and what a screen reader hears). |
| `searchRow` | Gives the `arc` rows in the universal search and in Saved: status · scope · sessions. |

## Contract change requests

1. *(Done in 9b40f93 / 7524fb4: the scoping check now accepts media queries.)* **`tests/extensions.test.js` CSS scoping rejects `@media`.** The rule splits on `}` and then on `{`, so the selector of a rule nested in `@media` reads as the `@media` line, and the check fails. `css/arcs.css` uses a wrap layout instead, which works at 375 px. If features may use media queries, the check should skip the at-rule line. Suggested change: strip `@media…{` before splitting.
2. *(Done in b46a921.)* `ChronicleLibrary.KINDS` lacked the feature kinds.
3. *(Done in the refinement round.)* The Taller reads the features' files with the rest (`E.publishedFiles()`), so deleting an event a beat references is reported there too (`arcs.unknownEvent`). Editing arcs in the Taller stays out of this feature's scope.
