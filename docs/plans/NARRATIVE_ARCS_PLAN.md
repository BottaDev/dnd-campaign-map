# Narrative Arcs — implementation plan

> Owner: **Narrative Arcs Engineer** (agent `arcs-engineer`). Branch: `feature/narrative-arcs`.
> Spec: `docs/plans/specs/narrative-arcs.md`. Contracts: `SHARED_ARCHITECTURE.md` (v1). Status: **proposed — awaiting approval**.
>
> **TL review:** accepted. CCR-1…6 accepted and folded into the contracts (event reference gains `certainty`; `findIn`
> and build helpers exported through `ctx`; `blocks.arc` slot; search hook `{kind, entries, tie, byNumber}`; facade
> members; `ctx.error`). Initial content waits for the user's decisions D5–D7 (`MASTER_IMPLEMENTATION_PLAN.md` §7).

## 1. Analysis

**Narrative model today.** Events are the only record of what happened (links `characterIds`, `npcIds`, `questIds`,
`locationId`, `relatedEventIds`; `chronoIndex`, `campaignDay`). The narrative fields `description`/`consequences`/`unresolved`
exist but have **0 occurrences** in `events.json`. Quests are the current rollup (status + per-session progress); session plots
are per-session snapshots pointing at their quest by `questId`. The story already outgrows its quests: session 16's plot for
`temple-sarenrae` is "The Everlight's Paladin" — the quest's goal was finding the temple, the plot is about who Sorfon is.
That gap is the room an arc occupies.

**Boundary with quests.** A quest is a goal with its own status; an arc is a curated reading across many events that may
contain several quests. Arcs **reference** quests (`questIds`, "contains"), never copy or derive their status. Arc status is
stored, from its own vocabulary (`ARC_STATUS`), never computed. Arcs never show a plot's full text (they link to the session).
Validator guards: `arcs.sameAsQuest` (warning) when **all** of an arc's events belong to the one quest it lists — "this is the
quest; use it"; `arcs.questDisjoint` when a listed quest shares no event with the arc.

**The five example arcs against the data**

| Example | Verdict | Evidence |
|---|---|---|
| El origen de Sorfon | **Supported** | `s1_02` ("ask after an ancient temple"), `s2_03` (Sarenrae "angered by his lifelong devotion to Pelor"), `s12_02`, `s12_06` (Gerard Cousland (?) "likely Sorfon's kin" — hypothesis), `s13_02`, `s13_05`, `s16_06` ("her paladin, only the second"), `s16_07` (Dargan "is his father only by adoption"), `s16_08`, `s16_16` ("means to go back to his mother"). Quest `temple-sarenrae`; people `sorfons-mother`, `dargan`, `sarenrae`, `pike`, `pelor`, `gerard-cousland`. `s12_02`/`s12_06` lie outside the quest → not just the quest. |
| Los catorce brujos de Ashardalon | **Partly** | `s13_08` ("Of his fourteen warlocks she works best"), `s13_11`, `s14_01`–`s14_08`, `s15_01`, `s15_03`, `s15_08`–`s15_11`, `s16_01`–`s16_02`; but quest `the-fourteen` already covers almost all of them. Membership uneven: Eskeliga confirmed (`s15_03`), Elías via the quest, Fungrim only suspected ("Likely his patron"). **Recommendation:** not a top-level arc — fold into the Ereldra arc (C) or make it a child arc if the DM wants. |
| El pasado de Mortis | **Supported** | `s2_04` ("the apparent ghost"), `s10_02` (Caval "his betrayer"; plot note "Sorfon and Ayante were not told"), `s12_03` ("his lover once, when she was mortal and he was Morgas"), `s13_06` (remembers Ravenloft from the Age of Arcanum), `s16_12` (the voice "calls him Morgas"; "800 years"), `s16_14` ("the answer may still be Caval"). Alias `Morgas`. No quest contains it. |
| La redención de Locus | **Partly** | `s11_02`, `s11_04` (bred by Strahd and Baba Yaga, bound by a Geas), `s12_01`, `s12_02`, `s12_03`, `s12_07`, `s13_06`, `s14_07`, `s15_01`, `s15_06`, `s16_03`. Quest `locus` ("The Redeemed Dampir") *is* the redemption → an arc of the same name duplicates it. Valid only as a wider arc (quests `locus` + `strahd`); protagonist (Locus alone / Locus + Sorfon) is the DM's call. |
| La aristeia de Ayante | **Not supported as a distinct arc** | Only `s1_01`, `s16_17` and session 1 plot notes mention it — exactly quest `aristeia`'s events (would trigger `sameAsQuest`). Counting `s14_05`/`s15_05` as aristeia would be inference. Stays a quest unless the DM names the deeds. |

## 2. Data model — `data/arcs.json`

Optional array (404 = none), English, `id` first:

```json
{ "id": "sorfon-origin", "title": "…", "summary": "…",
  "status": "active", "scope": "individual",
  "protagonistIds": ["sorfon"], "questIds": ["temple-sarenrae"],
  "beats": [{ "eventId": "s16_07", "role": "turning", "note": "…", "certainty": "confirmed" }],
  "situation": "…", "open": [{ "text": "…", "eventIds": ["s16_16"], "certainty": "confirmed" }],
  "resolution": "…", "parentId": null, "relatedArcIds": [] }
```

- **Required:** `id` (kebab-case), `title`, `summary`, `status` ∈ `ARC_STATUS` = `active` · `resolved` · `suspended` ·
  `abandoned` (tones active/done/pending/other — existing `--st-*`, no new tokens), `scope` ∈ `ARC_SCOPES` = `individual` ·
  `group` · `world`, `beats` (≥ 1).
- **Optional:** `protagonistIds` (PCs or NPCs), `questIds`, per beat `role` ∈ `BEAT_ROLES` = `revelation` · `conflict` ·
  `decision` · `turning` · `step` (default derived from the event's type: revelation→revelation, decision→decision,
  combat→conflict, else `step`; marked as derived), `note`, `certainty` (shared `CERTAINTY`, default `confirmed`);
  `situation`, `open[]`, `resolution`, `parentId`, `relatedArcIds`.
- **Derived, never stored:** participants (people of the beat events minus protagonists); places, sessions, in-world days of
  the beats; first/last appearance (earliest/latest beat by `chronoIndex`); `lastUpdate` (highest beat session, ties by
  `chronoIndex`); `children` (from `parentId`) and the reverse of `related`; `eventOpen` (the beat events' `unresolved[]`
  sentences with their links — empty today). Beats always shown chronologically, whatever the stored order.
- **Never invented:** `situation`, `open[]`, `resolution` are explicit fields filled only with text the DM provides or approves.
  Without `situation` the page shows "Último momento registrado: <event> (Sesión N)" as a link. **No progress percentages.**
- **Spanish** (`arcs` key in `data/i18n/es-AR.json`; positional `beats`/`open` only when lengths match; per-field fallback):

```json
"arcs": { "<id>": { "title": "", "summary": "", "situation": "", "resolution": "",
  "beats": [{ "note": "" }], "open": [{ "text": "" }] } }
```

## 3. Model API — `ChronicleArcs` (`js/chronicle-arcs.js`)

`ChronicleModel.use({ id:"arcs", order:20, files:["arcs"], build, validate, checkTranslations, search })`.

- `build()` → `normalize(raw.arcs, model, ctx)`: `model.arcs`, `model.arcById`, `model.arcIssues`; reverse indexes
  `event.arcIds`, `person.arcIds` (protagonist or participant — role read from `arc.protagonistIds`), `quest.arcIds` (stored
  `questIds` only), `place.arcIds` (beat locations + ancestors, like `place.questIds`); `nameKeys`, `searchText` (title, summary,
  status/scope labels, protagonists), `contextText` (beat event titles, people, places, quests) and section-search `find` parts
  (title, summary, situation, resolution, open items, beat notes, beat events, people, places with ancestors, quests), both languages.
- Exports: `ARC_STATUS`, `ARC_SCOPES`, `BEAT_ROLES`, `normalize`, `findArcs(model,q)` (same shape as `findQuests`; a number =
  arcs with a beat in that session), `listArcs(model,{status,scope,personId,sort:"updated"|"start"})` (ties by English title),
  `arcsOfEvents(model,eventIds)`, `activeArcs(model)`, `recentBeats(model,{roles,sinceSession})`, `openItems(model)`.
- **Validation (`arcs.*`)** — errors: `notArray`, `noId`, `dupId`, `noTitle`, `noSummary`, `badStatus`, `badScope`, `noBeats`,
  `unknownEvent`, `dupEvent`, `badRole`, `badCertainty`, `unknownPerson`, `unknownQuest`, `unknownParent`, `parentSelf`,
  `parentLoop` (reported and cut at its first arc, shown top-level — like places), `unknownRelated`, `unknownOpenEvent`.
  `relatedArcIds` is symmetric, stored once; self-links and duplicates dropped → related arcs cannot form hierarchy cycles.
  Warnings: `protagonistAbsent` (protagonism must be grounded in beats), `sameAsQuest`, `questDisjoint`, `scopeMismatch`
  (`individual` = exactly one protagonist, `group` ≥ 2), `oneSession`, `resolvedNoResolution`, `resolutionNotResolved`,
  `relatedIsParent`, `emptyOpen`. Translations: `i18n.unknownArc`, `i18n.beatsLength`, `i18n.openLength`, `i18n.noSource`.

## 4. UI — `js/chronicle-arcs-view.js` (`h()` only)

- **Routes:** `#/arcs`, `#/arcs/arc/<id>`, `#/<section>/arc/<id>` via `href("arc", id)`. Favourites + history.
- **List:** shared section-search behaviour (`findVm("arcs")`/`setFind`, visit-only, reason line via `excerpt` + `marked`,
  `arcs.field.*` labels); filters in `ui.local` (visit-only): status tabs with counts like Quests (status AND words), scope chips
  (Todos · Individual · Grupal · Mundo), character `<select>` (protagonists + participants), sort toggle (Última actualización /
  Inicio cronológico). Cards: title + status badge (icon + label), scope + protagonists' seals, two-line summary (or the search
  reason), footer "Sesiones 11–16 · 9 momentos · Actualizado en Sesión 16" (+ "Protagonista"/"Participa" under a character
  filter). Count said via `say`.
- **Detail:** kicker (Arco · scope), title, status badge, protagonist chips, summary; **Situación actual** (explicit text or
  last-beat fallback); **Sin resolver** (explicit `open` items with a "Hipótesis" badge when `suspected`, + events' `unresolved`
  sentences); **Resolución** (resolved only); **Evolución** — `<ol>` grouped by session ("Sesión N — title" link), each beat
  with its role chip (existing event icons + text), event title link, day, the arc's note else the event summary clamped by CSS;
  role filter chips above it; **También participan** (chips by beat count, `<details>` beyond 8); quests (with their own
  status), places, first/last appearance, parent, children, related.
- **Blocks** (`null` when empty): character "Arcos narrativos" (Protagonista / Participa); event "En los arcos" (role + note);
  quest "Forma parte de"; place (arcs touching it); session "Arcos que avanzaron".
- Mobile-first single column, sticky search, horizontally scrolling filters, single-rail timeline, ≥44 px targets.
  A11y: `aria-pressed`, labelled `role=group`, icons `aria-hidden` next to text, `aria-current`, existing `notFound` pane.
- Empty: no file → "Aún no hay arcos narrativos registrados."; no results → the two ways out Quests offers.
- **Facade requests (CCR-5):** `questRow`, `evRow`, `dayText`, `metaLine`, `cmp`, `isOpen`/`curOf`, `evFamily`, `openSearch`,
  `findMsg(key,msg)`; `FIND_STATE.arcs = "arcsQuery"`; `GROUP_ICON.arc` + an arcs nav icon (TL owns icons).

## 5. Candidate initial content (DM approval required — D5–D7)

- **A. `sorfon-origin`** — individual, Sorfon, quest `temple-sarenrae`; the ten beats of §1 (suggested roles: `s2_03` conflict,
  `s12_06` revelation *suspected*, `s16_06` revelation, `s16_07` turning, `s16_16` decision). Open: "Means to go back to his
  mother: he thinks she knows" (`s16_16`); "Gerard Cousland may be his kin" (suspected, `s12_06`).
- **B. `mortis-past`** — individual, Mortis, no quests; the six beats of §1. Open: "Sorfon and Ayante were not told of Caval"
  (`s10_02`); "The answer may still be Caval" (`s16_14`).
- **C. `ereldra-patron`** — not in the spec's list; the supported home of "Los catorce". Individual, Ereldra; quests
  `ashardalon`, `hells-audience`; beats `s8_04`, `s12_05` ("Ashardalon's plan is genocide"), `s13_03`, `s13_07`, `s13_08`,
  `s13_09`, `s15_03`, `s15_08`, `s15_09` (turning), `s15_10`, `s16_01` (tome from "Ashardalon's (?) hoard" — suspected),
  `s16_02`. Optional child arc `the-fourteen`.
- **Locus:** only if the DM wants more than quest `locus` (11 beats, quests `locus` + `strahd`). **Aristeia:** none.
- **Torog** (`s11_06`, `s12_04`, `s12_05`, `s16_10`–`s16_14`; the voice "almost certainly Torog" → suspected): a possible world
  arc to ask the DM about.
- Every `summary`/`situation` is drafted from quoted session-log text and marked as a draft for DM approval.

## 6. Incremental steps

0. TL foundation commit. 1. Pure core (vocabularies, `normalize`, derived fields, reverse indexes, validation) with fixtures.
2. Search (`nameKeys`/`searchText`/`contextText`/`find`, `findArcs`, universal hook). 3. `checkTranslations` + Spanish overlay.
4. Locales + list section. 5. Detail page. 6. Blocks + `searchRow`. 7. `css/arcs.css` + browser tests.
8. After approval: `data/arcs.json` + `arcs` key in es-AR; validator clean. 9. `docs/arcs.md` for the TL.

## 7. Files

**Create:** `js/chronicle-arcs.js`, `js/chronicle-arcs-view.js`, `locales/arcs.en.js`, `locales/arcs.es-AR.js`, `css/arcs.css`,
`tests/arcs.test.js`, `tests/browser/arcs.mjs`, `data/arcs.json` (after approval), `docs/arcs.md`.
**Modify:** `data/i18n/es-AR.json` (`arcs` key only). **Requests to the TL:** `index.html`, `js/chronicle-model.js` (CCR-2,
CCR-4), `sw.js`, `tools/validate-data.js`, `package.json`, `nav.*`/`kinds.arc`, documentation files.

## 8. Tests

**Unit:** normalization + defaults (role from type, certainty confirmed); beats sorted chronologically; one event in two arcs →
`event.arcIds` has both; arc across sessions (`sessionNos`, `lastUpdate`, first/last); participants exclude protagonists;
person/quest/place indexes (places with ancestors); every validation code incl. unknown refs, duplicate ids/events, bad enums,
cycles (self, A→B→A, A→B→C→A — reported and cut), related symmetric with self-links dropped, `sameAsQuest` on the aristeia
case, `protagonistAbsent`, `scopeMismatch`, `resolvedNoResolution`; **status independence** (changing a quest's status leaves
the arc's unchanged); missing file → `[]` and base model identical apart from arc fields; translations (overlay, fallback,
mismatched lengths, unknown id); search (`searchAll` arc group in either language, accent-insensitive; `findArcs` reasons and
session numbers; `listArcs` filters/sorts); no `progress`/percentage field and no "%" in arc strings; locale parity; real
`data/arcs.json` validates clean; view wiring.

**Browser (Edge, desktop + 375 px):** list, search with/without accents, combined filters, sort; card → detail; timeline links
keep the section; blocks on character/event/quest pages; Ctrl+K finds and opens an arc; deep link `#/chronicle/arc/<id>`;
unknown id → not found; `arcs.json` 404 → empty state, other sections fine; keyboard path (Tab, Enter, Esc clears);
language switch keeps the route; favourite star; Back.

## 9. Interfaces offered / needed

**Offered:** battles → `arcsOfEvents(model, battle.eventIds)`; dashboard → `activeArcs`, `arc.lastUpdate`,
`recentBeats({roles:["revelation","turning"]})`, `openItems`; graph → `arc.protagonistIds`/`participantIds`, `person.arcIds`.
**Needed from calendar:** `event.when`, `spanOf` (a span label for a set of events) and `dateKey` for links to
`#/chronicle/calendar/<key>`; until then `dayText`/campaign days.

## 10. Risks, questions, contract change requests

- **Risks:** an event deleted/renamed in the Taller breaks arc refs — `arcs.unknownEvent` catches it as long as the validator
  and the Taller load `arcs.json` (TL: confirmed as a foundation requirement); `place.arcIds` with ancestors makes Vasselheim
  list nearly every arc (same as quests today); NPC id `eskliga` vs name "Eskeliga" — left as is (out of scope).
- **Questions (→ master plan D5–D7):** approve A/B/C and wording; Locus as an arc or the quest is enough, and its protagonist;
  "Los catorce" as child of C; which deeds count for the aristeia; may `situation` texts be drafted from plot text for review;
  is the role default from the event type acceptable.
- **CCR-1** event reference `{eventId, role?, note?, certainty?}` (a beat link can itself be a hypothesis). **CCR-2** export
  `findIn`, give `ctx` overlays/content + `variants`/`part`. **CCR-3** `blocks.arc(ui, arc)` slot. **CCR-4** search hook
  `{kind, entries, tie, byNumber}`. **CCR-5** facade + `FIND_STATE.arcs`. **CCR-6** `ctx.error` beside `warn`.

## 11. Acceptance

| Spec criterion | Covered by |
|---|---|
| Events from different sessions | derived `sessionNos`; unit tests |
| An event in more than one arc | `event.arcIds`; unit test |
| Consistent links both ways | reverse indexes, blocks, `href`, validator; unit + browser |
| Filters and search work | `listArcs`, `findArcs`, `searchAll`; unit + browser |
| Arc status independent of quests | stored `ARC_STATUS`, never derived; unit test |
| Narrative data from existing sources | references only, DM-approved texts, `CERTAINTY`, no percentages; §5 sources |
| Existing features keep working | optional file, namespace-only writes, missing-file test, `npm test` + browser suite |
