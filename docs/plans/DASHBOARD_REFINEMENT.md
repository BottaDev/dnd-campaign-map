# Campaign Dashboard «Ahora» / "Now" — refinement plan

> Owner: `dashboard-engineer`. Status: **proposed, awaiting approval** (nothing implemented). Base: `main` @ `b3d0fd6`.
> Spec: `specs/refinement/campaign-dashboard.md`. Original plan: `CAMPAIGN_DASHBOARD_PLAN.md`. Findings: `N-`.

## 1. Verdict

1. **Solid:** everything is derived from the model on read, other features only through `peer()`, "last seen" wording, no device clock, both languages.
2. **Wrong:** the state of the group (`now.split` says "each in a different place"; absent members are ignored), and "active quests" per member (12–13 of 14 each).
3. **Wrong:** all four cards leave out the member's latest scene; the battles block quotes session 15 for a situation session 16 documents again.
4. **Broken navigation (high):** the top bar pushes Help, Saved and even EN off screen at common widths. Arcs content is blocked on it.
5. **Missing:** a confirmed location, personal vs group quests, any commitment (`commitments.json` is empty while session 15 sets a 24-hour deadline), and less text: 2380 px at 1280, 3186 px at 375, about 610 words and 39 links.

## 2. Observed problems of the spec

| Claim | Result | Evidence |
|---|---|---|
| The dashboard says each member was seen in a different place | **Confirmed** | `js/chronicle-now.js`: `split: here.length > 1`; `locales/now.*.js` `now.split`. Three places for four people |
| Mortis and Ereldra share a location | **Confirmed** | Latest scene of both: `s17_15` @ `temple-of-sarenrae`. Ayante `s17_09` @ `vasselheim-mountain`, Sorfon `s17_17` @ `tyrs-forge` |
| Protagonists carry too many active quests | **Confirmed** | Ayante 12, Ereldra 13, Mortis 13, Sorfon 12, of 14 active. `person.questIds` = `characterIds` + every event they are in (`chronicle-model.js:619,683`) |
| Two people at one place are not necessarily together | **Confirmed, and stronger** | Even a *shared scene* is not enough: `s16_17` has Ayante and Sorfon, and it ends with Sorfon gone (session 16 `endedHere`) |
| Historical result confused with present situation | **Partly** | The wording is careful ("registrado en la sesión 15"), but the source is old (Elías, Eskeliga: `s16_04` is later) or absent (Haftifaflmorhen: `session: null`) |
| Too much initial text | **Confirmed** | At 375 px the first screen holds date, session, group and closing line; the first card starts at y 638 |
| The menu grew | **Confirmed, functional defect** | N-04 |

## 3. Requirement coverage

| Requirement | State | Where / gap |
|---|---|---|
| Together / partly / several / unknown | **Missing** | Only `together` and `split`; N-01, N-02 |
| Confirmed vs last known | **Partial** | "Last seen" exists; nothing can be confirmed; N-03 |
| Card: name and last place done; situation, goals, events, arcs, commitments | **Partial** | N-05 to N-08 |
| Personal, group, direct, secondary, incidental quests | **Missing** | N-05, §5.2 |
| Confirmed next steps | **Missing data** | `quests[].objectives` exists end to end and no quest uses it; N-10 |
| Five deadline cases, no device clock | **Partial** | N-11; the arithmetic is the calendar's |
| Battles: only present consequences, with references | **Partial** | N-12 |
| Now as home, navigation, old links, quick return | **Missing** | N-04, §5.5 |
| Order by relevance, less text; derived vs manual | **Partial** | N-09, §5.6. No priority is invented, correctly |

## 4. Findings

### Confirmed defects

- **N-01 · functional · high — the wrong sentence for a partial split.** See §2. Fix: §5.1.
- **N-02 · functional · high — members with no scene in the session are ignored, and the rest read as "the group".** `here` only looks at members seen in the latest session. After session 1 the code says *together at Emon* although Ereldra and Mortis had not appeared. A session 18 with events for Ayante alone would show his place as the group's. `tests/now.test.js` #4 builds that case and does not check it.
- **N-04 · functional · high — top-bar buttons off screen.** Measured by the TL (es-AR): with today's 8 tabs, Help ends at 1237 of 1180 px and at 752 of 720 px. With 9 tabs Help is lost at 720, 768, 1180, 1280 and 1366. I reproduced the 9-tab case (right edge 792 at 720 and 768, 1326 at 1180 and 1280, 1429 at 1366).
  **Root cause:** `.cc-app` is a grid with an implicit `auto` column (`index.html:146`), so the bar's min-content widens the whole app and `overflow:hidden` hides the excess. With `grid-template-columns:minmax(0,1fr)` every button stays inside at all seven widths, but up to 2 tabs are cut instead (2 at 720, 768 and 1180; 1 at 1280 and 1366), so the number of tabs must be capped too.
  **Test gap:** smoke's *header fits* compares `scrollWidth`, which this overflow never changes, and skips the failing widths.
- **N-05 · functional · high — quest counts mean nothing.** Each member gets 3 quests only through events they attended (Ayante: `raven-queen`, `ashardalon`, `temple-sarenrae`). Fix: §5.2.
- **N-06 · functional · medium — the latest scene is missing from 4 of 4 cards.** `recentEventIds` prefers "notable" types, so `s17_09`, `s17_15` (twice) and `s17_17`, all `conversation` or `encounter`, never show, although "last seen" uses those same events. Ayante's card shows *Un acto de amistad* instead of the scene that places him. Fix: link the scene that places them.
- **N-07 · functional · high once arcs exist — every card lists nearly every arc.** `partyOf` accepts any truthy `roleOf`. With the TL's six candidate arcs, Ayante and Sorfon get 6 and Ereldra and Mortis 5. Fix: only `roleOf(...) === "protagonist"`, which gives one arc each. Arcs without a party protagonist (the world arc on Torog, Locus) show only in the arcs block.
- **N-12 · data + functional · medium — battle fates quote an old source or none.** Fix with the battle log's new shape: §5.4.
- **N-13 · UX/UI · low — the tour lists the old sections.** `tour.sectionsD` / `sectionsPhoneD` name neither Combates nor Ahora, in both languages.

### Gaps and improvements

- **N-03 · data · medium — a location cannot be confirmed.** An event's place is where the scene is set, not where a person stayed: `s16_14` leaves Mortis in the Shadowfell while session 16 closes with him back in the temple; `s17_02` and `s17_03` list Ereldra at the Shadowfell, which she only saw through the ruby. Only the log's prose knows. Proposal: `partyAt`, §5.1.
- **N-08 · UX/UI · medium — "narrative situation" is recorded, but in the wrong block.** The log's active effects describe each member, and today they sit in *Para recordar*, 399 px (1280) or 724 px (375) lower. Proposal: §5.3.
- **N-09 · UX/UI · medium — order and volume.** Three texts restate the same closing (closing line, effects, recap link); "En curso" repeats on every quest row; four of the six quick links duplicate tabs.
- **N-10 · data · low — next steps.** The original `nextStep` and `priority` fields are not needed: `objectives[]` already has model, translation, Taller form, search and quest page.
- **N-11 · data · high — the one running deadline is invisible.** `s15_10`: a sample of the white stone "within 24 hours", on day 40; the story is still on day 40. The block works on fixtures; content waits on D2. Two texts to fix: "Quedan 0 días" for a deadline due today, and "Queda ≈ 1 día" for hours.
- **N-14 · data · question — `s13_07`** is set in Dis with all four members, while quest `hells-audience` says only Ereldra's soul went. It does not affect today's dashboard. For the TL and the DM; I propose no change.

## 5. Design of the solution

### 5.1 State of the group (`js/chronicle-now.js`, pure function `groupState(model)`)

**Source per member, in this order:**
1. `sessions[N].partyAt` of the latest logged session, if recorded → **confirmed** ("Al cierre de la sesión 17").
2. The member's latest event, if it is in session N and has a place → **last known** ("Visto por última vez en…").
3. Otherwise → **unknown** for the group, and the card says since which session.

**Rule.** Members who share the same latest event form a *scene group*. Scene groups whose places are equal or nested (one is an ancestor of the other, e.g. a temple inside its city) form one *place*, since the data cannot tell them apart. Then:

| State | Condition | es-AR | en |
|---|---|---|---|
| `together` | one scene group with the whole party | Vistos juntos por última vez en {lugar} | Last seen together at {place} |
| `samePlace` | one place, several scenes, nobody unknown | En el mismo lugar, en escenas distintas: no consta que sigan juntos | Same place, different scenes: not recorded as together |
| `partial` | several places, one holds more than half of the party | Separados en parte | Partly separated |
| `several` | several places, no majority | Separados, en {n} lugares | Split up, in {n} places |
| `unknown` | nobody located, or one place and someone unknown | No consta dónde están todos | Not recorded where everyone is |

The line always lists who is where: *Ereldra y Mortis · Ayante · Sorfon*, plus *sin registro: …*. With `partyAt`, groups are the recorded ones, so two people in one temple can be recorded as apart, and the verb changes to "Reunidos en" / "Together at".

**Tested on the state after each recorded session** (scratch script, real model):

| After session | Rule | Today's code |
|---|---|---|
| 1 | `unknown` (Ayante and Sorfon together at Emon; Ereldra and Mortis not yet in the story) | together ✗ |
| 2, 8, 10, 12, 13, 14, 15 | `together` | together |
| 11 | `several`: Ayante · Mortis · Ereldra and Sorfon | split, wrong sentence |
| 16 | `several`: Ayante and Sorfon · Ereldra · Mortis | split, wrong sentence |
| 17 | `several`: Ereldra and Mortis · Ayante · Sorfon | split, wrong sentence |

Run after every one of the 97 events, the rule gives `samePlace` 18 times and `partial` 9 times, so both states are needed even though no session has ended in them yet. Session 16 also shows the limit: the log says Sorfon had vanished from Ayante's side. The wording therefore never goes beyond "last seen" without `partyAt`.

`partyAt` (optional, on the session, so a new session replaces it and nothing goes stale):
`"partyAt": [{ "characterIds": ["ereldra"], "locationId": "temple-of-sarenrae" }, …]`. No text, so nothing to translate.

### 5.2 Quests per protagonist

`questRole(model, quest, pcId)`, derived; the first that applies:

| Role | Evidence rule | Shown |
|---|---|---|
| `personal` | in `protagonistIds` if the quest has it; else the only name in `characterIds` | the card, *Objetivo* |
| `group` | `characterIds` holds the whole party | the quests block, never on cards |
| `direct` | named in `characterIds` with some others | the card, *Con {otros}* |
| `secondary` | not named, but in one of its events without the whole party | not on the dashboard |
| `incidental` | not named, only in events where the whole party was present | not on the dashboard |

No thresholds or counts decide anything. `protagonistIds` (optional, subset of `characterIds`) means the same as in `arcs.json`. It is needed only where the names cannot say whose goal it is.

| Active quest | Named | Last | Derived today | Evidence, doubt |
|---|---|---|---|---|
| `ashardalon` | Ereldra | S17 | personal: Ereldra | Mortis secondary (`s16_10` alone), Ayante secondary (`s16_08`), Sorfon incidental |
| `raven-queen` | Mortis | S17 | personal: Mortis | Ereldra secondary (`s17_02`, `s17_03`); Ayante, Sorfon incidental |
| `temple-sarenrae` | Sorfon | S16 | personal: Sorfon | Ayante secondary (`s16_07`), Ereldra secondary (`s16_08`), Mortis incidental |
| `aristeia` | Ayante | S17 | personal: Ayante | Sorfon secondary (`s16_17`) |
| `soul-forge` | Ereldra, Mortis | S17 | direct: both | The pact is Ereldra's (`s17_13`), Mortis refused that god (`s17_03`) → **field** |
| `pelor-charge` | Sorfon, Ayante | S13 | direct: both | Summary: "Pelor set Sorfon to carry…", "remains his charge" → **field** |
| `voice-beneath-temple` | Mortis, Ereldra | S17 | direct: both | Both lived it (`s16_13`, `s17_01`): shared is right |
| `cassandra` | all | S16 | group | The Raven Queen also asked Mortis (`s16_05`) |
| `the-fourteen` | all | S16 | group | The target is Ereldra (summary); DM's call |
| `strahd` | all | S16 | group | Told to Mortis (`s12_03`), for the party |
| `corrupted-dragon` | all | S17 | group | "The party's decision" (summary) |
| `locus` | all | S15 | group | Sarenrae asked Sorfon (summary); DM's call |
| `hunted` | all | S15 | group | |
| `greyskull-debt` | all | S2 | group | No news since session 2: still active? |

### 5.3 Blocks, cards and text

Order (the spec's, plus *Para recordar*):

1. **Situación** — date, state of the group, the closing line cut to 3 lines, *Leer el cierre completo* (session) and *Resumen*. The latest session's title moves into the subtitle: *Al día hasta la sesión 17 · Tres golpes en el suelo*.
2. **Plazos** — only open commitments. Omitted while there are no records; it never says "no deadlines", which nobody recorded.
3. **El grupo** — four cards, two columns when they fit (`auto-fit`, minimum 320 px).
4. **Próximos pasos** — `objectives` of active quests, only if recorded.
5. **Misiones del grupo** — `group` quests, latest update first, 4 rows, then *Ver las 14 activas*. No repeated status badge.
6. **Historias abiertas** — active arcs, at most 4, then *Ver todos*.
7. **Secuelas de combates** — §5.4.
8. **Para recordar** — only the effects no card carries. For session 17: 2 of 8.
9. **Accesos** — Resumen, Sesión, Calendario. The rest are tabs.

**Card** (each line omitted when nothing is recorded):

| Line | Source | Today for all four |
|---|---|---|
| Name | — (class dropped, it is on their page) | yes |
| Place + scene: *Templo de Sarenrae · Palabras que hieren* | the latest event, or `partyAt` | yes |
| Situación | effects of the latest log that name **exactly one** member, verbatim; first one, then *y N más* | Ereldra 3, the others 1 each |
| Objetivo / Con otros | §5.2 | yes |
| Arco | active arcs as protagonist | no records (D5–D7) |
| Plazo | open commitments with them in `characterIds`, first one | no records (D2) |

The effect rule was checked on all 56 recorded effects: 29 name exactly one member, and the assignment is identical in Spanish and English. Nothing is rewritten. A goal, mood or intention beyond these sources is not recorded, so it is not shown.

**Size.** A mock injected in the real page (cards, 3-line closing, fewer effects; quests block unchanged) measured 1932 px at 1280 (from 2380), 2616 px at 375 (from 3186) and about 500 words; the group block starts at y 473 (from 540) and 369 (from 609). Turning the place chip into a text link and trimming the quest rows should lower it further. Target: ≤ 1850 px and ≤ 2350 px.

### 5.4 Commitments and battles — consumed, never recomputed

**Commitments** (`peer("calendar")`; `calendar-engineer` confirmed today's shape stays):

| Case | Condition | Row |
|---|---|---|
| Known deadline | pending, `due.precision` exact | date + days left; "vence hoy" when `dueNow` |
| Approximate | pending, approximate (hours are always approximate) | the calendar's text; never a bare "1 día" |
| Overdue | `overdue` | first; `computed` says whether the story's date passed it or the DM recorded it |
| Insufficient | precision `unknown` | "Plazo sin fecha registrada", last |
| Resolved | `fulfilled` / `cancelled` | only if settled in the latest session, one quiet line; else omitted |

The calendar proposes `dueText` / `leftText` and `settledIn(model, no)`; I use them if approved, else my own strings and a filter on
`resolution.eventId`.

**Battles** (`peer("battles").pendingFates`). `battlelog-engineer` proposes an optional stored `later {eventId, text, closed?}` per participant and a derived `mention {eventId, session}`, with today's names kept. My rows:
- with `later`: its text, linked to `later.eventId`; dropped when `closed`;
- without it: "capturado, registrado en la sesión 15", linked to the evidence event, plus "última mención: sesión 16" (`s16_04`);
- `escaped` with neither `later` nor evidence in the battle's core events (Haftifaflmorhen today): **not shown**. His present role is in quest `corrupted-dragon`.

### 5.5 Navigation

**Recommended.** Now is the home. The number of tabs is fixed, so records never change the bar again.

| | Desktop and tablet (≥ 720) | Phones |
|---|---|---|
| Visible | Ahora · Crónica · Sesiones · Misiones · Personajes · Mapa · **Más ▾** | Ahora · Crónica · Sesiones · Misiones · Más |
| In *Más* | Lugares · Arcos · Combates (with records) | Personajes · Lugares · Arcos · Combates · Mapa · Guardados · Ayuda · Íconos |

- *Más ▾* reuses `moreOpen` and the sheet's items, drawn as a small panel under the tab. It shows the open section's name, as the phone button does. `SECTIONS` gains a `tab` flag beside `primary`; no route changes.
- CSS: `.cc-app` gets `grid-template-columns:minmax(0,1fr)`; labels hide at ≤ 1160 px (1100 today); padding 11 px at ≤ 1240 px; at ≤ 840 px the active tab hides its label too (the page heading names the section).
- **Measured** in the real page with those rules and 9 sections, worst case over every active tab, es-AR and en: all buttons inside and no tab cut at 720, 768, 840, 841, 1024, 1160, 1161, 1180, 1240, 1241, 1280, 1359, 1360, 1366 and 1440. Smallest spare room: 13 px (en, 720). Five phone buttons fit at 320 px (64 px cell, widest label 45 px).

**Cheaper alternative.** The same bar, with *Más* opening the existing bottom sheet on desktop too, and the Chronicle staying home. It fixes N-04 with less work, but a bottom sheet on a 1280 px screen is far from the tab that opens it.
**Rejected:** all nine tabs as icons. At 720 px it needs targets about 30 px wide and leaves nine unlabelled icons.

**Every place that assumes the Chronicle is home:**

| Place | Change |
|---|---|
| `parseHash` (unknown or empty section → `chronicle`) | → `HOME = "now"`. `#/` and `#/unknown` open Now; every `#/chronicle…` link is untouched |
| `.cc-brand` `href="#/chronicle"` | → `#/now`: one tap back to the dashboard on every screen |
| `_buildWelcome` (`r.section==="chronicle"`) | on `now` **and** `chronicle`, so old links still offer the tour |
| `dismissInvite` focus (`.cc-qa-help`, Chronicle only) | on Now, the bar's Help button, else the brand |
| Tour `HOME = list("chronicle")` | unchanged: steps navigate by themselves. Only `sectionsD` / `sectionsPhoneD` change, so no `VERSION` bump |
| `focusSearch` (`/`), *Editar filtros*, `filterBy`; `goBack` / `closeDetail` | unchanged: they mean the Chronicle's filters, and the entry's own section |
| `manifest` `start_url` `./#/chronicle` | → `./#/now`; `id` stays, so installed copies stay the same app. When each browser picks up the new `start_url` is not verified |
| No session recorded | Now shows its empty text with a link to the Chronicle |
| Smoke *i18n · Spanish is the initial language* | expects "Crónica" as the active tab: update |

### 5.6 What updates itself when session 18 is added

| Derived, moves by itself | Written by hand, can go stale |
|---|---|
| Date, session, closing line, effects, last scene and place, group state, quest order, arcs' last update, days left | `quests[].status` (`greyskull-debt`, S2), `characterIds` / `protagonistIds`, `commitments[].status`, arc status, `later` of battles |

- `partyAt` cannot go stale: only the latest session's is read. A session without it falls back to "last seen".
- If a session is logged before its events, every member is `unknown` for the group and the cards say "visto en la sesión 17". Correct, and covered by a test.
- A quest without news gets no "stale" label, which would be a judgement. Its last session is shown.

### 5.7 Decided not to do

`nextStep`, `priority`, progress figures, a "stale quest" flag, parsing prose for places, roles for secondary/incidental on the dashboard, a Taller form for the two new fields (from reading `orderKeys` / `tidyObject`, the Taller keeps unknown keys).

## 6. Content for the DM to approve

| # | Record | Proposed value | Evidence | Certainty |
|---|---|---|---|---|
| C1 | `quests.soul-forge.protagonistIds` | `["ereldra"]` | `s17_13`; summary: "Mortis, who refused the same god" | high |
| C2 | `quests.pelor-charge.protagonistIds` | `["sorfon"]` | summary: "remains his charge" | high |
| C3 | `sessions.17.partyAt` | Ayante @ `vasselheim-mountain`; Sorfon @ `tyrs-forge`; Ereldra and Mortis @ `temple-of-sarenrae`, **as two groups** | `endedHere`: she "needs to be alone"; effects: she "will go nowhere with him again" | places high; one or two groups: DM |
| C4 | `the-fourteen`, `locus` | leave as group quests | §5.2 | DM's call |
| C5 | `greyskull-debt` | still active? | last seen in session 2 | question |

Sorfon ends session 17 at an open closet onto "a sunlit glade" that is not a recorded place; `tyrs-forge` is where the scene is set.

## 7. Files, dependencies, CCRs

**Mine:** `js/chronicle-now.js`, `js/chronicle-now-view.js`, `locales/now.*.js`, `css/now.css`, `tests/now.test.js`,
`tests/browser/now.mjs`, a short `docs/now.md` (the other four features have one).

**Dependencies.** Calendar: the final texts of a deadline (I can ship with my own). Battles: `later` / `mention` (I can ship reading today's shape and hiding rows without a source). Arcs and commitments content: blocks tested on fixtures. The home switch waits on the TL's navigation change; everything else is independent of it.

| CCR | What | Why | Rejected alternative |
|---|---|---|---|
| N-1 | `index.html`: grid column, `SECTIONS.tab`, *Más ▾*, breakpoints | N-04 | hiding labels only: tabs still cut |
| N-2 | `index.html`: `HOME`, brand, welcome, focus; `manifest.webmanifest`; `sw.js` `VERSION` | Now as home | redirecting `#/chronicle`: breaks saved links |
| N-3 | `quests[].protagonistIds?` in `data-model.md` and the Taller's `FIELDS` order | N-05 | editing `characterIds`: loses who takes part |
| N-4 | `sessions[].partyAt?` in the same places and `session-log-template.md` | N-03 | reading places out of prose |
| N-5 | Main locales: `tour.sectionsD`, `tour.sectionsPhoneD` | N-13 | — |
| N-6 | Smoke: a check that every top-bar control is inside the window at the seven widths, both languages, 9 sections | N-04 | — |

N-3 and N-4 need **no base-model change**: `build()` already keeps unknown fields of quests and sessions (`...q`, `...s`). Their validation goes in this feature's `validate` hook: `now.party-at-shape`, `now.party-at-person` (unknown, not a party member or repeated), `now.party-at-place`, `now.protagonist-unknown`, `now.protagonist-not-named`.

## 8. Implementation steps

1. `groupState` + texts; the table of §5.1 as a unit test over the real data, plus the edge cases. Fixes N-01, N-02.
2. Card data: last scene, effects per member, arcs as protagonist only. Fixes N-06, N-07, N-08.
3. `questRole` with and without `protagonistIds`; the 14-row table as a test. Fixes N-05.
4. `validate` hook for `partyAt` and `protagonistIds`, every code both ways; a Taller draft round trip keeps both fields.
5. View: order, two-column cards, cuts, quick links; CSS. Browser: size budget and first-card position.
6. Commitments and battles rows, on fixtures for each case.
7. TL: CCR N-1 with the new smoke check. **It can ship first and alone**, since it unblocks arcs.
8. TL: CCR N-2, N-5, then update `now.mjs`, smoke and `features.md`.
9. `docs/now.md`, data model, and approved content (C1–C3) with `npm test`.

**Unit tests:** every state of §5.1; nobody located; one unlocated; absent from the latest session; nested places; `partyAt` over events; a session without events; synthetic session 18 with one member; roles; effects naming none, one or several members, same in both languages; arcs without a party protagonist; battle rows with `later`, `closed`, `mention`, no source; the module with no peers.
**Browser:** 1280 and 375 px; block order; budgets; `#/`, `#/unknown`, `#/chronicle/event/…`; brand; Back from an entry; welcome on Now; *Más ▾* by keyboard (Enter, Esc, focus returns); five phone buttons at 320 px; language switch.

## 9. Risks and acceptance criteria

**Risks.** The bar change touches tests that find tabs by name: `arcs.mjs:84`, `battles.mjs:83,111,263`, the phone check of
`now.mjs` (*Más* → Ahora) and `smoke.mjs:72`; they change in the same step. Effects that name one member but describe someone else: the text is shown verbatim, so it misplaces a line, never a fact. A 13 px margin at 720 px in English: covered by the new smoke check.
`partyAt` is one more thing to write per session: optional, and the page works without it.

| Criterion | Check |
|---|---|
| Situation understood quickly | Group, date and closing line on the first screen at 375 and 1280; size budget |
| Group state consistent with recorded places | Unit: §5.1 table for the 11 sessions |
| Personal quests distinct from participation | Unit: §5.2 table; browser: one *Objetivo* line per card |
| Active deadlines correct | Fixtures: five cases, both languages; no `Date` (existing source test) |
| Battle consequences are current | Every row links an event; none without a source |
| Clear navigation, desktop and mobile | Smoke: seven widths, two languages, nine sections; 320 px bottom bar |
| Recap not duplicated | Closing line cut to 3 lines; no event list; recap only linked |
| A new session keeps it current | Unit: synthetic session 18, with and without events, with and without `partyAt` |

## 10. Decisions for the user

| # | Decision | Recommendation | Blocks |
|---|---|---|---|
| DN-1 | Fixed bar of six tabs + *Más ▾* (Lugares, Arcos, Combates inside) | **Yes**, and ship it first | arcs content, N-04 |
| DN-2 | Now as home (replaces D11); phones: Ahora · Crónica · Sesiones · Misiones · Más | **Yes** | step 8 |
| DN-3 | Optional `partyAt` per session, and C3 (are Ereldra and Mortis one group or two?) | **Yes**, from session 17 on | "confirmed" location only |
| DN-4 | Optional `protagonistIds` on quests, with C1 and C2 | **Yes** | without it both show as shared goals |
| DN-5 | Is `greyskull-debt` still active? | Your call | nothing |

The 24-hour deadline (`s15_10`) waits on D2, the calendar's decision. It is the most urgent thing the page cannot show.
